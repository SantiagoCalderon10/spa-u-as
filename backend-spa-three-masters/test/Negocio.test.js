import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  Negocio,
  PRESETS_DISPONIBLES,
  PRESET_POR_DEFECTO,
} from '../src/modules/negocio/models/domain/Negocio.js';
import { ValidationError } from '../src/shared/errors/AppError.js';

function crearNegocio(cambios = {}) {
  return Object.assign(new Negocio(), Negocio.porDefecto(), cambios);
}

describe('Modelo de Dominio: Negocio', () => {
  describe('porDefecto()', () => {
    it('trae una estructura completa y valores operativos sensatos', () => {
      const base = Negocio.porDefecto();

      assert.equal(base.tema.preset, PRESET_POR_DEFECTO);
      assert.equal(base.operacion.zonaHoraria, 'America/Bogota');
      assert.equal(base.operacion.moneda, 'COP');
      assert.equal(base.operacion.anticipacionMinimaHoras, 2);
      assert.equal(base.operacion.ventanaReservaDias, 60);
      assert.deepEqual(Object.keys(base.redes), ['instagram', 'facebook', 'tiktok']);
      assert.deepEqual(base.imagenes, {
        hero: '',
        salon: '',
        cuidado: '',
        galeria: [],
      });
    });

    it('expone los cinco presets de tema', () => {
      assert.deepEqual(PRESETS_DISPONIBLES, [
        'wine',
        'rose',
        'emerald',
        'navy',
        'amber',
      ]);
    });
  });

  describe('cambiarTema()', () => {
    it('acepta un preset válido y lo guarda en minúsculas', () => {
      const negocio = crearNegocio();

      negocio.cambiarTema('EMERALD');

      assert.equal(negocio.tema.preset, 'emerald');
    });

    it('rechaza un preset inexistente y lista las opciones', () => {
      const negocio = crearNegocio();

      assert.throws(
        () => negocio.cambiarTema('neon'),
        (error) => {
          assert.ok(error instanceof ValidationError);
          assert.match(error.message, /Opciones: wine, rose, emerald, navy, amber/);
          return true;
        }
      );
    });
  });

  describe('actualizarIdentidad()', () => {
    it('recorta y colapsa los espacios del nombre', () => {
      const negocio = crearNegocio();

      negocio.actualizarIdentidad({ nombre: '  Three   Masters  ' });

      assert.equal(negocio.identidad.nombre, 'Three Masters');
    });

    it('exige un nombre de al menos dos caracteres', () => {
      const negocio = crearNegocio();

      assert.throws(() => negocio.actualizarIdentidad({ nombre: 'A' }), ValidationError);
    });

    it('rechaza nombres de más de 60 caracteres', () => {
      const negocio = crearNegocio();

      assert.throws(
        () => negocio.actualizarIdentidad({ nombre: 'a'.repeat(61) }),
        ValidationError
      );
    });

    it('rechaza campos que no pertenecen a la identidad', () => {
      const negocio = crearNegocio();

      assert.throws(
        () => negocio.actualizarIdentidad({ telefono: '3001234567' }),
        /Campo de identidad no reconocido/
      );
    });

    it('valida la URL del logo sin exigirla', () => {
      const negocio = crearNegocio();

      negocio.actualizarIdentidad({ logoUrl: '' });
      assert.equal(negocio.identidad.logoUrl, '');

      negocio.actualizarIdentidad({ logoUrl: 'https://cdn.ejemplo.com/logo.png' });
      assert.equal(negocio.identidad.logoUrl, 'https://cdn.ejemplo.com/logo.png');

      assert.throws(
        () => negocio.actualizarIdentidad({ logoUrl: 'ftp://archivo' }),
        /http:\/\/ o https:\/\//
      );
      assert.throws(
        () => negocio.actualizarIdentidad({ logoUrl: 'no-es-una-url' }),
        /URL válida/
      );
    });

    it('conserva los campos que no se envían', () => {
      const negocio = crearNegocio();
      negocio.actualizarIdentidad({ nombre: 'Three Masters', eslogan: 'Belleza' });

      negocio.actualizarIdentidad({ descriptor: 'Spa de uñas' });

      assert.equal(negocio.identidad.nombre, 'Three Masters');
      assert.equal(negocio.identidad.eslogan, 'Belleza');
      assert.equal(negocio.identidad.descriptor, 'Spa de uñas');
    });
  });

  describe('actualizarContacto()', () => {
    it('normaliza el teléfono y descarta el indicativo +57', () => {
      const negocio = crearNegocio();

      negocio.actualizarContacto({ telefono: '+57 (320) 914-4129' });

      assert.equal(negocio.contacto.telefono, '3209144129');
    });

    it('rechaza teléfonos que no tengan exactamente 10 dígitos', () => {
      const negocio = crearNegocio();

      assert.throws(() => negocio.actualizarContacto({ telefono: '320914412' }), ValidationError);
      assert.throws(() => negocio.actualizarContacto({ telefono: '32091441290' }), ValidationError);
    });

    it('deja WhatsApp vacío cuando no se indica un número distinto', () => {
      const negocio = crearNegocio();

      negocio.actualizarContacto({ whatsapp: '' });

      assert.equal(negocio.contacto.whatsapp, '');
    });

    it('normaliza el correo a minúsculas y rechaza formatos inválidos', () => {
      const negocio = crearNegocio();

      negocio.actualizarContacto({ correo: 'Hola@Salon.COM' });
      assert.equal(negocio.contacto.correo, 'hola@salon.com');

      assert.throws(() => negocio.actualizarContacto({ correo: 'sin-arroba' }), /formato válido/);
    });
  });

  describe('actualizarRedes()', () => {
    it('guarda usuario y URL de una red', () => {
      const negocio = crearNegocio();

      negocio.actualizarRedes({
        instagram: { usuario: '@maryuricediel', url: 'https://instagram.com/maryuricediel' },
      });

      assert.equal(negocio.redes.instagram.usuario, '@maryuricediel');
      assert.equal(negocio.redes.instagram.url, 'https://instagram.com/maryuricediel');
    });

    it('permite dejar una red sin URL', () => {
      const negocio = crearNegocio();

      negocio.actualizarRedes({ facebook: { usuario: 'Maryury Cediel', url: '' } });

      assert.equal(negocio.redes.facebook.url, '');
    });

    it('rechaza redes que no existen en el sistema', () => {
      const negocio = crearNegocio();

      assert.throws(
        () => negocio.actualizarRedes({ twitter: { usuario: '@x', url: '' } }),
        /Red social no reconocida/
      );
    });
  });

  describe('actualizarImagenes()', () => {
    it('guarda las fotos de las secciones y la galería en orden', () => {
      const negocio = crearNegocio();

      negocio.actualizarImagenes({
        hero: 'https://cdn.test/hero.jpg',
        salon: 'https://cdn.test/salon.jpg',
        galeria: ['https://cdn.test/g1.jpg', 'https://cdn.test/g2.jpg'],
      });

      assert.equal(negocio.imagenes.hero, 'https://cdn.test/hero.jpg');
      assert.equal(negocio.imagenes.salon, 'https://cdn.test/salon.jpg');
      assert.equal(negocio.imagenes.cuidado, '');
      assert.deepEqual(negocio.imagenes.galeria, [
        'https://cdn.test/g1.jpg',
        'https://cdn.test/g2.jpg',
      ]);
    });

    it('permite vaciar una foto sin perder las demás (actualización parcial)', () => {
      const negocio = crearNegocio();
      negocio.actualizarImagenes({
        hero: 'https://cdn.test/hero.jpg',
        cuidado: 'https://cdn.test/cuidado.jpg',
      });

      negocio.actualizarImagenes({ hero: '' });

      assert.equal(negocio.imagenes.hero, '');
      assert.equal(negocio.imagenes.cuidado, 'https://cdn.test/cuidado.jpg');
    });

    it('admite hasta tres imágenes de galería', () => {
      const negocio = crearNegocio();

      negocio.actualizarImagenes({
        galeria: ['https://cdn.test/1.jpg', 'https://cdn.test/2.jpg', 'https://cdn.test/3.jpg'],
      });
      assert.equal(negocio.imagenes.galeria.length, 3);

      assert.throws(
        () =>
          negocio.actualizarImagenes({
            galeria: [
              'https://cdn.test/1.jpg',
              'https://cdn.test/2.jpg',
              'https://cdn.test/3.jpg',
              'https://cdn.test/4.jpg',
            ],
          }),
        /hasta 3 imágenes/
      );
    });

    it('rechaza secciones y URLs inválidas', () => {
      const negocio = crearNegocio();

      assert.throws(
        () => negocio.actualizarImagenes({ logo: 'https://cdn.test/logo.png' }),
        /Sección de imagen no reconocida/
      );
      assert.throws(
        () => negocio.actualizarImagenes({ hero: 'no-es-una-url' }),
        /URL válida/
      );
      assert.throws(
        () => negocio.actualizarImagenes({ galeria: 'https://cdn.test/1.jpg' }),
        /lista de imágenes/
      );
    });

    it('validar() detecta una galería dañada asignada directo', () => {
      const negocio = crearNegocio();
      negocio.actualizarIdentidad({ nombre: 'Three Masters' });
      negocio.actualizarContacto({ telefono: '3209144129' });
      negocio.imagenes = { hero: 'no-es-una-url', salon: '', cuidado: '', galeria: [] };

      assert.throws(() => negocio.validar(), /URL válida/);
    });
  });

  describe('actualizarLanding()', () => {
    it('guarda los textos editables de la landing', () => {
      const negocio = crearNegocio();

      negocio.actualizarLanding({ filosofiaTitulo: 'Un salón para cuidar tus manos' });

      assert.equal(negocio.landing.filosofiaTitulo, 'Un salón para cuidar tus manos');
    });

    it('rechaza campos de landing desconocidos', () => {
      const negocio = crearNegocio();

      assert.throws(
        () => negocio.actualizarLanding({ titulo: 'x' }),
        /Campo de landing no reconocido/
      );
    });
  });

  describe('actualizarOperacion()', () => {
    it('valida los rangos de anticipación y ventana de reserva', () => {
      const negocio = crearNegocio();

      negocio.actualizarOperacion({ anticipacionMinimaHoras: 0, ventanaReservaDias: 365 });
      assert.equal(negocio.operacion.anticipacionMinimaHoras, 0);
      assert.equal(negocio.operacion.ventanaReservaDias, 365);

      assert.throws(
        () => negocio.actualizarOperacion({ anticipacionMinimaHoras: 100 }),
        /entre 0 y 72/
      );
      assert.throws(
        () => negocio.actualizarOperacion({ ventanaReservaDias: 0 }),
        /entre 1 y 365/
      );
    });

    it('exige un código de moneda de tres letras', () => {
      const negocio = crearNegocio();

      negocio.actualizarOperacion({ moneda: 'cop' });
      assert.equal(negocio.operacion.moneda, 'COP');

      assert.throws(() => negocio.actualizarOperacion({ moneda: 'CO' }), /3 letras/);
    });

    it('rechaza zonas horarias inválidas', () => {
      const negocio = crearNegocio();

      assert.throws(
        () => negocio.actualizarOperacion({ zonaHoraria: 'Marte/Olympus' }),
        /zona horaria no es válida/i
      );
    });
  });

  describe('validar()', () => {
    it('acepta un negocio con nombre y teléfono', () => {
      const negocio = crearNegocio();
      negocio.actualizarIdentidad({ nombre: 'Three Masters' });
      negocio.actualizarContacto({ telefono: '3209144129' });

      assert.equal(negocio.validar(), true);
    });

    it('rechaza un negocio sin nombre', () => {
      const negocio = crearNegocio();
      negocio.actualizarContacto({ telefono: '3209144129' });

      assert.throws(() => negocio.validar(), /nombre del negocio es obligatorio/);
    });

    it('rechaza un negocio sin teléfono', () => {
      const negocio = crearNegocio();
      negocio.actualizarIdentidad({ nombre: 'Three Masters' });

      assert.throws(() => negocio.validar(), /teléfono del negocio es obligatorio/);
    });

    it('rechaza un preset inválido aunque se asigne directo', () => {
      const negocio = crearNegocio();
      negocio.actualizarIdentidad({ nombre: 'Three Masters' });
      negocio.actualizarContacto({ telefono: '3209144129' });
      negocio.tema = { preset: 'neon' };

      assert.throws(() => negocio.validar(), /Tema no válido/);
    });
  });

  describe('getters derivados', () => {
    it('arma el nombre completo con descriptor', () => {
      const negocio = crearNegocio();
      negocio.actualizarIdentidad({ nombre: 'Three Masters', descriptor: 'Spa de uñas' });
      assert.equal(negocio.nombreCompleto, 'Three Masters · Spa de uñas');

      negocio.actualizarIdentidad({ descriptor: '' });
      assert.equal(negocio.nombreCompleto, 'Three Masters');
    });

    it('prefiere WhatsApp y cae al teléfono', () => {
      const negocio = crearNegocio();
      negocio.actualizarContacto({ telefono: '3209144129' });

      assert.equal(negocio.whatsappUrl, 'https://wa.me/573209144129');

      negocio.actualizarContacto({ whatsapp: '3001234567' });
      assert.equal(negocio.whatsappUrl, 'https://wa.me/573001234567');
    });
  });
});
