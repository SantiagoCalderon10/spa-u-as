import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  aMinutos,
  formatearFranja,
  idDeProfesional,
  inicialesDe,
  nombreDeProfesional,
} from '../../utils/agenda';
import {
  claveDeHoy,
  idProfesionalDeCita,
  nombreClienteDeCita,
  nombreProfesionalDeCita,
  nombreServicioDeCita,
} from '../../utils/citas';
import {
  fechaDesdeClaveLocal,
  formatearFechaLarga,
  formatearHora,
} from '../../utils/reserva';
import styles from './CalendarioDiaCitas.module.css';

/* Alto de una hora en la cuadrícula. Con 64px el día completo cabe con scroll. */
const PX_HORA = 64;
const MINIMO_HORAS_VISIBLES = 6;
const APERTURA_POR_DEFECTO = 8 * 60;
const CIERRE_POR_DEFECTO = 20 * 60;
const GAP_MINIMO = 15;

const LEYENDA = [
  { estado: 'confirmada', etiqueta: 'Confirmada' },
  { estado: 'completada', etiqueta: 'Completada' },
  { estado: 'no_asistio', etiqueta: 'No asistió' },
  { estado: 'cancelada', etiqueta: 'Cancelada' },
];

function minutosAHora(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return `${String(horas).padStart(2, '0')}:${String(resto).padStart(2, '0')}`;
}

/**
 * Etiqueta corta del eje (`8 a. m.`). El eje mide 64 px: la hora completa en
 * formato largo no cabe con el tamaño de letra de la cuadrícula.
 */
function minutosAEtiqueta(minutos) {
  const horas = Math.floor(minutos / 60);
  const sufijo = horas < 12 ? 'a. m.' : 'p. m.';
  const horas12 = horas % 12 === 0 ? 12 : horas % 12;
  return `${horas12} ${sufijo}`;
}

