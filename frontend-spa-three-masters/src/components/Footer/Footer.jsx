import { Link, useLocation } from 'react-router-dom';
import InstalarApp from '../InstalarApp/InstalarApp';
import { useConfiguracion } from '../../context/ConfiguracionContext';
import styles from './Footer.module.css';

const ENLACES = [
  { etiqueta: 'Inicio', id: 'inicio' },
  { etiqueta: 'Salón', id: 'salon' },
  { etiqueta: 'Servicios', id: 'catalogo' },
  { etiqueta: 'Equipo', id: 'equipo' },
];

export default function Footer() {
  const { contenido } = useConfiguracion();
  const { marca } = contenido;
  // Una red sin URL no se pinta: evita enlaces vacíos cuando el salón no
  // tiene Instagram, Facebook o TikTok.
  const redes = Object.values(contenido.redes).filter((red) => red?.url);
  const { pathname } = useLocation();
  // En las páginas hijas hay que volver a la landing antes de saltar a la sección.
  const enlaceSeccion = (id) => (pathname === '/' ? `#${id}` : `/#${id}`);

  return (
    <footer id="contacto" className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.brand}>
            <p className={styles.brandName}>{marca.nombre}</p>
            {marca.descriptor && (
              <p className={styles.brandDescriptor}>{marca.descriptor}</p>
            )}
          </div>

          <nav className={styles.links} aria-label="Enlaces del pie de página">
            <ul className={styles.lista}>
              {ENLACES.map((enlace) => (
                <li key={enlace.id}>
                  <a className={styles.link} href={enlaceSeccion(enlace.id)}>
                    {enlace.etiqueta}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.contact}>
            
            <div className={styles.social}>
              {redes.map((red) => (
                <a
                  key={red.etiqueta}
                  className={styles.socialLink}
                  href={red.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {red.etiqueta}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.legal}>
          <InstalarApp variante="oscuro" />
        </div>
      </div>
    </footer>
  );
}
