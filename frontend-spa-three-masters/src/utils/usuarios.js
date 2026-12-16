import { correoValido, digitosTelefono, normalizarCorreo, telefonoValido } from './validacion';

export const ROLES_USUARIO = [
  { valor: 'cliente', etiqueta: 'Clienta' },
  { valor: 'profesional', etiqueta: 'Profesional' },
  { valor: 'administrador', etiqueta: 'Administrador' },
];

const ETIQUETAS_ROL = {
  cliente: 'Clienta',
  profesional: 'Profesional',
  administrador: 'Administrador',
};

export function etiquetaRol(rol) {
  return ETIQUETAS_ROL[rol] ?? 'Sin rol';
}

export function nombreUsuario(usuario) {
  return usuario?.nombrecompleto || usuario?.nombreusuario || usuario?.correo || 'Usuario';
}

export function telefonoVisible(valor) {
  const digitos = digitosTelefono(valor);
  if (!digitos) return 'Sin teléfono';
  return digitos.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
}

export function estadoUsuario(usuario) {
  return usuario?.activo === false ? 'inactivo' : 'activo';
}

export function datosFormularioUsuario(usuario) {
  return {
    nombrecompleto: usuario?.nombrecompleto ?? '',
    nombreusuario: usuario?.nombreusuario ?? '',
    correo: usuario?.correo ?? '',
    telefono: digitosTelefono(usuario?.telefono),
    rol: usuario?.rol ?? 'cliente',
    activo: usuario?.activo !== false,
    contrasena: '',
  };
}

export function validarUsuario(datos, { editando = false } = {}) {
  const errores = {};

  const nombre = String(datos.nombrecompleto ?? '').trim();
  const usuario = String(datos.nombreusuario ?? '').trim();
  const correo = normalizarCorreo(datos.correo);
  const telefono = digitosTelefono(datos.telefono);
  const contrasena = String(datos.contrasena ?? '');

  if (!nombre) errores.nombrecompleto = 'El nombre completo es obligatorio.';
  if (!usuario) errores.nombreusuario = 'El nombre de usuario es obligatorio.';

  if (!correo) {
    errores.correo = 'El correo es obligatorio.';
  } else if (!correoValido(correo)) {
    errores.correo = 'Ingresa un correo válido, por ejemplo nombre@correo.com.';
  }

  if (!telefono) {
    errores.telefono = 'El teléfono es obligatorio.';
  } else if (!telefonoValido(telefono)) {
    errores.telefono = 'El teléfono debe tener exactamente 10 dígitos.';
  }

  if (!editando && !contrasena) {
    errores.contrasena = 'La contraseña es obligatoria.';
  } else if (contrasena && contrasena.length < 6) {
    errores.contrasena = 'La contraseña debe tener al menos 6 caracteres.';
  }

  if (!ROLES_USUARIO.some((rol) => rol.valor === datos.rol)) {
    errores.rol = 'Selecciona un rol válido.';
  }

  return errores;
}

export function cuerpoUsuario(datos, { editando = false } = {}) {
  const cuerpo = {
    nombrecompleto: String(datos.nombrecompleto ?? '').trim(),
    nombreusuario: String(datos.nombreusuario ?? '').trim(),
    correo: normalizarCorreo(datos.correo),
    telefono: digitosTelefono(datos.telefono),
    rol: datos.rol,
    activo: datos.activo !== false,
  };

  const contrasena = String(datos.contrasena ?? '');
  if (!editando || contrasena) {
    cuerpo.contrasena = contrasena;
  }

  return cuerpo;
}

export function textoBusquedaUsuario(usuario) {
  return [
    usuario?.nombrecompleto,
    usuario?.nombreusuario,
    usuario?.correo,
    usuario?.telefono,
    etiquetaRol(usuario?.rol),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}
