import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { UsuarioServicio } from '../src/modules/usuarios/usuario.servicio.js';
import { ConflictError, ValidationError } from '../src/shared/errors/AppError.js';

function crearRepositorioFalso(usuariosIniciales = []) {
  const usuarios = usuariosIniciales.map((usuario, indice) => ({
    _id: usuario._id ?? `usuario-${indice + 1}`,
    ...usuario,
  }));

  return {
    usuarios,

    async obtenerPorCorreo(correo) {
      return usuarios.find((usuario) => usuario.correo === correo) ?? null;
    },

    async obtenerUsuarios() {
      return [...usuarios];
    },

    async obtenerUsuarioPorId(id) {
      return usuarios.find((usuario) => String(usuario._id) === String(id)) ?? null;
    },

    async crearUsuario(datos) {
      const nuevo = { _id: `usuario-${usuarios.length + 1}`, ...datos };
      usuarios.push(nuevo);
      return nuevo;
    },

    async actualizarUsuario(id, cambios) {
      const indice = usuarios.findIndex((usuario) => String(usuario._id) === String(id));
      if (indice === -1) return null;
      usuarios[indice] = { ...usuarios[indice], ...cambios };
      return usuarios[indice];
    },

    async eliminarUsuario(id) {
      const indice = usuarios.findIndex((usuario) => String(usuario._id) === String(id));
      if (indice === -1) return null;
      const [eliminado] = usuarios.splice(indice, 1);
      return eliminado;
    },
  };
}

function crearServicio(opciones = {}) {
  return new UsuarioServicio(crearRepositorioFalso(opciones.usuarios), opciones.deps);
}

const REGISTRO_VALIDO = {
  nombreusuario: 'ana',
  correo: '  Ana@Correo.COM ',
  telefono: '312 345 6789',
  nombrecompleto: 'Ana Pérez',
  contrasena: 'secreta1',
};

describe('UsuarioServicio: normalización de correo y teléfono', () => {
  describe('crearUsuario()', () => {
    it('normaliza el correo y deja el teléfono en 10 dígitos numéricos', async () => {
      const servicio = crearServicio();
      const usuario = await servicio.crearUsuario({ ...REGISTRO_VALIDO });

      assert.equal(usuario.correo, 'ana@correo.com');
      assert.equal(usuario.telefono, 3123456789);
      assert.equal(usuario.contrasenaHash, undefined);
    });

    it('descarta el indicativo de Colombia si llega en el teléfono', async () => {
      const servicio = crearServicio();
      const usuario = await servicio.crearUsuario({
        ...REGISTRO_VALIDO,
        telefono: '+57 312 345 6789',
      });

      assert.equal(usuario.telefono, 3123456789);
    });

    it('rechaza un correo con formato inválido', async () => {
      const servicio = crearServicio();

      await assert.rejects(
        servicio.crearUsuario({ ...REGISTRO_VALIDO, correo: 'ana-correo.com' }),
        ValidationError
      );
    });

    it('rechaza teléfonos que no tengan exactamente 10 dígitos', async () => {
      const servicio = crearServicio();

      await assert.rejects(
        servicio.crearUsuario({ ...REGISTRO_VALIDO, telefono: '312345678' }),
        ValidationError
      );
      await assert.rejects(
        servicio.crearUsuario({ ...REGISTRO_VALIDO, telefono: '31234567890' }),
        ValidationError
      );
      await assert.rejects(
        servicio.crearUsuario({ ...REGISTRO_VALIDO, telefono: 'abc' }),
        ValidationError
      );
    });
  });

  describe('actualizarPerfilCliente()', () => {
    it('guarda el teléfono como número de 10 dígitos y normaliza el correo', async () => {
      const repositorio = crearRepositorioFalso();
      const servicio = new UsuarioServicio(repositorio);
      const creado = await servicio.crearUsuario({ ...REGISTRO_VALIDO });

      const actualizado = await servicio.actualizarPerfilCliente(creado._id, {
        telefono: '300 123 4567',
        correo: ' NUEVO@Correo.COM ',
      });

      assert.equal(actualizado.telefono, 3001234567);
      assert.equal(actualizado.correo, 'nuevo@correo.com');
    });

    it('rechaza teléfonos y correos inválidos sin tocar el registro', async () => {
      const repositorio = crearRepositorioFalso();
      const servicio = new UsuarioServicio(repositorio);
      const creado = await servicio.crearUsuario({ ...REGISTRO_VALIDO });

      await assert.rejects(
        servicio.actualizarPerfilCliente(creado._id, { telefono: '300123456' }),
        ValidationError
      );
      await assert.rejects(
        servicio.actualizarPerfilCliente(creado._id, { correo: 'sin-arroba' }),
        ValidationError
      );

      assert.equal(repositorio.usuarios[0].telefono, 3123456789);
      assert.equal(repositorio.usuarios[0].correo, 'ana@correo.com');
    });
  });

  describe('guardas de administración de cuentas', () => {
    it('no permite eliminar una cuenta vinculada a una profesional', async () => {
      const servicio = crearServicio({
        usuarios: [{ _id: 'u1', correo: 'pro@spa.com', rol: 'profesional', activo: true }],
        deps: {
          profesionalRepositorio: {
            obtenerPorUsuario: async (id) => (String(id) === 'u1' ? { _id: 'p1' } : null),
          },
        },
      });

      await assert.rejects(servicio.eliminarUsuario('u1'), ConflictError);
    });

    it('no permite eliminar una cuenta con historial de clienta', async () => {
      const servicio = crearServicio({
        usuarios: [{ _id: 'u2', correo: 'cliente@spa.com', rol: 'cliente', activo: true }],
        deps: {
          profesionalRepositorio: { obtenerPorUsuario: async () => null },
          clienteRepositorio: { obtenerPorUsuario: async (id) => (String(id) === 'u2' ? { _id: 'c1' } : null) },
        },
      });

      await assert.rejects(servicio.eliminarUsuario('u2'), ConflictError);
    });

    it('no permite desactivar o degradar a la última administradora activa', async () => {
      const servicio = crearServicio({
        usuarios: [
          { _id: 'admin1', correo: 'admin@spa.com', rol: 'administrador', activo: true, telefono: 3000000000, nombrecompleto: 'Admin', nombreusuario: 'admin' },
        ],
        deps: {
          profesionalRepositorio: { obtenerPorUsuario: async () => null },
          clienteRepositorio: { obtenerPorUsuario: async () => null },
        },
      });

      await assert.rejects(
        servicio.actualizarUsuario('admin1', { activo: false }),
        ConflictError
      );
      await assert.rejects(
        servicio.actualizarUsuario('admin1', { rol: 'cliente' }),
        ConflictError
      );
    });

    it('permite desactivar una administradora si queda otra activa', async () => {
      const servicio = crearServicio({
        usuarios: [
          { _id: 'admin1', correo: 'admin@spa.com', rol: 'administrador', activo: true, telefono: 3000000000, nombrecompleto: 'Admin 1', nombreusuario: 'admin1' },
          { _id: 'admin2', correo: 'admin2@spa.com', rol: 'administrador', activo: true, telefono: 3000000001, nombrecompleto: 'Admin 2', nombreusuario: 'admin2' },
        ],
        deps: {
          profesionalRepositorio: { obtenerPorUsuario: async () => null },
          clienteRepositorio: { obtenerPorUsuario: async () => null },
        },
      });

      const actualizado = await servicio.actualizarUsuario('admin1', { activo: false });
      assert.equal(actualizado.activo, false);
    });
  });
});
