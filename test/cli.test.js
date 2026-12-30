import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after, describe } from 'node:test';
import { buscarChrome } from '../src/navegador.js';
import { ejecutar, pagina } from './ayuda.js';

const carpeta = mkdtempSync(join(tmpdir(), 'paginas-'));
after(() => rmSync(carpeta, { recursive: true, force: true }));
const escribir = (nombre, html) => {
  const ruta = join(carpeta, nombre);
  writeFileSync(ruta, html);
  return ruta;
};
const datos = async (...argumentos) => {
  const r = await ejecutar(...argumentos, '--json');
  assert.notEqual(r.codigo, 2, r.errores);
  return { ...r, paginas: JSON.parse(r.salida).paginas };
};
const reglas = (p) => p.fallos.map((f) => f.regla).sort();

describe('cli', { concurrency: 4, timeout: 180000 }, () => {
  test('página con fallos: código 1, líneas y vistas', async () => {
    const { codigo, paginas: [p] } = await datos('test/ejemplos/reservas.html');
    assert.equal(codigo, 1);
    assert.deepEqual(reglas(p), ['button-name', 'color-contrast', 'html-has-lang', 'image-alt', 'meta-viewport', 'select-name']);
    const boton = p.fallos.find((f) => f.regla === 'button-name');
    assert.deepEqual(boton.elementos.map((e) => [e.linea, e.vistas]), [[15, ['movil']], [22, ['movil', 'escritorio']]]);
    assert.deepEqual(p.fallos.find((f) => f.regla === 'color-contrast').wcag, ['1.4.3']);
  });

  test('página corregida: código 0', async () => {
    const r = await ejecutar('test/ejemplos/reservas-corregida.html', '--buenas-practicas');
    assert.equal(r.codigo, 0, r.salida);
    assert.match(r.salida, /Sin fallos detectables automáticamente\./);
  });

  test('las buenas prácticas solo salen si se piden', async () => {
    const ruta = escribir('titulos.html', pagina('<h4>Salto</h4>'));
    assert.deepEqual(reglas((await datos(ruta)).paginas[0]), []);
    const [p] = (await datos(ruta, '--buenas-practicas')).paginas;
    assert.deepEqual(reglas(p), ['heading-order']);
    assert.deepEqual(p.fallos[0].wcag, []);
  });

  test('un control pequeño se detecta y se explica en español', async () => {
    const boton = '<button style="width:14px;height:14px;padding:0;border:0;font-size:9px">';
    const [p] = (await datos(escribir('pequeno.html', pagina(`${boton}A</button>${boton}B</button>`)))).paginas;
    const fallo = p.fallos.find((f) => f.regla === 'target-size');
    assert.match(fallo.elementos[0].detalle.join(' '), /Mide 14 × 14 px y debe medir al menos 24 × 24 px/);
  });

  test('un elemento creado por un guion no recibe una línea inventada', async () => {
    const [p] = (await datos(escribir('guion.html', pagina('<div id="z"></div><script>z.innerHTML = "<img src=x.png>"</script>')))).paginas;
    assert.equal(p.fallos.find((f) => f.regla === 'image-alt').elementos[0].linea, null);
  });

  test('un texto que aparece con animación no da un contraste falso', async () => {
    const cabeza = '<style>@keyframes a{from{color:#eee}to{color:#111}} p{animation:a 20s both}</style>';
    assert.deepEqual(reglas((await datos(escribir('animada.html', pagina('<p>Hola</p>', { cabeza })))).paginas[0]), []);
  });

  test('revisa dentro de los marcos', async () => {
    const [p] = (await datos(escribir('marco.html', pagina('<iframe title="Marco" srcdoc="<html lang=es><title>m</title><img src=x.png></html>"></iframe>')))).paginas;
    assert.deepEqual(reglas(p), ['image-alt']);
    assert.match(p.fallos[0].elementos[0].selector, / » /);
  });

  test('una carpeta se revisa entera, sin node_modules', async () => {
    const raiz = join(carpeta, 'sitio');
    mkdirSync(join(raiz, 'node_modules'), { recursive: true });
    mkdirSync(join(raiz, 'sub'));
    for (const n of ['a.html', 'sub/b.htm', 'node_modules/c.html', 'd.txt']) writeFileSync(join(raiz, n), pagina('<p>x</p>'));
    const { paginas } = await datos(raiz, '--vista', 'movil');
    assert.deepEqual(paginas.map((p) => p.pagina.split('/').at(-1)), ['a.html', 'b.htm']);
    assert.deepEqual(paginas[0].vistas, ['movil']);
  });

  test('direcciones web: CSP, error 404, contenido no HTML y --sin-red', async (t) => {
    let pedidas = 0;
    const servidor = createServer((peticion, respuesta) => {
      if (peticion.url === '/dato.css') pedidas++;
      if (peticion.url === '/no') return respuesta.writeHead(404, { 'content-type': 'text/html' }).end(pagina(''));
      if (peticion.url === '/json') return respuesta.writeHead(200, { 'content-type': 'application/json' }).end('{}');
      return respuesta.writeHead(200, { 'content-type': 'text/html', 'content-security-policy': "default-src 'none'" }).end(pagina('<img src="data:,">'));
    });
    await new Promise((listo) => servidor.listen(0, '127.0.0.1', listo));
    t.after(() => servidor.close());
    const base = `127.0.0.1:${servidor.address().port}`;

    const { codigo, paginas: [p] } = await datos(`http://usuario:clave@${base}/`);
    assert.equal(codigo, 1);
    assert.deepEqual(reglas(p), ['image-alt']);
    assert.equal(p.pagina, `http://${base}/`);

    const mixta = await ejecutar(`http://${base}/`, `http://${base}/no`, `http://${base}/json`);
    assert.equal(mixta.codigo, 2);
    assert.match(mixta.salida, /texto alternativo/);
    assert.match(mixta.errores, /404/);
    assert.match(mixta.errores, /no es una página HTML/);

    const local = escribir('externa.html', pagina('<p>x</p>', { cabeza: `<link rel="stylesheet" href="http://${base}/dato.css">` }));
    const [sinRed] = (await datos(local, '--sin-red')).paginas;
    assert.equal(pedidas, 0);
    assert.equal(sinRed.recursosSinCargar, 1);
    await datos(local);
    assert.ok(pedidas > 0);
    assert.equal((await ejecutar(`http://${base}/`, '--sin-red')).codigo, 2);
  });

  test('errores de uso: código 2 y mensaje claro', async () => {
    const casos = [
      [[], /Indica al menos una página/],
      [['--inventada', 'x.html'], /Opción desconocida/],
      [['no-existe.html'], /No existe: no-existe\.html/],
      [['package.json'], /No es un archivo HTML/],
      [['x.html', '--json', '--github'], /solo una/],
      [['x.html', '--vista', 'reloj'], /--vista/],
      [['x.html', '--limite', 'mucho'], /--limite/],
      [['test/ejemplos/reservas.html', '--chrome', '/no/existe'], /No hay un navegador/],
    ];
    for (const [argumentos, mensaje] of casos) {
      const r = await ejecutar(...argumentos);
      assert.equal(r.codigo, 2, argumentos.join(' '));
      assert.match(r.errores, mensaje);
      assert.equal(r.salida, '');
    }
  });

  test('una página que no termina de cargar da código 2', async () => {
    const r = await ejecutar(escribir('eterna.html', pagina('<script>setTimeout(() => { for (;;); }, 50)</script>')), '--limite', '2', '--vista', 'movil');
    assert.equal(r.codigo, 2);
    assert.match(r.errores, /No se pudo revisar/);
  });

  test('el navegador se puede elegir', () => {
    const real = buscarChrome();
    assert.equal(buscarChrome(real, {}), real);
    assert.equal(buscarChrome(undefined, { SPECTER_CHROME: real }), real);
    assert.throws(() => buscarChrome(undefined, { SPECTER_CHROME: '/no/existe' }), /No hay un navegador/);
    assert.throws(() => buscarChrome(undefined, { PATH: '' }, 'otra'), /No encuentro Chrome/);
  });

  test('ayuda y versión', async () => {
    assert.match((await ejecutar('--ayuda')).salida, /--para-claude/);
    assert.equal((await ejecutar('--version')).salida.trim(), JSON.parse(readFileSync('package.json', 'utf8')).version);
  });
});

