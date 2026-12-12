import { useCallback, useEffect, useState } from 'react';

/**
 * Estado de instalación de la PWA.
 *
 * Chromium avisa con `beforeinstallprompt` cuando la app cumple los requisitos
 * (manifest, HTTPS y service worker). Ese evento se guarda para lanzar el
 * diálogo nativo cuando la persona pulse el botón.
 *
 * Safari en iOS nunca emite ese evento: allí solo se puede explicar el camino
 * manual (Compartir → Añadir a pantalla de inicio), de ahí `puedeGuiar`.
 */

const CONSULTA_APP = '(display-mode: standalone)';

// El evento se guarda también fuera del componente: si la persona entra por el
// login (donde no hay botón) y el navegador ya ofreció la instalación, el botón
// sigue disponible al llegar al panel o al sitio público.
let eventoPendiente = null;

function enModoAplicacion() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.(CONSULTA_APP)?.matches) return true;
  // iOS marca la app instalada con esta bandera no estándar.
  return window.navigator.standalone === true;
}

function detectarIos() {
  if (typeof navigator === 'undefined') return false;

  const agente = navigator.userAgent || '';
  // iPadOS 13+ se presenta como macOS; se reconoce por la pantalla táctil.
  return (
    /iphone|ipad|ipod/i.test(agente) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export default function useInstalacion() {
  const [evento, setEvento] = useState(() => eventoPendiente);
  const [instalada, setInstalada] = useState(enModoAplicacion);
  const [cancelada, setCancelada] = useState(false);
  const [esIos] = useState(detectarIos);

  useEffect(() => {
    const alPoderInstalar = (eventoNativo) => {
      // Sin preventDefault el navegador muestra su propio aviso flotante.
      eventoNativo.preventDefault();
      eventoPendiente = eventoNativo;
      setEvento(eventoNativo);
      setCancelada(false);
    };

    const alInstalar = () => {
      eventoPendiente = null;
      setInstalada(true);
      setEvento(null);
      setCancelada(false);
    };

    const consulta = window.matchMedia?.(CONSULTA_APP);
    const alCambiarModo = (eventoNativo) => {
      if (eventoNativo.matches) setInstalada(true);
    };

    window.addEventListener('beforeinstallprompt', alPoderInstalar);
    window.addEventListener('appinstalled', alInstalar);
    consulta?.addEventListener?.('change', alCambiarModo);

    return () => {
      window.removeEventListener('beforeinstallprompt', alPoderInstalar);
      window.removeEventListener('appinstalled', alInstalar);
      consulta?.removeEventListener?.('change', alCambiarModo);
    };
  }, []);

  /** Abre el diálogo nativo. Devuelve si la instalación fue aceptada. */
  const instalar = useCallback(async () => {
    if (!evento) return false;

    try {
      await evento.prompt();
      const eleccion = await evento.userChoice;
      const aceptada = eleccion?.outcome === 'accepted';
      // El evento solo se puede usar una vez: si se cancela, se explica la
      // instalación manual en lugar de dejar el botón muerto.
      eventoPendiente = null;
      setEvento(null);
      if (!aceptada) setCancelada(true);
      return aceptada;
    } catch {
      eventoPendiente = null;
      setEvento(null);
      setCancelada(true);
      return false;
    }
  }, [evento]);

  return {
    puedeInstalar: Boolean(evento),
    // iOS no expone beforeinstallprompt: se ofrecen instrucciones.
    puedeGuiar: esIos,
    // El diálogo se abrió y no se completó: se muestra la guía manual.
    cancelada,
    esIos,
    instalada,
    instalar,
  };
}
