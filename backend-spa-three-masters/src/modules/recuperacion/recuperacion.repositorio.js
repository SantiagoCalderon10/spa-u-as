import { SolicitudRecuperacionModel } from './models/entities/SolicitudRecuperacion.model.js';

export class RecuperacionRepositorio {
  async crear(datos) {
    return await SolicitudRecuperacionModel.create(datos);
  }

  /** Al pedir un enlace nuevo, los anteriores dejan de servir. */
  async invalidarVigentesPorUsuario(idUsuario, fecha) {
    return await SolicitudRecuperacionModel.updateMany(
      { usuario: idUsuario, usadaEn: null },
      { $set: { usadaEn: fecha } }
    );
  }

  async obtenerPorHash(hashToken) {
    return await SolicitudRecuperacionModel.findOne({ hashToken });
  }

  /**
   * Consumo atómico: solo la primera petición que cumple las guardas marca la
   * solicitud como usada. Evita que dos confirmaciones simultáneas cambien la
   * contraseña con el mismo enlace.
   */
  async consumirPorHash(hashToken, fecha) {
    return await SolicitudRecuperacionModel.findOneAndUpdate(
      { hashToken, usadaEn: null, expiraEn: { $gt: fecha } },
      { $set: { usadaEn: fecha } },
      { new: true }
    );
  }

  async contarRecientesPorUsuario(idUsuario, desde) {
    return await SolicitudRecuperacionModel.countDocuments({
      usuario: idUsuario,
      createdAt: { $gte: desde },
    });
  }
}
