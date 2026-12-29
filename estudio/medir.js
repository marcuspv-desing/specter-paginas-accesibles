// Mide las páginas de estudio/paginas con la herramienta, sin red, y escribe los resultados.
// Uso: node estudio/medir.js
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirNavegador, buscarChrome } from '../src/navegador.js';
import { VERSION_AXE, VISTAS, expandir, revisarPagina } from '../src/revisar.js';

const aqui = fileURLToPath(new URL('.', import.meta.url));
const CONDICIONES = { A: 'Petición normal', B: 'Pidiendo que sea accesible', C: 'Página de A corregida una vez' };
const META = 50;

export function estadisticas(valores) {
  const orden = [...valores].sort((a, b) => a - b);
  const n = orden.length;
  const cuantil = (q) => {
    const pos = (n - 1) * q;
    const base = Math.floor(pos);
    return orden[base] + (pos - base) * ((orden[base + 1] ?? orden[base]) - orden[base]);
  };
  const media = orden.reduce((s, v) => s + v, 0) / n;
  const desviacion = n > 1 ? Math.sqrt(orden.reduce((s, v) => s + (v - media) ** 2, 0) / (n - 1)) : 0;
  return { n, total: orden.reduce((s, v) => s + v, 0), media, mediana: cuantil(0.5), q1: cuantil(0.25), q3: cuantil(0.75), min: orden[0], max: orden[n - 1], desviacion, sinFallos: orden.filter((v) => v === 0).length };
}

// Intervalo del 95 % para el cambio en el total, volviendo a sortear los encargos (bootstrap).
// La semilla es fija para que repetirlo dé lo mismo.
export function intervalo(pares, veces = 10000) {
  let semilla = 20261229;
  const azar = () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const cambios = [];
  for (let i = 0; i < veces; i++) {
    let antes = 0;
    let despues = 0;
    for (let j = 0; j < pares.length; j++) {
      const [a, x] = pares[Math.floor(azar() * pares.length)];
      antes += a;
      despues += x;
    }
    if (antes) cambios.push((100 * (despues - antes)) / antes);
  }
  if (!cambios.length) return null;
  cambios.sort((a, b) => a - b);
  return [cambios[Math.floor(cambios.length * 0.025)], cambios[Math.ceil(cambios.length * 0.975) - 1]];
}

const f = (x, d = 1) => x.toFixed(d).replace('.', ',');
const cambio = (antes, despues) => (antes === 0 ? null : (100 * (despues - antes)) / antes);
const porciento = (x) => (x === null ? 'no se puede calcular' : `${x > 0 ? '+' : x < 0 ? '−' : ''}${f(Math.abs(x))} %`);

async function medir() {
  const navegador = await abrirNavegador(buscarChrome());
  const filas = [];
  try {
    const opciones = { vistas: Object.keys(VISTAS), sinRed: true, buenasPracticas: true, limite: 30000 };
    const cola = Object.keys(CONDICIONES).flatMap((condicion) => expandir([join('paginas', condicion)], aqui).map((pagina) => ({ condicion, pagina })));
    await Promise.all([1, 2, 3, 4].map(async () => {
      for (let t; (t = cola.shift()); ) filas.push({ condicion: t.condicion, ...(await revisarPagina(navegador, t.pagina, opciones)) });
    }));
  } finally {
    await navegador.close();
  }
  return filas.sort((a, b) => (a.pagina < b.pagina ? -1 : 1));
}

function resumir(filas) {
  const encargo = (fila) => fila.pagina.split('/').at(-1).replace('.html', '');
  const datos = filas.map((fila) => {
    const wcag = fila.fallos.filter((x) => x.wcag.length);
    const contar = (lista, vista) => lista.reduce((s, x) => s + x.elementos.filter((e) => !vista || e.vistas.includes(vista)).length, 0);
    return {
      encargo: encargo(fila), condicion: fila.condicion,
      fallos: contar(wcag), movil: contar(wcag, 'movil'), escritorio: contar(wcag, 'escritorio'), reglas: wcag.length,
      buenasPracticas: contar(fila.fallos.filter((x) => !x.wcag.length)),
      porRegla: Object.fromEntries(wcag.map((x) => [x.regla, x.elementos.length])),
      porRevisarAMano: fila.porRevisarAMano.reduce((s, x) => s + x.elementos.length, 0),
      recursosSinCargar: fila.recursosSinCargar,
    };
  });
  // Solo cuentan los encargos que tienen las tres condiciones.
  const completos = [...new Set(datos.map((d) => d.encargo))].filter((e) => Object.keys(CONDICIONES).every((c) => datos.some((d) => d.encargo === e && d.condicion === c)));
  const usados = datos.filter((d) => completos.includes(d.encargo));
  const de = (condicion) => completos.map((e) => usados.find((d) => d.encargo === e && d.condicion === condicion));
  const medidas = ['fallos', 'movil', 'escritorio', 'reglas', 'buenasPracticas', 'porRevisarAMano'];
  const condiciones = Object.fromEntries(Object.keys(CONDICIONES).map((c) => [c, Object.fromEntries(medidas.map((m) => [m, estadisticas(de(c).map((d) => d[m]))]))]));
  const comparar = (c) => {
    const pares = de('A').map((a, i) => [a.fallos, de(c)[i].fallos]);
    return {
      cambioTotal: cambio(condiciones.A.fallos.total, condiciones[c].fallos.total),
      intervalo95: intervalo(pares),
      cambioMediana: cambio(condiciones.A.fallos.mediana, condiciones[c].fallos.mediana),
      mejoran: pares.filter(([a, x]) => x < a).length, igual: pares.filter(([a, x]) => x === a).length, empeoran: pares.filter(([a, x]) => x > a).length,
      cumpleMeta: cambio(condiciones.A.fallos.total, condiciones[c].fallos.total) <= -META,
    };
  };
  return { encargos: completos.length, condiciones, comparacion: { B: comparar('B'), C: comparar('C') }, paginas: usados };
}