test('el README muestra las salidas reales', async () => {
  const readme = readFileSync('README.md', 'utf8').replace(/\r/g, '');
  for (const archivo of ['reservas', 'reservas-corregida']) {
    const { salida } = await ejecutar(`test/ejemplos/${archivo}.html`);
    assert.ok(readme.includes(`$ specter-paginas test/ejemplos/${archivo}.html\n${salida.trimEnd()}\n\`\`\``), archivo);
  }
});

test('el README y el estudio citan las cifras medidas', () => {
  const { condiciones, comparacion } = JSON.parse(readFileSync('estudio/resultados/resumen.json', 'utf8'));
  const gasto = JSON.parse(readFileSync('estudio/resultados/llamadas.json', 'utf8')).reduce((s, l) => s + l.costo_usd, 0);
  const readme = readFileSync('README.md', 'utf8');
  for (const c of ['A', 'B', 'C']) {
    const e = condiciones[c].fallos;
    const fila = `| ${e.total} | ${e.media.toFixed(2).replace('.', ',')} | ${e.mediana} | ${e.sinFallos} de ${e.n} |`;
    assert.ok(readme.includes(fila), fila);
  }
  assert.ok(readme.includes(`${Math.round(-comparacion.B.cambioTotal)} % menos`));
  assert.ok(gasto < 5);
  assert.ok(readFileSync('estudio/README.md', 'utf8').includes(`${gasto.toFixed(2).replace('.', ',')} USD`));
});
