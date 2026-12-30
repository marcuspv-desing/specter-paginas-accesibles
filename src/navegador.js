import { accessSync, constants, statSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { chromium } from 'playwright-core';

export class ErrorHerramienta extends Error {}

export function conLimite(promesa, ms) {
  let reloj;
  const limite = new Promise((_, falla) => {
    reloj = setTimeout(() => falla(new Error(`tardó más de ${ms / 1000} segundos`)), ms);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(reloj));
}

// Una página bloqueada puede impedir que Chrome se cierre: se intenta por las buenas y luego se termina su proceso.
export async function cerrarSinEsperar(navegador, servidor, ms = 5000) {
  await conLimite(navegador.close(), ms).catch(() => {});
  await conLimite(servidor.kill(), ms).catch(() => {});
}

const CONOCIDAS = {
  linux: ['/usr/bin/google-chrome', '/opt/google/chrome/chrome', '/opt/pw-browsers/chromium'],
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ],
  win32: [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ],
};
const COMANDOS = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'];

function ejecutable(ruta) {
  try {
    accessSync(ruta, constants.X_OK);
    return statSync(ruta).isFile();
  } catch {
    return false;
  }
}

// Orden: --chrome, SPECTER_CHROME, CHROME_BIN (la define el runner de GitHub), rutas conocidas y PATH.
export function buscarChrome(indicada, entorno = process.env, plataforma = process.platform) {
  const pedida = indicada || entorno.SPECTER_CHROME;
  if (pedida) {
    if (ejecutable(pedida)) return pedida;
    throw new ErrorHerramienta(`No hay un navegador ejecutable en ${pedida}`);
  }
  const candidatas = [entorno.CHROME_BIN, ...(CONOCIDAS[plataforma] ?? [])];
  for (const carpeta of (entorno.PATH ?? '').split(delimiter).filter(Boolean)) {
    for (const comando of COMANDOS) candidatas.push(join(carpeta, comando));
  }
  const hallada = candidatas.find((ruta) => ruta && ejecutable(ruta));
  if (!hallada) throw new ErrorHerramienta('No encuentro Chrome. Instálalo o indica su ruta con --chrome o con la variable SPECTER_CHROME.');
  return hallada;
}

export async function abrirNavegador(ruta, avisar = () => {}) {
  // Se abre como servidor porque es la forma de poder terminar el proceso si se bloquea.
  const lanzar = async (chromiumSandbox) => {
    const servidor = await chromium.launchServer({ executablePath: ruta, headless: true, chromiumSandbox, host: '127.0.0.1' });
    try {
      const navegador = await chromium.connect(servidor.wsEndpoint());
      return { newContext: (opciones) => navegador.newContext(opciones), close: () => cerrarSinEsperar(navegador, servidor) };
    } catch (error) {
      await servidor.kill();
      throw error;
    }
  };
  // Chrome no admite su aislamiento cuando lo ejecuta root, algo habitual en contenedores.
  const esRoot = process.getuid?.() === 0;
  if (!esRoot) {
    try {
      return await lanzar(true);
    } catch {
      avisar('Chrome no pudo abrirse con su aislamiento (sandbox); se usa sin él. No revises así páginas en las que no confíes.');
    }
  }
  try {
    return await lanzar(false);
  } catch (error) {
    throw new ErrorHerramienta(`Chrome no se pudo abrir (${ruta}): ${error.message.split('\n')[0]}`);
  }
}
