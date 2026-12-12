import { ConflictError, ValidationError } from '../../../../shared/errors/AppError.js';
import { normalizarTelefono as normalizarTelefonoComun } from '../../../../shared/utils/telefono.js';

export class Cliente {
  static normalizarNombre(nombre) {
    if (typeof nombre !== 'string') {
      throw new ValidationError('El nombre de la clienta es requerido');
    }

    const nombreNormalizado = nombre.trim().replace(/\s+/g, ' ');
    if (!nombreNormalizado) {
      throw new ValidationError('El nombre de la clienta es requerido');
    }

    return nombreNormalizado;
  }

  static claveNombre(nombre) {
    return Cliente.normalizarNombre(nombre)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  static normalizarTelefono(telefono) {
    // La regla vive en shared/utils/telefono.js para reutilizarla en el
    // negocio (contacto público) sin duplicar lógica.
    return normalizarTelefonoComun(telefono);
  }

  get estaRegistrado() {
    return Boolean(this.idUsuario);
  }

  vincularUsuario(idUsuario) {
    if (this.estaRegistrado) throw new ConflictError('Este cliente ya tiene una cuenta vinculada');
    this.idUsuario = idUsuario;
  }
}
