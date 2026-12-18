import { createHash, randomBytes } from 'crypto';
import { ValidationError } from '../../shared/errors/AppError.js';
import { SolicitudRecuperacion } from './models/domain/SolicitudRecuperacion.js';

export const MENSAJE_GENERICO_RECUPERACION =
  'Si la cuenta existe, enviamos un enlace para restablecer la contraseña.';

const HORA_MS = 60 * 60 * 1000;
const MINUTO_MS = 60 * 1000;

/**
 * Flujo de recuperación por correo con token opaco de un solo uso.
 *
 * La identidad de la cuenta nunca se revela: `solicitar` responde siempre lo
 * mismo y realiza el mismo trabajo criptográfico exista o no el correo.
 */
export class RecuperacionServicio {
  constructor(
    usuarioServicio,
    recuperacionRepositorio,
    correoAdaptador,
    {
      frontendUrl = 'http://localhost:5173',
      expiracionMinutos = 30,
      maximoPorHora = 3,
      reloj = () => new Date(),
      nombreNegocio = 'Three Masters',
    } = {}
  ) {
    if (!usuarioServicio) {
      throw new ValidationError('UsuarioServicio es requerido para instanciar RecuperacionServicio');
    }
    if (!recuperacionRepositorio) {
      throw new ValidationError(
        'RecuperacionRepositorio es requerido para instanciar RecuperacionServicio'
      );
    }
    if (!correoAdaptador) {
      throw new ValidationError('CorreoAdaptador es requerido para instanciar RecuperacionServicio');
    }

    this.usuarioServicio = usuarioServicio;
    this.recuperacionRepositorio = recuperacionRepositorio;
    this.correoAdaptador = correoAdaptador;
    this.frontendUrl = String(frontendUrl).replace(/\/+$/, '');
    this.expiracionMinutos = Number(expiracionMinutos) > 0 ? Number(expiracionMinutos) : 30;
    this.maximoPorHora = Number(maximoPorHora) > 0 ? Number(maximoPorHora) : 3;
    this.reloj = reloj;
    this.nombreNegocio = nombreNegocio;
  }

  async solicitar(correo, contexto = {}) {
    const correoNormalizado = String(correo ?? '').trim().toLowerCase();
    const ahora = this.#ahora();

    // Trabajo igual para correos existentes y desconocidos: no se revela si la
    // cuenta está registrada por el tiempo de respuesta.
    const token = randomBytes(32).toString('base64url');
    const hashToken = this.#hashToken(token);
    const expiraEn = new Date(ahora.getTime() + this.expiracionMinutos * MINUTO_MS);

    const usuario = correoNormalizado
      ? await this.usuarioServicio.obtenerPorCorreoConContrasena(correoNormalizado)
      : null;

    if (usuario && usuario.activo) {
      const desde = new Date(ahora.getTime() - HORA_MS);
      const recientes = await this.recuperacionRepositorio.contarRecientesPorUsuario(
        usuario._id,
        desde
      );

      // El límite también responde genérico: para la persona parece enviado.
      if (recientes < this.maximoPorHora) {
        await this.recuperacionRepositorio.invalidarVigentesPorUsuario(usuario._id, ahora);

        const solicitud = new SolicitudRecuperacion({
          usuario: usuario._id,
          hashToken,
          expiraEn,
          ip: String(contexto?.ip || ''),
        });
        solicitud.validar();

        await this.recuperacionRepositorio.crear({
          usuario: usuario._id,
          hashToken,
          expiraEn,
          ip: String(contexto?.ip || ''),
        });

        const enlace = `${this.frontendUrl}/recuperar/nueva#token=${token}`;

        try {
          await this.correoAdaptador.enviarRecuperacion({
            correo: usuario.correo || correoNormalizado,
            nombre: usuario.nombrecompleto || usuario.nombreusuario || '',
            enlace,
            expiracionMinutos: this.expiracionMinutos,
            negocio: await this.#nombreNegocio(),
          });
        } catch (error) {
          // El correo es best-effort: no se filtra el estado de la cuenta ni se
          // revierte la solicitud ya persistida.
          console.error(`[recuperacion] Fallo al enviar el correo: ${error.message}`);
        }
      }
    }

    return { mensaje: MENSAJE_GENERICO_RECUPERACION, enviado: true };
  }

  async validar(token) {
    await this.#solicitudVigente(token);
    return { valido: true };
  }

  async confirmar(token, contrasenaNueva) {
    this.#validarContrasena(contrasenaNueva);

    const solicitud = await this.#solicitudVigente(token);
    const ahora = this.#ahora();

    // Consumo atómico antes de cambiar la contraseña: un mismo enlace solo
    // puede completarse una vez, incluso con peticiones concurrentes.
    const consumida = await this.recuperacionRepositorio.consumirPorHash(
      this.#hashToken(token),
      ahora
    );
    if (!consumida) {
      throw new ValidationError('El enlace de recuperación ya fue usado o expiró.');
    }

    await this.usuarioServicio.cambiarContrasena(solicitud.usuario, contrasenaNueva, {
      fechaCambio: ahora,
    });

    // Cualquier otro enlace pendiente deja de servir tras el cambio.
    await this.recuperacionRepositorio.invalidarVigentesPorUsuario(solicitud.usuario, ahora);

    return { mensaje: 'Contraseña actualizada. Inicia sesión de nuevo.' };
  }

  #ahora() {
    const fecha = this.reloj();
    return fecha instanceof Date && !Number.isNaN(fecha.getTime()) ? fecha : new Date();
  }

  #hashToken(token) {
    return createHash('sha256').update(String(token)).digest('hex');
  }

  async #solicitudVigente(token) {
    if (!token || typeof token !== 'string') {
      throw new ValidationError('El enlace de recuperación no es válido.');
    }

    const documento = await this.recuperacionRepositorio.obtenerPorHash(
      this.#hashToken(token)
    );
    const plano = documento?.toObject ? documento.toObject() : documento;
    const solicitud = new SolicitudRecuperacion(plano ?? {});

    if (!documento || !solicitud.estaVigente(this.#ahora())) {
      throw new ValidationError('El enlace de recuperación no es válido, ya fue usado o expiró.');
    }

    return solicitud;
  }

  #validarContrasena(contrasena) {
    const valor = String(contrasena ?? '');
    if (valor.length < 6 || valor.length > 128) {
      throw new ValidationError('La contraseña debe tener entre 6 y 128 caracteres.');
    }
  }

  async #nombreNegocio() {
    try {
      const valor =
        typeof this.nombreNegocio === 'function'
          ? await this.nombreNegocio()
          : await this.nombreNegocio;
      return String(valor || '').trim() || 'Three Masters';
    } catch {
      return 'Three Masters';
    }
  }
}
