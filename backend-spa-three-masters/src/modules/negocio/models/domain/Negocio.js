import { ValidationError } from '../../../../shared/errors/AppError.js';
import { PresetTema } from '../../../../shared/enums.js';
import { normalizarTelefono } from '../../../../shared/utils/telefono.js';

/** Presets válidos; deben coincidir con `PRESETS` del frontend. */
export const PRESETS_DISPONIBLES = Object.freeze(Object.values(PresetTema));
export const PRESET_POR_DEFECTO = PresetTema.WINE;

const LIMITES = Object.freeze({
  nombre: { min: 2, max: 60 },
  descriptor: { max: 40 },
  eslogan: { max: 120 },
  descripcion: { max: 400 },
  texto: { max: 600 },
  url: { max: 300 },
  direccion: { max: 120 },
  ciudad: { max: 60 },
  usuarioRed: { max: 60 },
  galeria: { max: 3 },
});

const CAMPOS_REDES = Object.freeze(['instagram', 'facebook', 'tiktok']);
const CAMPOS_IMAGENES = Object.freeze(['hero', 'salon', 'cuidado', 'galeria']);
const IMAGENES_SUELTAS = Object.freeze(['hero', 'salon', 'cuidado']);
const CAMPOS_LANDING = Object.freeze([
  'filosofiaTitulo',
  'filosofiaTexto',
  'cuidadoTitulo',
  'invitacionMensaje',
  'galeriaTitulo',
]);
const CAMPOS_OPERACION = Object.freeze([
  'zonaHoraria',
  'moneda',
  'anticipacionMinimaHoras',
  'ventanaReservaDias',
]);
const CAMPOS_IDENTIDAD = Object.freeze([
  'nombre',
  'descriptor',
  'eslogan',
  'descripcion',
  'logoUrl',
  'faviconUrl',
]);

/** Convierte subdocumentos de Mongoose a objetos planos sin perder los datos. */
function plano(valor) {
  if (!valor) return {};
  if (typeof valor.toObject === 'function') return valor.toObject();
  return { ...valor };
}

function texto(valor, campo, { obligatorio = false, min = 1, max = 200, colapsar = false } = {}) {
  let limpio = String(valor ?? '').trim();
  if (colapsar) limpio = limpio.replace(/\s+/g, ' ');

  if (!limpio) {
    if (obligatorio) throw new ValidationError(`${campo} es obligatorio`);
    return '';
  }

  if (limpio.length < min) {
    throw new ValidationError(`${campo} debe tener al menos ${min} caracteres`);
  }

  if (limpio.length > max) {
    throw new ValidationError(`${campo} no puede superar ${max} caracteres`);
  }

  return limpio;
}

function url(valor, campo) {
  const limpio = String(valor ?? '').trim();
  if (!limpio) return '';

  if (limpio.length > LIMITES.url.max) {
    throw new ValidationError(`${campo} no puede superar ${LIMITES.url.max} caracteres`);
  }

  let analizada;
  try {
    analizada = new URL(limpio);
  } catch {
    throw new ValidationError(`${campo} debe ser una URL válida`);
  }

  if (!['http:', 'https:'].includes(analizada.protocol)) {
    throw new ValidationError(`${campo} debe iniciar con http:// o https://`);
  }

  return limpio;
}

function correo(valor) {
  const limpio = String(valor ?? '').trim().toLowerCase();
  if (!limpio) return '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio)) {
    throw new ValidationError('El correo no tiene un formato válido');
  }

  return limpio;
}

function entero(valor, campo, { min, max, porDefecto }) {
  const numero = valor === undefined || valor === null || valor === '' ? porDefecto : Number(valor);

  if (!Number.isInteger(numero)) {
    throw new ValidationError(`${campo} debe ser un número entero`);
  }

  if (numero < min || numero > max) {
    throw new ValidationError(`${campo} debe estar entre ${min} y ${max}`);
  }

  return numero;
}

function zonaHorariaValida(valor) {
  const limpio = String(valor ?? '').trim();
  if (!limpio) throw new ValidationError('La zona horaria es obligatoria');

  try {
    new Intl.DateTimeFormat('es-CO', { timeZone: limpio });
  } catch {
    throw new ValidationError('La zona horaria no es válida');
  }

  return limpio;
}

/**
 * Normaliza el bloque de imágenes conservando los índices de la galería.
 * Una cadena vacía es válida: significa "sin foto propia" y el frontend
 * conserva la imagen de fábrica en lugar de mostrar un hueco.
 */
function imagenesNormalizadas(entrada = {}, actuales = {}) {
  const imagenes = plano(actuales);

  for (const clave of IMAGENES_SUELTAS) {
    const valor = entrada[clave] !== undefined ? entrada[clave] : imagenes[clave];
    imagenes[clave] = url(valor, `La imagen de ${clave}`);
  }

  const galeria = entrada.galeria !== undefined ? entrada.galeria : imagenes.galeria;

  if (galeria === undefined || galeria === null) {
    imagenes.galeria = [];
  } else if (!Array.isArray(galeria)) {
    throw new ValidationError('La galería debe ser una lista de imágenes');
  } else {
    if (galeria.length > LIMITES.galeria.max) {
      throw new ValidationError(
        `La galería admite hasta ${LIMITES.galeria.max} imágenes`
      );
    }

    imagenes.galeria = galeria.map((valor, indice) =>
      url(valor, `La imagen ${indice + 1} de la galería`)
    );
  }

  return imagenes;
}

