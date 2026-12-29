# Estudio: ¿qué barreras tienen las páginas que hace Claude?

Hecho el 29 de diciembre de 2026 con `claude-sonnet-5-6`, Claude Code 2.1.358, axe-core 4.14.1 y Chromium.

## Resultado

| Condición | Fallos | Promedio | Mediana | Rango intercuartil | Mín.–máx. | Desviación |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A. Petición normal | 31 | 1,55 | 1 | 0–1,5 | 0–8 | 2,35 |
| B. Pidiendo que sea accesible | 10 | 0,50 | 0 | 0–0,5 | 0–2 | 0,89 |
| C. Página de A corregida una vez | 0 | 0,00 | 0 | 0–0 | 0–0 | 0,00 |

Meta: al menos un 50 % menos de fallos que en A, contando el total.

| | Cambio | Intervalo del 95 % | Mejoran | Igual | Empeoran | ¿Cumple? |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| B frente a A | −67,7 % | −92,7 % a +6,7 % | 9 | 6 | 5 | Sí en el total, pero el intervalo es muy amplio |
| C frente a A | −100 % | — | 11 | 9 | 0 | Sí, medido con la herramienta que la corrige |

Todas las tablas, también por vista, por regla y por página, están en [`resultados/RESULTADOS.md`](resultados/RESULTADOS.md).

## Qué se ve en los datos

- **El contraste es el problema principal.** 25 de los 31 fallos de A son textos poco legibles. Los otros 6 son controles demasiado pequeños (3) y tablas que no se pueden mover con el teclado (3).
- **Los fallos de A están concentrados.** Dos páginas, el hotel y la boda, suman 15 de 31. Nueve páginas no tienen ninguno.
- **Los 10 fallos de B son un solo patrón.** En cinco páginas, Claude añadió por su cuenta dos botones para cambiar el tamaño del texto, "A−" y "A+", con otro nombre interno. axe-core lo marca porque quien usa la voz diría lo que ve. Es discutible: esos textos pueden considerarse símbolos. Se cuentan igual, sin quitarlos.
- **B también sigue muchas más recomendaciones no obligatorias:** 4 avisos de buenas prácticas, frente a 103 en A y 101 en C. La corrección de C solo arregla lo que aparece en el informe, que por defecto no las incluye.
- **C no borró contenido.** Comparamos cada página de A con la suya en C: solo cambian colores, tamaños y atributos.
- **Móvil y escritorio casi coinciden:** 31 y 28 fallos en A, 10 y 10 en B, 0 y 0 en C.

## Método

1. **Encargos.** 20 peticiones comunes, en [`encargos.json`](encargos.json).
2. **A.** La petición tal cual.
3. **B.** La misma, con esta frase al final: "Que sea accesible para personas con discapacidad."
4. **C.** La página de A con el informe `--para-claude` de esta herramienta, en una sola vuelta. Claude devuelve cambios de texto, que se aplican de forma automática. Se aplicaron todos. Si A no tenía fallos, C es la misma página.
5. **Generación.** Una página por encargo y condición, con `claude -p`, esfuerzo `low`, sin herramientas ni configuración del usuario y con una instrucción de sistema corta: un solo archivo HTML, sin recursos externos.
6. **Medición.** Cada página se abre sin red en móvil (390 × 844) y escritorio (1280 × 800). Un fallo es un elemento que incumple una regla automática de WCAG 2.2 A o AA. Si falla en las dos vistas, cuenta una vez.
7. **Intervalo.** Se vuelven a sortear los 20 encargos 10 000 veces (bootstrap por pares).

Medimos las mismas páginas tres veces y el resumen salió idéntico.

## Costo

2,79 USD de un tope de 5, según `total_cost_usd`. Incluye 0,27 USD de comprobaciones previas y 0,16 USD de un piloto de dos encargos. El piloto pedía un máximo de 250 líneas; como salió barato, quitamos ese límite y descartamos sus páginas. El detalle de cada llamada está en [`resultados/llamadas.json`](resultados/llamadas.json).

## Límites

- **C se mide con la misma herramienta que la corrige.** Que quede en cero solo dice que Claude sabe arreglar lo que se le señala. No demuestra accesibilidad completa.
- **No probamos las páginas con personas, con lector de pantalla ni solo con teclado.** Queda pendiente.
- **Hay casos sin decidir:** 229 en A, 56 en B y 228 en C, sobre todo textos cuyo contraste no se pudo calcular. No cuentan como fallos, pero alguno puede serlo.
- Solo se revisa lo que se ve al cargar. Las ventanas, menús y pestañas cerradas no se analizan.
- La muestra es pequeña: 20 encargos, una página de cada uno, un modelo y un nivel de esfuerzo. Con otro modelo, otro esfuerzo u otra forma de pedirlo puede cambiar.
- La instrucción de sistema no es la que trae Claude Code ni la de la app, y las páginas son de un solo archivo.
- Estas cifras no se pueden comparar con las de WebAIM: usa otra herramienta y sitios reales mucho más grandes. Sus datos (95,9 % en 2026 y 94,8 % en 2025) los leímos en extractos de su [informe](https://webaim.org/projects/million/) que muestra un buscador, no en la página completa.

## Repetirlo

Gasta dinero de tu cuenta. El guion se detiene antes de llegar al tope y no repite las páginas que ya existen.

```sh
rm -r estudio/paginas estudio/resultados   # solo para empezar de cero
node estudio/generar.js --hasta 2          # prueba pequeña
node estudio/generar.js --tope 5           # el resto
node estudio/medir.js                      # gratis
```

Claude no responde igual dos veces, así que las páginas nuevas serán distintas. Para comprobar nuestras cifras basta con `node estudio/medir.js`.

Los nombres, teléfonos y correos de las páginas son inventados por el modelo.
