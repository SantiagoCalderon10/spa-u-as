import { NotFoundError, ValidationError } from '../../shared/errors/AppError.js';
import { RolUsuario, TipoNotificacion } from '../../shared/enums.js';
import { Fecha } from '../../shared/utils/Fecha.js';

const ACTORES = {
  [RolUsuario.CLIENTE]: 'la clienta',
  [RolUsuario.PROFESIONAL]: 'la profesional',
  [RolUsuario.ADMINISTRADOR]: 'administración',
};

/**
 * Servicio de avisos internos. Decide quién se entera de cada cambio de una
 * cita y deja en `datos` todo lo necesario para que el frontend construya el
 * mensaje de WhatsApp asistido sin duplicar redacción aquí.
 */
export class NotificacionServicio {
  constructor(
    notificacionRepositorio,
    { usuarioRepositorio = null, profesionalRepositorio = null, clienteRepositorio = null } = {}
  ) {
    if (!notificacionRepositorio) {
      throw new ValidationError('NotificacionRepositorio es requerido para instanciar NotificacionServicio');
    }

    this.notificacionRepositorio = notificacionRepositorio;
    this.usuarioRepositorio = usuarioRepositorio;
    this.profesionalRepositorio = profesionalRepositorio;
    this.clienteRepositorio = clienteRepositorio;
  }

  // --- Consulta del centro de avisos ---

  async listar(idUsuario, filtros = {}) {
    if (!idUsuario) {
      throw new ValidationError('Se requiere la cuenta autenticada para listar avisos');
    }

    const [items, noLeidas] = await Promise.all([
      this.notificacionRepositorio.listarPorUsuario(idUsuario, filtros),
      this.notificacionRepositorio.contarNoLeidas(idUsuario),
    ]);

    return { items, noLeidas };
  }

  async marcarLeida(id, idUsuario) {
    if (!id || !idUsuario) {
      throw new ValidationError('Se requieren el aviso y la cuenta autenticada');
    }

    const actualizada = await this.notificacionRepositorio.marcarLeida(id, idUsuario);
    if (!actualizada) {
      throw new NotFoundError(`Aviso con id ${id} no encontrado`);
    }
    return actualizada;
  }

  async marcarTodasLeidas(idUsuario) {
    if (!idUsuario) {
      throw new ValidationError('Se requiere la cuenta autenticada');
    }

    const resultado = await this.notificacionRepositorio.marcarTodasLeidas(idUsuario);
    return { marcadas: resultado?.modifiedCount ?? 0 };
  }

  async eliminar(id, idUsuario) {
    if (!id || !idUsuario) {
      throw new ValidationError('Se requieren el aviso y la cuenta autenticada');
    }

    const eliminada = await this.notificacionRepositorio.eliminar(id, idUsuario);
    if (!eliminada) {
      throw new NotFoundError(`Aviso con id ${id} no encontrado`);
    }
    return eliminada;
  }

  async eliminarLeidas(idUsuario) {
    if (!idUsuario) {
      throw new ValidationError('Se requiere la cuenta autenticada');
    }

    const resultado = await this.notificacionRepositorio.eliminarLeidas(idUsuario);
    return { eliminadas: resultado?.deletedCount ?? 0 };
  }

  // --- Eventos del flujo de citas ---

