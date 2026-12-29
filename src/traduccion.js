// SPDX-License-Identifier: MPL-2.0
// Este archivo traduce mensajes de axe-core, así que conserva su licencia: https://mozilla.org/MPL/2.0/
import { createRequire } from 'node:module';

const pedir = createRequire(import.meta.url);

// axe-core/locales/es.json (MPL-2.0) no cubre todos los mensajes de fallo de axe-core 4.14.1.
// Aquí están los que faltan, traducidos para este proyecto. Los demás se usan tal cual.
const espacio = (nombre) => ({
  default: `El atributo style fija ${nombre} con !important en \${data.value}em; quita !important o usa al menos \${data.minValue}em`,
  omitted: `El atributo style fija ${nombre} con !important en \${data.value}em; quita !important o usa al menos \${data.minValue}em. Hay más textos afectados que los indicados`,
});
const vacio = (nombre) => ({ noAttr: `No tiene ${nombre}`, emptyAttr: `Tiene ${nombre}, pero vacío` });
const contraste = '${data.contrastRatio}:1; se necesita ${data.expectedContrastRatio}. Tamaño ${data.fontSize}, grosor ${data.fontWeight}';
const contrastes = {
  default: `El contraste es \${data.contrastRatio}:1 (texto \${data.fgColor} sobre \${data.bgColor}); se necesita \${data.expectedContrastRatio}. Tamaño \${data.fontSize}, grosor \${data.fontWeight}`,
  fgOnShadowColor: `Contraste entre el texto \${data.fgColor} y su sombra \${data.shadowColor}: ${contraste}`,
  shadowOnBgColor: `Contraste entre la sombra \${data.shadowColor} y el fondo \${data.bgColor}: ${contraste}`,
};