export class Negocio {
  /**
   * Valores iniciales de una instancia nueva. El seed del cliente los
   * sobrescribe con sus datos reales; sirven para que la app nunca arranque
   * sin una estructura completa.
   */
  static porDefecto() {
    return {
      identidad: {
        nombre: '',
        descriptor: '',
        eslogan: '',
        descripcion: '',
        logoUrl: '',
        faviconUrl: '',
      },
      contacto: {
        telefono: '',
        whatsapp: '',
        correo: '',
        direccion: '',
        ciudad: '',
      },
      redes: {
        instagram: { usuario: '', url: '' },
        facebook: { usuario: '', url: '' },
        tiktok: { usuario: '', url: '' },
      },
      imagenes: {
        hero: '',
        salon: '',
        cuidado: '',
        galeria: [],
      },
      tema: { preset: PRESET_POR_DEFECTO },
      landing: {
        filosofiaTitulo: '',
        filosofiaTexto: '',
        cuidadoTitulo: '',
        invitacionMensaje: '',
        galeriaTitulo: '',
      },
      operacion: {
        zonaHoraria: 'America/Bogota',
        moneda: 'COP',
        anticipacionMinimaHoras: 2,
        ventanaReservaDias: 60,
      },
    };
  }

  cambiarTema(preset) {
    const limpio = String(preset ?? '').trim().toLowerCase();

    if (!PRESETS_DISPONIBLES.includes(limpio)) {
      throw new ValidationError(
        `Tema no válido. Opciones: ${PRESETS_DISPONIBLES.join(', ')}`
      );
    }

    this.tema = { ...plano(this.tema), preset: limpio };
    return this.tema.preset;
  }

  actualizarIdentidad(datos = {}) {
    const entrada = datos ?? {};

    for (const campo of Object.keys(entrada)) {
      if (!CAMPOS_IDENTIDAD.includes(campo)) {
        throw new ValidationError(`Campo de identidad no reconocido: ${campo}`);
      }
    }

    const identidad = plano(this.identidad);

    if (entrada.nombre !== undefined) {
      identidad.nombre = texto(entrada.nombre, 'El nombre del negocio', {
        obligatorio: true,
        ...LIMITES.nombre,
        colapsar: true,
      });
    }

    if (entrada.descriptor !== undefined) {
      identidad.descriptor = texto(entrada.descriptor, 'El descriptor', {
        max: LIMITES.descriptor.max,
        colapsar: true,
      });
    }

    if (entrada.eslogan !== undefined) {
      identidad.eslogan = texto(entrada.eslogan, 'El eslogan', {
        max: LIMITES.eslogan.max,
        colapsar: true,
      });
    }

    if (entrada.descripcion !== undefined) {
      identidad.descripcion = texto(entrada.descripcion, 'La descripción', {
        max: LIMITES.descripcion.max,
      });
    }

    if (entrada.logoUrl !== undefined) {
      identidad.logoUrl = url(entrada.logoUrl, 'La URL del logo');
    }

    if (entrada.faviconUrl !== undefined) {
      identidad.faviconUrl = url(entrada.faviconUrl, 'La URL del favicon');
    }

    this.identidad = identidad;
    return identidad;
  }

  actualizarContacto(datos = {}) {
    const entrada = datos ?? {};
    const contacto = plano(this.contacto);

    if (entrada.telefono !== undefined) {
      contacto.telefono = normalizarTelefono(entrada.telefono);
    }

    if (entrada.whatsapp !== undefined) {
      const valor = String(entrada.whatsapp ?? '').trim();
      // Si no se indica otro número, WhatsApp usa el teléfono del negocio.
      contacto.whatsapp = valor ? normalizarTelefono(valor) : '';
    }

    if (entrada.correo !== undefined) {
      contacto.correo = correo(entrada.correo);
    }

    if (entrada.direccion !== undefined) {
      contacto.direccion = texto(entrada.direccion, 'La dirección', {
        max: LIMITES.direccion.max,
      });
    }

    if (entrada.ciudad !== undefined) {
      contacto.ciudad = texto(entrada.ciudad, 'La ciudad', {
        max: LIMITES.ciudad.max,
        colapsar: true,
      });
    }

    this.contacto = contacto;
    return contacto;
  }

