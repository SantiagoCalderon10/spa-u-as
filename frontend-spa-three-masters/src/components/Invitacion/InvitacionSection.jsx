import { useConfiguracion } from '../../context/ConfiguracionContext';
import styles from './InvitacionSection.module.css';

function IconoMensaje() {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13.8 9.4a1.6 1.6 0 0 1-1.6 1.6H5.2L2.6 13.6V4.2a1.6 1.6 0 0 1 1.6-1.6h8a1.6 1.6 0 0 1 1.6 1.6z" />
    </svg>
  );
}

export default function InvitacionSection() {
  const { contenido } = useConfiguracion();
  const { invitacion } = contenido;

  return (
    <section id="invitacion" className={styles.section} aria-labelledby="invitacion-title">
      <div className={styles.container}>
        <div className={styles.message}>
          <p className={styles.eyebrow}>{invitacion.etiqueta}</p>
          <p id="invitacion-title" className={styles.text}>{invitacion.mensaje}</p>
        </div>

        {invitacion.url && (
          <a
            className={styles.button}
            href={invitacion.url}
            target="_blank"
            rel="noreferrer"
          >
            <IconoMensaje />
            {invitacion.boton}
          </a>
        )}
      </div>
    </section>
  );
}
