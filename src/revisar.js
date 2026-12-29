import { createRequire } from 'node:module';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ErrorHerramienta } from './navegador.js';
import { etiquetas, firma, lineaDe } from './fuente.js';
import { REGLAS, PERSONAS } from './reglas.js';
import { idioma } from './traduccion.js';

const axe = createRequire(import.meta.url)('axe-core');
export const VERSION_AXE = axe.version;

export const VISTAS = {
  movil: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  escritorio: { viewport: { width: 1280, height: 800 } },
};
export const GRAVEDADES = ['crítico', 'grave', 'moderado', 'leve'];
const GRAVEDAD = { critical: 'crítico', serious: 'grave', moderate: 'moderado', minor: 'leve' };
const NORMAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export const esUrl = (texto) => /^https?:\/\//i.test(texto);

// Quita usuario y contraseña de una dirección antes de mostrarla.
export function direccionVisible(texto) {
  const url = new URL(texto);
  url.username = '';
  url.password = '';
  return url.href;
}

export function expandir(entradas, base = process.cwd()) {
  const paginas = [];
  for (const entrada of entradas) {
    if (esUrl(entrada)) {
      try {
        paginas.push({ nombre: direccionVisible(entrada), url: new URL(entrada).href });
      } catch {
        throw new ErrorHerramienta(`La dirección no es válida: ${entrada}`);
      }
      continue;
    }
    const ruta = resolve(base, entrada);
    let datos;
    try {
      datos = statSync(ruta);
    } catch {
      throw new ErrorHerramienta(`No existe: ${entrada}`);
    }
    const archivos = datos.isDirectory() ? buscarHtml(ruta) : [ruta];
    if (!archivos.length) throw new ErrorHerramienta(`No hay archivos HTML en ${entrada}`);
    for (const archivo of archivos) {
      if (!/\.x?html?$/i.test(archivo)) throw new ErrorHerramienta(`No es un archivo HTML: ${entrada}`);
      paginas.push({ nombre: relative(base, archivo).replaceAll('\\', '/'), url: pathToFileURL(archivo).href, archivo });
    }
  }
  return [...new Map(paginas.map((pagina) => [pagina.url, pagina])).values()];
}

