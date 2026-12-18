import { TipoNotificacion } from '../../../../shared/enums.js';
import { ValidationError } from '../../../../shared/errors/AppError.js';

const TIPOS = Object.values(TipoNotificacion);

/**
 * Entidad de dominio de los avisos internos. Como el resto del proyecto, la
 * lógica pura vive aquí y Mongoose la incorpora con `schema.loadClass`.
 */
export class Notificacion {
  get noLeida() {
    return !this.leida;
  }

  marcarLeida() {
    this.leida = true;
    this.fechaLectura = this.fechaLectura ?? new Date();
    return this;
  }

  validar() {
    if (!this.destinatario) {
      throw new ValidationError('El destinatario de la notificación es obligatorio');
    }
    if (!this.titulo || !String(this.titulo).trim()) {
      throw new ValidationError('El título de la notificación es obligatorio');
    }
    if (!this.mensaje || !String(this.mensaje).trim()) {
      throw new ValidationError('El mensaje de la notificación es obligatorio');
    }
    if (!TIPOS.includes(this.tipo)) {
      throw new ValidationError(`Tipo de notificación no válido: ${this.tipo}`);
    }
    return this;
  }
}