export const COMPLEMENTO = {
  abstractrole: { singular: 'Este rol abstracto no se puede usar directamente: ${data.values}', plural: 'Estos roles abstractos no se pueden usar directamente: ${data.values}' },
  'aria-allowed-attr': {
    singular: 'Atributo ARIA no permitido: ${data.values}', plural: 'Atributos ARIA no permitidos: ${data.values}',
    noRoleSingular: 'Atributo ARIA no permitido sin rol: ${data.values}', noRolePlural: 'Atributos ARIA no permitidos sin rol: ${data.values}',
    caseSensitive: 'El valor de estos atributos ARIA debe ir en minúsculas: ${data.values}',
  },
  'aria-allowed-attr-elm': { singular: 'Atributo ARIA no permitido en ${data.nodeName}: ${data.values}', plural: 'Atributos ARIA no permitidos en ${data.nodeName}: ${data.values}' },
  'aria-busy': 'Usa aria-busy="true" mientras muestra un indicador de carga',
  'aria-conditional-attr': {
    checkbox: 'Quita aria-checked, o ponlo en "${data.checkState}" para que coincida con la casilla',
    radio: 'Quita aria-checked, o ponlo en "${data.checkState}" para que coincida con el botón de opción',
    rowSingular: 'Este atributo vale en filas de treegrid, pero no de ${data.ownerRole}: ${data.invalidAttrs}',
    rowPlural: 'Estos atributos valen en filas de treegrid, pero no de ${data.ownerRole}: ${data.invalidAttrs}',
  },
  'aria-errormessage': {
    singular: 'El mensaje de error `${data.values}` debe anunciarse, por ejemplo con aria-live, role="alert" o aria-describedby',
    plural: 'Los mensajes de error `${data.values}` deben anunciarse, por ejemplo con aria-live, role="alert" o aria-describedby',
    unsupported: 'aria-errormessage no admite varios id; usa uno solo',
    hidden: 'aria-errormessage apunta a un mensaje oculto: `${data.values}`',
  },
  'aria-prohibited-attr': {
    hasRolePlural: '${data.prohibited} no se pueden usar con el rol "${data.role}"', hasRoleSingular: '${data.prohibited} no se puede usar con el rol "${data.role}"',
    noRolePlural: '${data.prohibited} no se pueden usar en ${data.nodeName} sin un role válido', noRoleSingular: '${data.prohibited} no se puede usar en ${data.nodeName} sin un role válido',
  },
  'aria-required-children': {
    singular: 'Falta un hijo con el rol: ${data.values}', plural: 'Faltan hijos con los roles: ${data.values}',
    unallowed: 'Contiene elementos no permitidos: ${data.values}',
    unallowedPresentational: 'Contiene elementos no permitidos: ${data.values}',
    'aria-busy-fail': 'Contiene hijos no permitidos y aria-busy="true"',
  },
  'aria-roledescription': 'Necesita un rol que admita aria-roledescription',
  'braille-label-equivalent': 'Tiene aria-braillelabel, pero no un nombre normal',
  'braille-roledescription-equivalent': { noRoleDescription: 'Tiene aria-brailleroledescription, pero no aria-roledescription', emptyRoleDescription: 'Tiene aria-brailleroledescription, pero aria-roledescription está vacío' },
  'color-contrast': contrastes,
  'color-contrast-enhanced': contrastes,
  deprecatedrole: 'Rol retirado: ${data}',
  fallbackrole: 'Usa un solo valor en role: los navegadores antiguos no admiten varios',
  'frame-focusable-content': 'Contiene elementos que reciben el foco',
  'has-global-aria-attribute': 'No tiene ningún atributo ARIA global',
  'has-lang': { noXHTML: 'xml:lang no vale en páginas HTML; usa lang', noLang: 'El elemento <html> no tiene lang' },
  'important-letter-spacing': espacio('letter-spacing'),
  'important-line-height': espacio('line-height'),
  'important-word-spacing': espacio('word-spacing'),
  invalidrole: { singular: 'El rol no existe: ${data.values}', plural: 'Los roles no existen: ${data.values}' },
  'is-element-focusable': 'No recibe el foco',
  'link-in-text-block': {
    fgContrast: 'El enlace y el texto de alrededor tienen un contraste de ${data.contrastRatio}:1; se necesita ${data.requiredContrastRatio}:1 (enlace ${data.nodeColor}, texto ${data.parentColor})',
    bgContrast: 'El fondo del enlace tiene un contraste de ${data.contrastRatio}:1 con el de alrededor; se necesita ${data.requiredContrastRatio}:1 (enlace ${data.nodeBackgroundColor}, alrededor ${data.parentBackgroundColor})',
  },
  'link-in-text-block-style': 'El enlace no tiene subrayado ni otro estilo que lo distinga del texto',
  listitem: { default: 'No está dentro de <ul> ni <ol>', roleNotValid: 'Su lista tiene un role que no es "list"' },
  'meta-refresh-no-exceptions': 'La etiqueta <meta> recarga la página pasado un tiempo',
  'no-autoplay-audio': 'Suena más tiempo del permitido y no tiene controles',
  'no-focusable-content': {
    default: 'Contiene otros elementos que reciben el foco',
    notHidden: 'Un tabindex negativo dentro de un control no impide que el lector de pantalla llegue a ese elemento, ni siquiera con aria-hidden="true"',
  },
  'non-empty-alt': vacio('alt'),
  'non-empty-placeholder': vacio('placeholder'),
  'non-empty-title': vacio('title'),
  'non-empty-value': vacio('value'),
  'presentational-role': {
    default: 'No está marcado como decorativo con role="none"',
    globalAria: 'No cuenta como decorativo porque tiene un atributo ARIA global', focusable: 'No cuenta como decorativo porque recibe el foco',
    both: 'No cuenta como decorativo porque tiene un atributo ARIA global y recibe el foco',
    iframe: 'Usar title en ${data.nodeName} con un rol decorativo da resultados distintos según el lector de pantalla',
  },
  'svg-non-empty-title': { noTitle: 'No contiene un <title>', emptyTitle: 'Su <title> está vacío' },
  'target-offset': 'Está muy cerca de otro control: el espacio libre es de ${data.closestOffset} px y hacen falta ${data.minOffset} px',
  'target-size': {
    default: 'Mide ${data.width} × ${data.height} px y debe medir al menos ${data.minSize} × ${data.minSize} px',
    partiallyObscured: 'Está tapado en parte: quedan libres ${data.width} × ${data.height} px y hacen falta ${data.minSize} × ${data.minSize} px',
  },
  // La traducción oficial pide un dato que axe-core no entrega.
  unsupportedrole: 'Muchos lectores de pantalla no admiten este rol: ${data}',
  'td-headers-attr': {
    'cell-header-not-in-table': 'headers apunta a una celda que no está en esta tabla',
    'cell-header-not-th': 'headers apunta a una celda que no es <th>',
    'header-refs-self': 'headers apunta a la propia celda',
  },
};

export function idioma() {
  const es = structuredClone(pedir('axe-core/locales/es.json'));
  for (const [id, fail] of Object.entries(COMPLEMENTO)) es.checks[id] = { ...es.checks[id], fail };
  return es;
}
