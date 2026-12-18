import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import CalendarioDiaCitas from '../../components/admin/CalendarioDiaCitas';
import CalendarioFiltroCitas from '../../components/admin/CalendarioFiltroCitas';
import CancelarCitaFormulario from '../../components/admin/CancelarCitaFormulario';
import Confirmacion from '../../components/admin/Confirmacion';
import DetalleCitaCalendario from '../../components/admin/DetalleCitaCalendario';
import {
  IconoCalendario,
  IconoCheckCirculo,
  IconoCheckDoble,
  IconoReloj,
  IconoSol,
} from '../../components/admin/IconosKpi';
import MenuAccionesCita from '../../components/admin/MenuAccionesCita';
import ReprogramarCitaFormulario from '../../components/admin/ReprogramarCitaFormulario';
import TextoExpandible from '../../components/TextoExpandible';
import { useCitas } from '../../hooks/useCitas';
import { useHorarios } from '../../hooks/useHorarios';
import { useProfesionales } from '../../hooks/useProfesionales';
import { inicialesDe } from '../../utils/agenda';
import { formatearPrecio, mensajeDeError } from '../../utils/catalogo';
import {
  claveDeHoy,
  claveDentroDe,
  claveFechaDeCita,
  esCitaDeHoy,
  esCitaDeLosProximosDias,
  esCitaFutura,
  FILTROS_ESTADO_CITA,
  FILTROS_FECHA_CITA,
  nombreClienteDeCita,
  nombreProfesionalDeCita,
  nombreServicioDeCita,
  precioServicioDeCita,
  resumenHorarioCita,
  telefonoClienteDeCita,
  textoBuscableDeCita,
} from '../../utils/citas';
import {
  etiquetaEstado,
  formatearFechaCita,
  formatearFechaLarga,
  formatearHora,
} from '../../utils/reserva';
import page from './AdminPage.module.css';
import styles from './CitasAdmin.module.css';

const CLASES_ESTADO = {
  confirmada: styles.estadoConfirmada,
  cancelada: styles.estadoCancelada,
  completada: styles.estadoCompletada,
  noAsistio: styles.estadoNoAsistio,
  neutro: styles.estadoNeutro,
};

/* La preferencia de vista se recuerda entre sesiones del panel. */
const CLAVE_VISTA = 'three-masters:citas-vista';

function vistaInicial() {
  if (typeof window === 'undefined') return 'calendario';

  try {
    const guardada = window.localStorage.getItem(CLAVE_VISTA);
    if (guardada === 'tabla' || guardada === 'calendario') return guardada;
  } catch {
    // Navegación privada o almacenamiento bloqueado: se usa el valor por defecto.
  }

  return 'calendario';
}

function IconoVistaTabla() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function IconoVistaCalendario() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
      <path d="M8 13.5h2.5M13.5 13.5H16M8 17h2.5M13.5 17H16" />
    </svg>
  );
}

