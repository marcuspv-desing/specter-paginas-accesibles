import assert from 'node:assert/strict';
import test from 'node:test';
import { cerrarSinEsperar } from '../src/navegador.js';
import { expandir, revisarPagina } from '../src/revisar.js';

const nunca = () => new Promise(() => {});
const opciones = { vistas: ['movil'], sinRed: false, buenasPracticas: false, limite: 200 };
const [pagina] = expandir(['test/ejemplos/reservas.html']);

test('si Chrome no responde, ni siquiera al cerrar, la revisión termina con un error', { timeout: 20000 }, async () => {
  const contexto = { newPage: nunca, close: nunca };
  await assert.rejects(revisarPagina({ newContext: async () => contexto }, pagina, opciones), /tardó más de 0\.2 segundos/);
  await assert.rejects(revisarPagina({ newContext: nunca }, pagina, opciones), /tardó más de/);
});

test('si Chrome no se cierra por las buenas, se termina su proceso', { timeout: 20000 }, async () => {
  let terminado = false;
  await cerrarSinEsperar({ close: nunca }, { kill: async () => (terminado = true) }, 100);
  assert.ok(terminado);
});