  actualizarRedes(redes = {}) {
    const entrada = redes ?? {};

    for (const clave of Object.keys(entrada)) {
      if (!CAMPOS_REDES.includes(clave)) {
        throw new ValidationError(`Red social no reconocida: ${clave}`);
      }
    }

    const actuales = plano(this.redes);

    for (const clave of CAMPOS_REDES) {
      if (entrada[clave] === undefined) continue;

      const red = entrada[clave] ?? {};
      const usuario = texto(red.usuario, `El usuario de ${clave}`, {
        max: LIMITES.usuarioRed.max,
        colapsar: true,
      });

      actuales[clave] = { usuario, url: url(red.url, `La URL de ${clave}`) };
    }

    this.redes = actuales;
    return actuales;
  }

  /**
   * Fotos de las secciones de la landing. Las imágenes de servicios y del
   * equipo viven en sus propios módulos; aquí solo van hero, salón, cuidado y
   * la galería del portafolio.
   */
  actualizarImagenes(datos = {}) {
    const entrada = datos ?? {};

    for (const clave of Object.keys(entrada)) {
      if (!CAMPOS_IMAGENES.includes(clave)) {
        throw new ValidationError(`Sección de imagen no reconocida: ${clave}`);
      }
    }

    this.imagenes = imagenesNormalizadas(entrada, this.imagenes);
    return this.imagenes;
  }

  actualizarLanding(textos = {}) {
    const entrada = textos ?? {};

    for (const clave of Object.keys(entrada)) {
      if (!CAMPOS_LANDING.includes(clave)) {
        throw new ValidationError(`Campo de landing no reconocido: ${clave}`);
      }
    }

    const landing = plano(this.landing);

    for (const clave of CAMPOS_LANDING) {
      if (entrada[clave] === undefined) continue;
      landing[clave] = texto(entrada[clave], `El texto "${clave}"`, {
        max: LIMITES.texto.max,
      });
    }

    this.landing = landing;
    return landing;
  }

  actualizarOperacion(datos = {}) {
    const entrada = datos ?? {};

    for (const clave of Object.keys(entrada)) {
      if (!CAMPOS_OPERACION.includes(clave)) {
        throw new ValidationError(`Campo de operación no reconocido: ${clave}`);
      }
    }

    const operacion = plano(this.operacion);

    if (entrada.zonaHoraria !== undefined) {
      operacion.zonaHoraria = zonaHorariaValida(entrada.zonaHoraria);
    }

    if (entrada.moneda !== undefined) {
      const moneda = String(entrada.moneda ?? '').trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(moneda)) {
        throw new ValidationError('La moneda debe ser un código de 3 letras (ej. COP)');
      }
      operacion.moneda = moneda;
    }

    if (entrada.anticipacionMinimaHoras !== undefined) {
      operacion.anticipacionMinimaHoras = entero(
        entrada.anticipacionMinimaHoras,
        'La anticipación mínima',
        { min: 0, max: 72, porDefecto: 2 }
      );
    }

    if (entrada.ventanaReservaDias !== undefined) {
      operacion.ventanaReservaDias = entero(
        entrada.ventanaReservaDias,
        'La ventana de reserva',
        { min: 1, max: 365, porDefecto: 60 }
      );
    }

    this.operacion = operacion;
    return operacion;
  }

  /**
   * Verificación de coherencia antes de guardar. La usan el servicio y el
   * seed; así ninguna instancia queda sin nombre, sin teléfono o con un tema
   * inexistente.
   */
  validar() {
    const identidad = plano(this.identidad);
    texto(identidad.nombre, 'El nombre del negocio', {
      obligatorio: true,
      ...LIMITES.nombre,
      colapsar: true,
    });

    const contacto = plano(this.contacto);
    if (!String(contacto.telefono ?? '').trim()) {
      throw new ValidationError('El teléfono del negocio es obligatorio');
    }
    normalizarTelefono(contacto.telefono);
    if (contacto.whatsapp) normalizarTelefono(contacto.whatsapp);
    if (contacto.correo) correo(contacto.correo);

    imagenesNormalizadas({}, this.imagenes);

    const preset = plano(this.tema).preset ?? PRESET_POR_DEFECTO;
    if (!PRESETS_DISPONIBLES.includes(preset)) {
      throw new ValidationError(
        `Tema no válido. Opciones: ${PRESETS_DISPONIBLES.join(', ')}`
      );
    }

    const operacion = plano(this.operacion);
    entero(operacion.anticipacionMinimaHoras ?? 2, 'La anticipación mínima', {
      min: 0,
      max: 72,
      porDefecto: 2,
    });
    entero(operacion.ventanaReservaDias ?? 60, 'La ventana de reserva', {
      min: 1,
      max: 365,
      porDefecto: 60,
    });

    return true;
  }

  get nombreCompleto() {
    const identidad = plano(this.identidad);
    const nombre = identidad.nombre ?? '';
    const descriptor = identidad.descriptor ?? '';
    return descriptor ? `${nombre} · ${descriptor}` : nombre;
  }

  /** Número público para los enlaces de WhatsApp (con indicativo de Colombia). */
  get whatsappUrl() {
    const contacto = plano(this.contacto);
    const numero = contacto.whatsapp || contacto.telefono;
    if (!numero) return '';
    return `https://wa.me/57${numero}`;
  }
}