function claveDesplazada(clave, dias) {
  const fecha = fechaDesdeClaveLocal(clave);
  if (!fecha) return clave;

  fecha.setDate(fecha.getDate() + dias);
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function textoDuracion(minutos) {
  if (!Number.isFinite(minutos) || minutos <= 0) return '';

  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (horas === 0) return `${resto} min`;
  if (resto === 0) return `${horas} h`;
  return `${horas} h ${resto} min`;
}

/**
 * Tramos libres dentro de un turno. `ocupados` son intervalos `[inicio, fin]`
 * en minutos; los que se salen del turno se recortan antes de restar.
 */
function huecosLibres(inicio, fin, ocupados) {
  const recortados = ocupados
    .map(([desde, hasta]) => [Math.max(desde, inicio), Math.min(hasta, fin)])
    .filter(([desde, hasta]) => hasta > desde)
    .sort((a, b) => a[0] - b[0]);

  const huecos = [];
  let cursor = inicio;

  recortados.forEach(([desde, hasta]) => {
    if (desde > cursor) huecos.push([cursor, desde]);
    cursor = Math.max(cursor, hasta);
  });

  if (cursor < fin) huecos.push([cursor, fin]);

  return huecos;
}

/**
 * Reparte citas que se solapan en carriles para que se vean una al lado de
 * otra, como en un calendario. Las citas no se solapan por regla de negocio,
 * pero una cancelada puede compartir franja con la cita que la reemplazó.
 */
function distribuirCarriles(citas) {
  const resultado = new Map();
  let grupo = [];
  let finGrupo = -1;

  const cerrarGrupo = () => {
    if (grupo.length === 0) return;

    const fines = [];

    grupo.forEach((cita) => {
      const inicio = aMinutos(cita.horaInicio);
      let carril = fines.findIndex((fin) => fin <= inicio);

      if (carril === -1) {
        carril = fines.length;
        fines.push(0);
      }

      fines[carril] = aMinutos(cita.horaFin);
      resultado.set(cita._id, { carril, carriles: 0 });
    });

    grupo.forEach((cita) => {
      const posicion = resultado.get(cita._id);
      posicion.carriles = fines.length;
    });

    grupo = [];
    finGrupo = -1;
  };

  [...citas]
    .sort(
      (a, b) =>
        aMinutos(a.horaInicio) - aMinutos(b.horaInicio) ||
        aMinutos(a.horaFin) - aMinutos(b.horaFin)
    )
    .forEach((cita) => {
      const inicio = aMinutos(cita.horaInicio);
      const fin = aMinutos(cita.horaFin);

      if (grupo.length > 0 && inicio >= finGrupo) cerrarGrupo();

      grupo.push(cita);
      finGrupo = Math.max(finGrupo, fin);
    });

  cerrarGrupo();

  return resultado;
}

function Esqueleto() {
  return (
    <div className={styles.esqueleto} role="status" aria-label="Cargando el calendario del día">
      <span className={styles.esqueletoColumna} />
      <span className={styles.esqueletoColumna} />
      <span className={styles.esqueletoColumna} />
    </div>
  );
}

export default function CalendarioDiaCitas({
  fecha,
  citas,
  horarios,
  profesionales,
  cargando = false,
  textoVacio,
  enlaceVacio = { to: '/admin/horarios', etiqueta: 'Configurar horarios' },
  onCambiarFecha,
  onGestionar,
}) {
  const hoy = claveDeHoy();
  const esHoy = fecha === hoy;

  const modelo = useMemo(() => {
    const fechaLocal = fechaDesdeClaveLocal(fecha);
    const diaSemana = fechaLocal ? fechaLocal.getDay() : new Date().getDay();

    const turnosDelDia = (horarios ?? []).filter(
      (horario) => Number(horario.diaSemana) === diaSemana
    );

    const mapa = new Map();

    const asegurar = (id, nombre) => {
      if (!id) return null;
      if (!mapa.has(id)) {
        mapa.set(id, {
          id,
          nombre: nombre || 'Profesional sin nombre',
          turnos: [],
          citas: [],
        });
      }

      const columna = mapa.get(id);
      if (nombre && (!columna.nombre || columna.nombre === 'Profesional sin nombre')) {
        columna.nombre = nombre;
      }
      return columna;
    };

    (profesionales ?? []).forEach((profesional) => {
      asegurar(profesional._id, nombreDeProfesional(profesional));
    });

    turnosDelDia.forEach((turno) => {
      const columna = asegurar(
        idDeProfesional(turno),
        nombreDeProfesional(turno.idProfesional)
      );
      if (columna) columna.turnos.push(turno);
    });

    (citas ?? []).forEach((cita) => {
      const columna = asegurar(
        idProfesionalDeCita(cita) || 'sin-profesional',
        nombreProfesionalDeCita(cita)
      );
      if (columna) columna.citas.push(cita);
    });

    const columnas = [...mapa.values()]
      .filter((columna) => columna.turnos.length > 0 || columna.citas.length > 0)
      .map((columna) => {
        const turnos = [...columna.turnos].sort(
          (a, b) => aMinutos(a.horaInicio) - aMinutos(b.horaInicio)
        );
        const citasOrdenadas = [...columna.citas].sort(
          (a, b) =>
            aMinutos(a.horaInicio) - aMinutos(b.horaInicio) ||
            aMinutos(a.horaFin) - aMinutos(b.horaFin)
        );
        const activas = citasOrdenadas.filter((cita) => cita.estado !== 'cancelada');

        const libres = turnos.flatMap((turno) => {
          const inicio = aMinutos(turno.horaInicio);
          const fin = aMinutos(turno.horaFin);

          return huecosLibres(
            inicio,
            fin,
            activas.map((cita) => [aMinutos(cita.horaInicio), aMinutos(cita.horaFin)])
          )
            .filter(([desde, hasta]) => hasta - desde >= GAP_MINIMO)
            .map(([desde, hasta]) => ({ desde, hasta }));
        });

        const minutosLibres = libres.reduce(
          (total, hueco) => total + (hueco.hasta - hueco.desde),
          0
        );

        const turnoTexto =
          turnos.length === 0
            ? 'Sin turno'
            : turnos.length === 1
              ? formatearFranja(turnos[0].horaInicio, turnos[0].horaFin)
              : `${turnos.length} turnos`;

        return {
          ...columna,
          turnos,
          citas: citasOrdenadas,
          libres,
          minutosLibres,
          turnoTexto,
          carriles: distribuirCarriles(citasOrdenadas),
        };
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

    const marcas = [];
    columnas.forEach((columna) => {
      columna.turnos.forEach((turno) => {
        marcas.push(aMinutos(turno.horaInicio), aMinutos(turno.horaFin));
      });
      columna.citas.forEach((cita) => {
        marcas.push(aMinutos(cita.horaInicio), aMinutos(cita.horaFin));
      });
    });

    let inicio = Math.min(...marcas);
    let fin = Math.max(...marcas);

    if (!Number.isFinite(inicio) || !Number.isFinite(fin)) {
      inicio = APERTURA_POR_DEFECTO;
      fin = CIERRE_POR_DEFECTO;
    }

    inicio = Math.max(0, Math.floor(inicio / 60) * 60);
    fin = Math.min(24 * 60, Math.ceil(fin / 60) * 60);

    if (fin - inicio < MINIMO_HORAS_VISIBLES * 60) {
      fin = Math.min(24 * 60, inicio + MINIMO_HORAS_VISIBLES * 60);
      inicio = Math.max(0, fin - MINIMO_HORAS_VISIBLES * 60);
    }

    const horas = [];
    for (let minuto = inicio; minuto <= fin; minuto += 60) {
      horas.push(minuto);
    }

    return { columnas, inicio, fin, horas };
  }, [citas, fecha, horarios, profesionales]);

  const alto = ((modelo.fin - modelo.inicio) / 60) * PX_HORA;
  const [ahora, setAhora] = useState(() => new Date());

  useEffect(() => {
    if (!esHoy) return undefined;

    setAhora(new Date());
    const temporizador = setInterval(() => setAhora(new Date()), 30000);
    return () => clearInterval(temporizador);
  }, [esHoy]);

  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const mostrarAhora =
    esHoy && minutosAhora >= modelo.inicio && minutosAhora <= modelo.fin;
  const posicionAhora = ((minutosAhora - modelo.inicio) / 60) * PX_HORA;

  const cambiarDia = (dias) => onCambiarFecha?.(claveDesplazada(fecha, dias));

  const posicion = (minutos) => ((minutos - modelo.inicio) / 60) * PX_HORA;

  const totalCitas = modelo.columnas.reduce((total, columna) => total + columna.citas.length, 0);

  return (
    <section className={styles.calendario} aria-label={`Agenda del ${formatearFechaLarga(fecha)}`}>
      <header className={styles.encabezado}>
        <div className={styles.navegacion}>
          <button
            type="button"
            className={styles.navBoton}
            onClick={() => cambiarDia(-1)}
            aria-label="Día anterior"
            title="Día anterior"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m14 6-6 6 6 6" />
            </svg>
          </button>

          <button
            type="button"
            className={`${styles.navBoton} ${styles.navHoy}`}
            onClick={() => onCambiarFecha?.(hoy)}
            disabled={esHoy}
          >
            Hoy
          </button>

          <button
            type="button"
            className={styles.navBoton}
            onClick={() => cambiarDia(1)}
            aria-label="Día siguiente"
            title="Día siguiente"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m10 6 6 6-6 6" />
            </svg>
          </button>
        </div>

        <div className={styles.fechaBloque}>
          <h2 className={styles.fecha}>
            {formatearFechaLarga(fecha)} de {String(fecha).slice(0, 4)}
          </h2>
          <p className={styles.resumenDia}>
            {modelo.columnas.length === 0
              ? 'Sin horarios configurados para este día'
              : totalCitas === 0
                ? 'Día libre: no hay citas agendadas'
                : `${totalCitas} ${totalCitas === 1 ? 'cita agendada' : 'citas agendadas'}${
                    modelo.columnas.length > 1
                      ? ` · ${modelo.columnas.length} profesionales`
                      : ''
                  }`}
          </p>
        </div>

        <ul className={styles.leyenda} aria-label="Estados de las citas">
          {LEYENDA.map(({ estado, etiqueta }) => (
            <li className={styles.leyendaItem} key={estado}>
              <span className={styles.leyendaPunto} data-estado={estado} aria-hidden="true" />
              {etiqueta}
            </li>
          ))}
        </ul>
      </header>

      {cargando ? (
        <Esqueleto />
      ) : modelo.columnas.length === 0 ? (
        <div className={styles.vacio}>
          <h3 className={styles.vacioTitulo}>No hay agenda para este día</h3>
          <p className={styles.vacioTexto}>
            {textoVacio ??
              `Ninguna profesional tiene horario ni citas el ${formatearFechaLarga(
                fecha
              )}. Configura sus turnos semanales o elige otro día en el calendario.`}
          </p>
          {enlaceVacio && (
            <Link className={styles.vacioBoton} to={enlaceVacio.to}>
              {enlaceVacio.etiqueta}
            </Link>
          )}
        </div>
      ) : (
        <div className={styles.marco}>
          <div
            className={styles.grilla}
            style={{
              // El ancho del eje y de cada columna vive en CSS: en el celular
              // se reducen para que quepan más profesionales sin desplazar.
              gridTemplateColumns: `var(--calendario-eje, 64px) repeat(${modelo.columnas.length}, minmax(var(--calendario-columna, 176px), 1fr))`,
              minWidth: `calc(var(--calendario-eje, 64px) + ${modelo.columnas.length} * var(--calendario-columna, 176px))`,
              '--px-hora': `${PX_HORA}px`,
            }}
          >
            <div className={styles.esquina} aria-hidden="true" />

            {modelo.columnas.map((columna) => (
              <div className={styles.colCabecera} key={columna.id}>
                <span className={styles.avatar} aria-hidden="true">
                  {inicialesDe(columna.nombre)}
                </span>
                <span className={styles.colTexto}>
                  <span className={styles.colNombre} title={columna.nombre}>
                    {columna.nombre}
                  </span>
                  <span className={styles.colMeta}>
                    {columna.turnoTexto}
                    {columna.citas.length > 0 &&
                      ` · ${columna.citas.length} ${
                        columna.citas.length === 1 ? 'cita' : 'citas'
                      }`}
                    {columna.minutosLibres > 0 &&
                      ` · ${textoDuracion(columna.minutosLibres)} libres`}
                  </span>
                </span>
              </div>
            ))}

            <div className={styles.eje} style={{ height: `${alto}px` }} aria-hidden="true">
              {modelo.horas.map((minuto) => (
                <span
                  className={styles.horaEtiqueta}
                  key={minuto}
                  style={{ top: `${posicion(minuto)}px` }}
                >
                  {minutosAEtiqueta(minuto)}
                </span>
              ))}

              {mostrarAhora && (
                <span className={styles.ahoraEtiqueta} style={{ top: `${posicionAhora}px` }}>
                  {formatearHora(minutosAHora(minutosAhora))}
                </span>
              )}
            </div>

            {modelo.columnas.map((columna) => (
              <div className={styles.columna} style={{ height: `${alto}px` }} key={columna.id}>
                <span className={styles.rejillaHoraria} aria-hidden="true" />

                {columna.turnos.map((turno) => {
                  const desde = aMinutos(turno.horaInicio);
                  const hasta = aMinutos(turno.horaFin);

                  return (
                    <span
                      className={styles.turno}
                      key={turno._id}
                      style={{
                        top: `${posicion(desde)}px`,
                        height: `${((hasta - desde) / 60) * PX_HORA}px`,
                      }}
                      aria-hidden="true"
                    />
                  );
                })}

                {columna.libres.map((hueco, indice) => (
                  <span
                    className={styles.libre}
                    key={`libre-${columna.id}-${indice}`}
                    style={{
                      top: `${posicion(hueco.desde)}px`,
                      height: `${((hueco.hasta - hueco.desde) / 60) * PX_HORA}px`,
                    }}
                  >
                    <span>Libre · {textoDuracion(hueco.hasta - hueco.desde)}</span>
                  </span>
                ))}

                {columna.citas.map((cita) => {
                  const desde = aMinutos(cita.horaInicio);
                  const hasta = aMinutos(cita.horaFin);
                  const duracion = hasta - desde;
                  const compacta = Number.isFinite(duracion) && duracion <= 45;
                  const carril = columna.carriles.get(cita._id) ?? { carril: 0, carriles: 1 };
                  const nombre = nombreClienteDeCita(cita);
                  const servicio = nombreServicioDeCita(cita);
                  const ancho = 100 / carril.carriles;
                  const horaEtiqueta = compacta
                    ? Number.isFinite(desde)
                      ? minutosAHora(desde)
                      : formatearHora(cita.horaInicio)
                    : `${formatearHora(cita.horaInicio)} – ${formatearHora(cita.horaFin)}`;

                  return (
                    <button
                      type="button"
                      className={styles.cita}
                      data-estado={cita.estado}
                      data-compacta={compacta ? 'true' : undefined}
                      key={cita._id}
                      onClick={() => onGestionar?.(cita)}
                      style={{
                        top: `${posicion(desde)}px`,
                        height: `${Math.max((duracion / 60) * PX_HORA - 2, 26)}px`,
                        left: `calc(${carril.carril * ancho}% + 5px)`,
                        width: `calc(${ancho}% - 10px)`,
                      }}
                      title={`${nombre} · ${servicio} · ${formatearHora(
                        cita.horaInicio
                      )} – ${formatearHora(cita.horaFin)}`}
                      aria-label={`${nombre}, ${servicio}, de ${formatearHora(
                        cita.horaInicio
                      )} a ${formatearHora(cita.horaFin)}. Ver detalle y acciones.`}
                    >
                      <span className={styles.citaHora}>{horaEtiqueta}</span>
                      <span className={styles.citaCliente}>{nombre}</span>
                      <span className={styles.citaServicio}>{servicio}</span>
                    </button>
                  );
                })}

                {mostrarAhora && (
                  <span
                    className={styles.ahoraLinea}
                    style={{ top: `${posicionAhora}px` }}
                    aria-hidden="true"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
