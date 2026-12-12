import { Negocio } from './models/domain/Negocio.js';
import { CLAVE_SINGLETON, NegocioModel } from './models/entities/Negocio.model.js';

/**
 * Acceso a la configuración del negocio.
 *
 * Cada instancia guarda un único documento (`clave: 'principal'`), así que el
 * repositorio no recibe ids: siempre opera sobre ese documento.
 */
export class NegocioRepositorio {
  async obtener() {
    try {
      return await NegocioModel.findOne({ clave: CLAVE_SINGLETON });
    } catch (error) {
      throw new Error(`Error al obtener la configuración del negocio: ${error.message}`);
    }
  }

  /**
   * Devuelve el documento listo para editarlo con la clase de dominio.
   * Si la instancia todavía no está sembrada, entrega un documento nuevo (sin
   * guardar) con las reglas por defecto, para que el PUT pueda sembrarla.
   */
  async obtenerParaEditar() {
    const existente = await this.obtener();
    if (existente) return existente;

    return new NegocioModel({
      clave: CLAVE_SINGLETON,
      ...Negocio.porDefecto(),
    });
  }

  async guardar(documento) {
    try {
      // El índice único de `clave` protege la instancia si dos procesos
      // intentan sembrarla al mismo tiempo: uno gana y el otro falla.
      return await documento.save();
    } catch (error) {
      throw new Error(`Error al guardar la configuración del negocio: ${error.message}`);
    }
  }
}
