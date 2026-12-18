import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { RecuperacionServicio } from '../src/modules/recuperacion/recuperacion.servicio.js';
import { AuthServicio } from '../src/modules/auth/auth.servicio.js';

const AHORA = new Date('2026-05-18T12:00:00.000Z');
const JWT_SECRET = '12345678901234567890123456789012';

function crearServicio({ usuario = null, recientes = 0 } = {}) {
  const estado = {
    solicitudes: [],
    invalidadas: [],
    consumidas: [],
    cambio: null,
    correo: null,
  };

  const usuarioServicio = {
    async obtenerPorCorreoConContrasena() {
      return usuario;
    },
    async obtenerUsuarioPorId(id) {
      if (!usuario || String(usuario._id) !== String(id)) return null;
      return { ...usuario };
    },
    async cambiarContrasena(id, contrasena, opciones) {
      estado.cambio = { id, contrasena, opciones };
      usuario.contrasenaHash = await bcrypt.hash(contrasena, 10);
      usuario.passwordChangedAt = opciones?.fechaCambio || new Date();
      return { _id: id };
    },
  };

  const recuperacionRepositorio = {
    async crear(datos) {
      estado.solicitudes.push(datos);
      return datos;
    },
    async invalidarVigentesPorUsuario(idUsuario, fecha) {
      estado.invalidadas.push({ idUsuario, fecha });
    },
    async obtenerPorHash(hashToken) {
      return estado.solicitudes.find((item) => item.hashToken === hashToken) || null;
    },
    async consumirPorHash(hashToken, fecha) {
      const item = estado.solicitudes.find(
        (solicitud) =>
          solicitud.hashToken === hashToken &&
          !solicitud.usadaEn &&
          new Date(solicitud.expiraEn).getTime() > fecha.getTime()
      );
      if (!item) return null;
      item.usadaEn = fecha;
      estado.consumidas.push({ hashToken, fecha });
      return { ...item };
    },
    async contarRecientesPorUsuario() {
      return recientes;
    },
  };

  const correoAdaptador = {
    async enviarRecuperacion(datos) {
      estado.correo = datos;
      return true;
    },
  };

  const servicio = new RecuperacionServicio(
    usuarioServicio,
    recuperacionRepositorio,
    correoAdaptador,
    {
      frontendUrl: 'https://spa.example.com',
      expiracionMinutos: 30,
      maximoPorHora: 3,
      reloj: () => new Date(AHORA),
      nombreNegocio: 'Three Masters',
    }
  );

  return { servicio, estado };
}

test('solicitar crea token opaco, lo guarda hasheado y envía enlace sin exponer el token', async () => {
  const hash = await bcrypt.hash('secreta123', 10);
  const { servicio, estado } = crearServicio({
    usuario: { _id: 'u1', correo: 'clienta@correo.com', nombrecompleto: 'Ana', activo: true, contrasenaHash: hash },
  });

  const respuesta = await servicio.solicitar('CLIENTA@correo.com');

  assert.deepEqual(respuesta, {
    mensaje: 'Si la cuenta existe, enviamos un enlace para restablecer la contraseña.',
    enviado: true,
  });
  assert.equal(estado.solicitudes.length, 1);

  const solicitud = estado.solicitudes[0];
  assert.equal(String(solicitud.usuario), 'u1');
  assert.match(solicitud.hashToken, /^[a-f0-9]{64}$/);
  assert.equal(solicitud.expiraEn.toISOString(), '2026-05-18T12:30:00.000Z');

  assert.ok(estado.correo.enlace.startsWith('https://spa.example.com/recuperar/nueva#token='));
  const token = new URL(estado.correo.enlace).hash.replace('#token=', '');
  assert.ok(token.length >= 20);
  assert.notEqual(solicitud.hashToken, token);
});

test('solicitar responde genérico cuando el correo no existe y no envía correo', async () => {
  const { servicio, estado } = crearServicio({ usuario: null });

  const respuesta = await servicio.solicitar('nadie@correo.com');

  assert.equal(respuesta.enviado, true);
  assert.equal(estado.solicitudes.length, 0);
  assert.equal(estado.correo, null);
});

