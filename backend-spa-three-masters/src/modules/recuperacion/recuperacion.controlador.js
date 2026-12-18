export class RecuperacionControlador {
  constructor(recuperacionServicio) {
    if (!recuperacionServicio) {
      throw new Error(
        'RecuperacionServicio es requerido para instanciar RecuperacionControlador'
      );
    }
    this.recuperacionServicio = recuperacionServicio;
  }

  async solicitar(req, res, next) {
    try {
      const { correo } = req.body || {};
      const resultado = await this.recuperacionServicio.solicitar(correo, { ip: req.ip });
      return res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }

  async validar(req, res, next) {
    try {
      const { token } = req.body || {};
      const resultado = await this.recuperacionServicio.validar(token);
      return res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }

  async confirmar(req, res, next) {
    try {
      const { token, contrasena } = req.body || {};
      const resultado = await this.recuperacionServicio.confirmar(token, contrasena);
      return res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }
}
