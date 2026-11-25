import { ValidationError } from '../../../../shared/errors/AppError.js';
import { Fecha } from '../../../../shared/utils/Fecha.js';

const LIMITE_TEXTO = 300;

// El orden define la prioridad cuando un mensaje menciona varias intenciones.
const REGLAS_INTENCION = [
  { intencion: 'cancelar', palabras: ['cancelar', 'cancelo', 'cancela', 'cancelacion', 'anular'] },
  { intencion: 'contacto', palabras: ['whatsapp', 'contacto', 'telefono', 'hablar', 'escribir'] },
  { intencion: 'disponibilidad', palabras: ['disponible', 'disponibilidad', 'horario', 'cupo', 'agendar', 'reservar', 'cita'] },
  { intencion: 'profesionales', palabras: ['profesional', 'estilista', 'quien atiende', 'quienes atienden'] },
  { intencion: 'servicios', palabras: ['servicio', 'precio', 'cuesta', 'costo', 'valor', 'catalogo', 'manicura', 'pedicura', 'unas'] },
  { intencion: 'saludo', palabras: ['hola', 'buenas', 'buen dia', 'hey', 'hi', 'saludos'] },
];

/** Mensaje del asistente: normaliza el texto y decide qué quiere la clienta. */
export class MensajeChat {
  constructor(texto) {
    if (typeof texto !== 'string' || !texto.trim()) {
      throw new ValidationError('Escribe un mensaje para el asistente');
    }
    if (texto.length > LIMITE_TEXTO) {
      throw new ValidationError('El mensaje es demasiado largo');
    }

    this.original = texto;
    this.normalizado = this.normalizar(texto);
  }

  normalizar(texto) {
    return String(texto ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLocaleLowerCase('es');
  }

  get intencion() {
    const regla = REGLAS_INTENCION.find((item) =>
      item.palabras.some((palabra) => this.normalizado.includes(palabra))
    );
    return regla?.intencion ?? 'desconocida';
  }

  get fecha() {
    const texto = this.normalizado.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] ?? null;
    if (!texto) return null;

    try {
      return Fecha.clave(texto);
    } catch {
      return null;
    }
  }

  /** Compara un nombre del catálogo contra lo que escribió la clienta. */
  menciona(valor) {
    const nombre = this.normalizar(valor);
    return Boolean(nombre) && this.normalizado.includes(nombre);
  }
}
