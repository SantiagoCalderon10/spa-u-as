import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { Negocio } from '../src/modules/negocio/models/domain/Negocio.js';
import { NegocioServicio } from '../src/modules/negocio/negocio.servicio.js';
import { ValidationError } from '../src/shared/errors/AppError.js';

/** Documento equivalente al que devolvería Mongoose (clase de dominio). */
function crearDocumento(datos = {}) {
  return Object.assign(new Negocio(), Negocio.porDefecto(), datos);
}

/** Repositorio doble en memoria: sin MongoDB y con contador de escrituras. */
function crearRepositorioFalso(inicial = null) {
  const estado = { documento: inicial, escrituras: 0 };

  return {
    estado,
    async obtener() {
      return estado.documento;
    },
    async obtenerParaEditar() {
      return estado.documento ?? crearDocumento();
    },
    async guardar(documento) {
      estado.documento = documento;
      estado.escrituras += 1;
      return documento;
    },
  };
}

function negocioSembrado() {
  return crearDocumento({
    identidad: {
      ...Negocio.porDefecto().identidad,
      nombre: 'Three Masters',
      descriptor: 'Spa de uñas',
    },
    contacto: {
      ...Negocio.porDefecto().contacto,
      telefono: '3209144129',
    },
  });
}

describe('NegocioServicio', () => {
  describe('obtenerNegocio()', () => {
    it('devuelve la estructura por defecto cuando la instancia no está sembrada', async () => {
      const servicio = new NegocioServicio(crearRepositorioFalso());

      const negocio = await servicio.obtenerNegocio();

      assert.equal(negocio.tema.preset, 'wine');
      assert.equal(negocio.identidad.nombre, '');
      assert.equal(negocio.operacion.zonaHoraria, 'America/Bogota');
    });

    it('devuelve el documento guardado cuando ya existe', async () => {
      const guardado = negocioSembrado();
      const repositorio = crearRepositorioFalso(guardado);
      const servicio = new NegocioServicio(repositorio);

      const negocio = await servicio.obtenerNegocio();

      assert.equal(negocio, guardado);
      assert.equal(negocio.identidad.nombre, 'Three Masters');
    });
  });

  describe('actualizarNegocio()', () => {
    it('rechaza secciones que no existen en la configuración', async () => {
      const repositorio = crearRepositorioFalso(negocioSembrado());
      const servicio = new NegocioServicio(repositorio);

      await assert.rejects(
        () => servicio.actualizarNegocio({ facturacion: {} }),
        (error) => {
          assert.ok(error instanceof ValidationError);
          assert.match(error.message, /Sección no reconocida: facturacion/);
          return true;
        }
      );

      assert.equal(repositorio.estado.escrituras, 0);
    });

    it('siembra la configuración en el primer PUT', async () => {
      const repositorio = crearRepositorioFalso();
      const servicio = new NegocioServicio(repositorio);

      await servicio.actualizarNegocio({
        identidad: { nombre: 'Salón Nuevo', descriptor: 'Uñas y belleza' },
        contacto: { telefono: '3001234567', ciudad: 'Garzón' },
      });

      assert.equal(repositorio.estado.escrituras, 1);
      assert.equal(repositorio.estado.documento.identidad.nombre, 'Salón Nuevo');
      assert.equal(repositorio.estado.documento.contacto.telefono, '3001234567');
      assert.equal(repositorio.estado.documento.tema.preset, 'wine');
    });

    it('no escribe nada si falta el teléfono en una instancia vacía', async () => {
      const repositorio = crearRepositorioFalso();
      const servicio = new NegocioServicio(repositorio);

      await assert.rejects(
        () => servicio.actualizarNegocio({ identidad: { nombre: 'Salón Nuevo' } }),
        /El teléfono del negocio es obligatorio/
      );

      assert.equal(repositorio.estado.escrituras, 0);
    });

    it('no escribe nada si el tema enviado no existe', async () => {
      const repositorio = crearRepositorioFalso(negocioSembrado());
      const servicio = new NegocioServicio(repositorio);

      await assert.rejects(
        () => servicio.actualizarNegocio({ tema: { preset: 'neon' } }),
        /Tema no válido/
      );

      assert.equal(repositorio.estado.escrituras, 0);
    });

    it('cambia solo el tema y conserva el resto de la configuración', async () => {
      const repositorio = crearRepositorioFalso(negocioSembrado());
      const servicio = new NegocioServicio(repositorio);

      await servicio.actualizarNegocio({ tema: { preset: 'Emerald' } });

      const guardado = repositorio.estado.documento;
      assert.equal(guardado.tema.preset, 'emerald');
      assert.equal(guardado.identidad.nombre, 'Three Masters');
      assert.equal(guardado.contacto.telefono, '3209144129');
    });

    it('aplica cambios parciales de contacto sin borrar el teléfono', async () => {
      const repositorio = crearRepositorioFalso(negocioSembrado());
      const servicio = new NegocioServicio(repositorio);

      await servicio.actualizarNegocio({
        contacto: { whatsapp: '3001234567', direccion: 'Calle 5 # 4-12' },
      });

      const guardado = repositorio.estado.documento;
      assert.equal(guardado.contacto.telefono, '3209144129');
      assert.equal(guardado.contacto.whatsapp, '3001234567');
      assert.equal(guardado.contacto.direccion, 'Calle 5 # 4-12');
    });

    it('guarda los textos de la landing y las redes', async () => {
      const repositorio = crearRepositorioFalso(negocioSembrado());
      const servicio = new NegocioServicio(repositorio);

      await servicio.actualizarNegocio({
        landing: { filosofiaTitulo: 'Manos cuidadas, mirada segura' },
        redes: {
          instagram: {
            usuario: '@maryuricediel',
            url: 'https://www.instagram.com/maryuricediel/',
          },
        },
      });

      const guardado = repositorio.estado.documento;
      assert.equal(guardado.landing.filosofiaTitulo, 'Manos cuidadas, mirada segura');
      assert.equal(guardado.redes.instagram.usuario, '@maryuricediel');
      assert.equal(guardado.redes.facebook.url, '');
    });

    it('guarda las fotos del sitio sin tocar la identidad', async () => {
      const repositorio = crearRepositorioFalso(negocioSembrado());
      const servicio = new NegocioServicio(repositorio);

      await servicio.actualizarNegocio({
        imagenes: {
          hero: 'https://cdn.test/hero.jpg',
          galeria: ['https://cdn.test/1.jpg'],
        },
      });

      const guardado = repositorio.estado.documento;
      assert.equal(guardado.imagenes.hero, 'https://cdn.test/hero.jpg');
      assert.deepEqual(guardado.imagenes.galeria, ['https://cdn.test/1.jpg']);
      assert.equal(guardado.identidad.nombre, 'Three Masters');
      assert.equal(repositorio.estado.escrituras, 1);
    });
  });
});
