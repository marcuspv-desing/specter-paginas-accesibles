import { principal } from '../src/cli.js';

export async function ejecutar(...argumentos) {
  let salida = '';
  let errores = '';
  const codigo = await principal(argumentos, { write: (t) => (salida += t) }, { write: (t) => (errores += t) });
  return { codigo, salida, errores };
}

export const pagina = (cuerpo, { cabeza = '', lang = ' lang="es"' } = {}) => `<!DOCTYPE html>
<html${lang}>
<head><meta charset="utf-8"><title>Prueba</title>${cabeza}</head>
<body><main><h1>Prueba</h1>
${cuerpo}
</main></body>
</html>
`;
