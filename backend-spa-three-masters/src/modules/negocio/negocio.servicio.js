import { ValidationError } from '../../shared/errors/AppError.js';
import { Negocio } from './models/domain/Negocio.js';

/** Secciones editables del documento. Cualquier otra se rechaza. */
const SECCIONES = Object.freeze([
  'identidad',
  'contacto',
  'redes',
  'imagenes',
  'tema',
  'landing',
  'operacion',
]);

export class NegocioServicio {
  constructor(negocioRepositorio) {
    this.negocioRepositorio = negocioRepositorio;
  }

  /**
   * Configuración pública del negocio.
   *
   * Si la instancia todavía no se sembró devuelve la estructura por defecto
   * (con nombre y teléfono vacíos) en lugar de un 404: el frontend usa esos
   * campos vacíos como señal para mostrar los textos de respaldo. Así una
   * instancia recién creada nunca queda con la pantalla en blanco.
   */
  async obtenerNegocio() {
    const documento = await this.negocioRepositorio.obtener();
    return documento ?? Negocio.porDefecto();
  }

  /**
   * Actualización parcial: solo se tocan las secciones enviadas.
   * Todas las reglas viven en el modelo de dominio, no aquí.
   */
  async actualizarNegocio(cambios) {
    const entrada = cambios ?? {};

    for (const clave of Object.keys(entrada)) {
      if (!SECCIONES.includes(clave)) {
        throw new ValidationError(`Sección no reconocida: ${clave}`);
      }
    }

    const documento = await this.negocioRepositorio.obtenerParaEditar();

    if (entrada.identidad !== undefined) {
      documento.actualizarIdentidad(entrada.identidad);
    }

    if (entrada.contacto !== undefined) {
      documento.actualizarContacto(entrada.contacto);
    }

    if (entrada.redes !== undefined) {
      documento.actualizarRedes(entrada.redes);
    }

    if (entrada.imagenes !== undefined) {
      documento.actualizarImagenes(entrada.imagenes);
    }

    if (entrada.landing !== undefined) {
      documento.actualizarLanding(entrada.landing);
    }

    if (entrada.operacion !== undefined) {
      documento.actualizarOperacion(entrada.operacion);
    }

    if (entrada.tema !== undefined) {
      documento.cambiarTema(entrada.tema?.preset);
    }

    // Coherencia final: nombre y teléfono obligatorios, tema existente,
    // rangos operativos válidos. Se ejecuta ANTES de escribir en la base.
    documento.validar();

    return await this.negocioRepositorio.guardar(documento);
  }
}
