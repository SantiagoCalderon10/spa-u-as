import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './MenuAccionesCita.module.css';

function IconoPuntos() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="5" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="12" cy="19" r="1.7" />
    </svg>
  );
}

function IconoEditar() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function IconoEstado({ activo }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {activo ? (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M9 9h1.8v6H9zM13.2 9H15v6h-1.8z" fill="currentColor" stroke="none" />
        </>
      ) : (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m9 12 2 2 4-4.5" />
        </>
      )}
    </svg>
  );
}

function IconoEliminar() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M7 6l1 14h8l1-14" />
      <path d="M10 10v6M14 10v6" />
    </svg>
  );
}

const MARGEN = 8;

export default function MenuAccionesUsuario({
  nombre,
  activo,
  ocupada = false,
  propia = false,
  onEditar,
  onAlternarEstado,
  onEliminar,
}) {
  const [abierto, setAbierto] = useState(false);
  const [posicion, setPosicion] = useState(null);
  const contenedorRef = useRef(null);
  const disparadorRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  const cerrar = useCallback(() => {
    setAbierto(false);
    setPosicion(null);
  }, []);

  const ubicarMenu = useCallback(() => {
    const disparador = disparadorRef.current;
    const menu = menuRef.current;
    if (!disparador || !menu) return;

    const rect = disparador.getBoundingClientRect();
    const anchoMenu = menu.offsetWidth;
    const altoMenu = menu.offsetHeight;
    const espacioAbajo = window.innerHeight - rect.bottom - MARGEN;
    const espacioArriba = rect.top - MARGEN;
    const abreArriba = espacioAbajo < altoMenu && espacioArriba > espacioAbajo;

    const tope = Math.max(MARGEN, window.innerHeight - altoMenu - MARGEN);
    const top = abreArriba
      ? Math.max(MARGEN, rect.top - altoMenu - 6)
      : Math.min(tope, rect.bottom + 6);

    const maxLeft = window.innerWidth - anchoMenu - MARGEN;
    const left = Math.min(Math.max(MARGEN, rect.right - anchoMenu), Math.max(MARGEN, maxLeft));

    setPosicion({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!abierto) return undefined;
    ubicarMenu();
    window.addEventListener('resize', ubicarMenu);
    window.addEventListener('scroll', ubicarMenu, true);
    return () => {
      window.removeEventListener('resize', ubicarMenu);
      window.removeEventListener('scroll', ubicarMenu, true);
    };
  }, [abierto, ubicarMenu]);

  useEffect(() => {
    if (!abierto) return undefined;

    const manejarPuntero = (event) => {
      const objetivo = event.target;
      if (contenedorRef.current?.contains(objetivo) || menuRef.current?.contains(objetivo)) return;
      cerrar();
    };

    const manejarTecla = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      cerrar();
      disparadorRef.current?.focus();
    };

    document.addEventListener('mousedown', manejarPuntero);
    document.addEventListener('keydown', manejarTecla);
    return () => {
      document.removeEventListener('mousedown', manejarPuntero);
      document.removeEventListener('keydown', manejarTecla);
    };
  }, [abierto, cerrar]);

  useEffect(() => {
    if (!ocupada) return;
    cerrar();
  }, [ocupada, cerrar]);

  const ejecutar = (funcion) => () => {
    if (ocupada) return;
    cerrar();
    funcion();
  };

  const items = [
    {
      clave: 'editar',
      etiqueta: 'Editar cuenta',
      descripcion: 'Cambia nombre, correo, rol o contraseña.',
      icono: <IconoEditar />,
      operacion: onEditar,
    },
    {
      clave: 'estado',
      etiqueta: activo ? 'Desactivar cuenta' : 'Activar cuenta',
      descripcion: activo
        ? 'Impide que esta cuenta inicie sesión.'
        : 'Permite que esta cuenta vuelva a entrar.',
      icono: <IconoEstado activo={activo} />,
      operacion: onAlternarEstado,
      deshabilitado: propia && activo,
      tituloDeshabilitado: propia && activo ? 'No puedes desactivar tu propia sesión.' : undefined,
    },
    {
      clave: 'eliminar',
      etiqueta: 'Eliminar cuenta',
      descripcion: 'Borra la cuenta si no tiene historial asociado.',
      icono: <IconoEliminar />,
      operacion: onEliminar,
      peligro: true,
      deshabilitado: propia,
      tituloDeshabilitado: propia ? 'No puedes eliminar tu propia cuenta.' : undefined,
    },
  ];

  return (
    <div ref={contenedorRef}>
      <button
        ref={disparadorRef}
        type="button"
        className={`${styles.disparador} ${abierto ? styles.disparadorAbierto : ''}`}
        aria-label={`Abrir acciones para ${nombre}`}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={menuId}
        aria-busy={ocupada || undefined}
        disabled={ocupada}
        title="Ver acciones de la cuenta"
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
      >
        {ocupada ? <span className={styles.girador} aria-hidden="true" /> : <IconoPuntos />}
      </button>

      {abierto &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            className={styles.menu}
            style={{
              top: posicion?.top ?? 0,
              left: posicion?.left ?? 0,
              visibility: posicion ? 'visible' : 'hidden',
            }}
            role="menu"
            aria-label={`Acciones para ${nombre}`}
          >
            <p className={styles.titulo} role="presentation">
              Acciones de la cuenta
            </p>

            {items.map((item) => (
              <button
                key={item.clave}
                type="button"
                role="menuitem"
                className={`${styles.opcion} ${item.peligro ? styles.opcionPeligro : ''}`}
                onClick={ejecutar(item.operacion)}
                disabled={ocupada || item.deshabilitado}
                title={item.tituloDeshabilitado}
              >
                <span className={`${styles.icono} ${item.peligro ? styles.iconoPeligro : ''}`}>
                  {item.icono}
                </span>
                <span className={styles.texto}>
                  <span className={styles.etiqueta}>{item.etiqueta}</span>
                  <span className={styles.descripcion}>{item.descripcion}</span>
                </span>
              </button>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
