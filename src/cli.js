import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { ErrorHerramienta, abrirNavegador, buscarChrome } from './navegador.js';
import { VERSION_AXE, VISTAS, expandir, revisarPagina } from './revisar.js';
import * as informe from './informe.js';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

export const AYUDA = `specter-paginas: barreras de accesibilidad en páginas web, explicadas en español.

Uso: specter-paginas <archivo.html | carpeta | https://...>... [opciones]

  --json               Todos los datos en JSON
  --github             Avisos para GitHub Actions
  --para-claude        Lista de correcciones para dársela a Claude
  --vista <cuál>       movil, escritorio o ambas (por defecto, ambas)
  --buenas-practicas   Añade recomendaciones que no son obligatorias en WCAG
  --sin-red            No carga nada de internet (solo archivos)
  --chrome <ruta>      Navegador que se usará; también con SPECTER_CHROME
  --limite <segundos>  Tiempo máximo por paso (por defecto, 30)
  --version, --ayuda

Salida: 0 sin fallos detectables automáticamente, 1 hay fallos, 2 error de la herramienta.`;

const OPCIONES = {
  json: { type: 'boolean' },
  github: { type: 'boolean' },
  'para-claude': { type: 'boolean' },
  vista: { type: 'string', default: 'ambas' },
  'buenas-practicas': { type: 'boolean' },
  'sin-red': { type: 'boolean' },
  chrome: { type: 'string' },
  limite: { type: 'string', default: '30' },
  version: { type: 'boolean' },
  ayuda: { type: 'boolean', short: 'h' },
  help: { type: 'boolean' },
};

export async function principal(argumentos, salida = process.stdout, errores = process.stderr) {
  let navegador;
  try {
    let leido;
    try {
      leido = parseArgs({ args: argumentos, options: OPCIONES, allowPositionals: true });
    } catch (error) {
      throw new ErrorHerramienta(error.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION' ? `Opción desconocida. Usa --ayuda para ver las que hay.` : 'Falta el valor de una opción, o sobra. Usa --ayuda.');
    }
    const { values: v, positionals } = leido;
    if (v.ayuda || v.help) return salida.write(`${AYUDA}\n`), 0;
    if (v.version) return salida.write(`${version}\n`), 0;
    if (!positionals.length) throw new ErrorHerramienta('Indica al menos una página. Usa --ayuda para ver ejemplos.');
    if ([v.json, v.github, v['para-claude']].filter(Boolean).length > 1) throw new ErrorHerramienta('Elige solo una de estas salidas: --json, --github o --para-claude.');
    if (v.vista !== 'ambas' && !Object.hasOwn(VISTAS, v.vista)) throw new ErrorHerramienta('--vista debe ser movil, escritorio o ambas.');
    const limite = Number(v.limite);
    if (!(limite > 0 && limite <= 600)) throw new ErrorHerramienta('--limite debe ser un número de segundos entre 1 y 600.');

    const paginas = expandir(positionals);
    if (v['sin-red'] && paginas.some((p) => !p.archivo)) throw new ErrorHerramienta('--sin-red solo sirve con archivos, no con direcciones.');

    navegador = await abrirNavegador(buscarChrome(v.chrome), (aviso) => errores.write(`Atención: ${aviso}\n`));
    const opciones = {
      vistas: v.vista === 'ambas' ? Object.keys(VISTAS) : [v.vista],
      sinRed: Boolean(v['sin-red']),
      buenasPracticas: Boolean(v['buenas-practicas']),
      limite: limite * 1000,
    };
    const resultados = [];
    const rotas = [];
    for (const pagina of paginas) {
      try {
        resultados.push(await revisarPagina(navegador, pagina, opciones));
      } catch (error) {
        // Una página que no abre no debe tapar los fallos de las demás.
        rotas.push(error.message);
      }
    }
    if (resultados.length) {
      const elegido = v.json ? informe.json(resultados, { version, axe: VERSION_AXE }) : v.github ? informe.github(resultados) : v['para-claude'] ? informe.paraClaude(resultados) : informe.texto(resultados);
      salida.write(`${elegido}\n`);
    }
    if (rotas.length) throw new ErrorHerramienta(rotas.join('\n'));
    return resultados.some((r) => r.totalReglas) ? 1 : 0;
  } catch (error) {
    errores.write(`Error: ${error instanceof ErrorHerramienta ? error.message : error.stack}\n`);
    return 2;
  } finally {
    await navegador?.close();
  }
}
