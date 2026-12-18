import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { CitaServicio } from '../src/modules/citas/cita.servicio.js';
import { Cita } from '../src/modules/citas/models/domain/Cita.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../src/shared/errors/AppError.js';
import { EstadoCita, RolUsuario, TipoNotificacion } from '../src/shared/enums.js';

function citaBase(estado = EstadoCita.CONFIRMADA) {
  return Object.assign(new Cita(), {
    _id: 'cita-1',
    idProfesional: 'profesional-1',
    idCliente: 'cliente-1',
    fecha: new Date('2026-12-20T00:00:00.000Z'),
    horaInicio: '09:00',
    horaFin: '09:45',
    servicio: { name: 'Manicura' },
    profesional: { nombre: 'Ana Pérez' },
    estado,
  });
}

function crearContexto(cita = citaBase()) {
  const guardadas = [];
  const avisos = [];

  const citaRepositorio = {
    async obtenerCitaPorId(id) {
      return String(id) === String(cita._id) ? cita : null;
    },
    async guardar(documento) {
      guardadas.push(documento);
      return documento;
    },
  };

  const profesionalRepositorio = {
    async obtenerPorUsuario(idUsuario) {
      return idUsuario === 'usuario-profesional'
        ? { _id: 'profesional-1', nombrecompleto: 'Ana Pérez' }
        : null;
    },
  };

  const clienteServicio = {
    async obtenerClientePorId() {
      return { _id: 'cliente-1', nombre: 'Laura', telefono: '3001112233' };
    },
  };

  const notificacionServicio = {
    async avisarCitaNueva() {},
    async avisarCambioEstado(documento, contexto) {
      avisos.push({ documento, contexto });
      return [];
    },
  };

  const servicio = new CitaServicio(
    citaRepositorio,
    {
      async obtenerServicioPorId() {
        return null;
      },
    },
    clienteServicio,
    null,
    profesionalRepositorio,
    notificacionServicio
  );

  return { servicio, cita, guardadas, avisos };
}

describe('CitaServicio — agenda de la profesional', () => {
  it('completa una cita propia y avisa a administración', async () => {
    const { servicio, cita, guardadas, avisos } = crearContexto();

    const resultado = await servicio.completarCitaDeProfesional(
      cita._id,
      'usuario-profesional'
    );

    assert.equal(resultado.estado, EstadoCita.COMPLETADA);
    assert.equal(guardadas.length, 1);
    assert.equal(avisos.length, 1);
    assert.equal(avisos[0].contexto.tipo, TipoNotificacion.CITA_COMPLETADA);
    assert.equal(avisos[0].contexto.actorRol, RolUsuario.PROFESIONAL);
    assert.equal(avisos[0].contexto.omitirProfesional, true);
  });

  it('marca como no asistida una cita propia y avisa a administración', async () => {
    const { servicio, cita, guardadas, avisos } = crearContexto();

    const resultado = await servicio.marcarNoAsistidaDeProfesional(
      cita._id,
      'usuario-profesional'
    );

    assert.equal(resultado.estado, EstadoCita.NO_ASISTIO);
    assert.equal(guardadas.length, 1);
    assert.equal(avisos[0].contexto.tipo, TipoNotificacion.CITA_NO_ASISTIDA);
    assert.equal(avisos[0].contexto.omitirProfesional, true);
  });

  it('rechaza cambiar una cita que no está en la agenda de la profesional', async () => {
    const { servicio, cita, guardadas, avisos } = crearContexto(
      Object.assign(citaBase(), { idProfesional: 'otra-profesional' })
    );

    await assert.rejects(
      () => servicio.completarCitaDeProfesional(cita._id, 'usuario-profesional'),
      ForbiddenError
    );
    await assert.rejects(
      () => servicio.marcarNoAsistidaDeProfesional(cita._id, 'usuario-profesional'),
      ForbiddenError
    );

    assert.equal(guardadas.length, 0);
    assert.equal(avisos.length, 0);
  });

  it('rechaza cambiar una cita que ya no está confirmada', async () => {
    const { servicio, cita, guardadas, avisos } = crearContexto(
      citaBase(EstadoCita.CANCELADA)
    );

    await assert.rejects(
      () => servicio.completarCitaDeProfesional(cita._id, 'usuario-profesional'),
      ConflictError
    );
    await assert.rejects(
      () => servicio.marcarNoAsistidaDeProfesional(cita._id, 'usuario-profesional'),
      ConflictError
    );

    assert.equal(guardadas.length, 0);
    assert.equal(avisos.length, 0);
  });

  it('resuelve el perfil desde la cuenta autenticada', async () => {
    const { servicio, cita } = crearContexto();

    await assert.rejects(
      () => servicio.completarCitaDeProfesional(cita._id, 'otra-cuenta'),
      NotFoundError
    );
  });
});
