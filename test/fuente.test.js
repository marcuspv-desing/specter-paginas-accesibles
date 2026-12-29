import assert from 'node:assert/strict';
import test from 'node:test';
import { etiquetas, firma, lineaDe } from '../src/fuente.js';

const buscar = (html, nombre, atributos, posicion = 0, total = 1) => lineaDe(etiquetas(html), { firma: firma(nombre, atributos), posicion, total });

test('encuentra la línea aunque cambien comillas, orden y mayúsculas', () => {
  const html = "<div>\n<IMG\n  src=a.png CLASS='x y'>\n</div>";
  assert.equal(buscar(html, 'img', [['class', 'x y'], ['src', 'a.png']]), 2);
});

test('distingue elementos iguales por su posición', () => {
  const html = '<p>\n<b>1</b>\n<b>2</b>';
  assert.equal(buscar(html, 'b', [], 1, 2), 3);
});

test('no inventa la línea si el número de iguales no coincide', () => {
  assert.equal(buscar('<b>1</b>', 'b', [], 0, 2), null);
  assert.equal(buscar('<b>1</b>', 'i', [], 0, 1), null);
});

test('salta comentarios, guiones y estilos', () => {
  const html = '<!-- <a href="x"> -->\n<script>"<a href=x>"</script>\n<style>/*<a href=x>*/</style>\n<a href="x">';
  assert.equal(buscar(html, 'a', [['href', 'x']]), 4);
});

test('decodifica entidades y tolera HTML roto', () => {
  assert.equal(buscar('\n<a title="a &amp; b &#233;">', 'a', [['title', 'a & b é']]), 2);
  for (const roto of ['<', '<a', '<a b="', '<!--', '<script>', 'a < b', '<a ="x">', '<a b=']) assert.ok(Array.isArray(etiquetas(roto)), roto);
});
