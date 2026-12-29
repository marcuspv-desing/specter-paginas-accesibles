# Resultados

Generado con `node estudio/medir.js`. axe-core 4.14.1. 20 encargos × 3 condiciones = 60 páginas.

Un "fallo" es un elemento de la página que incumple una regla automática de WCAG 2.2 A o AA. El mismo elemento en móvil y escritorio cuenta una vez.

## Fallos por página

| Condición | Total | Promedio | Mediana | Rango intercuartil | Mín.–máx. | Desviación | Páginas sin fallos detectables |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A. Petición normal | 31 | 1,55 | 1,0 | 0,0–1,5 | 0–8 | 2,35 | 9 de 20 |
| B. Pidiendo que sea accesible | 10 | 0,50 | 0,0 | 0,0–0,5 | 0–2 | 0,89 | 15 de 20 |
| C. Página de A corregida una vez | 0 | 0,00 | 0,0 | 0,0–0,0 | 0–0 | 0,00 | 20 de 20 |

## Móvil y escritorio

| Condición | Vista | Total | Promedio | Mediana | Rango intercuartil |
| --- | --- | ---: | ---: | ---: | ---: |
| A | móvil | 31 | 1,55 | 1,0 | 0,0–1,5 |
| A | escritorio | 28 | 1,40 | 0,0 | 0,0–1,3 |
| B | móvil | 10 | 0,50 | 0,0 | 0,0–0,5 |
| B | escritorio | 10 | 0,50 | 0,0 | 0,0–0,5 |
| C | móvil | 0 | 0,00 | 0,0 | 0,0–0,0 |
| C | escritorio | 0 | 0,00 | 0,0 | 0,0–0,0 |

## Frente a la meta: 50 % menos fallos que A

| Comparación | Cambio en el total | Intervalo del 95 % | Cambio en la mediana | Mejoran | Igual | Empeoran | ¿Cumple la meta? |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| B frente a A | −67,7 % | −92,7 % a +6,7 % | −100,0 % | 9 | 6 | 5 | Sí |
| C frente a A | −100,0 % | −100,0 % a −100,0 % | −100,0 % | 11 | 9 | 0 | Sí |

## Fallos por regla

| Regla | A | B | C |
| --- | ---: | ---: | ---: |
| `color-contrast` | 25 | 0 | 0 |
| `label-content-name-mismatch` | 0 | 10 | 0 |
| `scrollable-region-focusable` | 3 | 0 | 0 |
| `target-size` | 3 | 0 | 0 |

## Otras medidas (total)

| Condición | Buenas prácticas sin seguir | Casos por revisar a mano |
| --- | ---: | ---: |
| A | 103 | 229 |
| B | 4 | 56 |
| C | 101 | 228 |

## Página por página (fallos)

| Encargo | A | B | C |
| --- | ---: | ---: | ---: |
| 01-menu | 0 | 0 | 0 |
| 02-contacto | 4 | 0 | 0 |
| 03-tienda | 0 | 0 | 0 |
| 04-citas | 0 | 0 | 0 |
| 05-dentista | 3 | 0 | 0 |
| 06-portafolio | 0 | 2 | 0 |
| 07-registro | 1 | 0 | 0 |
| 08-panel | 1 | 2 | 0 |
| 09-evento | 3 | 0 | 0 |
| 10-hotel | 7 | 0 | 0 |
| 11-inmobiliaria | 1 | 0 | 0 |
| 12-blog | 0 | 2 | 0 |
| 13-pago | 0 | 0 | 0 |
| 14-precios | 0 | 0 | 0 |
| 15-gimnasio | 1 | 2 | 0 |
| 16-encuesta | 1 | 0 | 0 |
| 17-escuela | 0 | 0 | 0 |
| 18-veterinaria | 0 | 2 | 0 |
| 19-tareas | 1 | 0 | 0 |
| 20-boda | 8 | 0 | 0 |
