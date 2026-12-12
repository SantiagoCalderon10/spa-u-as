/*
 * Service worker de Three Masters Spa.
 *
 * Estrategia deliberadamente conservadora, sin dependencias de build:
 *  - App shell (`index.html`) y página sin conexión: precacheados al instalar.
 *  - Navegaciones: red primero; si no hay conexión se sirve el shell cacheado.
 *    Así una actualización del despliegue se ve en la siguiente visita.
 *  - Estáticos (assets con hash de Vite, imágenes, iconos, fuentes): cache
 *    primero y se refrescan en segundo plano.
 *  - API (otro origen) y cualquier petición no GET: nunca se interceptan, así
 *    el panel y la agenda siempre hablan con el backend real.
 *
 * La versión se sube a mano cuando cambie la estrategia. Si solo cambia el
 * contenido del sitio, no hace falta: los assets de Vite llevan hash propio.
 */

const VERSION = 'v2';
const PREFIJO = 'three-masters';
const CACHE_APP = `${PREFIJO}-app-${VERSION}`;
const CACHE_ESTATICOS = `${PREFIJO}-estaticos-${VERSION}`;
const CACHE_FUENTES = `${PREFIJO}-fuentes-${VERSION}`;

const CACHES_ACTUALES = [CACHE_APP, CACHE_ESTATICOS, CACHE_FUENTES];

/* Shell mínimo. Se precachea uno por uno para que un archivo ausente no
   tumbe toda la instalación. */
const APP_SHELL = [
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/icons/icono.svg',
  '/icons/icono-maskable.svg',
];

const ORIGEN = self.location.origin;

const esFuente = (url) =>
  url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';

function esEstatico(url, request) {
  if (url.pathname.startsWith('/assets/')) return true;
  if (url.pathname.startsWith('/images/')) return true;
  if (url.pathname.startsWith('/icons/')) return true;
  return ['style', 'script', 'image', 'font', 'manifest'].includes(
    request.destination
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const app = await caches.open(CACHE_APP);
      await Promise.all(
        APP_SHELL.map((ruta) => app.add(ruta).catch(() => null))
      );

      // Los assets de Vite llevan hash y no se pueden listar a mano: se leen
      // del index recién cacheado para que el shell completo funcione sin red
      // desde la primera instalación (si cerraras el servidor, la app abriría
      // en blanco al faltar el JS y el CSS).
      try {
        const index = await app.match('/index.html');
        if (!index) return;

        const html = await index.text();
        const rutas = new Set();
        for (const coincidencia of html.matchAll(
          /(?:src|href)="(\/assets\/[^"]+)"/g
        )) {
          rutas.add(coincidencia[1]);
        }
        if (!rutas.size) return;

        const estaticos = await caches.open(CACHE_ESTATICOS);
        await Promise.all(
          [...rutas].map((ruta) => estaticos.add(ruta).catch(() => null))
        );
      } catch {
        // Sin assets el shell queda mínimo; la app sigue funcionando en línea.
      }
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const claves = await caches.keys();
      await Promise.all(
        claves
          .filter(
            (clave) =>
              clave.startsWith(`${PREFIJO}-`) && !CACHES_ACTUALES.includes(clave)
          )
          .map((clave) => caches.delete(clave))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  const datos = event.data;
  if (datos === 'SKIP_WAITING' || (datos && datos.type === 'SKIP_WAITING')) {
    self.skipWaiting();
  }
});

/** Devuelve la copia cacheada al instante y refresca en segundo plano. */
function responderEstatico(event, nombreCache) {
  const { request } = event;

  event.respondWith(
    (async () => {
      const cache = await caches.open(nombreCache);
      const cacheada = await cache.match(request);

      const actualizacion = fetch(request)
        .then(async (respuesta) => {
          if (respuesta && (respuesta.ok || respuesta.type === 'opaque')) {
            await cache.put(request, respuesta.clone());
          }
          return respuesta;
        })
        .catch(() => null);

      if (cacheada) {
        // Refresco en segundo plano; si falla, la copia local sigue mandando.
        actualizacion.catch(() => null);
        return cacheada;
      }

      const respuesta = await actualizacion;
      return respuesta ?? Response.error();
    })()
  );
}

/** Red primero, con el shell cacheado como red de seguridad. */
async function responderNavegacion(event) {
  const { request } = event;

  try {
    const respuesta = await fetch(request);
    if (respuesta && respuesta.ok) {
      const cache = await caches.open(CACHE_APP);
      // Cualquier ruta del SPA se sirve con el mismo index.html.
      await cache.put('/index.html', respuesta.clone());
    }
    return respuesta;
  } catch {
    const cache = await caches.open(CACHE_APP);
    const shell = await cache.match('/index.html');
    if (shell) return shell;

    const sinConexion = await cache.match('/offline.html');
    return sinConexion ?? Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Tipografías de Google: cache primero para que la app también se vea bien
  // sin conexión. Se cachean respuestas opacas (status 0), de ahí el `opaque`.
  if (esFuente(url)) {
    responderEstatico(event, CACHE_FUENTES);
    return;
  }

  // Backend en otro origen (Render): fuera del service worker.
  if (url.origin !== ORIGEN) return;
  if (url.pathname.startsWith('/api')) return;

  if (request.mode === 'navigate') {
    event.respondWith(responderNavegacion(event));
    return;
  }

  if (esEstatico(url, request)) {
    responderEstatico(event, CACHE_ESTATICOS);
  }
});
