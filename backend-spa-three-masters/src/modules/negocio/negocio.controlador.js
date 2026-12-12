export class NegocioControlador {
  constructor(negocioServicio) {
    this.negocioServicio = negocioServicio;
  }

  async obtenerNegocio(req, res, next) {
    try {
      const negocio = await this.negocioServicio.obtenerNegocio();

      // Cambiar el tema en el panel debe verse al recargar la página; por eso
      // no se cachea. El endpoint es barato y de bajo tráfico.
      res.set("Cache-Control", "no-store");
      return res.status(200).json(negocio);
    } catch (error) {
      next(error);
    }
  }

  async actualizarNegocio(req, res, next) {
    try {
      const negocio = await this.negocioServicio.actualizarNegocio(req.body);
      return res.status(200).json(negocio);
    } catch (error) {
      next(error);
    }
  }
}
