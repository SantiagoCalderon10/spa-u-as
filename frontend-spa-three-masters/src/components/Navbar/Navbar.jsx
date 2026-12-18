import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useConfiguracion } from '../../context/ConfiguracionContext';
import CampanaNotificaciones from '../notificaciones/CampanaNotificaciones';
import styles from './Navbar.module.css';

function IconoFlechaArriba() {
  return (
    <svg
      className={styles.ctaIcon}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.667 11.333 11.333 4.667" />
      <path d="M4.667 4.667h6.666v6.666" />
    </svg>
  );
}

function IconoUsuario() {
  return (
    <svg
      className={styles.ctaIcon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M4 21v-2a4 4 0 0 1 3-3.87" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

const SECCIONES = [
  { id: 'inicio', texto: 'Inicio' },
  { id: 'salon', texto: 'Salón' },
  { id: 'catalogo', texto: 'Servicios' },
  { id: 'galeria', texto: 'Galería' },
  { id: 'equipo', texto: 'Equipo' },
];

/** Monograma para el sello de la marca (máximo dos iniciales). */
function inicialesDe(nombre) {
  const palabras = (nombre || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  return palabras.map((palabra) => palabra[0].toUpperCase()).join('');
}

export default function Navbar({ enLanding = true }) {
  const { usuario } = useAuth();
  const { contenido } = useConfiguracion();
  const [menuAbierto, setMenuAbierto] = useState(false);

  const nombreMarca = contenido.marca.nombre;
  const [primeraPalabra, ...restoMarca] = nombreMarca.split(/\s+/);
  const restoNombre = restoMarca.join(' ');

  // En la landing los enlaces son anclas internas; en las páginas públicas
  // hijas deben volver a la landing antes de saltar a la sección.
  const enlaceSeccion = (id) => (enLanding ? `#${id}` : `/#${id}`);

  const destinoCuenta =
    usuario?.rol === 'cliente'
      ? '/cuenta/perfil'
      : usuario?.rol === 'profesional'
        ? '/profesional/agenda'
        : usuario
          ? '/admin'
          : '/cuenta';
  const etiquetaCuenta =
    usuario?.rol === 'cliente' ? 'Mi cuenta' : usuario ? 'Panel' : 'Mi cuenta';

  useEffect(() => {
    if (!menuAbierto) return undefined;

    const alTeclear = (evento) => {
      if (evento.key === 'Escape') setMenuAbierto(false);
    };

    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [menuAbierto]);

  const cerrarMenu = () => setMenuAbierto(false);

  return (
    <header className={styles.navbar}>
      <div className={styles.container}>
        <Link
          to="/"
          className={styles.brand}
          aria-label={`${nombreMarca} · inicio`}
          onClick={cerrarMenu}
        >
         
          <span className={styles.brandText}>
            {primeraPalabra}
            {restoNombre && (
              <>
                {' '}
                <span>{restoNombre}</span>
              </>
            )}
          </span>
        </Link>

        <nav className={styles.navigation} aria-label="Navegación principal">
          <ul className={styles.navLinks}>
            {SECCIONES.map(({ id, texto }) => (
              <li key={id}>
                <a href={enlaceSeccion(id)} className={styles.link}>
                  {texto}
                </a>
              </li>
            ))}
          </ul>

          <Link to="/reservar" className={styles.ctaBtn} onClick={cerrarMenu}>
            <IconoFlechaArriba />
            Reserva ahora
          </Link>

          <button
            type="button"
            className={styles.menuBoton}
            aria-expanded={menuAbierto}
            aria-controls="menu-movil"
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuAbierto((valor) => !valor)}
          >
            <span className={styles.menuIcono} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        </nav>

        {usuario && (
          <div className={styles.notificacionesSlot}>
            <CampanaNotificaciones />
          </div>
        )}

        <Link
          to={destinoCuenta}
          className={`${styles.ctaBtn} ${styles.loginBtn}`}
          aria-label={etiquetaCuenta}
          onClick={cerrarMenu}
        >
          <IconoUsuario />
          {etiquetaCuenta}
        </Link>
      </div>

      {menuAbierto && (
        <div className={styles.menuPanel} id="menu-movil">
          <ul className={styles.menuLista}>
            {SECCIONES.map(({ id, texto }) => (
              <li key={id}>
                <a
                  href={enlaceSeccion(id)}
                  className={styles.menuEnlace}
                  onClick={cerrarMenu}
                >
                  {texto}
                  <span className={styles.menuFlecha} aria-hidden="true">
                    →
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className={styles.menuPie}>
            <Link to="/reservar" className={styles.menuCta} onClick={cerrarMenu}>
              Reserva ahora
            </Link>
            <Link to={destinoCuenta} className={styles.menuCuenta} onClick={cerrarMenu}>
              {etiquetaCuenta}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
