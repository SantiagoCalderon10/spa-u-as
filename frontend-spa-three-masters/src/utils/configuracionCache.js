const CLAVE_CONFIGURACION = 'tm_negocio_configuracion';

function almacen() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Lee la última configuración pública del negocio guardada en este navegador.
 * Se usa solo para hidratar la UI antes de consultar la API y evitar el
 * parpadeo de marca/colores de fábrica en visitas repetidas.
 */
export function leerConfiguracionCache() {
  const bruto = almacen()?.getItem(CLAVE_CONFIGURACION);
  if (!bruto) return null;

  try {
    const datos = JSON.parse(bruto);
    return datos && typeof datos === 'object' && !Array.isArray(datos) ? datos : null;
  } catch {
    return null;
  }
}

/** Guarda la configuración pública para la siguiente carga. */
export function guardarConfiguracionCache(configuracion) {
  const store = almacen();
  if (!store || !configuracion || typeof configuracion !== 'object') return;

  try {
    store.setItem(CLAVE_CONFIGURACION, JSON.stringify(configuracion));
  } catch {
    // Sin espacio o almacenamiento bloqueado: la app sigue funcionando con la API.
  }
}

/** Útil si alguna vez se necesita invalidar el caché local. */
export function borrarConfiguracionCache() {
  almacen()?.removeItem(CLAVE_CONFIGURACION);
}