function IconoBuscar() {
  return (
    <svg
      className={styles.iconoBusqueda}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function EsqueletoTabla() {
  return (
    <>
      {Array.from({ length: 4 }).map((_, indice) => (
        <tr className={styles.filaEsqueleto} key={indice} aria-hidden="true">
          <td>
            <span className={styles.esqueletoTextos}>
              <span className={`${page.esqueleto} ${styles.esqueletoNombre}`} />
              <span className={`${page.esqueleto} ${styles.esqueletoCorto}`} />
            </span>
          </td>
          <td>
            <span className={`${page.esqueleto} ${styles.esqueletoNombre}`} />
          </td>
          <td>
            <span className={`${page.esqueleto} ${styles.esqueletoCorto}`} />
          </td>
          <td>
            <span className={`${page.esqueleto} ${styles.esqueletoNombre}`} />
          </td>
          <td>
            <span className={`${page.esqueleto} ${styles.esqueletoEstado}`} />
          </td>
          <td>
            <span className={`${page.esqueleto} ${styles.esqueletoAcciones}`} />
          </td>
        </tr>
      ))}
    </>
  );
}

export default function CitasAdminPage() {
  const {
    citas,
    cargando,
    recargando,
    error,
    recargar,
    cancelar,
    reprogramar,
    completar,
    marcarNoAsistio,
  } = useCitas();
  const { horarios, cargando: cargandoHorarios } = useHorarios();
  const { profesionales, cargando: cargandoProfesionales } = useProfesionales();
  const navegar = useNavigate();
  const [parametros, setParametros] = useSearchParams();
  const citaSolicitada = parametros.get('cita');

  const [vista, setVista] = useState(vistaInicial);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroFecha, setFiltroFecha] = useState('todas');
  const [fechaSeleccionada, setFechaSeleccionada] = useState('');
  const [citaEnFoco, setCitaEnFoco] = useState(null);
  const [reprogramando, setReprogramando] = useState(null);
  const [cancelando, setCancelando] = useState(null);
  const [porNoAsistir, setPorNoAsistir] = useState(null);
  const [accion, setAccion] = useState(null);
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CLAVE_VISTA, vista);
    } catch {
      // Sin almacenamiento la preferencia solo dura la sesión actual.
    }
  }, [vista]);

  // Los avisos internos enlazan con `?cita=…`; al cargar la agenda abrimos el
  // detalle y situamos el calendario en la fecha de esa cita. El parámetro se
  // consume: si quedara en la URL, al cerrar el diálogo el efecto volvería a
  // abrirlo porque `citaEnFoco` pasa a ser null.
  useEffect(() => {
    if (!citaSolicitada || cargando) return;
    const encontrada = citas.find((cita) => String(cita._id) === citaSolicitada);
    if (!encontrada) return;
    setCitaEnFoco(encontrada);
    setFechaSeleccionada(claveFechaDeCita(encontrada));

    const restantes = new URLSearchParams(parametros);
    restantes.delete('cita');
    setParametros(restantes, { replace: true });
  }, [citaSolicitada, citas, cargando, parametros, setParametros]);

  const cerrarAviso = useCallback(() => setAviso(null), []);

  const hoy = claveDeHoy();
  const fechaCalendario = fechaSeleccionada || hoy;
  const total = citas.length;
  const confirmadas = citas.filter((cita) => cita.estado === 'confirmada').length;
  const deHoy = citas.filter((cita) => esCitaDeHoy(cita, hoy)).length;
  const completadas = citas.filter((cita) => cita.estado === 'completada').length;

  const conteoPorDia = useMemo(() => {
    const mapa = new Map();
    citas.forEach((cita) => {
      const clave = claveFechaDeCita(cita);
      if (!clave) return;
      mapa.set(clave, (mapa.get(clave) ?? 0) + 1);
    });
    return mapa;
  }, [citas]);

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    const hoyClave = claveDeHoy();
    const limiteSemana = claveDentroDe(7);

    const lista = citas.filter((cita) => {
      if (termino && !textoBuscableDeCita(cita).includes(termino)) return false;
      if (filtroEstado !== 'todos' && cita.estado !== filtroEstado) return false;

      if (fechaSeleccionada && claveFechaDeCita(cita) !== fechaSeleccionada) return false;

      if (filtroFecha === 'proximas' && !esCitaFutura(cita, hoyClave)) return false;
      if (filtroFecha === 'hoy' && !esCitaDeHoy(cita, hoyClave)) return false;
      if (filtroFecha === 'semana' && !esCitaDeLosProximosDias(cita, hoyClave, limiteSemana)) {
        return false;
      }

      return true;
    });

    // La agenda siempre se lee en orden cronológico: primero la fecha y,
    // dentro del mismo día, la hora de inicio.
    return lista.sort((a, b) => {
      const claveA = `${claveFechaDeCita(a)}T${a.horaInicio || '00:00'}`;
      const claveB = `${claveFechaDeCita(b)}T${b.horaInicio || '00:00'}`;
      return claveA.localeCompare(claveB);
    });
  }, [citas, busqueda, filtroEstado, filtroFecha, fechaSeleccionada]);

  const hayFiltros =
    busqueda.trim() !== '' ||
    filtroEstado !== 'todos' ||
    filtroFecha !== 'todas' ||
    fechaSeleccionada !== '';

  /* Citas del día visible en el calendario, con los mismos filtros de la tabla. */
  const citasCalendario = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return citas
      .filter((cita) => claveFechaDeCita(cita) === fechaCalendario)
      .filter((cita) => filtroEstado === 'todos' || cita.estado === filtroEstado)
      .filter((cita) => !termino || textoBuscableDeCita(cita).includes(termino))
      .sort((a, b) => (a.horaInicio || '00:00').localeCompare(b.horaInicio || '00:00'));
  }, [citas, fechaCalendario, filtroEstado, busqueda]);

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroEstado('todos');
    setFiltroFecha('todas');
    setFechaSeleccionada('');
  };

  /**
   * En la tabla el día es un filtro conmutador; en el calendario es la fecha
   * que se está mirando, así que volver a tocarlo no puede borrarlo.
   */
  const alternarFecha = (clave) => {
    setFiltroFecha('todas');
    setFechaSeleccionada((actual) => {
      if (vista === 'calendario') return clave;
      return actual === clave ? '' : clave;
    });
  };

  /** Los dos controles de fecha no se contradicen entre sí. */
  const cambiarFiltroFecha = (valor) => {
    setFiltroFecha(valor);
    if (valor !== 'todas') setFechaSeleccionada('');
  };

  const ejecutar = useCallback(async (cita, tipo, operacion, mensaje) => {
    setAccion({ id: cita._id, tipo });

    try {
      await operacion();
      setAviso({ tipo: 'exito', mensaje });
    } catch (err) {
      setAviso({
        tipo: 'error',
        mensaje: mensajeDeError(err, 'No pudimos actualizar la cita.'),
      });
    } finally {
      setAccion(null);
    }
  }, []);

  const completarCita = (cita) => {
    ejecutar(
      cita,
      'completar',
      () => completar(cita._id),
      `La cita de ${nombreClienteDeCita(cita)} quedó marcada como completada.`
    );
  };

  const confirmarNoAsistio = async () => {
    if (!porNoAsistir) return;

    const cita = porNoAsistir;
    await ejecutar(
      cita,
      'noAsistio',
      () => marcarNoAsistio(cita._id),
      `La cita de ${nombreClienteDeCita(cita)} quedó marcada como no asistida.`
    );
    setPorNoAsistir(null);
  };

  const guardarReprogramacion = async (datos) => {
    if (!reprogramando) return;

    const cita = reprogramando;
    await reprogramar(cita._id, datos);

    const cuando = `${formatearFechaCita(datos.nuevaFecha)} a las ${formatearHora(
      datos.nuevaHoraInicio
    )}`;

    setAviso({
      tipo: 'exito',
      mensaje: `La cita de ${nombreClienteDeCita(cita)} quedó reprogramada para el ${cuando}.`,
    });
    setReprogramando(null);
  };

  const guardarCancelacion = async (motivo) => {
    if (!cancelando) return;

    const cita = cancelando;
    await cancelar(cita._id, motivo);

    setAviso({
      tipo: 'exito',
      mensaje: `La cita de ${nombreClienteDeCita(cita)} quedó cancelada.`,
    });
  };

  /**
   * Cierra el detalle del calendario antes de abrir el formulario de la
   * acción: los diálogos no deben quedar apilados.
   */
  const desdeDetalle = (operacion) => {
    const cita = citaEnFoco;
    setCitaEnFoco(null);
    if (cita) operacion(cita);
  };

  return (
    <div className={page.pagina}>
      <header className={page.cabecera}>
        <div className={page.tituloBloque}>
          <h1 className={page.titulo}>Un espacio para cada cita</h1>
          <p className={page.intro}>
            Revisa las citas, reprograma horarios y cierra cada servicio.
          </p>
        </div>

        <div className={styles.accionesCabecera}>
          <div className={styles.vistaSelector} role="group" aria-label="Cómo ver las citas">
            <button
              type="button"
              className={`${styles.vistaBoton} ${
                vista === 'tabla' ? styles.vistaBotonActiva : ''
              }`}
              onClick={() => setVista('tabla')}
              aria-pressed={vista === 'tabla'}
            >
              <IconoVistaTabla />
              Tabla
            </button>
            <button
              type="button"
              className={`${styles.vistaBoton} ${
                vista === 'calendario' ? styles.vistaBotonActiva : ''
              }`}
              onClick={() => setVista('calendario')}
              aria-pressed={vista === 'calendario'}
            >
              <IconoVistaCalendario />
              Calendario
            </button>
          </div>

          <Boton variante="secundario" onClick={recargar} cargando={recargando}>
            <IconoReloj />
            Actualizar
          </Boton>
          <Boton variante="secundario" onClick={() => navegar('/reservar')}>
            <IconoCalendario />
            Agendar cita
          </Boton>
        </div>
      </header>

      <dl className={page.resumen} aria-label="Resumen de citas">
        <div className={page.resumenItem}>
          <dt>Total</dt>
          <dd>
            <IconoCalendario />
            {total}
          </dd>
        </div>
        <div className={page.resumenItem}>
          <dt>Confirmadas</dt>
          <dd>
            <IconoCheckCirculo />
            {confirmadas}
          </dd>
        </div>
        <div className={page.resumenItem}>
          <dt>Hoy</dt>
          <dd>
            <IconoSol />
            {deHoy}
          </dd>
        </div>
        <div className={page.resumenItem}>
          <dt>Completadas</dt>
          <dd>
            <IconoCheckDoble />
            {completadas}
          </dd>
        </div>
      </dl>

      <Aviso tipo={aviso?.tipo} mensaje={aviso?.mensaje} onCerrar={cerrarAviso} />

      {error && (
        <div className={page.errorCarga} role="alert">
          <div>
            <strong>No pudimos sincronizar la agenda.</strong>
            <p>{error}</p>
          </div>
          <Boton tamano="sm" onClick={recargar}>
            Reintentar
          </Boton>
        </div>
      )}

      <section
        className={`${styles.panel} ${styles.panelAgenda}`}
        aria-label="Agenda de citas del atelier"
      >
        <aside className={styles.columnaCalendario} aria-label="Calendario de la agenda">
          <CalendarioFiltroCitas
            valor={vista === 'calendario' ? fechaCalendario : fechaSeleccionada}
            onElegir={alternarFecha}
            conteoPorDia={conteoPorDia}
          />
        </aside>

        <div className={styles.herramientas}>
          <div className={styles.busqueda}>
            <IconoBuscar />
            <input
              type="search"
              className={styles.entradaBusqueda}
              placeholder="Buscar por cliente, teléfono, servicio o profesional"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              aria-label="Buscar citas"
            />
          </div>

          <div className={styles.selector}>
            <select
              className={styles.select}
              value={filtroEstado}
              onChange={(evento) => setFiltroEstado(evento.target.value)}
              aria-label="Filtrar por estado"
            >
              {FILTROS_ESTADO_CITA.map((filtro) => (
                <option key={filtro.valor} value={filtro.valor}>
                  {filtro.etiqueta}
                </option>
              ))}
            </select>
            <span className={styles.iconoSelector} aria-hidden="true">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </div>

          {vista === 'tabla' && (
            <div className={styles.selector}>
              <select
                className={styles.select}
                value={filtroFecha}
                onChange={(evento) => cambiarFiltroFecha(evento.target.value)}
                aria-label="Filtrar por fecha"
              >
                {FILTROS_FECHA_CITA.map((filtro) => (
                  <option key={filtro.valor} value={filtro.valor}>
                    {filtro.etiqueta}
                  </option>
                ))}
              </select>
              <span className={styles.iconoSelector} aria-hidden="true">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </span>
            </div>
          )}

          {vista === 'tabla' && fechaSeleccionada && (
            <span className={styles.etiquetaFiltroFecha}>
              <IconoCalendario />
              {formatearFechaLarga(fechaSeleccionada)}
              <button
                type="button"
                className={styles.etiquetaFiltroFechaBoton}
                onClick={() => setFechaSeleccionada('')}
                aria-label={`Quitar el filtro del ${formatearFechaLarga(fechaSeleccionada)}`}
                title="Quitar filtro de fecha"
              >
                ×
              </button>
            </span>
          )}

          {vista === 'tabla' && (
            <p className={styles.resultado} aria-live="polite">
              {hayFiltros
                ? `${filtrados.length} de ${total} citas`
                : `${total} ${total === 1 ? 'cita' : 'citas'}`}
            </p>
          )}
        </div>

        {error ? null : vista === 'calendario' ? (
          <CalendarioDiaCitas
            fecha={fechaCalendario}
            citas={citasCalendario}
            horarios={horarios}
            profesionales={profesionales}
            cargando={cargando || cargandoHorarios || cargandoProfesionales}
            onCambiarFecha={alternarFecha}
            onGestionar={setCitaEnFoco}
          />
        ) : cargando ? (
          <>
            <p className={page.srOnly} role="status">
              Cargando citas…
            </p>
            <div className={styles.tablaEnvoltura}>
              <table className={styles.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Cita</th>
                    <th scope="col">Cliente</th>
                    <th scope="col">Servicio</th>
                    <th scope="col">Profesional</th>
                    <th scope="col">Estado</th>
                    <th scope="col" className={styles.colAcciones}>
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <EsqueletoTabla />
                </tbody>
              </table>
            </div>
          </>
        ) : total === 0 ? (
          <div className={styles.vacioPanel}>
            <div className={page.vacio}>
              <h2 className={page.vacioTitulo}>Todavía no hay citas</h2>
              <p className={page.vacioTexto}>
                Cuando una clienta agende desde la página pública, su cita aparecerá aquí
                para que puedas gestionarla.
              </p>
              <div className={page.vacioAcciones}>
                <Boton variante="primario" onClick={() => navegar('/reservar')}>
                  Ir al agendamiento
                </Boton>
              </div>
            </div>
          </div>
        ) : filtrados.length === 0 ? (
          <div className={styles.vacioPanel}>
            <div className={`${page.vacio} ${page.vacioCompacto}`}>
              <h2 className={page.vacioTitulo}>
                {fechaSeleccionada ? 'Sin citas ese día' : 'Ninguna cita coincide'}
              </h2>
              <p className={page.vacioTexto}>
                {fechaSeleccionada
                  ? `No hay citas agendadas el ${formatearFechaLarga(
                      fechaSeleccionada
                    )}. Elige otro día en el calendario o vuelve a la agenda completa.`
                  : 'Prueba con otro término o quita los filtros para ver la agenda completa.'}
              </p>
              <div className={page.vacioAcciones}>
                <Boton onClick={limpiarFiltros}>
                  {fechaSeleccionada ? 'Ver toda la agenda' : 'Limpiar filtros'}
                </Boton>
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.tablaEnvoltura}>
            <table className={styles.tabla}>
              <caption className={page.srOnly}>Citas agendadas en el atelier</caption>
              <thead>
                <tr>
                  <th scope="col">Cita</th>
                  <th scope="col">Clienta</th>
                  <th scope="col">Servicio</th>
                  <th scope="col">Profesional</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className={styles.colAcciones}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((cita) => {
                  const estado = etiquetaEstado(cita.estado);
                  const claseEstado = CLASES_ESTADO[estado.tono] ?? styles.estadoNeutro;
                  const nombre = nombreClienteDeCita(cita);
                  const telefono = telefonoClienteDeCita(cita);
                  const confirmada = cita.estado === 'confirmada';
                  const ocupada = accion?.id === cita._id;

                  return (
                    <tr className={styles.fila} key={cita._id}>
                      <th scope="row" className={styles.celdaCita}>
                        <span className={styles.fecha}>{formatearFechaCita(cita.fecha)}</span>
                        <span className={styles.hora}>{resumenHorarioCita(cita)}</span>
                      </th>

                      <td data-etiqueta="Clienta">
                        <div className={styles.persona}>
                          <span className={styles.avatar} aria-hidden="true">
                            {inicialesDe(nombre)}
                          </span>
                          <span className={styles.personaTexto}>
                            <span className={styles.nombre}>{nombre}</span>
                            {telefono ? (
                              <a
                                className={styles.telefono}
                                href={`tel:${telefono.replace(/\s+/g, '')}`}
                              >
                                {telefono}
                              </a>
                            ) : (
                              <span className={styles.telefono}>Sin teléfono</span>
                            )}
                          </span>
                        </div>
                      </td>

                      <td data-etiqueta="Servicio">
                        <span className={styles.celdaContenido}>
                          <span className={styles.servicio}>{nombreServicioDeCita(cita)}</span>
                          <span className={styles.precio}>
                            {formatearPrecio(precioServicioDeCita(cita))}
                          </span>
                        </span>
                      </td>

                      <td data-etiqueta="Profesional">
                        <span className={styles.profesional}>
                          {nombreProfesionalDeCita(cita)}
                        </span>
                      </td>

                      <td data-etiqueta="Estado">
                        <span className={styles.celdaContenido}>
                          <span className={`${styles.estadoBadge} ${claseEstado}`}>
                            <span className={styles.punto} aria-hidden="true" />
                            {estado.etiqueta}
                          </span>
                          {cita.estado === 'cancelada' && cita.motivoCancelacion && (
                            <TextoExpandible
                              texto={cita.motivoCancelacion}
                              lineas={2}
                              className={styles.motivo}
                            />
                          )}
                        </span>
                      </td>

                      <td className={styles.celdaAcciones}>
                        {confirmada ? (
                          <div className={styles.acciones}>
                            <MenuAccionesCita
                              nombre={nombre}
                              ocupada={ocupada}
                              accion={accion}
                              onReprogramar={() => setReprogramando(cita)}
                              onCompletar={() => completarCita(cita)}
                              onNoAsistir={() => setPorNoAsistir(cita)}
                              onCancelar={() => setCancelando(cita)}
                            />
                          </div>
                        ) : (
                          <span className={styles.sinAcciones}>Sin acciones</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {citaEnFoco && (
        <DetalleCitaCalendario
          cita={citaEnFoco}
          ocupada={accion?.id === citaEnFoco._id}
          onCerrar={() => setCitaEnFoco(null)}
          onReprogramar={() => desdeDetalle(setReprogramando)}
          onCompletar={() => desdeDetalle(completarCita)}
          onNoAsistir={() => desdeDetalle(setPorNoAsistir)}
          onCancelar={() => desdeDetalle(setCancelando)}
        />
      )}

      {reprogramando && (
        <ReprogramarCitaFormulario
          cita={reprogramando}
          onGuardar={guardarReprogramacion}
          onCerrar={() => setReprogramando(null)}
        />
      )}

      {cancelando && (
        <CancelarCitaFormulario
          cita={cancelando}
          onGuardar={guardarCancelacion}
          onCerrar={() => setCancelando(null)}
        />
      )}

      {porNoAsistir && (
        <Confirmacion
          titulo="Marcar como no asistió"
          textoConfirmar="Marcar no asistió"
          cargando={accion?.id === porNoAsistir._id && accion?.tipo === 'noAsistio'}
          onConfirmar={confirmarNoAsistio}
          onCerrar={() => setPorNoAsistir(null)}
        >
          <p>
            La cita de <strong>{nombreClienteDeCita(porNoAsistir)}</strong> del{' '}
            {formatearFechaCita(porNoAsistir.fecha)} quedará marcada como{' '}
            <strong>no asistió</strong>.
          </p>
        </Confirmacion>
      )}
    </div>
  );
}
