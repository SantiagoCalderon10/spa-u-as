import { ValidationError } from '../../shared/errors/AppError.js';
import { MensajeChat } from './models/domain/MensajeChat.js';

const formatoPrecio = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

function respuesta(intencion, texto, acciones = []) {
  return { intencion, respuesta: texto, acciones };
}

function accionReservar() {
  return { etiqueta: 'Ver horarios y reservar', tipo: 'ruta', valor: '/reservar' };
}

function accionWhatsApp() {
  return { etiqueta: 'Escríbenos por WhatsApp', tipo: 'whatsapp', valor: null };
}

function nombreProfesional(profesional) {
  return profesional?.idUsuario?.nombrecompleto ?? profesional?.nombrecompleto ?? '';
}

/** Asistente simple: intenciones fijas y datos reales de los catálogos. */
export class ChatbotServicio {
  constructor(
    servicioServicio,
    profesionalServicio,
    citaServicio,
    negocioServicio = null
  ) {
    if (!servicioServicio || !profesionalServicio || !citaServicio) {
      throw new ValidationError('El asistente necesita los servicios de catálogo y citas');
    }
    this.servicioServicio = servicioServicio;
    this.profesionalServicio = profesionalServicio;
    this.citaServicio = citaServicio;
    // Opcional: si está, el saludo usa el nombre real del negocio.
    this.negocioServicio = negocioServicio;
  }

  async #nombreNegocio() {
    try {
      const negocio = await this.negocioServicio?.obtenerNegocio();
      return negocio?.identidad?.nombre || '';
    } catch {
      return '';
    }
  }

  async responder(texto) {
    const mensaje = new MensajeChat(texto);

    switch (mensaje.intencion) {
      case 'saludo': {
        const nombre = await this.#nombreNegocio();
        return respuesta(
          'saludo',
          `¡Hola! Soy el asistente ${nombre ? `de ${nombre}` : 'del salón'}. Puedo mostrarte servicios, profesionales, horarios y cómo reservar o cancelar tu cita.`
        );
      }
      case 'servicios':
        return await this.#respuestaServicios();
      case 'profesionales':
        return await this.#respuestaProfesionales();
      case 'disponibilidad':
        return await this.#respuestaDisponibilidad(mensaje);
      case 'cancelar':
        return respuesta(
          'cancelar',
          'Puedes cancelar desde el enlace que recibiste al reservar o desde «Mi cuenta» si tienes sesión iniciada. Si necesitas ayuda, escríbenos por WhatsApp.',
          [{ etiqueta: 'Ir a mi cuenta', tipo: 'ruta', valor: '/cuenta' }, accionWhatsApp()]
        );
      case 'contacto':
        return respuesta(
          'contacto',
          'Escríbenos por WhatsApp y te ayudamos a agendar, cambiar o cancelar tu cita.',
          [accionWhatsApp()]
        );
      default:
        return respuesta(
          'desconocida',
          'Aún no entiendo ese mensaje. Pregúntame por servicios y precios, profesionales, horarios libres o cómo cancelar tu cita.',
          [accionReservar(), accionWhatsApp()]
        );
    }
  }

  async #respuestaServicios() {
    const servicios = (await this.servicioServicio.obtenerServicios()).filter(
      (servicio) => servicio.activo !== false
    );

    if (servicios.length === 0) {
      return respuesta('servicios', 'Por ahora no hay servicios activos. Escríbenos por WhatsApp para consultar.', [
        accionWhatsApp(),
      ]);
    }

    const lineas = servicios.slice(0, 8).map((servicio) => {
      const precio = formatoPrecio.format(Number(servicio.precio) || 0);
      const duracion = Number(servicio.duracion) > 0 ? ` · ${servicio.duracion} min` : '';
      return `• ${servicio.nombre}: ${precio}${duracion}`;
    });

    return respuesta(
      'servicios',
      ['Estos son nuestros servicios:', ...lineas, 'Puedes elegir uno y ver sus horarios en el formulario de reserva.'].join(
        '\n'
      ),
      [accionReservar()]
    );
  }

  async #respuestaProfesionales() {
    const profesionales = await this.profesionalServicio.obtenerProfesionales();
    const lineas = profesionales
      .map((profesional) => {
        const nombre = nombreProfesional(profesional);
        if (!nombre) return '';
        const especialidades = (profesional.especialidades ?? [])
          .map((especialidad) => especialidad?.nombre ?? especialidad)
          .filter(Boolean)
          .join(', ');
        return `• ${nombre}${especialidades ? ` (${especialidades})` : ''}`;
      })
      .filter(Boolean);

    if (lineas.length === 0) {
      return respuesta('profesionales', 'Todavía no hay profesionales registrados.', [accionWhatsApp()]);
    }

    return respuesta(
      'profesionales',
      ['Quienes te acompañan:', ...lineas].join('\n'),
      [accionReservar()]
    );
  }

  async #respuestaDisponibilidad(mensaje) {
    if (!mensaje.fecha) {
      return respuesta(
        'disponibilidad',
        'Para ver horarios libres elige servicio, profesional y fecha en el formulario de reserva. También puedes escribirme: «¿Hay cupo para manicura el 2026-11-30?» y te ayudo con la profesional.',
        [accionReservar()]
      );
    }

    try {
      const [servicios, profesionales] = await Promise.all([
        this.servicioServicio.obtenerServicios(),
        this.profesionalServicio.obtenerProfesionales(),
      ]);

      const servicio = servicios.find(
        (item) => item.activo !== false && mensaje.menciona(item.nombre)
      );
      const profesional = profesionales.find((item) => mensaje.menciona(nombreProfesional(item)));

      if (!servicio || !profesional) {
        return respuesta(
          'disponibilidad',
          'Necesito el servicio y la profesional para consultar. Puedes escribirme: «¿Hay cupo para manicura el 2026-11-30?» e incluir el nombre de la profesional.',
          [accionReservar()]
        );
      }

      const disponibilidad = await this.citaServicio.obtenerDisponibilidad({
        idProfesional: profesional._id,
        idServicio: servicio._id,
        fecha: mensaje.fecha,
      });

      const horas = (disponibilidad.slots ?? []).slice(0, 5).map((slot) => slot.horaInicio);
      const texto = horas.length
        ? `El ${mensaje.fecha} ${nombreProfesional(profesional)} tiene cupos para ${servicio.nombre}: ${horas.join(', ')}. Puedes reservar uno en el formulario.`
        : `El ${mensaje.fecha} no hay cupos libres para ${servicio.nombre} con ${nombreProfesional(profesional)}. Prueba otra fecha o escríbenos por WhatsApp.`;

      return respuesta('disponibilidad', texto, [accionReservar(), accionWhatsApp()]);
    } catch {
      return respuesta(
        'disponibilidad',
        'No pude consultar la disponibilidad con esos datos. Revisa la fecha o usa el formulario de reserva.',
        [accionReservar()]
      );
    }
  }
}