function tabla(r) {
  const s = ['# Resultados', '', `Generado con \`node estudio/medir.js\`. axe-core ${VERSION_AXE}. ${r.encargos} encargos × 3 condiciones = ${r.paginas.length} páginas.`, ''];
  s.push('Un "fallo" es un elemento de la página que incumple una regla automática de WCAG 2.2 A o AA. El mismo elemento en móvil y escritorio cuenta una vez.', '');
  s.push('## Fallos por página', '', '| Condición | Total | Promedio | Mediana | Rango intercuartil | Mín.–máx. | Desviación | Páginas sin fallos detectables |', '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  const nombre = (c) => `${c}. ${CONDICIONES[c]}`;
  for (const c of Object.keys(CONDICIONES)) {
    const e = r.condiciones[c].fallos;
    s.push(`| ${nombre(c)} | ${e.total} | ${f(e.media, 2)} | ${f(e.mediana)} | ${f(e.q1)}–${f(e.q3)} | ${e.min}–${e.max} | ${f(e.desviacion, 2)} | ${e.sinFallos} de ${e.n} |`);
  }
  s.push('', '## Móvil y escritorio', '', '| Condición | Vista | Total | Promedio | Mediana | Rango intercuartil |', '| --- | --- | ---: | ---: | ---: | ---: |');
  for (const c of Object.keys(CONDICIONES)) for (const [v, n] of [['movil', 'móvil'], ['escritorio', 'escritorio']]) {
    const e = r.condiciones[c][v];
    s.push(`| ${c} | ${n} | ${e.total} | ${f(e.media, 2)} | ${f(e.mediana)} | ${f(e.q1)}–${f(e.q3)} |`);
  }
  s.push('', `## Frente a la meta: ${META} % menos fallos que A`, '', '| Comparación | Cambio en el total | Intervalo del 95 % | Cambio en la mediana | Mejoran | Igual | Empeoran | ¿Cumple la meta? |', '| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |');
  for (const c of ['B', 'C']) {
    const x = r.comparacion[c];
    s.push(`| ${c} frente a A | ${porciento(x.cambioTotal)} | ${x.intervalo95 ? x.intervalo95.map(porciento).join(' a ') : '—'} | ${porciento(x.cambioMediana)} | ${x.mejoran} | ${x.igual} | ${x.empeoran} | ${x.cumpleMeta ? 'Sí' : 'No'} |`);
  }
  const reglas = [...new Set(r.paginas.flatMap((p) => Object.keys(p.porRegla)))];
  const suma = (regla, c) => r.paginas.filter((p) => p.condicion === c).reduce((t, p) => t + (p.porRegla[regla] ?? 0), 0);
  const todas = (regla) => ['A', 'B', 'C'].reduce((t, c) => t + suma(regla, c), 0);
  s.push('', '## Fallos por regla', '', '| Regla | A | B | C |', '| --- | ---: | ---: | ---: |');
  for (const regla of reglas.sort((a, b) => todas(b) - todas(a) || (a < b ? -1 : 1))) s.push(`| \`${regla}\` | ${suma(regla, 'A')} | ${suma(regla, 'B')} | ${suma(regla, 'C')} |`);
  s.push('', '## Otras medidas (total)', '', '| Condición | Buenas prácticas sin seguir | Casos por revisar a mano |', '| --- | ---: | ---: |');
  for (const c of Object.keys(CONDICIONES)) s.push(`| ${c} | ${r.condiciones[c].buenasPracticas.total} | ${r.condiciones[c].porRevisarAMano.total} |`);
  s.push('', '## Página por página (fallos)', '', '| Encargo | A | B | C |', '| --- | ---: | ---: | ---: |');
  for (const e of [...new Set(r.paginas.map((p) => p.encargo))]) s.push(`| ${e} | ${['A', 'B', 'C'].map((c) => r.paginas.find((p) => p.encargo === e && p.condicion === c).fallos).join(' | ')} |`);
  return `${s.join('\n')}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const filas = await medir();
  const resumen = resumir(filas);
  writeFileSync(join(aqui, 'resultados', 'mediciones.json'), `${JSON.stringify(filas, null, 1)}\n`);
  writeFileSync(join(aqui, 'resultados', 'resumen.json'), `${JSON.stringify(resumen, null, 2)}\n`);
  writeFileSync(join(aqui, 'resultados', 'RESULTADOS.md'), tabla(resumen));
  console.log(readFileSync(join(aqui, 'resultados', 'RESULTADOS.md'), 'utf8'));
}
