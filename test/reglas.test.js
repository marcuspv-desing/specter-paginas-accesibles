import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { PERSONAS, REGLAS } from '../src/reglas.js';
import { idioma } from '../src/traduccion.js';

const pedir = createRequire(import.meta.url);

test('cada regla de axe-core tiene explicación, personas y arreglo', () => {
  const ids = pedir('axe-core').getRules().map((regla) => regla.ruleId).sort();
  assert.deepEqual(Object.keys(REGLAS).sort(), ids);
  for (const [id, regla] of Object.entries(REGLAS)) {
    assert.ok(regla.que.endsWith('.') && regla.arreglo.endsWith('.'), id);
    assert.ok(regla.personas.length && regla.personas.every((p) => PERSONAS[p]), id);
  }
});

test('todos los mensajes de fallo de axe-core están en español', () => {
  const original = pedir('axe-core/locales/_template.json').checks;
  const { checks } = idioma();
  const faltan = [];
  for (const [id, { fail }] of Object.entries(original)) {
    if (!fail) continue;
    const propio = checks[id]?.fail;
    if (!propio) faltan.push(id);
    else if (typeof fail === 'object' && typeof propio === 'object') faltan.push(...Object.keys(fail).filter((k) => !propio[k]).map((k) => `${id}.${k}`));
  }
  assert.deepEqual(faltan, []);
});

test('las traducciones solo usan datos que axe-core entrega', () => {
  const original = pedir('axe-core/locales/_template.json').checks;
  const datos = (x) => new Set(JSON.stringify(x).match(/\$\{data[^}]*\}/g) ?? []);
  for (const [id, { fail }] of Object.entries(idioma().checks)) {
    if (!fail || !original[id]?.fail) continue;
    const validos = datos(original[id].fail);
    for (const d of datos(fail)) assert.ok(validos.has(d), `${id}: ${d}`);
  }
});
