# Contribuir

1. Necesitas Node.js 20 o superior y Chrome. Instala con `npm ci --ignore-scripts`.
2. Ejecuta `npm test` antes de enviar cambios. Si Chrome está en otro sitio, define `SPECTER_CHROME`.
3. Si actualizas `axe-core`, las pruebas dirán qué reglas y mensajes nuevos faltan por explicar en `src/reglas.js` y `src/traduccion.js`.
4. Los textos van en español sencillo: qué pasa, a quién afecta y cómo se arregla. Sin tecnicismos que la persona no necesite.
5. Nunca escribas como resultado que una página "es accesible" o "cumple WCAG". Se dice "sin fallos detectables automáticamente".
6. Si cambias lo que muestra la herramienta, actualiza el ejemplo del README: una prueba compara los dos.
7. No cambies las páginas ni las cifras de `estudio/` a mano. Se regeneran con sus guiones.

Las correcciones de personas que usan lector de pantalla, teclado u otras ayudas técnicas son especialmente bienvenidas.