  async avisarCitaNueva(cita, contexto = {}) {
    if (!cita?._id) return [];

    const administradores = await this.#administradoresActivos();
    const profesional = await this.#destinatarioProfesional(cita);
    const destinatarios = this.#unicos([...administradores, profesional]);

    const datos = this.#datosCita(cita, contexto);
    const detalle = [
      datos.servicio,
      datos.profesional ? `con ${datos.profesional}` : '',
      `el ${datos.fecha} a las ${datos.horaInicio}`,
      datos.cliente ? `para ${datos.cliente}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    return await this.#crear(destinatarios, {
      cita,
      tipo: TipoNotificacion.CITA_NUEVA,
      titulo: 'Nueva cita agendada',
      mensaje: `${detalle}.`,
      eventoClave: `cita_nueva:${cita._id}`,
      datos,
    });
  }

  async avisarCambioEstado(cita, contexto = {}) {
    if (!cita?._id) return [];

    const tipo = contexto.tipo ?? this.#tipoPorEstado(cita.estado);
    if (!tipo || tipo === TipoNotificacion.CITA_NUEVA) {
      return tipo === TipoNotificacion.CITA_NUEVA
        ? await this.avisarCitaNueva(cita, contexto)
        : [];
    }

    const administradores = await this.#administradoresActivos();
    const profesional = contexto.omitirProfesional
      ? null
      : await this.#destinatarioProfesional(cita);
    const { usuario: cliente, cliente: clienteDatos } = await this.#destinatarioCliente(cita, contexto);
    const datos = this.#datosCita(cita, { ...contexto, cliente: clienteDatos ?? contexto.cliente });

    // En una cancelación quien ejecuta la acción no necesita aviso interno.
    // En el resto de cambios (reprogramación, completada, no asistió) el
    // administrador sí quiere el registro aunque sea quien marca el estado.
    const esCancelacion = tipo === TipoNotificacion.CITA_CANCELADA;
    const destinatarios = [];
    if (!contexto.omitirProfesional && (!esCancelacion || contexto.actorRol !== RolUsuario.PROFESIONAL)) {
      destinatarios.push(profesional);
    }
    const incluirAdministrador =
      contexto.incluirAdministrador === true ||
      !esCancelacion ||
      contexto.actorRol !== RolUsuario.ADMINISTRADOR;
    if (incluirAdministrador) {
      destinatarios.push(...administradores);
    }
    if (esCancelacion || tipo === TipoNotificacion.CITA_REPROGRAMADA) {
      destinatarios.push(cliente);
    }
    const unicos = this.#unicos(destinatarios);
    if (unicos.length === 0) return [];

    const actor = this.#nombreActor(contexto);
    const cuando = `el ${datos.fecha} a las ${datos.horaInicio}`;
    const quien = datos.cliente ? ` de ${datos.cliente}` : '';
    const motivo = datos.motivo ? ` Motivo: ${datos.motivo}.` : '';

    let titulo = 'Cambio en una cita';
    let mensaje = `La cita${quien} cambió de estado.`;

    if (tipo === TipoNotificacion.CITA_CANCELADA) {
      titulo = actor ? `Cita cancelada por ${actor}` : 'Cita cancelada';
      mensaje = `La cita${quien} ${cuando} fue cancelada${actor ? ` por ${actor}` : ''}.${motivo}`;
    } else if (tipo === TipoNotificacion.CITA_REPROGRAMADA) {
      titulo = 'Cita reprogramada';
      const anterior = datos.anterior?.fecha
        ? ` (antes ${datos.anterior.fecha} ${datos.anterior.horaInicio})`
        : '';
      mensaje = `La cita${quien} ${cuando}${anterior} fue reprogramada${actor ? ` por ${actor}` : ''}.`;
    } else if (tipo === TipoNotificacion.CITA_COMPLETADA) {
      titulo = 'Cita completada';
      mensaje = `La cita${quien} ${cuando} fue marcada como completada.`;
    } else if (tipo === TipoNotificacion.CITA_NO_ASISTIDA) {
      titulo = 'Clienta no asistió';
      mensaje = `La cita${quien} ${cuando} fue marcada como “no asistió”.`;
    }

    const version = this.#version(cita, contexto, tipo);

    return await this.#crear(unicos, {
      cita,
      tipo,
      titulo,
      mensaje,
      eventoClave: `${tipo}:${cita._id}:${version}`,
      datos,
    });
  }

  // --- Helpers internos ---

  async #administradoresActivos() {
    if (!this.usuarioRepositorio?.obtenerActivosPorRol) return [];
    const usuarios = await this.usuarioRepositorio.obtenerActivosPorRol(
      RolUsuario.ADMINISTRADOR
    );
    return Array.isArray(usuarios) ? usuarios : [];
  }

  async #destinatarioProfesional(cita) {
    let perfil = cita.idProfesional?.idUsuario ? cita.idProfesional : null;

    if (!perfil && this.profesionalRepositorio?.obtenerProfesionalPorId && cita.idProfesional) {
      perfil = await this.profesionalRepositorio.obtenerProfesionalPorId(cita.idProfesional);
    }

    const idUsuario =
      perfil?.idUsuario?._id ?? perfil?.idUsuario ?? cita.idProfesional?.idUsuario ?? null;
    if (!idUsuario || !this.usuarioRepositorio?.obtenerUsuarioPorId) return null;

    try {
      const usuario = await this.usuarioRepositorio.obtenerUsuarioPorId(idUsuario);
      return usuario?.activo === false ? null : usuario;
    } catch (error) {
      // La cuenta puede haberse eliminado en una baja definitiva.
      if (error instanceof NotFoundError) return null;
      throw error;
    }
  }

  async #destinatarioCliente(cita, contexto = {}) {
    let cliente = contexto.cliente ?? (cita.idCliente?.telefono ? cita.idCliente : null);
    let idUsuario =
      contexto.idUsuarioCliente?._id ??
      contexto.idUsuarioCliente ??
      cita.idCliente?.idUsuario?._id ??
      cita.idCliente?.idUsuario ??
      null;

    if (!cliente && cita.idCliente && this.clienteRepositorio?.obtenerClientePorId) {
      cliente = await this.clienteRepositorio.obtenerClientePorId(cita.idCliente);
    }

    if (!idUsuario && cliente?.idUsuario) {
      idUsuario = cliente.idUsuario;
    }

    if (!idUsuario || !this.usuarioRepositorio?.obtenerUsuarioPorId) {
      return { usuario: null, cliente };
    }

    try {
      const usuario = await this.usuarioRepositorio.obtenerUsuarioPorId(idUsuario);
      return { usuario: usuario?.activo === false ? null : usuario, cliente };
    } catch (error) {
      if (error instanceof NotFoundError) return { usuario: null, cliente };
      throw error;
    }
  }

  #datosCita(cita, contexto = {}) {
    const cliente = contexto.cliente ?? cita.idCliente ?? {};
    const fecha = this.#fechaClave(cita.fecha);
    const profesional = cita.profesional?.nombre ?? contexto.profesionalNombre ?? '';
    const anterior = contexto.anterior ?? null;

    return {
      idCita: String(cita._id ?? ''),
      cliente: String(contexto.clienteNombre ?? cliente.nombrecompleto ?? cliente.nombre ?? ''),
      telefonoCliente: String(contexto.clienteTelefono ?? cliente.telefono ?? ''),
      servicio: String(cita.servicio?.name ?? ''),
      profesional: String(profesional),
      fecha,
      horaInicio: String(cita.horaInicio ?? ''),
      horaFin: String(cita.horaFin ?? ''),
      motivo: String(cita.motivoCancelacion ?? contexto.motivo ?? ''),
      canceladaPor: String(cita.canceladaPor ?? contexto.actorRol ?? ''),
      anterior: anterior
        ? {
            fecha: this.#fechaClave(anterior.fecha),
            horaInicio: String(anterior.horaInicio ?? ''),
            horaFin: String(anterior.horaFin ?? ''),
          }
        : null,
    };
  }

  async #crear(destinatarios, { cita, tipo, titulo, mensaje, eventoClave, datos }) {
    const enlaces = {
      [RolUsuario.ADMINISTRADOR]: datos.idCita
        ? `/admin/citas?cita=${datos.idCita}`
        : '/admin/citas',
      [RolUsuario.PROFESIONAL]: (() => {
        const parametros = new URLSearchParams();
        if (datos.fecha) parametros.set('fecha', datos.fecha);
        if (datos.idCita) parametros.set('cita', datos.idCita);
        const consulta = parametros.toString();
        return `/profesional/agenda${consulta ? `?${consulta}` : ''}`;
      })(),
      [RolUsuario.CLIENTE]: datos.idCita ? `/cuenta/citas/${datos.idCita}` : '/cuenta/perfil',
    };

    const avisos = destinatarios.filter(Boolean).map((destinatario) => ({
      destinatario: destinatario._id,
      rol: destinatario.rol ?? RolUsuario.CLIENTE,
      tipo,
      cita: cita._id ?? null,
      titulo,
      mensaje,
      datos: { ...datos, telefonoDestinatario: String(destinatario.telefono ?? '') },
      enlaceAccion: enlaces[destinatario.rol] ?? '',
      eventoClave: `${eventoClave}:${destinatario._id}`,
    }));

    return await this.notificacionRepositorio.crearVarios(avisos);
  }

  #unicos(destinatarios) {
    const vistos = new Set();
    return destinatarios.filter((destinatario) => {
      if (!destinatario?._id) return false;
      const clave = String(destinatario._id);
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    });
  }

  #tipoPorEstado(estado) {
    return {
      cancelada: TipoNotificacion.CITA_CANCELADA,
      completada: TipoNotificacion.CITA_COMPLETADA,
      no_asistio: TipoNotificacion.CITA_NO_ASISTIDA,
    }[estado] ?? null;
  }

  #nombreActor(contexto) {
    return ACTORES[contexto.actorRol] ?? contexto.actorNombre ?? '';
  }

  #fechaClave(fecha) {
    if (!fecha) return '';
    try {
      return Fecha.clave(fecha);
    } catch {
      return String(fecha).slice(0, 10);
    }
  }

  #version(cita, contexto, tipo) {
    if (contexto.version) return String(contexto.version);
    if (tipo === TipoNotificacion.CITA_CANCELADA && cita.fechaCancelacion) {
      return new Date(cita.fechaCancelacion).toISOString();
    }
    const fecha = cita.updatedAt ?? cita.fechaCreacion;
    return fecha ? new Date(fecha).toISOString() : 'sin-version';
  }
}
