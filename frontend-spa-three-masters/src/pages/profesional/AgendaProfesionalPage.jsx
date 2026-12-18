import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  IconoSol,
} from '../../components/admin/IconosKpi';
import MenuAccionesCita from '../../components/admin/MenuAccionesCita';
import TextoExpandible from '../../components/TextoExpandible';
import { useCitasProfesional } from '../../hooks/useCitasProfesional';
import { useHorarios } from '../../hooks/useHorarios';
import { useMiPerfilProfesional } from '../../hooks/useMiPerfilProfesional';
import {
  DIAS_SEMANA,
  aMinutos,
  duracionFranja,
  formatearDuracionFranja,
  formatearFranja,
  inicialesDe,
} from '../../utils/agenda';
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
} from '../../utils/reserva';
import page from '../admin/AdminPage.module.css';
import tabla from '../admin/CitasAdmin.module.css';
import styles from './AgendaProfesional.module.css';

const CLASES_ESTADO = {
  confirmada: tabla.estadoConfirmada,
  cancelada: tabla.estadoCancelada,
  completada: tabla.estadoCompletada,
  noAsistio: tabla.estadoNoAsistio,
  neutro: tabla.estadoNeutro,
};

/* Preferencia de vista de las citas, igual que en el panel administrativo. */
const CLAVE_VISTA = 'three-masters:agenda-profesional-vista';

function vistaInicial() {
  try {
    const guardada = window.localStorage.getItem(CLAVE_VISTA);
    if (guardada === 'tabla' || guardada === 'lista') return 'tabla';
    if (guardada === 'calendario') return 'calendario';
  } catch {
    // Almacenamiento bloqueado: la tabla sigue siendo el punto de entrada.
  }

  // Tabla primero: la lista aparece enseguida junto al calendario lateral.
  return 'tabla';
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
      className={tabla.iconoBusqueda}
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

function IconoReloj() {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 1.8" />
    </svg>
  );
}

function EsqueletoHorario() {
  return (
    <div className={styles.esqueletoSemana} aria-hidden="true">
      {Array.from({ length: 7 }).map((_, indice) => (
        <span className={`${page.esqueleto} ${styles.esqueletoDia}`} key={indice} />
      ))}
    </div>
  );
}

function EsqueletoTabla() {
  return (
    <>
      {Array.from({ length: 4 }).map((_, indice) => (
        <tr className={tabla.filaEsqueleto} key={indice} aria-hidden="true">
          <td>
            <span className={tabla.esqueletoTextos}>
              <span className={`${page.esqueleto} ${tabla.esqueletoNombre}`} />
              <span className={`${page.esqueleto} ${tabla.esqueletoCorto}`} />
            </span>
          </td>
          <td>
            <span className={`${page.esqueleto} ${tabla.esqueletoNombre}`} />
          </td>
          <td>
            <span className={`${page.esqueleto} ${tabla.esqueletoCorto}`} />
          </td>
          <td>
            <span className={`${page.esqueleto} ${tabla.esqueletoNombre}`} />
          </td>
          <td>
            <span className={`${page.esqueleto} ${tabla.esqueletoEstado}`} />
          </td>
          <td>
            <span className={`${page.esqueleto} ${tabla.esqueletoAcciones}`} />
          </td>
        </tr>
      ))}
    </>
  );
}

