import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ChatbotServicio } from '../src/modules/chatbot/chatbot.servicio.js';
import { MensajeChat } from '../src/modules/chatbot/models/domain/MensajeChat.js';
import { ValidationError } from '../src/shared/errors/AppError.js';

function crearServicios() {
  return {
    obtenerServicios: async () => [
      { _id: 'serv-1', nombre: 'Manicura Rusa', precio: 80000, duracion: 90, activo: true },
      { _id: 'serv-2', nombre: 'Pedicura', precio: 60000, duracion: 60, activo: false },
    ],
  };
}

function crearProfesionales() {
  return {
    obtenerProfesionales: async () => [
      {
        _id: 'prof-1',
        idUsuario: { nombrecompleto: 'Maryury Cediel' },
        especialidades: [{ nombre: 'Manicura' }],
      },
    ],
  };
}

function crearCitas(consultas, slots) {
  return {
    obtenerDisponibilidad: async (datos) => {
      consultas.push(datos);
      return { slots };
    },
  };
}

describe('Asistente virtual', () => {
  describe('MensajeChat', () => {
    it('normaliza tildes y mayúsculas para detectar la intención y la fecha', () => {
      const mensaje = new MensajeChat('¿Hay CUPOS para manicura el 2026-11-30?');
      assert.equal(mensaje.intencion, 'disponibilidad');
      assert.equal(mensaje.fecha, '2026-11-30');
      assert.equal(mensaje.menciona('Manicura'), true);
    });

    it('ignora fechas imposibles', () => {
      assert.equal(new MensajeChat('¿Hay cupo el 2026-99-99?').fecha, null);
    });

    it('rechaza mensajes vacíos', () => {
      assert.throws(() => new MensajeChat('   '), ValidationError);
    });
  });

  describe('ChatbotServicio', () => {
    it('lista solo servicios activos con precio y duración', async () => {
      const servicio = new ChatbotServicio(crearServicios(), crearProfesionales(), crearCitas([], []));
      const respuesta = await servicio.responder('¿Qué servicios y precios tienen?');

      assert.equal(respuesta.intencion, 'servicios');
      assert.match(respuesta.respuesta, /Manicura Rusa/);
      assert.doesNotMatch(respuesta.respuesta, /Pedicura/);
      assert.equal(respuesta.acciones[0].tipo, 'ruta');
    });

    it('muestra los nombres de las profesionales', async () => {
      const servicio = new ChatbotServicio(crearServicios(), crearProfesionales(), crearCitas([], []));
      const respuesta = await servicio.responder('¿Quién atiende?');

      assert.equal(respuesta.intencion, 'profesionales');
      assert.match(respuesta.respuesta, /Maryury Cediel/);
      assert.match(respuesta.respuesta, /Manicura/);
    });

    it('consulta la disponibilidad cuando el mensaje trae fecha, servicio y profesional', async () => {
      const consultas = [];
      const slots = [{ horaInicio: '09:00' }, { horaInicio: '09:30' }];
      const servicio = new ChatbotServicio(
        crearServicios(),
        crearProfesionales(),
        crearCitas(consultas, slots)
      );

      const respuesta = await servicio.responder(
        '¿Hay cupo para manicura rusa con Maryury Cediel el 2026-11-30?'
      );

      assert.equal(consultas.length, 1);
      assert.deepEqual(consultas[0], {
        idProfesional: 'prof-1',
        idServicio: 'serv-1',
        fecha: '2026-11-30',
      });
      assert.match(respuesta.respuesta, /09:00/);
    });

    it('pide más datos si solo llega una fecha', async () => {
      const consultas = [];
      const servicio = new ChatbotServicio(
        crearServicios(),
        crearProfesionales(),
        crearCitas(consultas, [])
      );
      const respuesta = await servicio.responder('¿Hay cupo el 2026-11-30?');

      assert.equal(consultas.length, 0);
      assert.match(respuesta.respuesta, /Necesito el servicio y la profesional/);
    });

    it('ofrece WhatsApp para cancelar y para mensajes no reconocidos', async () => {
      const servicio = new ChatbotServicio(crearServicios(), crearProfesionales(), crearCitas([], []));
      const cancelar = await servicio.responder('¿Cómo cancelo mi cita?');
      const otro = await servicio.responder('Hola');

      assert.equal(cancelar.intencion, 'cancelar');
      assert.ok(cancelar.acciones.some((accion) => accion.tipo === 'whatsapp'));
      assert.equal(otro.intencion, 'saludo');
    });

    it('saluda con el nombre del negocio configurado', async () => {
      const negocio = {
        obtenerNegocio: async () => ({ identidad: { nombre: 'Salón Bella' } }),
      };
      const servicio = new ChatbotServicio(
        crearServicios(),
        crearProfesionales(),
        crearCitas([], []),
        negocio
      );

      const respuesta = await servicio.responder('Hola');

      assert.equal(respuesta.intencion, 'saludo');
      assert.match(respuesta.respuesta, /Salón Bella/);
    });

    it('sigue saludando si la configuración del negocio falla', async () => {
      const negocio = {
        obtenerNegocio: async () => {
          throw new Error('sin conexión');
        },
      };
      const servicio = new ChatbotServicio(
        crearServicios(),
        crearProfesionales(),
        crearCitas([], []),
        negocio
      );

      const respuesta = await servicio.responder('Hola');

      assert.equal(respuesta.intencion, 'saludo');
      assert.match(respuesta.respuesta, /el salón/);
    });
  });
});
