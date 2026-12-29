// Localiza en el archivo original la línea de un elemento que el navegador ya ha procesado.

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

function decodificar(texto) {
  return texto.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (todo, hex, dec, nombre) => {
    const codigo = hex ? parseInt(hex, 16) : dec ? Number(dec) : null;
    if (codigo !== null) return codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : todo;
    return ENTIDADES[nombre] ?? todo;
  });
}

export function firma(nombre, atributos) {
  return JSON.stringify([nombre.toLowerCase(), ...atributos.map(([n, v]) => [n.toLowerCase(), v]).sort((a, b) => (a[0] < b[0] ? -1 : 1))]);
}

// Lista de etiquetas de apertura, en orden, con su línea. Salta comentarios, guiones y estilos.
export function etiquetas(html) {
  const lista = [];
  let i = 0;
  let linea = 1;
  let contado = 0;
  const lineaDe = (pos) => {
    for (; contado < pos; contado++) if (html[contado] === '\n') linea++;
    return linea;
  };
  while ((i = html.indexOf('<', i)) !== -1) {
    if (html.startsWith('<!--', i)) {
      const fin = html.indexOf('-->', i + 4);
      if (fin === -1) break;
      i = fin + 3;
      continue;
    }
    const inicio = i;
    const nombre = /^[a-zA-Z][^\s/>]*/.exec(html.slice(i + 1, i + 80))?.[0];
    if (!nombre) {
      i++;
      continue;
    }
    i += 1 + nombre.length;
    const atributos = new Map();
    while (i < html.length && html[i] !== '>') {
      if (/[\s/]/.test(html[i])) {
        i++;
        continue;
      }
      let clave = html[i++];
      while (i < html.length && !/[\s/>=]/.test(html[i])) clave += html[i++];
      let j = i;
      while (j < html.length && /\s/.test(html[j])) j++;
      let valor = '';
      if (html[j] === '=') {
        i = j + 1;
        while (i < html.length && /\s/.test(html[i])) i++;
        const comilla = html[i];
        if (comilla === '"' || comilla === "'") {
          const fin = html.indexOf(comilla, i + 1);
          if (fin === -1) return lista;
          valor = html.slice(i + 1, fin);
          i = fin + 1;
        } else {
          while (i < html.length && !/[\s>]/.test(html[i])) valor += html[i++];
        }
      }
      clave = clave.toLowerCase();
      if (!atributos.has(clave)) atributos.set(clave, decodificar(valor.replace(/\r\n?/g, '\n')));
    }
    i++;
    lista.push({ firma: firma(nombre, [...atributos]), linea: lineaDe(inicio) });
    const crudo = nombre.toLowerCase();
    if (['script', 'style', 'textarea', 'title', 'template'].includes(crudo)) {
      const cierre = new RegExp(`</${crudo}[\\s/>]`, 'gi');
      cierre.lastIndex = i;
      const fin = cierre.exec(html);
      if (!fin) break;
      i = fin.index + 1;
    }
  }
  return lista;
}

// `posicion` dice qué lugar ocupa el elemento entre los `total` iguales de la página.
// Si el archivo no tiene los mismos, el elemento lo creó o cambió un guion: no se inventa la línea.
export function lineaDe(lista, { firma: buscada, posicion, total }) {
  const iguales = lista.filter((etiqueta) => etiqueta.firma === buscada);
  return iguales.length === total ? iguales[posicion]?.linea ?? null : null;
}
