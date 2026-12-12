import { useState } from 'react';
import useInstalacion from '../../hooks/useInstalacion';
import styles from './InstalarApp.module.css';

function IconoInstalar() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="6" y="2.5" width="12" height="19" rx="2.6" />
      <path d="M12 6.5v6" />
      <path d="m9.4 10.2 2.6 2.6 2.6-2.6" />
      <path d="M10.4 18.2h3.2" />
    </svg>
  );
}

/**
 * Botón de "Instalar app".
 *
 * - Chromium: abre el diálogo nativo de instalación.
 * - iOS: despliega las instrucciones manuales (Compartir → Añadir a inicio).
 * - Navegadores sin soporte o app ya instalada: no se pinta nada.
 *
 * `variante` adapta los colores: `oscuro` para el pie de la landing y `claro`
 * para el panel de administración.
 */
export default function InstalarApp({ variante = 'oscuro' }) {
  const { puedeInstalar, puedeGuiar, instalada, instalar } = useInstalacion();
  const [mostrarAyuda, setMostrarAyuda] = useState(false);

  if (instalada) return null;
  if (!puedeInstalar && !puedeGuiar) return null;

  const manejarClic = () => {
    if (puedeInstalar) {
      instalar();
      return;
    }
    setMostrarAyuda((valor) => !valor);
  };

  return (
    <div className={`${styles.envoltura} ${styles[variante]}`}>
      <button
        type="button"
        className={styles.boton}
        onClick={manejarClic}
        aria-expanded={puedeInstalar ? undefined : mostrarAyuda}
        aria-controls={puedeInstalar ? undefined : 'ayuda-instalar-app'}
      >
        <IconoInstalar />
        Instalar app
      </button>

      {!puedeInstalar && mostrarAyuda && (
        <div className={styles.ayuda} id="ayuda-instalar-app">
          <p className={styles.ayudaTitulo}>Añádela a tu pantalla de inicio</p>
          <ol className={styles.lista}>
            <li>
              <span className={styles.paso}>1</span>
              Abre el menú Compartir del navegador.
            </li>
            <li>
              <span className={styles.paso}>2</span>
              Elige “Añadir a pantalla de inicio”.
            </li>
            <li>
              <span className={styles.paso}>3</span>
              Confirma con “Añadir”.
            </li>
          </ol>
          <p className={styles.ayudaNota}>
            Tendrás la agenda y tus citas a un toque, sin escribir la dirección.
          </p>
        </div>
      )}
    </div>
  );
}