function buscarHtml(carpeta) {
  return readdirSync(carpeta, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.') && e.name !== 'node_modules')
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((e) => {
      const ruta = join(carpeta, e.name);
      if (e.isDirectory()) return buscarHtml(ruta);
      return e.isFile() && /\.html?$/i.test(e.name) ? [ruta] : [];
    });
}

// Recorre la página para que aparezca lo que solo se muestra al bajar y termina las animaciones:
// un texto a medio aparecer daría un contraste falso.
/* c8 ignore start: se ejecuta dentro del navegador */
async function asentar() {
  const espera = (ms) => new Promise((listo) => setTimeout(listo, ms));
  const alto = innerHeight;
  for (let paso = 1; paso <= 30 && scrollY + alto < document.documentElement.scrollHeight - 1; paso++) {
    scrollTo({ top: paso * alto, behavior: 'instant' });
    await espera(60);
  }
  scrollTo({ top: 0, behavior: 'instant' });
  await espera(300);
  for (const animacion of document.getAnimations()) {
    try {
      animacion.finish();
    } catch {
      // Las animaciones infinitas no se pueden terminar.
    }
  }
  await espera(100);
}

async function analizar({ etiquetas: valores }) {
  const resultado = await window.axe.run(document, {
    runOnly: { type: 'tag', values: valores },
    resultTypes: ['violations', 'incomplete'],
  });
  const todos = [...document.querySelectorAll('*')];
  const abre = (el) => JSON.stringify([el.localName, ...[...el.attributes].map((a) => [a.name, a.value])]);
  const datos = (nodo) => {
    // Un selector con más de un nivel apunta dentro de un marco o de un componente cerrado.
    if (nodo.target.length !== 1 || typeof nodo.target[0] !== 'string') return null;
    const el = document.querySelector(nodo.target[0]);
    if (!el) return null;
    const iguales = todos.filter((otro) => otro.localName === el.localName && abre(otro) === abre(el));
    return { nombre: el.localName, atributos: [...el.attributes].map((a) => [a.name, a.value]), posicion: iguales.indexOf(el), total: iguales.length };
  };
  const limpiar = (reglas, conSitio) => reglas.map((regla) => ({
    id: regla.id,
    impact: regla.impact,
    help: regla.help,
    helpUrl: regla.helpUrl,
    tags: regla.tags,
    nodes: regla.nodes.map((nodo) => ({
      target: nodo.target.flat().join(' » '),
      html: nodo.html,
      impact: nodo.impact,
      mensajes: [...nodo.any, ...nodo.all, ...nodo.none].map((c) => c.message),
      sitio: conSitio ? datos(nodo) : null,
    })),
  }));
  return { fallos: limpiar(resultado.violations, true), dudas: limpiar(resultado.incomplete, false) };
}
/* c8 ignore stop */

async function revisarVista(navegador, pagina, vista, opciones) {
  const contexto = await navegador.newContext({ ...VISTAS[vista], locale: 'es-ES', acceptDownloads: false });
  try {
    const bloqueados = new Set();
    const fallidos = new Set();
    if (opciones.sinRed) {
      await contexto.setOffline(true);
      await contexto.route(/^(?!file:|data:|blob:)/i, (ruta) => {
        bloqueados.add(ruta.request().url());
        return ruta.abort();
      });
    }
    const hoja = await contexto.newPage();
    hoja.setDefaultTimeout(opciones.limite);
    if (!opciones.sinRed) hoja.on('requestfailed', (peticion) => fallidos.add(peticion.url()));
    const respuesta = await hoja.goto(pagina.url, { waitUntil: 'load', timeout: opciones.limite });
    if (respuesta && respuesta.status() >= 400) throw new Error(`el servidor respondió ${respuesta.status()}`);
    const tipo = await hoja.evaluate(() => document.contentType);
    if (!/html/.test(tipo)) throw new Error(`no es una página HTML (${tipo})`);
    await conLimite(hoja.evaluate(asentar), opciones.limite);

    const configuracion = { locale: idioma(), allowedOrigins: ['<unsafe_all_origins>'] };
    for (const marco of hoja.frames()) {
      const preparar = marco.evaluate(axe.source).then(() => marco.evaluate((c) => window.axe.configure(c), configuracion));
      // Un marco que no carga no debe impedir la revisión del resto.
      await conLimite(preparar, opciones.limite).catch((error) => {
        if (marco === hoja.mainFrame()) throw error;
      });
    }
    const etiquetasAxe = opciones.buenasPracticas ? [...NORMAS, 'best-practice'] : NORMAS;
    const resultado = await conLimite(hoja.evaluate(analizar, { etiquetas: etiquetasAxe }), opciones.limite);
    return { ...resultado, bloqueados: bloqueados.size, fallidos: fallidos.size };
  } finally {
    await contexto.close();
  }
}

function conLimite(promesa, ms) {
  let reloj;
  const limite = new Promise((_, falla) => {
    reloj = setTimeout(() => falla(new Error(`tardó más de ${ms / 1000} segundos`)), ms);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(reloj));
}

const criterios = (tags) => tags.flatMap((t) => {
  const partes = /^wcag(\d)(\d)(\d+)$/.exec(t);
  return partes ? [partes.slice(1).join('.')] : [];
});

const quien = (id) => (REGLAS[id]?.personas ?? []).map((clave) => PERSONAS[clave]);

export async function revisarPagina(navegador, pagina, opciones) {
  const fallos = new Map();
  const dudas = new Map();
  const porVista = {};
  let recursosSinCargar = 0;
  const fuente = pagina.archivo ? etiquetas(readFileSync(pagina.archivo, 'utf8')) : null;

  for (const vista of opciones.vistas) {
    let bruto;
    try {
      bruto = await revisarVista(navegador, pagina, vista, opciones);
    } catch (error) {
      throw new ErrorHerramienta(`No se pudo revisar ${pagina.nombre}: ${error.message.split('\n')[0]}`);
    }
    recursosSinCargar = Math.max(recursosSinCargar, bruto.bloqueados + bruto.fallidos);
    porVista[vista] = bruto.fallos.reduce((suma, regla) => suma + regla.nodes.length, 0);
    for (const regla of bruto.fallos) {
      const propia = REGLAS[regla.id];
      if (!fallos.has(regla.id)) {
        fallos.set(regla.id, {
          regla: regla.id,
          gravedad: GRAVEDAD[regla.impact] ?? 'leve',
          que: propia?.que ?? regla.help,
          afecta: quien(regla.id),
          arreglo: propia?.arreglo ?? regla.help,
          wcag: criterios(regla.tags),
          ayuda: regla.helpUrl,
          elementos: new Map(),
        });
      }
      const fallo = fallos.get(regla.id);
      const gravedad = GRAVEDAD[regla.impact] ?? 'leve';
      if (GRAVEDADES.indexOf(gravedad) < GRAVEDADES.indexOf(fallo.gravedad)) fallo.gravedad = gravedad;
      for (const nodo of regla.nodes) {
        const previo = fallo.elementos.get(nodo.target);
        if (previo) {
          previo.vistas.push(vista);
          continue;
        }
        const sitio = nodo.sitio && { ...nodo.sitio, firma: firma(nodo.sitio.nombre, nodo.sitio.atributos) };
        fallo.elementos.set(nodo.target, {
          selector: nodo.target,
          linea: fuente && sitio ? lineaDe(fuente, sitio) : null,
          html: nodo.html,
          detalle: [...new Set(nodo.mensajes)],
          vistas: [vista],
        });
      }
    }
    for (const regla of bruto.dudas) {
      if (!dudas.has(regla.id)) dudas.set(regla.id, { regla: regla.id, que: REGLAS[regla.id]?.que ?? regla.help, elementos: new Set() });
      for (const nodo of regla.nodes) dudas.get(regla.id).elementos.add(nodo.target);
    }
  }

  const lista = [...fallos.values()]
    .map((fallo) => ({ ...fallo, elementos: [...fallo.elementos.values()] }))
    .sort((a, b) => GRAVEDADES.indexOf(a.gravedad) - GRAVEDADES.indexOf(b.gravedad) || b.elementos.length - a.elementos.length || (a.regla < b.regla ? -1 : 1));
  return {
    pagina: pagina.nombre,
    vistas: opciones.vistas,
    fallos: lista,
    totalReglas: lista.length,
    totalElementos: lista.reduce((suma, fallo) => suma + fallo.elementos.length, 0),
    elementosPorVista: porVista,
    porRevisarAMano: [...dudas.values()].map((duda) => ({ ...duda, elementos: [...duda.elementos] })),
    recursosSinCargar,
  };
}
