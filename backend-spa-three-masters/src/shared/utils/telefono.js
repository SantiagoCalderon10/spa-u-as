import { ValidationError } from '../errors/AppError.js';

/**
 * Regla única de teléfono del sistema: exactamente 10 dígitos locales.
 *
 * Acepta formatos con espacios, guiones o paréntesis y descarta el indicativo
 * de Colombia (+57) cuando llega incluido. Se usa tanto para clientes como
 * para los datos de contacto del negocio.
 */
export function normalizarTelefono(telefono) {
  let digitos = String(telefono ?? '').replace(/\D/g, '');

  if (digitos.length > 10 && digitos.startsWith('57')) {
    digitos = digitos.slice(2);
  }

  if (digitos.length !== 10) {
    throw new ValidationError('El teléfono debe tener exactamente 10 dígitos');
  }

  return digitos;
}