test('validar y confirmar consumen el token una sola vez y cambian la contraseña', async () => {
  const hash = await bcrypt.hash('antes123', 10);
  const usuario = { _id: 'u1', correo: 'clienta@correo.com', nombrecompleto: 'Ana', activo: true, contrasenaHash: hash };
  const { servicio, estado } = crearServicio({ usuario });

  await servicio.solicitar('clienta@correo.com');
  const token = new URL(estado.correo.enlace).hash.replace('#token=', '');

  const validacion = await servicio.validar(token);
  assert.deepEqual(validacion, { valido: true });

  const resultado = await servicio.confirmar(token, 'nuevaClave123');

  assert.equal(resultado.mensaje, 'Contraseña actualizada. Inicia sesión de nuevo.');
  assert.equal(estado.cambio.id, 'u1');
  assert.equal(estado.cambio.contrasena, 'nuevaClave123');
  assert.equal(estado.consumidas.length, 1);
  assert.equal(await bcrypt.compare('nuevaClave123', usuario.contrasenaHash), true);

  await assert.rejects(
    () => servicio.confirmar(token, 'otraClave123'),
    /ya fue usado|expiró|no es válido/i
  );
});

test('confirmar rechaza tokens expirados', async () => {
  const hash = await bcrypt.hash('antes123', 10);
  const usuario = { _id: 'u1', correo: 'clienta@correo.com', nombrecompleto: 'Ana', activo: true, contrasenaHash: hash };
  let ahora = new Date(AHORA);
  const base = crearServicio({ usuario });
  const servicio = new RecuperacionServicio(
    {
      obtenerPorCorreoConContrasena: base.servicio.usuarioServicio.obtenerPorCorreoConContrasena,
      obtenerUsuarioPorId: base.servicio.usuarioServicio.obtenerUsuarioPorId,
      cambiarContrasena: base.servicio.usuarioServicio.cambiarContrasena,
    },
    base.servicio.recuperacionRepositorio,
    { enviarRecuperacion: async (datos) => { base.estado.correo = datos; } },
    {
      frontendUrl: 'https://spa.example.com',
      expiracionMinutos: 30,
      maximoPorHora: 3,
      reloj: () => new Date(ahora),
      nombreNegocio: 'Three Masters',
    }
  );

  await servicio.solicitar('clienta@correo.com');
  const token = new URL(base.estado.correo.enlace).hash.replace('#token=', '');

  ahora = new Date('2026-05-18T12:31:00.000Z');

  await assert.rejects(() => servicio.confirmar(token, 'nuevaClave123'), /expiró|no es válido/i);
  assert.equal(base.estado.cambio, null);
});

test('solicitar respeta el límite por hora sin revelar la cuenta', async () => {
  const hash = await bcrypt.hash('antes123', 10);
  const { servicio, estado } = crearServicio({
    usuario: { _id: 'u1', correo: 'clienta@correo.com', nombrecompleto: 'Ana', activo: true, contrasenaHash: hash },
    recientes: 3,
  });

  const respuesta = await servicio.solicitar('clienta@correo.com');

  assert.equal(respuesta.enviado, true);
  assert.equal(estado.solicitudes.length, 0);
  assert.equal(estado.correo, null);
});

test('AuthServicio rechaza JWT emitidos antes del cambio de contraseña', async () => {
  const hash = await bcrypt.hash('actual123', 10);
  const usuario = {
    _id: '507f1f77bcf86cd799439011',
    rol: 'cliente',
    activo: true,
    correo: 'clienta@correo.com',
    contrasenaHash: hash,
    passwordChangedAt: new Date('2026-05-18T12:00:00.000Z'),
  };

  const usuarioServicio = {
    async obtenerPorCorreoConContrasena() {
      return null;
    },
    async obtenerUsuarioPorId() {
      return { ...usuario };
    },
  };

  const auth = new AuthServicio(usuarioServicio, { jwtSecret: JWT_SECRET, jwtExpira: '8h' });
  const tokenViejo = auth.firmarToken(usuario);

  // Simula token emitido antes del cambio.
  const [, payloadB64] = tokenViejo.split('.');
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  payload.iat = Math.floor(new Date('2026-05-18T11:59:00.000Z').getTime() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const crypto = await import('node:crypto');
  const firma = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  const tokenManipulado = `${header}.${body}.${firma}`;

  await assert.rejects(() => auth.autenticarToken(tokenManipulado), /sesión expiró|inicia sesión/i);
});
