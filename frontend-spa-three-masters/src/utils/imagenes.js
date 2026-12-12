/**
 * Fondos configurables de las secciones de la landing.
 *
 * Los módulos CSS declaran una imagen de fábrica con una variable propia:
 *   .photo { --foto: url('/images/...'); background-image: var(--foto), degradado; }
 * Aquí solo se reescribe esa variable en línea:
 *   - cadena vacía (o `undefined`) → se devuelve `undefined` y el CSS conserva
 *     su imagen de fábrica. Así una instancia ya sembrada que todavía no subió
 *     fotos sigue viéndose igual que antes.
 *   - URL → se usa la foto subida por administración.
 * Si el archivo de fábrica no existiera, el CSS ya tiene un degradado de
 * respaldo debajo de la imagen, así que nunca queda un hueco roto.
 */

const CARACTERES_INSEGUROS = /["'\\\n\r]/g;

/** Quita comillas y saltos de línea para que la URL no rompa el `url()`. */
function urlSegura(valor) {
  return String(valor ?? '').replace(CARACTERES_INSEGUROS, '').trim();
}

function valorFondo(url) {
  if (url === undefined || url === null) return undefined;
  const limpia = urlSegura(url);
  return limpia ? `url("${limpia}")` : undefined;
}

/** Estilo inline para secciones que leen `--foto` (salón, cuidado, galería). */
export function estiloFoto(url) {
  const fondo = valorFondo(url);
  return fondo === undefined ? undefined : { '--foto': fondo };
}

/** Estilo inline para el hero, que lee `--hero-photo`. */
export function estiloFotoHero(url) {
  const fondo = valorFondo(url);
  return fondo === undefined ? undefined : { '--hero-photo': fondo };
}
