import assert from 'node:assert/strict';
import test from 'node:test';
import { estadisticas, intervalo } from '../estudio/medir.js';

test('estadísticas del estudio', () => {
  const e = estadisticas([4, 0, 2, 10]);
  assert.deepEqual([e.total, e.media, e.mediana, e.q1, e.q3, e.min, e.max, e.sinFallos], [16, 4, 3, 1.5, 5.5, 0, 10, 1]);
  assert.ok(Math.abs(e.desviacion - 4.3205) < 1e-4);
});

test('el intervalo es repetible y contiene el cambio observado', () => {
  const pares = [[4, 1], [2, 2], [0, 1], [6, 0]];
  const [bajo, alto] = intervalo(pares, 2000);
  assert.deepEqual(intervalo(pares, 2000), [bajo, alto]);
  assert.ok(bajo < -66 && alto > -66);
  assert.equal(intervalo([[0, 0]], 10), null);
});