export default function AgendaProfesionalPage() {
  const {
    perfil,
    cargando: cargandoPerfil,
    error: errorPerfil,
    recargar: recargarPerfil,
  } = useMiPerfilProfesional();

  const idProfesional = perfil?._id;
  const {
    horarios,
    cargando: cargandoHorarios,
    error: errorHorarios,
    recargar: recargarHorarios,
  } = useHorarios({ idProfesional, activo: Boolean(idProfesional) });

  const {
    citas,
    cargando: cargandoCitas,
    error: errorCitas,
    recargar: recargarCitas,
    cancelar,
    completar,
    marcarNoAsistio,
  } = useCitasProfesional();

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroFecha, setFiltroFecha] = useState('todas');
  const [vista, setVista] = useState(vistaInicial);
  const [parametros, setParametros] = useSearchParams();
  const fechaSolicitada = parametros.get('fecha');
  const citaSolicitada = parametros.get('cita');
  // Un día elegido sirve a la tabla como filtro y al calendario como fecha visible.
  const [fechaSeleccionada, setFechaSeleccionada] = useState(() =>
    /^\d{4}-\d{2}-\d{2}$/.test(fechaSolicitada ?? '') ? fechaSolicitada : ''
  );
  const [citaEnFoco, setCitaEnFoco] = useState(null);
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

  // Los avisos enlazan con `?cita=…` y, cuando viene fecha, con `?fecha=…`.
  // Se consume solo `cita`: dejarla en la URL volvería a abrir el diálogo al cerrarlo.
  useEffect(() => {
    if (!citaSolicitada || cargandoCitas) return;
    const encontrada = citas.find((cita) => String(cita._id) === citaSolicitada);
    if (!encontrada) return;
    setCitaEnFoco(encontrada);
    setFiltroFecha('todas');
    setFechaSeleccionada(claveFechaDeCita(encontrada));

    const restantes = new URLSearchParams(parametros);
    restantes.delete('cita');
    setParametros(restantes, { replace: true });
  }, [citaSolicitada, citas, cargandoCitas, parametros, setParametros]);

  const cerrarAviso = useCallback(() => setAviso(null), []);

  const hoy = claveDeHoy();
  const total = citas.length;
  const confirmadas = citas.filter((cita) => cita.estado === 'confirmada').length;
  const deHoy = citas.filter((cita) => esCitaDeHoy(cita, hoy)).length;

  const minutosSemanales = horarios.reduce(
    (acumulado, horario) =>
      acumulado + Math.max(duracionFranja(horario.horaInicio, horario.horaFin), 0),
    0
  );

  const diasConHorario = useMemo(() => {
    const mapa = new Map(DIAS_SEMANA.map((dia) => [dia.valor, []]));

    horarios.forEach((horario) => {
      const dia = Number(horario.diaSemana);
      if (mapa.has(dia)) mapa.get(dia).push(horario);
    });

    return DIAS_SEMANA.map((dia) => ({
      ...dia,
      franjas: [...mapa.get(dia.valor)].sort(
        (a, b) => aMinutos(a.horaInicio) - aMinutos(b.horaInicio)
      ),
    }));
  }, [horarios]);

  const fechaCalendario = fechaSeleccionada || hoy;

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

    // Misma lectura cronológica que en el panel administrativo.
    return lista.sort((a, b) => {
      const claveA = `${claveFechaDeCita(a)}T${a.horaInicio || '00:00'}`;
      const claveB = `${claveFechaDeCita(b)}T${b.horaInicio || '00:00'}`;
      return claveA.localeCompare(claveB);
    });
  }, [citas, busqueda, filtroEstado, filtroFecha, fechaSeleccionada]);

  /* Citas del día visible, con la búsqueda y el estado que ya están elegidos. */
  const citasCalendario = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return citas
      .filter((cita) => claveFechaDeCita(cita) === fechaCalendario)
      .filter((cita) => filtroEstado === 'todos' || cita.estado === filtroEstado)
      .filter((cita) => !termino || textoBuscableDeCita(cita).includes(termino))
      .sort((a, b) => (a.horaInicio || '00:00').localeCompare(b.horaInicio || '00:00'));
  }, [citas, fechaCalendario, filtroEstado, busqueda]);

  /* Una sola columna: la agenda de la profesional que tiene la sesión. */
  const profesionalesCalendario = useMemo(() => (perfil ? [perfil] : []), [perfil]);

  const hayFiltros =
    busqueda.trim() !== '' ||
    filtroEstado !== 'todos' ||
    filtroFecha !== 'todas' ||
    fechaSeleccionada !== '';

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroEstado('todos');
    setFiltroFecha('todas');
    setFechaSeleccionada('');
  };

  /** En tabla el día conmuta el filtro; en calendario es la fecha visible. */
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

  const recargarTodo = useCallback(() => {
    recargarPerfil();
    recargarHorarios();
    recargarCitas();
  }, [recargarPerfil, recargarHorarios, recargarCitas]);

  const guardarCancelacion = async (motivo) => {
    if (!cancelando) return;

    const cita = cancelando;
    await cancelar(cita._id, motivo);

    setAviso({
      tipo: 'exito',
      mensaje: `La cita de ${nombreClienteDeCita(cita)} quedó cancelada.`,
    });
  };

  /* El detalle se cierra antes de abrir el formulario: los diálogos no se apilan. */
  const cancelarDesdeDetalle = () => {
    const cita = citaEnFoco;
    setCitaEnFoco(null);
    if (cita) setCancelando(cita);
  };

  const ejecutar = useCallback(async (cita, tipo, operacion, mensaje) => {
    setAccion({ id: cita._id, tipo });
    let exito = false;

    try {
      await operacion();
      setAviso({ tipo: 'exito', mensaje });
      exito = true;
    } catch (error) {
      setAviso({
        tipo: 'error',
        mensaje: mensajeDeError(error, 'No pudimos actualizar la cita.'),
      });
    } finally {
      setAccion(null);
    }

    return exito;
  }, []);

  const completarCita = (cita) => {
    ejecutar(
      cita,
      'completar',
      () => completar(cita._id),
      `La cita de ${nombreClienteDeCita(cita)} quedó marcada como completada.`
    );
  };

  const completarDesdeDetalle = () => {
    const cita = citaEnFoco;
    setCitaEnFoco(null);
    if (cita) completarCita(cita);
  };

  const noAsistioDesdeDetalle = () => {
    const cita = citaEnFoco;
    setCitaEnFoco(null);
    if (cita) setPorNoAsistir(cita);
  };

  const guardarNoAsistio = async () => {
    if (!porNoAsistir) return;
    const cita = porNoAsistir;

    const exito = await ejecutar(
      cita,
      'noAsistio',
      () => marcarNoAsistio(cita._id),
      `La cita de ${nombreClienteDeCita(cita)} quedó marcada como no asistida.`
    );
    if (exito) setPorNoAsistir(null);
  };

  const nombrePerfil = perfil?.idUsuario?.nombrecompleto;
  const hayError = errorPerfil || errorHorarios || errorCitas;

  return (
    <div className={page.pagina}>
      <header className={page.cabecera}>
        <div className={page.tituloBloque}>
          <h1 className={page.titulo}>MI AGENDA</h1>
          <p className={page.intro}>
            {nombrePerfil
              ? `Hola, ${nombrePerfil}. Consulta tu horario semanal y las citas asignadas a tu agenda.`
              : 'Consulta tu horario semanal y las citas asignadas a tu agenda.'}
          </p>
        </div>

        <div className={tabla.accionesCabecera}>
          <div className={tabla.vistaSelector} role="group" aria-label="Cómo ver mis citas">
            <button
              type="button"
              className={`${tabla.vistaBoton} ${
                vista === 'tabla' ? tabla.vistaBotonActiva : ''
              }`}
              onClick={() => setVista('tabla')}
              aria-pressed={vista === 'tabla'}
            >
              <IconoVistaTabla />
              Tabla
            </button>
            <button
              type="button"
              className={`${tabla.vistaBoton} ${
                vista === 'calendario' ? tabla.vistaBotonActiva : ''
              }`}
              onClick={() => {
                setFiltroFecha('todas');
                setVista('calendario');
              }}
              aria-pressed={vista === 'calendario'}
            >
              <IconoVistaCalendario />
              Calendario
            </button>
          </div>

          <Boton
            variante="secundario"
            onClick={recargarTodo}
            cargando={cargandoPerfil || cargandoHorarios || cargandoCitas}
          >
            <IconoReloj />
            Actualizar
          </Boton>
        </div>
      </header>

      <dl className={page.resumen} aria-label="Resumen de mi agenda">
        <div className={page.resumenItem}>
          <dt>Mis citas</dt>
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
          <dt>Horas por semana</dt>
          <dd>
            <IconoReloj />
            {minutosSemanales > 0
              ? `${Math.round((minutosSemanales / 60) * 10) / 10} h`
              : '—'}
          </dd>
        </div>
      </dl>

      <Aviso tipo={aviso?.tipo} mensaje={aviso?.mensaje} onCerrar={cerrarAviso} />

      {hayError && (
        <div className={page.errorCarga} role="alert">
          <div>
            <strong>No pudimos sincronizar tu agenda.</strong>
            <p>{errorPerfil || errorHorarios || errorCitas}</p>
          </div>
          <Boton tamano="sm" onClick={recargarTodo}>
            Reintentar
          </Boton>
        </div>
      )}

      <section className={styles.panel} aria-label="Mi horario semanal">
        <header className={styles.panelCabecera}>
          <div>
            <h2 className={styles.panelTitulo}>Horario semanal</h2>
            <p className={styles.panelTexto}>
              Estas son las franjas que administración definió para ti.
            </p>
          </div>
          <span className={styles.panelMeta}>
            {horarios.length} {horarios.length === 1 ? 'franja' : 'franjas'}
          </span>
        </header>

        {cargandoPerfil || cargandoHorarios ? (
          <EsqueletoHorario />
        ) : horarios.length === 0 ? (
          <div className={styles.vacioPanel}>
            <p className={styles.vacioTexto}>
              Todavía no tienes horario asignado. Pídele a administración que registre tus
              franjas semanales.
            </p>
          </div>
        ) : (
          <ul className={styles.semana}>
            {diasConHorario.map((dia) => (
              <li
                className={`${styles.dia} ${dia.franjas.length === 0 ? styles.diaLibre : ''}`}
                key={dia.valor}
              >
                <span className={styles.diaNombre}>{dia.etiqueta}</span>

                <div className={styles.franjas}>
                  {dia.franjas.length === 0 ? (
                    <span className={styles.libre}>Libre</span>
                  ) : (
                    dia.franjas.map((franja) => (
                      <span className={styles.franja} key={franja._id}>
                        <span className={styles.franjaHoras}>
                          {formatearFranja(franja.horaInicio, franja.horaFin)}
                        </span>
                        <span className={styles.franjaDuracion}>
                          {formatearDuracionFranja(franja.horaInicio, franja.horaFin)}
                        </span>
                      </span>
                    ))
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className={`${tabla.panel} ${tabla.panelAgenda}`}
        aria-label="Mis citas"
      >
        <aside className={tabla.columnaCalendario} aria-label="Calendario de mis citas">
          <CalendarioFiltroCitas
            valor={vista === 'calendario' ? fechaCalendario : fechaSeleccionada}
            onElegir={alternarFecha}
            conteoPorDia={conteoPorDia}
          />
        </aside>

        <div className={tabla.herramientas}>
          <div className={tabla.busqueda}>
            <IconoBuscar />
            <input
              type="search"
              className={tabla.entradaBusqueda}
              placeholder="Buscar por clienta, teléfono o servicio"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              aria-label="Buscar mis citas"
            />
          </div>

          <div className={tabla.selector}>
            <select
              className={tabla.select}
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
            <span className={tabla.iconoSelector} aria-hidden="true">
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
            <div className={tabla.selector}>
              <select
                className={tabla.select}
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
              <span className={tabla.iconoSelector} aria-hidden="true">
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
            <span className={tabla.etiquetaFiltroFecha}>
              <IconoCalendario />
              {formatearFechaLarga(fechaSeleccionada)}
              <button
                type="button"
                className={tabla.etiquetaFiltroFechaBoton}
                onClick={() => setFechaSeleccionada('')}
                aria-label={`Quitar el filtro del ${formatearFechaLarga(fechaSeleccionada)}`}
                title="Quitar filtro de fecha"
              >
                ×
              </button>
            </span>
          )}

          {vista === 'tabla' && (
            <p className={tabla.resultado} aria-live="polite">
              {hayFiltros
                ? `${filtrados.length} de ${total} citas`
                : `${total} ${total === 1 ? 'cita' : 'citas'}`}
            </p>
          )}
        </div>

        {errorCitas ? null : vista === 'calendario' ? (
          <CalendarioDiaCitas
            fecha={fechaCalendario}
            citas={citasCalendario}
            horarios={horarios}
            profesionales={profesionalesCalendario}
            cargando={cargandoCitas || cargandoPerfil || cargandoHorarios}
            onCambiarFecha={alternarFecha}
            onGestionar={setCitaEnFoco}
            textoVacio={`No tienes turno ni citas el ${formatearFechaLarga(
              fechaCalendario
            )}. Elige otro día en el calendario o pídele a administración que revise tus franjas semanales.`}
            enlaceVacio={null}
          />
        ) : cargandoCitas ? (
          <>
            <p className={page.srOnly} role="status">
              Cargando citas…
            </p>
            <div className={tabla.tablaEnvoltura}>
              <table className={tabla.tabla}>
                <thead>
                  <tr>
                    <th scope="col">Cita</th>
                    <th scope="col">Clienta</th>
                    <th scope="col">Servicio</th>
                    <th scope="col">Profesional</th>
                    <th scope="col">Estado</th>
                    <th scope="col" className={tabla.colAcciones}>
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
          <div className={tabla.vacioPanel}>
            <div className={page.vacio}>
              <h2 className={page.vacioTitulo}>Todavía no tienes citas</h2>
              <p className={page.vacioTexto}>
                Cuando una clienta agende contigo, su cita aparecerá aquí para que puedas
                gestionarla.
              </p>
            </div>
          </div>
        ) : filtrados.length === 0 ? (
          <div className={tabla.vacioPanel}>
            <div className={`${page.vacio} ${page.vacioCompacto}`}>
              <h2 className={page.vacioTitulo}>
                {fechaSeleccionada ? 'Sin citas ese día' : 'Ninguna cita coincide'}
              </h2>
              <p className={page.vacioTexto}>
                {fechaSeleccionada
                  ? `No tienes citas agendadas el ${formatearFechaLarga(
                      fechaSeleccionada
                    )}. Elige otro día en el calendario o vuelve a tu agenda completa.`
                  : 'Prueba con otro término o quita los filtros para ver tu agenda completa.'}
              </p>
              <div className={page.vacioAcciones}>
                <Boton onClick={limpiarFiltros}>
                  {fechaSeleccionada ? 'Ver toda mi agenda' : 'Limpiar filtros'}
                </Boton>
              </div>
            </div>
          </div>
        ) : (
          <div className={tabla.tablaEnvoltura}>
            <table className={tabla.tabla}>
              <caption className={page.srOnly}>Citas asignadas a mi agenda</caption>
              <thead>
                <tr>
                  <th scope="col">Cita</th>
                  <th scope="col">Clienta</th>
                  <th scope="col">Servicio</th>
                  <th scope="col">Profesional</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className={tabla.colAcciones}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((cita) => {
                  const estado = etiquetaEstado(cita.estado);
                  const claseEstado = CLASES_ESTADO[estado.tono] ?? tabla.estadoNeutro;
                  const nombre = nombreClienteDeCita(cita);
                  const telefono = telefonoClienteDeCita(cita);
                  const confirmada = cita.estado === 'confirmada';
                  const ocupada = accion?.id === cita._id;

                  return (
                    <tr className={tabla.fila} key={cita._id}>
                      <th scope="row" className={tabla.celdaCita}>
                        <span className={tabla.fecha}>{formatearFechaCita(cita.fecha)}</span>
                        <span className={tabla.hora}>{resumenHorarioCita(cita)}</span>
                      </th>

                      <td data-etiqueta="Clienta">
                        <div className={tabla.persona}>
                          <span className={tabla.avatar} aria-hidden="true">
                            {inicialesDe(nombre)}
                          </span>
                          <span className={tabla.personaTexto}>
                            <span className={tabla.nombre}>{nombre}</span>
                            {telefono ? (
                              <a
                                className={tabla.telefono}
                                href={`tel:${telefono.replace(/\s+/g, '')}`}
                              >
                                {telefono}
                              </a>
                            ) : (
                              <span className={tabla.telefono}>Sin teléfono</span>
                            )}
                          </span>
                        </div>
                      </td>

                      <td data-etiqueta="Servicio">
                        <span className={tabla.celdaContenido}>
                          <span className={tabla.servicio}>{nombreServicioDeCita(cita)}</span>
                          <span className={tabla.precio}>
                            {formatearPrecio(precioServicioDeCita(cita))}
                          </span>
                        </span>
                      </td>

                      <td data-etiqueta="Profesional">
                        <span className={tabla.profesional}>
                          {nombreProfesionalDeCita(cita)}
                        </span>
                      </td>

                      <td data-etiqueta="Estado">
                        <span className={tabla.celdaContenido}>
                          <span className={`${tabla.estadoBadge} ${claseEstado}`}>
                            <span className={tabla.punto} aria-hidden="true" />
                            {estado.etiqueta}
                          </span>
                          {cita.estado === 'cancelada' && cita.motivoCancelacion && (
                            <TextoExpandible
                              texto={cita.motivoCancelacion}
                              lineas={2}
                              className={tabla.motivo}
                            />
                          )}
                        </span>
                      </td>

                      <td className={tabla.celdaAcciones}>
                        {confirmada ? (
                          <div className={tabla.acciones}>
                            <MenuAccionesCita
                              nombre={nombre}
                              ocupada={ocupada}
                              accion={accion}
                              onCompletar={() => completarCita(cita)}
                              onNoAsistir={() => setPorNoAsistir(cita)}
                              onCancelar={() => setCancelando(cita)}
                            />
                          </div>
                        ) : (
                          <span className={tabla.sinAcciones}>Sin acciones</span>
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
          onCancelar={cancelarDesdeDetalle}
          onCompletar={completarDesdeDetalle}
          onNoAsistir={noAsistioDesdeDetalle}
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
          titulo="Marcar como no asistida"
          cargando={accion?.id === porNoAsistir._id && accion?.tipo === 'noAsistio'}
          textoConfirmar="Marcar no asistida"
          onConfirmar={guardarNoAsistio}
          onCerrar={() => setPorNoAsistir(null)}
        >
          <p>
            La cita de <strong>{nombreClienteDeCita(porNoAsistir)}</strong> quedará marcada como
            “no asistió”. Administración recibirá el aviso.
          </p>
        </Confirmacion>
      )}
    </div>
  );
}
