export class NotificacionControlador {
  constructor(notificacionServicio) {
    this.notificacionServicio = notificacionServicio;
  }

  async listar(req, res, next) {
    try {
      const filtros = {};
      if (req.query.leida === 'true' || req.query.leida === 'false') {
        filtros.leida = req.query.leida === 'true';
      }
      if (req.query.limite) {
        filtros.limite = Number(req.query.limite);
      }

      const datos = await this.notificacionServicio.listar(req.usuario._id, filtros);
      return res.status(200).json(datos);
    } catch (error) {
      next(error);
    }
  }

  async resumen(req, res, next) {
    try {
      const datos = await this.notificacionServicio.listar(req.usuario._id, { limite: 1 });
      return res.status(200).json({ noLeidas: datos.noLeidas });
    } catch (error) {
      next(error);
    }
  }

  async marcarLeida(req, res, next) {
    try {
      const aviso = await this.notificacionServicio.marcarLeida(req.params.id, req.usuario._id);
      return res.status(200).json(aviso);
    } catch (error) {
      next(error);
    }
  }

  async marcarTodasLeidas(req, res, next) {
    try {
      const resultado = await this.notificacionServicio.marcarTodasLeidas(req.usuario._id);
      return res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }

  async eliminar(req, res, next) {
    try {
      const aviso = await this.notificacionServicio.eliminar(req.params.id, req.usuario._id);
      return res.status(200).json(aviso);
    } catch (error) {
      next(error);
    }
  }

  async eliminarLeidas(req, res, next) {
    try {
      const resultado = await this.notificacionServicio.eliminarLeidas(req.usuario._id);
      return res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }
}
