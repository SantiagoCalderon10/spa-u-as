import { useEffect, useState } from 'react';
import { activarVersionNueva, soportaServiceWorker } from '../../utils/pwa';
import styles from './AvisoActualizacion.module.css';

/**
 * Aviso de "nueva versión disponible".
 *
 * El service worker no se auto-activa mientras haya pestañas abiertas (para no
 * mezclar assets viejos y nuevos). Cuando detecta una versión en espera, este
 * componente ofrece actualizarla: activa la nueva, toma el control y recarga.
 *
 * En desarrollo no se pinta: el service worker solo existe en producción.
 */
export default function AvisoActualizacion() {
  const [registro, setRegistro] = useState(null);
  const [actualizando, setActualizando] = useState(false);

  useEffect(() => {
    if (!import.meta.env.PROD || !soportaServiceWorker()) return undefined;

    let vigente = true;
    let registroActual = null;
    let trabajador = null;
    let alEncontrar = null;
    let alCambiarEstado = null;

    const revisar = (nuevo) => {
      // La primera instalación también llega a `installed`, pero ahí no hay
      // controlador previo: solo es una actualización si ya había uno.
      if (nuevo.state === 'installed' && navigator.serviceWorker.controller) {
        if (vigente) setRegistro(registroActual);
      }
    };

    alEncontrar = () => {
      const nuevo = registroActual?.installing;
      if (!nuevo) return;

      // Si ya había otro trabajador observado, dejamos de escucharlo.
      if (trabajador && alCambiarEstado) {
        trabajador.removeEventListener('statechange', alCambiarEstado);
      }

      trabajador = nuevo;
      alCambiarEstado = () => revisar(nuevo);
      nuevo.addEventListener('statechange', alCambiarEstado);
      // Por si `updatefound` llega cuando ya terminó de instalarse.
      revisar(nuevo);
    };

    navigator.serviceWorker.ready
      .then((registroListo) => {
        if (!vigente) return;

        registroActual = registroListo;
        if (registroListo.waiting && navigator.serviceWorker.controller) {
          setRegistro(registroListo);
        }

        registroListo.addEventListener('updatefound', alEncontrar);

        // Busca una versión nueva sin esperar a la siguiente navegación.
        registroListo.update().catch(() => null);
      })
      .catch(() => null);

    return () => {
      vigente = false;
      if (registroActual && alEncontrar) {
        registroActual.removeEventListener('updatefound', alEncontrar);
      }
      if (trabajador && alCambiarEstado) {
        trabajador.removeEventListener('statechange', alCambiarEstado);
      }
    };
  }, []);

  if (!registro) return null;

  const actualizar = async () => {
    setActualizando(true);
    await activarVersionNueva(registro);
    window.location.reload();
  };

  return (
    <div className={styles.aviso} role="status">
      <div className={styles.texto}>
        <p className={styles.titulo}>Hay una versión nueva</p>
        <p className={styles.detalle}>
          Actualiza para ver los últimos cambios.
        </p>
      </div>
      <button
        type="button"
        className={styles.boton}
        onClick={actualizar}
        disabled={actualizando}
      >
        {actualizando ? 'Actualizando…' : 'Actualizar'}
      </button>
    </div>
  );
}
