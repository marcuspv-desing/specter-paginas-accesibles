# specter-paginas

Una página puede verse perfecta y aun así dejar fuera a quien no ve la pantalla, no distingue los colores o no usa ratón.
`specter-paginas` abre la página en Chrome, busca esas barreras y explica en español **qué pasa, a quién afecta y cómo se arregla**. También prepara la lista de correcciones para dársela a Claude.

> **In English.** `specter-paginas` opens HTML files or URLs in Chrome (mobile and desktop), runs axe-core and explains each accessibility failure in plain Spanish: what is wrong, who it affects and how to fix it. It has JSON, GitHub annotation and "give this to Claude" outputs, a GitHub Action and a Claude Code skill that checks, fixes and checks again. In our 60-page study, asking Claude for an accessible page gave 68% fewer automatically detectable failures than a normal request (95% interval: −93% to +7%), and one correction pass with this tool removed all of them, measured by the same tool. No automatic check can prove that a page is accessible. Node.js 20+ and Chrome. Independent project, not affiliated with Anthropic.

Por Specter Control. Proyecto independiente: **no está afiliado a Anthropic ni cuenta con su respaldo.**

## Por qué

En 2026, el 95,9 % del millón de portadas más visitadas tenía fallos detectables, frente al 94,8 % de 2025, según [WebAIM](https://webaim.org/projects/million/). Mucha gente crea ahora sus páginas con Claude, así que medimos qué ocurre ahí.

## Qué medimos

20 encargos comunes (menú, tienda, citas, hotel...), cada uno en tres condiciones: 60 páginas de Claude Sonnet 5.6, revisadas en móvil y escritorio.

| Condición | Fallos en total | Promedio por página | Mediana | Páginas sin fallos detectables |
| --- | ---: | ---: | ---: | ---: |
| A. Petición normal | 31 | 1,55 | 1 | 9 de 20 |
| B. La misma, añadiendo "que sea accesible para personas con discapacidad" | 10 | 0,50 | 0 | 15 de 20 |
| C. La página de A, corregida una vez con esta herramienta | 0 | 0,00 | 0 | 20 de 20 |

La meta era tener al menos un 50 % menos de fallos que con la petición normal:

- **C la cumple:** 100 % menos. Pero se mide con la misma herramienta que la corrige, así que **no demuestra que la página sirva a todas las personas**. En C quedan 228 casos que la herramienta no supo decidir.
- **B la cumple en el total (68 % menos), con mucha incertidumbre:** el intervalo del 95 % va de −93 % a +7 %, y 5 de las 20 páginas empeoraron.
- La mayoría de los fallos de A (25 de 31) son textos con poco contraste. Los 10 de B son siempre los mismos dos botones, "A−" y "A+", y son discutibles.

Método, límites y datos completos: [`estudio/`](estudio/README.md).

## Instalación

Necesitas Node.js 20 o superior y Chrome. Todavía no está en npm:

```sh
npx github:marcuspv-desing/specter-paginas-accesibles mi-pagina.html
```

O desde una copia del repositorio:

```sh
git clone https://github.com/marcuspv-desing/specter-paginas-accesibles
cd specter-paginas-accesibles
npm ci --ignore-scripts
node bin/specter-paginas.js ruta/de/tu/pagina.html
```

## Ejemplo

Es la salida real sobre [`test/ejemplos/reservas.html`](test/ejemplos/reservas.html). Una prueba automática comprueba que sigue siendo así.

```console
$ specter-paginas test/ejemplos/reservas.html
test/ejemplos/reservas.html  [móvil y escritorio]

CRÍTICO  Un botón no tiene nombre: el lector de pantalla solo dice "botón".  [button-name, WCAG 4.1.2]
  Afecta a: personas ciegas que usan lector de pantalla; personas que manejan la página con la voz.
  Arreglo:  Pon texto dentro del botón o, si solo tiene un icono, un `aria-label` que diga lo que hace.
  - línea 15: <button class="icono menu"><svg width="20" height="20"><path d="M0 5h20M0 15h20" stroke="#000"></path></svg></button> (solo en móvil)
  - línea 22: <button class="icono"><svg width="20" height="20"><path d="M0 10h20" stroke="#000"></path></svg></button>

CRÍTICO  Una imagen no tiene texto alternativo: quien no la ve no sabe qué muestra.  [image-alt, WCAG 1.1.1]
  Afecta a: personas ciegas que usan lector de pantalla.
  Arreglo:  Añade un `alt` que diga lo que aporta la imagen, o `alt=""` si solo decora.
  - línea 18: <img src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=" width="50" height="50">

CRÍTICO  Una lista desplegable no dice qué hay que elegir.  [select-name, WCAG 4.1.2]
  Afecta a: personas ciegas que usan lector de pantalla; personas que manejan la página con la voz.
  Arreglo:  Añade `<label for="id-de-la-lista">`.
  - línea 21: <select><option>2 personas</option><option>4 personas</option></select>

GRAVE  El texto se confunde con el fondo porque hay poco contraste.  [color-contrast, WCAG 1.4.3]
  Afecta a: personas con baja visión; personas que no distinguen bien los colores.
  Arreglo:  Oscurece el texto o aclara el fondo hasta 4,5:1, o 3:1 en texto grande (24 px, o 18,66 px en negrita).
  - línea 17: <p class="nota">Abrimos de martes a domingo.</p>
      El contraste es 2.32:1 (texto #aaaaaa sobre #ffffff); se necesita 4.5:1. Tamaño 12.0pt (16px), grosor normal

GRAVE  La página no dice en qué idioma está, y puede leerse con la pronunciación equivocada.  [html-has-lang, WCAG 3.1.1]
  Afecta a: personas ciegas que usan lector de pantalla.
  Arreglo:  Escribe el idioma en la primera etiqueta: `<html lang="es">`.
  - línea 2: <html>
      El elemento <html> no tiene lang

MODERADO  La página impide ampliar con los dedos.  [meta-viewport, WCAG 1.4.4]
  Afecta a: personas con baja visión.
  Arreglo:  Quita `user-scalable=no` y `maximum-scale` de la etiqueta `viewport`.
  - línea 5: <meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">
      user-scalable=no en la etiqueta <meta> impide el zum en dispositivos móviles

6 tipos de fallo en 7 elementos (3 críticos, 2 graves, 1 moderado).

Una revisión automática solo ve una parte de las barreras. Prueba también con el teclado, con un lector de pantalla y con personas con discapacidad.
```

Y con la página corregida:

```console
$ specter-paginas test/ejemplos/reservas-corregida.html
test/ejemplos/reservas-corregida.html  [móvil y escritorio]

Sin fallos detectables automáticamente.

Una revisión automática solo ve una parte de las barreras. Prueba también con el teclado, con un lector de pantalla y con personas con discapacidad.
```

## Uso

```sh
specter-paginas <archivo.html | carpeta | https://...>... [opciones]
```

| Opción | Qué hace |
| --- | --- |
| `--para-claude` | Lista de correcciones para pegarla en Claude |
| `--json` | Todos los datos |
| `--github` | Avisos sobre las líneas del PR |
| `--vista movil\|escritorio\|ambas` | Tamaño de pantalla. Por defecto, ambas |
| `--buenas-practicas` | Añade recomendaciones que no son obligatorias en WCAG |
| `--sin-red` | No carga nada de internet. Solo para archivos |
| `--chrome ruta` | Navegador que se usará. También con la variable `SPECTER_CHROME` |
| `--limite segundos` | Tiempo máximo por paso. Por defecto, 30 |

| Código de salida | Significado |
| --- | --- |
| 0 | Sin fallos detectables automáticamente |
| 1 | Hay fallos |
| 2 | Error de la herramienta, o alguna página no se pudo revisar |

La herramienta abre la página en un navegador y ejecuta su código. Con archivos que no sean de confianza, usa `--sin-red` y un contenedor.

## Skill para Claude Code

Revisa la página, corrige los fallos y vuelve a revisar:

```text
/plugin marketplace add marcuspv-desing/specter-paginas-accesibles
/plugin install specter-paginas@specter-paginas-accesibles
```

Después pide "revisa la accesibilidad de index.html" o usa `/specter-paginas:revisar-pagina index.html`.

## GitHub Action

```yaml
- uses: actions/checkout@v7
- uses: marcuspv-desing/specter-paginas-accesibles@main
  with:
    paginas: |
      index.html
      paginas
```

Acepta también `vista`, `buenas-practicas`, `sin-red` y `chrome`. Usa el Chrome y el Node.js que trae el runner. Para un uso estable, sustituye `main` por el identificador de un commit.

## Límites

- **Que no haya fallos no significa que la página sea accesible.** Una herramienta solo ve una parte de las barreras. No sabe si un texto alternativo es útil, si el orden tiene sentido o si un formulario se entiende. Recorre la página solo con el teclado, escúchala con un lector de pantalla y pruébala con personas con discapacidad.
- Revisa la página tal como carga. No abre menús, ventanas emergentes ni pestañas, no rellena formularios y no inicia sesión.
- Lo que la herramienta no puede decidir, como el texto sobre una foto o un degradado, sale como "por revisar a mano" y no cuenta como fallo.
- La línea solo aparece si el elemento está en tu archivo. Si lo crea o lo cambia un guion, no se indica.
- Busca fallos de WCAG 2.2, niveles A y AA. No es un certificado ni asesoría legal.

## Licencias

El código es [MIT](LICENSE), salvo [`src/traduccion.js`](src/traduccion.js), que es MPL-2.0. La detección es de [axe-core](https://github.com/dequelabs/axe-core) 4.14.1, de Deque Systems, con licencia MPL-2.0. Se instala como dependencia, sin modificar. Su traducción al español cubre 80 de sus 105 reglas; las explicaciones de las 105 y los mensajes que faltaban son de este proyecto. El navegador se maneja con [playwright-core](https://github.com/microsoft/playwright), con licencia Apache-2.0.

Para colaborar, lee [CONTRIBUTING.md](CONTRIBUTING.md).
