import { ValidationError } from '../../../../shared/errors/AppError.js';

/**
 * Entidad de dominio de una solicitud de recuperación de contraseña.
 *
 * Guarda solo el hash del token opaco: el token en claro viaja únicamente en
 * el correo. La lógica de vigencia y de uso único vive aquí y Mongoose la
 * incorpora con `schema.loadClass`.
 */
export class SolicitudRecuperacion {
  validar() {
    if (!this.usuario) {
      throw new ValidationError('La solicitud de recuperación requiere una cuenta');
    }
    if (!this.hashToken || !String(this.hashToken).trim()) {
      throw new ValidationError('La solicitud de recuperación requiere un token');
    }
    if (!this.expiraEn || Number.isNaN(new Date(this.expiraEn).getTime())) {
      throw new ValidationError('La solicitud de recuperación requiere una fecha de expiración');
    }
    return this;
  }

  /** Vigente mientras no esté usada y no haya expirado. */
  estaVigente(ahora = new Date()) {
    if (this.usadaEn) return false;
    const expira = new Date(this.expiraEn).getTime();
    const actual = new Date(ahora).getTime();
    return !Number.isNaN(expira) && !Number.isNaN(actual) && expira > actual;
  }

  marcarUsada(fecha = new Date()) {
    this.usadaEn = fecha;
    return this;
  }
}
