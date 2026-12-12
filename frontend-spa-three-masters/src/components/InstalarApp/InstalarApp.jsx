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

const PASOS_IOS = [
  'Abre el menú Compartir del navegador.',
  'Elige “Añadir a pantalla de inicio”.',
  'Confirma con “Añadir”.',
];

const PASOS_ESCRITORIO = [
  'Abre el menú de opciones del navegador (⋮).',
  'Elige “Instalar aplicación” o “Añadir a pantalla de inicio”.',
  'Confirma con “Instalar”.',
];

/**
 * Botón de "Instalar app".
 *
 * - Chromium: abre el diálogo nativo de instalación.
 * - iOS: despliega las instrucciones manuales (Compartir → Añadir a inicio).
 * - Si el diálogo se cancela o falla, muestra la guía manual en lugar de
 *   desaparecer: el evento `beforeinstallprompt` solo se puede usar una vez.
 * - Navegadores sin soporte o app ya instalada: no se pinta nada.
 *
 * `variante` adapta los colores: `oscuro` para el pie de la landing y `claro`
 * para el panel de administración.
 */
export default function InstalarApp({ variante = 'oscuro' }) {
  const { puedeInstalar, puedeGuiar, cancelada, esIos, instalada, instalar } =
    useInstalacion();
  // `null` significa "automático": la guía se abre sola si la instalación
  // nativa se canceló; un clic explícito la abre o la cierra.
  const [ayudaManual, setAyudaManual] = useState(null);
  const mostrarAyuda = ayudaManual ?? cancelada;

  if (instalada) return null;
  if (!puedeInstalar && !puedeGuiar && !cancelada) return null;

  const manejarClic = () => {
    if (puedeInstalar) {
      instalar();
      return;
    }
    setAyudaManual(!mostrarAyuda);
  };

  const etiqueta = puedeInstalar ? 'Instalar app' : '¿Cómo instalar?';
  const pasos = esIos ? PASOS_IOS : PASOS_ESCRITORIO;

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
        {etiqueta}
      </button>

      {!puedeInstalar && mostrarAyuda && (
        <div className={styles.ayuda} id="ayuda-instalar-app">
          <p className={styles.ayudaTitulo}>
            {esIos ? 'Añádela a tu pantalla de inicio' : 'Instálala desde el navegador'}
          </p>
          <ol className={styles.lista}>
            {pasos.map((paso, indice) => (
              <li key={paso}>
                <span className={styles.paso}>{indice + 1}</span>
                {paso}
              </li>
            ))}
          </ol>
          <p className={styles.ayudaNota}>
            {cancelada
              ? 'La instalación se canceló. Vuelve a intentarlo desde el menú del navegador o recarga la página para que reaparezca el botón.'
              : 'Tendrás la agenda y tus citas a un toque, sin escribir la dirección.'}
          </p>
        </div>
      )}
    </div>
  );
}
