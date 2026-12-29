import assert from 'node:assert/strict';
import test from 'node:test';
import { github, json, limpio, paraClaude, texto } from '../src/informe.js';

const elemento = { selector: 'p', linea: 3, html: '<p>\u001b[31m`hola`\n::error::x</p>', detalle: ['100%'], vistas: ['movil'] };
const fallo = { regla: 'color-contrast', gravedad: 'grave', que: 'Que: 50%.', afecta: ['alguien'], arreglo: 'Arréglalo.', wcag: ['1.4.3'], elementos: [elemento] };
const pagina = { pagina: 'a,b:c.html', vistas: ['movil', 'escritorio'], fallos: [fallo], totalReglas: 1, totalElementos: 1, porRevisarAMano: [], recursosSinCargar: 0 };
const vacia = { ...pagina, fallos: [], totalReglas: 0, totalElementos: 0 };

test('limpia códigos de terminal y recorta', () => {
  assert.equal(limpio('a\u001b[0m\n b'), 'a[0m b');
  assert.equal(limpio('abcdef', 4), 'abc…');
});

test('--github escapa los caracteres especiales', () => {
  const [primera] = github([pagina]).split('\n');
  assert.match(primera, /^::error file=a%2Cb%3Ac\.html,line=3,title=/);
  assert.match(primera, /50%25/);
});

test('--para-claude no deja que un fragmento rompa el formato', () => {
  const linea = paraClaude([pagina]).split('\n').find((l) => l.startsWith('- '));
  assert.equal(linea.match(/`/g).length, 2);
  assert.match(linea, /solo en móvil/);
});

test('ninguna salida afirma que la página sea accesible o cumpla WCAG', () => {
  for (const salida of [texto([vacia]), github([vacia]), paraClaude([vacia]), json([vacia], {})]) {
    assert.doesNotMatch(salida, /(es|está|página) accesible|cumple/i);
  }
  assert.match(texto([vacia]), /Sin fallos detectables automáticamente/);
  assert.match(texto([vacia]), /teclado.*lector de pantalla.*personas/);
});
