import { NotificacionModel } from './models/entities/Notificacion.model.js';

export class NotificacionRepositorio {
  /** Crea el aviso; si el mismo evento ya existe para la cuenta, lo devuelve. */
  async crearSiNoExiste(datos) {
    try {
      return await NotificacionModel.create(datos);
    } catch (error) {
      if (error?.code === 11000) {
        return await NotificacionModel.findOne({
          eventoClave: datos.eventoClave,
          destinatario: datos.destinatario,
        }).lean();
      }
      throw error;
    }
  }

  async crearVarios(datos = []) {
    const creadas = [];
    for (const notificacion of datos) {
      creadas.push(await this.crearSiNoExiste(notificacion));
    }
    return creadas.filter(Boolean);
  }

  async listarPorUsuario(idUsuario, { leida, limite = 30 } = {}) {
    const filtro = { destinatario: idUsuario };
    if (typeof leida === 'boolean') {
      filtro.leida = leida;
    }

    return await NotificacionModel.find(filtro)
      .sort({ fechaCreacion: -1 })
      .limit(Math.min(Number(limite) || 30, 100))
      .lean();
  }

  async contarNoLeidas(idUsuario) {
    return await NotificacionModel.countDocuments({ destinatario: idUsuario, leida: false });
  }

  async marcarLeida(id, idUsuario) {
    return await NotificacionModel.findOneAndUpdate(
      { _id: id, destinatario: idUsuario },
      { $set: { leida: true, fechaLectura: new Date() } },
      { new: true }
    ).lean();
  }

  async marcarTodasLeidas(idUsuario) {
    return await NotificacionModel.updateMany(
      { destinatario: idUsuario, leida: false },
      { $set: { leida: true, fechaLectura: new Date() } }
    );
  }

  async eliminar(id, idUsuario) {
    return await NotificacionModel.findOneAndDelete({
      _id: id,
      destinatario: idUsuario,
    }).lean();
  }

  async eliminarLeidas(idUsuario) {
    return await NotificacionModel.deleteMany({
      destinatario: idUsuario,
      leida: true,
    });
  }

  async obtenerPorCita(idCita) {
    return await NotificacionModel.find({ cita: idCita })
      .sort({ fechaCreacion: -1 })
      .lean();
  }
}
