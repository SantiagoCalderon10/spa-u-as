import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { NotificacionServicio } from '../src/modules/notificaciones/notificacion.servicio.js';
import { NotFoundError } from '../src/shared/errors/AppError.js';
import { RolUsuario, TipoNotificacion } from '../src/shared/enums.js';

const ADMIN = {
  _id: 'admin-1',
  rol: RolUsuario.ADMINISTRADOR,
  nombrecompleto: 'Maryury',
  telefono: 3209144129,
  activo: true,
};
const PROFESIONAL_USUARIO = {
  _id: 'prof-usuario-1',
  rol: RolUsuario.PROFESIONAL,
  nombrecompleto: 'Ana Pérez',
  telefono: 3112223344,
  activo: true,
};
const CLIENTE_USUARIO = {
  _id: 'cliente-usuario-1',
  rol: RolUsuario.CLIENTE,
  nombrecompleto: 'Laura Gómez',
  telefono: 3001112233,
  activo: true,
};

function crearRepositorioNotificaciones() {
  const items = [];
  const porClave = new Map();

  return {
    items,
    async crearVarios(datos = []) {
      const creados = [];
      for (const notificacion of datos) {
        const clave = `${notificacion.eventoClave}:${notificacion.destinatario}`;
        if (porClave.has(clave)) {
          creados.push(porClave.get(clave));
          continue;
        }
        const guardada = { _id: `notificacion-${items.length + 1}`, ...notificacion, leida: false };
        items.push(guardada);
        porClave.set(clave, guardada);
        creados.push(guardada);
      }
      return creados;
    },
    async listarPorUsuario(idUsuario, { leida, limite = 30 } = {}) {
      return items
        .filter((item) => String(item.destinatario) === String(idUsuario))
        .filter((item) => typeof leida !== 'boolean' || item.leida === leida)
        .slice(0, limite);
    },
    async contarNoLeidas(idUsuario) {
      return items.filter(
        (item) => String(item.destinatario) === String(idUsuario) && !item.leida
      ).length;
    },
    async marcarLeida(id, idUsuario) {
      const item = items.find(
        (notificacion) =>
          String(notificacion._id) === String(id) &&
          String(notificacion.destinatario) === String(idUsuario)
      );
      if (!item) return null;
      item.leida = true;
      return item;
    },
    async marcarTodasLeidas(idUsuario) {
      let marcadas = 0;
      for (const item of items) {
        if (String(item.destinatario) === String(idUsuario) && !item.leida) {
          item.leida = true;
          marcadas += 1;
        }
      }
      return { modifiedCount: marcadas };
    },
  };
}

function crearServicio() {
  const notificacionRepo = crearRepositorioNotificaciones();
  const usuarios = [ADMIN, PROFESIONAL_USUARIO, CLIENTE_USUARIO];
  const usuarioRepo = {
    async obtenerActivosPorRol(rol) {
      return usuarios.filter((usuario) => usuario.rol === rol && usuario.activo);
    },
    async obtenerUsuarioPorId(id) {
      return usuarios.find((usuario) => String(usuario._id) === String(id)) ?? null;
    },
  };
  const profesionalRepo = {
    async obtenerProfesionalPorId() {
      return { _id: 'profesional-1', idUsuario: PROFESIONAL_USUARIO._id };
    },
  };
  const clienteRepo = {
    async obtenerClientePorId() {
      return { _id: 'cliente-1', idUsuario: CLIENTE_USUARIO._id, nombre: 'Laura', telefono: '3001112233' };
    },
  };

  const servicio = new NotificacionServicio(notificacionRepo, {
    usuarioRepositorio: usuarioRepo,
    profesionalRepositorio: profesionalRepo,
    clienteRepositorio: clienteRepo,
  });

  return { servicio, notificacionRepo };
}

function citaBase() {
  return {
    _id: 'cita-1',
    idProfesional: 'profesional-1',
    idCliente: 'cliente-1',
    fecha: new Date('2026-12-20T00:00:00.000Z'),
    horaInicio: '09:00',
    horaFin: '09:45',
    servicio: { name: 'Manicura' },
    profesional: { nombre: 'Ana Pérez' },
    estado: 'confirmada',
  };
}

