import {
  enlaceWhatsApp,
  mensajeCitaCancelada,
  mensajeCitaCanceladaParaEquipo,
  mensajeCitaReprogramada,
  mensajeCitaReprogramadaParaEquipo,
  mensajeConfirmacionCancelacionCliente,
  mensajeNuevaCitaParaEquipo,
  resumenFechaHora,
} from './reserva';

const ETIQUETAS = {
  cita_nueva: 'Nueva cita',
  cita_cancelada: 'Cancelación',
  cita_reprogramada: 'Reprogramación',
  cita_completada: 'Cita completada',
  cita_no_asistida: 'No asistió',
};

const relative = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });

export function etiquetaTipoNotificacion(tipo) {
  return ETIQUETAS[tipo] ?? 'Aviso';
}

/** Fecha legible y corta para la campana: “hace 3 min”, “ayer”, etc. */
export function tiempoRelativo(valor) {
  if (!valor) return '';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';

  const segundos = Math.round((fecha.getTime() - Date.now()) / 1000);
  const abs = Math.abs(segundos);
  if (abs < 60) return 'ahora';
  if (abs < 3600) return relative.format(Math.round(segundos / 60), 'minute');
  if (abs < 86400) return relative.format(Math.round(segundos / 3600), 'hour');
  if (abs < 604800) return relative.format(Math.round(segundos / 86400), 'day');

  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(fecha);
}

/** Teléfono al que se abrirá WhatsApp desde el aviso. */
export function destinatarioDeNotificacion(notificacion) {
  const datos = notificacion?.datos ?? {};
  return String(datos.telefonoDestinatario || datos.telefonoCliente || '');
}

/** Redacción del mensaje asistido según el evento y el destinatario. */
export function mensajeDeNotificacion(notificacion, negocio) {
  const datos = notificacion?.datos ?? {};
  const base = {
    nombre: datos.cliente,
    servicio: datos.servicio,
    profesional: datos.profesional,
    fecha: datos.fecha,
    hora: datos.horaInicio,
    negocio,
  };

  const esCliente = notificacion?.rol === 'cliente';

  switch (notificacion?.tipo) {
    case 'cita_nueva':
      return mensajeNuevaCitaParaEquipo(base);
    case 'cita_cancelada':
      if (esCliente && datos.canceladaPor === 'cliente') {
        return mensajeConfirmacionCancelacionCliente({ ...base, motivo: datos.motivo });
      }
      return esCliente
        ? mensajeCitaCancelada({ ...base, motivo: datos.motivo })
        : mensajeCitaCanceladaParaEquipo({ ...base, motivo: datos.motivo });
    case 'cita_reprogramada': {
      const anterior = datos.anterior?.fecha
        ? resumenFechaHora(datos.anterior.fecha, datos.anterior.horaInicio)
        : '';
      return esCliente
        ? mensajeCitaReprogramada({ ...base, anterior })
        : mensajeCitaReprogramadaParaEquipo({ ...base, anterior });
    }
    default:
      return '';
  }
}

/** Enlace `wa.me` listo para el botón del centro de avisos. */
export function enlaceWhatsAppDeNotificacion(notificacion, negocio) {
  const telefono = destinatarioDeNotificacion(notificacion);
  const mensaje = mensajeDeNotificacion(notificacion, negocio);
  return telefono && mensaje ? enlaceWhatsApp(telefono, mensaje) : '';
}
