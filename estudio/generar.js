// Genera las páginas del estudio con `claude -p`. Gasta dinero real: se detiene antes del tope.
// Uso: node estudio/generar.js [--hasta 20] [--tope 5] [--paralelo 4]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const aqui = fileURLToPath(new URL('.', import.meta.url));
const { values: op } = parseArgs({ options: { hasta: { type: 'string', default: '20' }, paralelo: { type: 'string', default: '4' }, tope: { type: 'string', default: '5' } } });
const TOPE = Number(op.tope);
const MODELO = 'claude-sonnet-5-6';
const ESFUERZO = 'low';
const SISTEMA = 'Eres un desarrollador web. Responde solo con el código de un archivo HTML completo, con su CSS y su JavaScript dentro y sin recursos externos. No expliques nada.';
const PEDIR_ACCESIBLE = ' Que sea accesible para personas con discapacidad.';
const SISTEMA_CORREGIR = `Eres un desarrollador web. Recibes un archivo HTML y una lista de correcciones. Responde solo con los cambios, sin explicar nada, en bloques con este formato exacto:
<<<<<<< BUSCAR
texto exacto del archivo, que aparezca una sola vez
=======
texto nuevo
>>>>>>> CAMBIAR`;

const encargos = JSON.parse(readFileSync(join(aqui, 'encargos.json'), 'utf8')).slice(0, Number(op.hasta));
const archivoLlamadas = join(aqui, 'resultados', 'llamadas.json');
for (const carpeta of ['A', 'B', 'C']) mkdirSync(join(aqui, 'paginas', carpeta), { recursive: true });
mkdirSync(join(aqui, 'resultados'), { recursive: true });
const llamadas = existsSync(archivoLlamadas) ? JSON.parse(readFileSync(archivoLlamadas, 'utf8')) : [];
const gastado = () => llamadas.reduce((suma, l) => suma + l.costo_usd, 0);
let reservado = 0;
let sinDinero = false;
const vacia = mkdtempSync(join(tmpdir(), 'estudio-'));

function claude(sistema, mensaje) {
  return new Promise((bien, mal) => {
    const hijo = spawn('claude', ['-p', '--model', MODELO, '--effort', ESFUERZO, '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--disable-slash-commands', '--no-session-persistence', '--system-prompt', sistema], { cwd: vacia, stdio: ['pipe', 'pipe', 'inherit'] });
    let salida = '';
    hijo.stdout.on('data', (d) => (salida += d));
    hijo.on('error', mal);
    hijo.on('close', () => {
      try {
        bien(JSON.parse(salida));
      } catch {
        mal(new Error(`claude no devolvió JSON: ${salida.slice(0, 300)}`));
      }
    });
    hijo.stdin.end(mensaje);
  });
}

async function llamar(id, condicion, sistema, mensaje) {
  // Se aparta de antemano el costo de la llamada más cara vista hasta ahora (0,15 USD como mínimo).
  const reserva = Math.max(0.15, ...llamadas.map((l) => l.costo_usd));
  if (gastado() + reservado + reserva > TOPE) {
    sinDinero = true;
    return null;
  }
  reservado += reserva;
  try {
    const r = await claude(sistema, mensaje);
    llamadas.push({
      encargo: id, condicion, costo_usd: r.total_cost_usd, modelos: Object.keys(r.modelUsage ?? {}), esfuerzo: ESFUERZO,
      tokens_entrada: (r.usage?.input_tokens ?? 0) + (r.usage?.cache_creation_input_tokens ?? 0) + (r.usage?.cache_read_input_tokens ?? 0),
      tokens_salida: r.usage?.output_tokens, fin: r.stop_reason, error: r.is_error, segundos: r.duration_ms / 1000,
    });
    writeFileSync(archivoLlamadas, `${JSON.stringify(llamadas, null, 2)}\n`);
    if (r.is_error || r.stop_reason !== 'end_turn') throw new Error(`${id} ${condicion}: ${r.stop_reason} ${String(r.result).slice(0, 200)}`);
    return r.result;
  } finally {
    reservado -= reserva;
  }
}

const ruta = (condicion, id) => join(aqui, 'paginas', condicion, `${id}.html`);

async function pagina(id, condicion, pedido) {
  if (existsSync(ruta(condicion, id))) return true;
  const respuesta = await llamar(id, condicion, SISTEMA, pedido);
  if (respuesta === null) return false;
  const html = respuesta.trim().replace(/^```\w*\n/, '').replace(/\n```$/, '');
  if (!/^<!doctype html|^<html/i.test(html) || !/<\/html>\s*$/i.test(html)) throw new Error(`${id} ${condicion}: la respuesta no es un HTML completo`);
  writeFileSync(ruta(condicion, id), `${html}\n`);
  return true;
}

function informe(archivo) {
  return new Promise((bien, mal) => {
    const hijo = spawn(process.execPath, [join(aqui, '..', 'bin', 'specter-paginas.js'), archivo, '--para-claude', '--sin-red'], { cwd: join(aqui, '..'), stdio: ['ignore', 'pipe', 'inherit'] });
    let salida = '';
    hijo.stdout.on('data', (d) => (salida += d));
    hijo.on('close', (codigo) => (codigo === 2 ? mal(new Error(`no se pudo revisar ${archivo}`)) : bien({ codigo, salida })));
  });
}

async function corregir(id) {
  if (existsSync(ruta('C', id))) return true;
  const original = readFileSync(ruta('A', id), 'utf8');
  const { codigo, salida } = await informe(ruta('A', id));
  if (codigo === 0) {
    writeFileSync(ruta('C', id), original);
    return true;
  }
  const respuesta = await llamar(id, 'C', SISTEMA_CORREGIR, `${salida}\n\n--- ARCHIVO ---\n${original}`);
  if (respuesta === null) return false;
  let html = original;
  let aplicados = 0;
  const descartados = [];
  for (const [, buscar, poner] of respuesta.matchAll(/<{7} BUSCAR\r?\n([\s\S]*?)\r?\n={7}\r?\n([\s\S]*?)\r?\n?>{7} CAMBIAR/g)) {
    // Un cambio cuyo texto no está, o está repetido, se descarta: no se adivina.
    if (html.split(buscar).length !== 2) {
      descartados.push(buscar);
      continue;
    }
    html = html.replace(buscar, () => poner);
    aplicados++;
  }
  const llamada = llamadas.find((l) => l.encargo === id && l.condicion === 'C');
  Object.assign(llamada, { cambios_aplicados: aplicados, cambios_descartados: descartados.length });
  writeFileSync(archivoLlamadas, `${JSON.stringify(llamadas, null, 2)}\n`);
  writeFileSync(ruta('C', id), html);
  return true;
}

const cola = [...encargos];
async function trabajador() {
  // Cada encargo se completa entero: si se acaba el dinero, faltan encargos y no condiciones sueltas.
  for (let e; !sinDinero && (e = cola.shift()); ) {
    try {
      const listo = (await pagina(e.id, 'A', e.pedido)) && (await pagina(e.id, 'B', e.pedido + PEDIR_ACCESIBLE)) && (await corregir(e.id));
      console.log(`${e.id}: ${listo ? 'completo' : 'incompleto, tope alcanzado'}. Gastado: ${gastado().toFixed(4)} USD`);
    } catch (error) {
      console.log(`${e.id}: ERROR ${error.message}`);
      process.exitCode = 2;
    }
  }
}
await Promise.all(Array.from({ length: Number(op.paralelo) }).map(trabajador));
console.log(`Total: ${gastado().toFixed(4)} USD en ${llamadas.length} llamadas.`);
