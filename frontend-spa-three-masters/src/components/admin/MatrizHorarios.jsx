import { useMemo } from 'react';
import {
  aMinutos,
  duracionFranja,
  formatearDuracionFranja,
  formatearFranja,
  idDeProfesional,
  inicialesDe,
} from '../../utils/agenda';
import styles from './MatrizHorarios.module.css';

function IconoMas() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/**
 * Una franja con sus dos acciones. Se usa igual en la tabla semanal y en las
 * tarjetas: ambas vistas comparten datos y manejadores, solo cambia el layout.
 */
function ChipFranja({ horario, dia, fila, onEditar, onEliminar }) {
  const rango = formatearFranja(horario.horaInicio, horario.horaFin);
  const duracion = formatearDuracionFranja(horario.horaInicio, horario.horaFin);

  return (
    <div className={styles.franja}>
      <button
        type="button"
        className={styles.chip}
        onClick={() => onEditar(horario)}
        title="Editar franja"
        aria-label={`Editar la franja del ${dia.etiqueta} de ${rango} de ${fila.nombre}`}
      >
        <span className={styles.chipHoras}>{rango}</span>
        <span className={styles.chipDuracion}>{duracion}</span>
      </button>
      <button
        type="button"
        className={styles.botonEliminar}
        onClick={() => onEliminar(horario)}
        title="Eliminar franja"
        aria-label={`Eliminar la franja del ${dia.etiqueta} de ${rango} de ${fila.nombre}`}
      >
        ×
      </button>
    </div>
  );
}

function BotonAgregar({ fila, dia, onNueva }) {
  return (
    <button
      type="button"
      className={styles.botonAgregar}
      onClick={() => onNueva(fila, dia)}
      title={`Agregar franja el ${dia.etiqueta}`}
      aria-label={`Agregar franja el ${dia.etiqueta} para ${fila.nombre}`}
    >
      <IconoMas />
      <span>Agregar</span>
    </button>
  );
}

function formatearMinutos(minutos) {
  if (minutos <= 0) return '0 h';

  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;

  if (horas === 0) return `${resto} min`;
  if (resto === 0) return `${horas} h`;
  return `${horas} h ${resto} min`;
}

/**
 * Resumen semanal por profesional para la cabecera de cada tarjeta:
 * cuántas franjas hay y cuántas horas suman los días visibles.
 */
function resumenDe(franjasPorCelda, fila, dias) {
  let total = 0;
  let minutos = 0;

  dias.forEach((dia) => {
    const lista = franjasPorCelda.get(`${fila.id}:${dia.valor}`) ?? [];
    total += lista.length;
    lista.forEach((horario) => {
      minutos += Math.max(duracionFranja(horario.horaInicio, horario.horaFin), 0);
    });
  });

  return { total, minutos };
}

/**
 * Vista semanal de las franjas: una fila por profesional y una columna por día.
 * Las franjas se derivan de los mismos datos que la vista de lista, así que no
 * hay lógica de negocio nueva ni cambios en el backend.
 *
 * En pantallas estrechas la tabla horizontal se reemplaza por una tarjeta por
 * profesional con sus días apilados: sin scroll lateral ni arrastre.
 */
export default function MatrizHorarios({ filas, dias, franjas, onEditar, onNueva, onEliminar }) {
  const franjasPorCelda = useMemo(() => {
    const mapa = new Map();

    franjas.forEach((horario) => {
      const clave = `${idDeProfesional(horario)}:${Number(horario.diaSemana)}`;
      if (!mapa.has(clave)) mapa.set(clave, []);
      mapa.get(clave).push(horario);
    });

    mapa.forEach((lista) =>
      lista.sort((a, b) => aMinutos(a.horaInicio) - aMinutos(b.horaInicio))
    );

    return mapa;
  }, [franjas]);

  return (
    <>
      <div className={styles.envoltura}>
        <table className={styles.tabla}>
          <caption className={styles.srOnly}>
            Franjas horarias semanales por profesional
          </caption>
          <thead>
            <tr>
              <th scope="col" className={styles.colProfesional}>
                Profesional
              </th>
              {dias.map((dia) => (
                <th scope="col" key={dia.valor}>
                  {dia.etiqueta}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((fila) => (
              <tr key={fila.id}>
                <th scope="row" className={styles.celdaProfesional}>
                  <span className={styles.profesional}>
                    <span className={styles.avatar} aria-hidden="true">
                      {inicialesDe(fila.nombre)}
                    </span>
                    <span className={styles.datosProfesional}>
                      <span className={styles.nombreProfesional}>{fila.nombre}</span>
                      {!fila.existe && <span className={styles.sinPerfil}>Sin perfil</span>}
                    </span>
                  </span>
                </th>

                {dias.map((dia) => {
                  const lista = franjasPorCelda.get(`${fila.id}:${dia.valor}`) ?? [];

                  return (
                    <td key={dia.valor} className={styles.celda}>
                      <div className={styles.contenidoCelda}>
                        {lista.map((horario) => (
                          <ChipFranja
                            key={horario._id}
                            horario={horario}
                            dia={dia}
                            fila={fila}
                            onEditar={onEditar}
                            onEliminar={onEliminar}
                          />
                        ))}

                        {fila.existe && (
                          <BotonAgregar fila={fila} dia={dia} onNueva={onNueva} />
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className={styles.movil}>
        {filas.map((fila) => {
          const resumen = resumenDe(franjasPorCelda, fila, dias);

          return (
            <li className={styles.tarjeta} key={fila.id}>
              <header className={styles.tarjetaCabecera}>
                <span className={styles.avatar} aria-hidden="true">
                  {inicialesDe(fila.nombre)}
                </span>
                <span className={styles.datosProfesional}>
                  <span className={styles.nombreProfesional}>{fila.nombre}</span>
                  {!fila.existe && <span className={styles.sinPerfil}>Sin perfil</span>}
                </span>
                <span className={styles.tarjetaMeta}>
                  {resumen.total === 0
                    ? 'Sin franjas'
                    : `${resumen.total} ${resumen.total === 1 ? 'franja' : 'franjas'} · ${formatearMinutos(
                        resumen.minutos
                      )}`}
                </span>
              </header>

              <ul className={styles.dias}>
                {dias.map((dia) => {
                  const lista = franjasPorCelda.get(`${fila.id}:${dia.valor}`) ?? [];

                  return (
                    <li className={styles.dia} key={dia.valor}>
                      <span className={styles.diaEtiqueta}>{dia.etiqueta}</span>

                      <div className={styles.diaFranjas}>
                        {lista.map((horario) => (
                          <ChipFranja
                            key={horario._id}
                            horario={horario}
                            dia={dia}
                            fila={fila}
                            onEditar={onEditar}
                            onEliminar={onEliminar}
                          />
                        ))}

                        {lista.length === 0 && <span className={styles.diaVacio}>Sin horario</span>}

                        {fila.existe && (
                          <BotonAgregar fila={fila} dia={dia} onNueva={onNueva} />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </>
  );
}
