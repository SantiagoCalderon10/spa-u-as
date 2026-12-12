/**
 * Registro del service worker (PWA).
 *
 * Solo en la build de producción: en `vite dev` el service worker estorba al
 * HMR y puede servir un `index.html` viejo desde la caché.
 *
 * Todo lo que hace la app offline lo decide `public/sw.js`; este módulo solo
 * lo registra y deja la puerta abierta para activar una versión nueva sin
 * cerrar la pestaña.
 */

export const RUTA_SERVICE_WORKER = '/sw.js';

export function soportaServiceWorker() {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
}

/**
 * Registra el service worker de la aplicación.
 * Devuelve el registro (o `null` si el navegador no lo soporta o falló).
 */
export async function registrarPwa() {
  if (!soportaServiceWorker()) return null;
  if (!import.meta.env.PROD) return null;

  try {
    return await navigator.serviceWorker.register(RUTA_SERVICE_WORKER, {
      scope: '/',
    });
  } catch {
    // Sin service worker la app sigue funcionando; solo pierde el modo
    // offline y la instalación. No vale la pena romper el arranque.
    return null;
  }
}

/**
 * Le pide al service worker en espera que tome el control del sitio.
 * Se usa desde el aviso de "nueva versión disponible".
 */
export function activarVersionNueva(registro) {
  const enEspera = registro?.waiting;
  if (!enEspera) return Promise.resolve();

  return new Promise((resolver) => {
    let temporizador = null;

    const terminar = () => {
      navigator.serviceWorker.removeEventListener('controllerchange', terminar);
      if (temporizador) clearTimeout(temporizador);
      resolver();
    };

    navigator.serviceWorker.addEventListener('controllerchange', terminar);
    enEspera.postMessage({ type: 'SKIP_WAITING' });

    // Si el navegador no emite `controllerchange` (por ejemplo, porque el
    // worker en espera desapareció), no dejamos el aviso en "Actualizando…".
    temporizador = setTimeout(terminar, 3000);
  });
}
