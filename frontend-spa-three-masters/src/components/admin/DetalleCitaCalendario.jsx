import { useConfiguracion } from '../../context/ConfiguracionContext';
import { formatearPrecio } from '../../utils/catalogo';
import {
  claveFechaDeCita,
  nombreClienteDeCita,
  nombreProfesionalDeCita,
  nombreServicioDeCita,
  precioServicioDeCita,
  resumenHorarioCita,
  telefonoClienteDeCita,
} from '../../utils/citas';
import {
  enlaceWhatsApp,
  etiquetaEstado,
  formatearFechaCita,
  mensajeCitaCancelada,
  mensajeRecordatorioCita,
} from '../../utils/reserva';
import Boton from './Boton';
import Dialogo from './Dialogo';
import formulario from './Formulario.module.css';
import styles from './DetalleCitaCalendario.module.css';

function IconoWhatsApp() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.6-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.1-.2 0-.4.1-.5l.4-.5c.1-.2.1-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3a3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.5.6 2.1.5 2.8.4.4-.1 1.5-.6 1.7-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.4-.2Z" />
    </svg>
  );
}

/**
 * Detalle de una cita abierta desde la vista de calendario. Reúne la
 * información que la clienta necesita confirmar y las mismas acciones del
 * menú de la tabla, más el aviso por WhatsApp asistido.
 *
 * Cada acción se pinta solo si llega su manejador: la agenda del profesional
 * reutiliza este detalle con cancelar, completar y no asistir, pero sin
 * reprogramar, que queda reservada a administración.
 */
export default function DetalleCitaCalendario({
  cita,
  ocupada = false,
  onCerrar,
  onReprogramar,
  onCompletar,
  onNoAsistir,
  onCancelar,
}) {
  const { contenido } = useConfiguracion();

  const estado = etiquetaEstado(cita.estado);
  const confirmada = cita.estado === 'confirmada';
  const cancelada = cita.estado === 'cancelada';
  const telefono = telefonoClienteDeCita(cita);

  const datosMensaje = {
    nombre: nombreClienteDeCita(cita),
    servicio: nombreServicioDeCita(cita),
    profesional: nombreProfesionalDeCita(cita),
    fecha: claveFechaDeCita(cita),
    hora: cita.horaInicio,
    negocio: contenido.marca.nombre,
  };

  /* Después de cancelar desde la agenda también se puede avisar del motivo. */
  const mensaje = cancelada
    ? mensajeCitaCancelada({ ...datosMensaje, motivo: cita.motivoCancelacion })
    : mensajeRecordatorioCita(datosMensaje);
  const puedeAvisar = telefono !== '' && (confirmada || cancelada);

  return (
    <Dialogo
      titulo={nombreClienteDeCita(cita)}
      descripcion={`${formatearFechaCita(cita.fecha)} · ${resumenHorarioCita(cita)}`}
      onCerrar={onCerrar}
      ancho="sm"
    >
      <div className={formulario.formulario}>
        <dl className={styles.datos}>
          <div className={styles.dato}>
            <dt>Servicio</dt>
            <dd>
              {nombreServicioDeCita(cita)}
              <span className={styles.precio}>{formatearPrecio(precioServicioDeCita(cita))}</span>
            </dd>
          </div>

          <div className={styles.dato}>
            <dt>Profesional</dt>
            <dd>{nombreProfesionalDeCita(cita)}</dd>
          </div>

          <div className={styles.dato}>
            <dt>Estado</dt>
            <dd>
              <span className={styles.estado} data-estado={estado.tono}>
                <span className={styles.estadoPunto} aria-hidden="true" />
                {estado.etiqueta}
              </span>
            </dd>
          </div>

          <div className={styles.dato}>
            <dt>Teléfono</dt>
            <dd>
              {telefono ? (
                <a href={`tel:${telefono.replace(/\s+/g, '')}`}>{telefono}</a>
              ) : (
                'Sin teléfono registrado'
              )}
            </dd>
          </div>
        </dl>

        {cita.estado === 'cancelada' && cita.motivoCancelacion && (
          <p className={styles.motivo}>
            <strong>Motivo de la cancelación:</strong> {cita.motivoCancelacion}
          </p>
        )}

        {confirmada ? (
          <div className={styles.acciones}>
            {onCancelar && (
              <Boton variante="peligroSuave" tamano="sm" onClick={onCancelar} disabled={ocupada}>
                Cancelar
              </Boton>
            )}
            {onNoAsistir && (
              <Boton variante="secundario" tamano="sm" onClick={onNoAsistir} disabled={ocupada}>
                No asistió
              </Boton>
            )}
            {onReprogramar && (
              <Boton variante="secundario" tamano="sm" onClick={onReprogramar} disabled={ocupada}>
                Reprogramar
              </Boton>
            )}
            {onCompletar && (
              <Boton
                variante="primario"
                tamano="sm"
                onClick={onCompletar}
                cargando={ocupada}
                disabled={ocupada}
              >
                Completar
              </Boton>
            )}
          </div>
        ) : (
          <p className={styles.nota}>
            Esta cita está {estado.etiqueta.toLowerCase()} y ya no admite cambios en la agenda.
          </p>
        )}

        {puedeAvisar && (
          <a
            className={styles.whatsapp}
            href={enlaceWhatsApp(telefono, mensaje)}
            target="_blank"
            rel="noreferrer"
          >
            <IconoWhatsApp />
            {cancelada ? 'Avisar la cancelación por WhatsApp' : 'Enviar recordatorio por WhatsApp'}
          </a>
        )}
      </div>
    </Dialogo>
  );
}