describe('NotificacionServicio', () => {
  it('avisa de una cita nueva a administración y a la profesional', async () => {
    const { servicio, notificacionRepo } = crearServicio();

    const creadas = await servicio.avisarCitaNueva(citaBase(), {
      clienteNombre: 'Laura',
      clienteTelefono: '3001112233',
    });

    assert.equal(creadas.length, 2);
    assert.deepEqual(
      creadas.map((aviso) => aviso.rol).sort(),
      [RolUsuario.ADMINISTRADOR, RolUsuario.PROFESIONAL].sort()
    );
    assert.ok(creadas.every((aviso) => aviso.tipo === TipoNotificacion.CITA_NUEVA));
    assert.ok(creadas.every((aviso) => aviso.mensaje.includes('Manicura')));
    assert.ok(creadas.every((aviso) => aviso.datos.cliente === 'Laura'));
    // El enlace único pertenece a la clienta: nunca se filtra al equipo.
    assert.ok(creadas.every((aviso) => !String(aviso.mensaje).includes('/cita/')));
    assert.equal(notificacionRepo.items.length, 2);
  });

  it('avisa a administración, profesional y clienta cuando cancela la clienta', async () => {
    const { servicio } = crearServicio();
    const cita = {
      ...citaBase(),
      estado: 'cancelada',
      canceladaPor: RolUsuario.CLIENTE,
      motivoCancelacion: 'Compromiso familiar',
      fechaCancelacion: new Date('2026-12-16T10:00:00.000Z'),
    };

    const creadas = await servicio.avisarCambioEstado(cita, {
      tipo: TipoNotificacion.CITA_CANCELADA,
      actorRol: RolUsuario.CLIENTE,
      motivo: 'Compromiso familiar',
    });

    assert.equal(creadas.length, 3);
    assert.deepEqual(
      creadas.map((aviso) => aviso.rol).sort(),
      [RolUsuario.ADMINISTRADOR, RolUsuario.PROFESIONAL, RolUsuario.CLIENTE].sort()
    );
    assert.ok(creadas.every((aviso) => aviso.mensaje.includes('Compromiso familiar')));
    assert.ok(
      creadas.find((aviso) => aviso.rol === RolUsuario.CLIENTE).enlaceAccion ===
        '/cuenta/citas/cita-1'
    );
  });

  it('no vuelve a avisar a la profesional cuando es quien cancela', async () => {
    const { servicio } = crearServicio();
    const cita = {
      ...citaBase(),
      estado: 'cancelada',
      canceladaPor: RolUsuario.PROFESIONAL,
      motivoCancelacion: 'Inasistencia justificada',
      fechaCancelacion: new Date('2026-12-16T11:00:00.000Z'),
    };

    const creadas = await servicio.avisarCambioEstado(cita, {
      tipo: TipoNotificacion.CITA_CANCELADA,
      actorRol: RolUsuario.PROFESIONAL,
    });

    assert.equal(creadas.length, 2);
    assert.ok(!creadas.some((aviso) => aviso.rol === RolUsuario.PROFESIONAL));
    assert.ok(creadas.some((aviso) => aviso.rol === RolUsuario.ADMINISTRADOR));
    assert.ok(creadas.some((aviso) => aviso.rol === RolUsuario.CLIENTE));
  });

  it('avisa a administración, profesional y clienta al reprogramar', async () => {
    const { servicio } = crearServicio();

    const creadas = await servicio.avisarCambioEstado(citaBase(), {
      tipo: TipoNotificacion.CITA_REPROGRAMADA,
      actorRol: RolUsuario.ADMINISTRADOR,
      anterior: { fecha: '2026-12-19', horaInicio: '10:00', horaFin: '10:45' },
    });

    assert.equal(creadas.length, 3);
    assert.deepEqual(
      creadas.map((aviso) => aviso.rol).sort(),
      [RolUsuario.ADMINISTRADOR, RolUsuario.PROFESIONAL, RolUsuario.CLIENTE].sort()
    );
    assert.ok(creadas.every((aviso) => aviso.mensaje.includes('antes 2026-12-19 10:00')));
  });

  it('registra las citas completadas para administración y profesional', async () => {
    const { servicio } = crearServicio();

    const creadas = await servicio.avisarCambioEstado(
      { ...citaBase(), estado: 'completada' },
      { actorRol: RolUsuario.ADMINISTRADOR }
    );

    assert.equal(creadas.length, 2);
    assert.ok(!creadas.some((aviso) => aviso.rol === RolUsuario.CLIENTE));
    assert.ok(creadas.every((aviso) => aviso.tipo === TipoNotificacion.CITA_COMPLETADA));
  });

  it('omite a la profesional al darla de baja con citas canceladas', async () => {
    const { servicio } = crearServicio();
    const cita = {
      ...citaBase(),
      estado: 'cancelada',
      canceladaPor: RolUsuario.ADMINISTRADOR,
      motivoCancelacion: 'Baja definitiva',
      fechaCancelacion: new Date('2026-12-16T13:00:00.000Z'),
    };

    const creadas = await servicio.avisarCambioEstado(cita, {
      tipo: TipoNotificacion.CITA_CANCELADA,
      actorRol: RolUsuario.ADMINISTRADOR,
      motivo: 'Baja definitiva',
      omitirProfesional: true,
      incluirAdministrador: true,
    });

    assert.deepEqual(
      creadas.map((aviso) => aviso.rol).sort(),
      [RolUsuario.ADMINISTRADOR, RolUsuario.CLIENTE].sort()
    );
  });

  it('no pierde los avisos si la cuenta de la profesional ya se eliminó', async () => {
    const notificacionRepo = crearRepositorioNotificaciones();
    const servicio = new NotificacionServicio(notificacionRepo, {
      usuarioRepositorio: {
        async obtenerActivosPorRol(rol) {
          return rol === RolUsuario.ADMINISTRADOR ? [ADMIN] : [];
        },
        async obtenerUsuarioPorId(id) {
          if (String(id) === String(PROFESIONAL_USUARIO._id)) {
            throw new NotFoundError('La cuenta de la profesional ya no existe');
          }
          return CLIENTE_USUARIO;
        },
      },
      profesionalRepositorio: {
        async obtenerProfesionalPorId() {
          return { _id: 'profesional-1', idUsuario: PROFESIONAL_USUARIO._id };
        },
      },
    });

    const creadas = await servicio.avisarCambioEstado(citaBase(), {
      tipo: TipoNotificacion.CITA_CANCELADA,
      actorRol: RolUsuario.ADMINISTRADOR,
      motivo: 'Cita cancelada',
      incluirAdministrador: true,
      cliente: {
        idUsuario: CLIENTE_USUARIO._id,
        nombre: 'Laura',
        telefono: '3001112233',
      },
    });

    assert.deepEqual(
      creadas.map((aviso) => aviso.rol).sort(),
      [RolUsuario.ADMINISTRADOR, RolUsuario.CLIENTE].sort()
    );
  });

  it('es idempotente si el mismo evento se procesa dos veces', async () => {
    const { servicio, notificacionRepo } = crearServicio();
    const cita = {
      ...citaBase(),
      estado: 'cancelada',
      canceladaPor: RolUsuario.CLIENTE,
      motivoCancelacion: 'Se reprograma',
      fechaCancelacion: new Date('2026-12-16T12:00:00.000Z'),
    };
    const contexto = {
      tipo: TipoNotificacion.CITA_CANCELADA,
      actorRol: RolUsuario.CLIENTE,
    };

    await servicio.avisarCambioEstado(cita, contexto);
    await servicio.avisarCambioEstado(cita, contexto);

    assert.equal(notificacionRepo.items.length, 3);
  });

  it('lista avisos y permite marcarlos como leídos', async () => {
    const { servicio } = crearServicio();
    await servicio.avisarCitaNueva(citaBase(), { clienteNombre: 'Laura' });

    const lista = await servicio.listar(ADMIN._id);
    assert.equal(lista.items.length, 1);
    assert.equal(lista.noLeidas, 1);

    await servicio.marcarLeida(lista.items[0]._id, ADMIN._id);
    const segunda = await servicio.listar(ADMIN._id);
    assert.equal(segunda.noLeidas, 0);

    await servicio.avisarCitaNueva({ ...citaBase(), _id: 'cita-2' }, {});
    const resultado = await servicio.marcarTodasLeidas(ADMIN._id);
    assert.equal(resultado.marcadas, 1);
  });

  it('permite eliminar un aviso y limpiar solo las leídas', async () => {
    const { servicio, notificacionRepo } = crearServicio();
    notificacionRepo.eliminar = async (id, idUsuario) => {
      const indice = notificacionRepo.items.findIndex(
        (item) => String(item._id) === String(id) && String(item.destinatario) === String(idUsuario)
      );
      if (indice < 0) return null;
      return notificacionRepo.items.splice(indice, 1)[0];
    };
    notificacionRepo.eliminarLeidas = async (idUsuario) => {
      const antes = notificacionRepo.items.length;
      const restantes = notificacionRepo.items.filter(
        (item) => !(String(item.destinatario) === String(idUsuario) && item.leida)
      );
      // Mutar en sitio para conservar la referencia usada por el repo falso.
      notificacionRepo.items.splice(0, notificacionRepo.items.length, ...restantes);
      return { deletedCount: antes - notificacionRepo.items.length };
    };

    await servicio.avisarCitaNueva(citaBase(), { clienteNombre: 'Laura' });
    await servicio.avisarCitaNueva({ ...citaBase(), _id: 'cita-2' }, { clienteNombre: 'Laura' });
    const lista = await servicio.listar(ADMIN._id);
    await servicio.marcarLeida(lista.items[0]._id, ADMIN._id);

    const borradas = await servicio.eliminarLeidas(ADMIN._id);
    assert.equal(borradas.eliminadas, 1);

    const despues = await servicio.listar(ADMIN._id);
    assert.equal(despues.items.length, 1);
    assert.equal(despues.noLeidas, 1);

    await servicio.eliminar(despues.items[0]._id, ADMIN._id);
    const final = await servicio.listar(ADMIN._id);
    assert.equal(final.items.length, 0);
    assert.equal(final.noLeidas, 0);
  });
});
