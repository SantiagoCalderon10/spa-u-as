import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useConfiguracion } from '../../context/ConfiguracionContext';
import { useNotificaciones } from '../../context/NotificacionesContext';
import {
  enlaceWhatsAppDeNotificacion,
  etiquetaTipoNotificacion,
  tiempoRelativo,
} from '../../utils/notificaciones';
import styles from './CampanaNotificaciones.module.css';

function IconoCampana() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </svg>
  );
}

function IconoWhatsApp() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z" />
    </svg>
  );
}

export default function CampanaNotificaciones() {
  const { items, noLeidas, cargando, error, marcarLeida, marcarTodas, eliminarAviso, limpiarLeidas } =
    useNotificaciones();
  const { contenido } = useConfiguracion();

  const [abierta, setAbierta] = useState(false);
  const [soloNoLeidas, setSoloNoLeidas] = useState(false);
  const referencia = useRef(null);

  useEffect(() => {
    if (!abierta) return undefined;

    const alTocarFuera = (evento) => {
      if (!referencia.current?.contains(evento.target)) setAbierta(false);
    };
    const alTeclear = (evento) => {
      if (evento.key === 'Escape') setAbierta(false);
    };

    document.addEventListener('pointerdown', alTocarFuera);
    window.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('pointerdown', alTocarFuera);
      window.removeEventListener('keydown', alTeclear);
    };
  }, [abierta]);

  const visibles = soloNoLeidas ? items.filter((aviso) => !aviso.leida) : items;
  const hayLeidas = items.some((aviso) => aviso.leida);
  const negocio = contenido.marca.nombre;

  const abrirAviso = (aviso) => {
    if (!aviso.leida) marcarLeida(aviso._id);
    setAbierta(false);
  };

  return (
    <div className={styles.raiz} ref={referencia}>
      <button
        type="button"
        className={styles.boton}
        aria-expanded={abierta}
        aria-haspopup="dialog"
        aria-label={
          noLeidas > 0 ? `Avisos, ${noLeidas} sin leer` : 'Avisos'
        }
        onClick={() => setAbierta((valor) => !valor)}
      >
        <IconoCampana />
        {noLeidas > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {noLeidas > 9 ? '9+' : noLeidas}
          </span>
        )}
      </button>

      {abierta && (
        <div className={styles.panel} role="dialog" aria-label="Centro de avisos">
          <div className={styles.cabecera}>
            <div>
              <strong className={styles.tituloPanel}>Avisos</strong>
              <span className={styles.detalle}>
                {noLeidas > 0 ? `${noLeidas} sin leer` : 'Todo al día'}
              </span>
            </div>
            <button
              type="button"
              className={styles.cerrar}
              onClick={() => setAbierta(false)}
              aria-label="Cerrar avisos"
            >
              ×
            </button>
          </div>

          <div className={styles.filtros} role="group" aria-label="Filtrar avisos">
            <button
              type="button"
              className={`${styles.filtro} ${!soloNoLeidas ? styles.filtroActivo : ''}`}
              onClick={() => setSoloNoLeidas(false)}
            >
              Todos
            </button>
            <button
              type="button"
              className={`${styles.filtro} ${soloNoLeidas ? styles.filtroActivo : ''}`}
              onClick={() => setSoloNoLeidas(true)}
            >
              No leídos
            </button>
            {noLeidas > 0 && (
              <button type="button" className={styles.marcarTodas} onClick={marcarTodas}>
                Marcar todas
              </button>
            )}
            {hayLeidas && (
              <button type="button" className={styles.marcarTodas} onClick={limpiarLeidas}>
                Limpiar leídas
              </button>
            )}
          </div>

          {error && (
            <p className={styles.estadoVacio} role="alert">
              {error}
            </p>
          )}

          {cargando && items.length === 0 && !error && (
            <p className={styles.estadoVacio}>Cargando avisos…</p>
          )}

          {!cargando && visibles.length === 0 && !error && (
            <p className={styles.estadoVacio}>
              {soloNoLeidas
                ? 'No tienes avisos sin leer.'
                : 'Todavía no hay avisos para esta cuenta.'}
            </p>
          )}

          <ul className={styles.lista}>
            {visibles.map((aviso) => {
              const enlaceWhatsapp = enlaceWhatsAppDeNotificacion(aviso, negocio);

              return (
                <li
                  key={aviso._id}
                  className={`${styles.item} ${aviso.leida ? '' : styles.itemNuevo}`}
                >
                  <div className={styles.itemCabecera}>
                    <span className={styles.tipo} data-tipo={aviso.tipo}>
                      {etiquetaTipoNotificacion(aviso.tipo)}
                    </span>
                    <div className={styles.itemMeta}>
                      <span className={styles.tiempo}>
                        {tiempoRelativo(aviso.fechaCreacion)}
                      </span>
                      <button
                        type="button"
                        className={styles.eliminarItem}
                        onClick={() => eliminarAviso(aviso._id)}
                        aria-label={`Eliminar aviso: ${aviso.titulo}`}
                        title="Eliminar aviso"
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  <strong className={styles.itemTitulo}>{aviso.titulo}</strong>
                  <p className={styles.itemMensaje}>{aviso.mensaje}</p>

                  <div className={styles.acciones}>
                    {aviso.enlaceAccion && (
                      <Link
                        to={aviso.enlaceAccion}
                        className={styles.accionPrincipal}
                        onClick={() => abrirAviso(aviso)}
                      >
                        Ver cita
                      </Link>
                    )}
                    {!aviso.leida && (
                      <button
                        type="button"
                        className={styles.accion}
                        onClick={() => marcarLeida(aviso._id)}
                      >
                        Marcar como leída
                      </button>
                    )}
                    <button
                      type="button"
                      className={styles.accionEliminar}
                      onClick={() => eliminarAviso(aviso._id)}
                      aria-label={`Eliminar aviso: ${aviso.titulo}`}
                    >
                      Eliminar
                    </button>
                    {enlaceWhatsapp && (
                      <a
                        className={styles.accionWhatsapp}
                        href={enlaceWhatsapp}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => {
                          if (!aviso.leida) marcarLeida(aviso._id);
                        }}
                      >
                        <IconoWhatsApp />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
