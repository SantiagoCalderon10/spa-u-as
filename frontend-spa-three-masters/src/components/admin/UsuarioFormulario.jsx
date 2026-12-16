import { useState } from 'react';
import Boton from './Boton';
import Campo from './Campo';
import Dialogo from './Dialogo';
import Interruptor from './Interruptor';
import { esConflicto, mensajeDeError } from '../../utils/catalogo';
import { correoValido, digitosTelefono, formatearTelefono, normalizarCorreo } from '../../utils/validacion';
import {
  cuerpoUsuario,
  datosFormularioUsuario,
  ROLES_USUARIO,
  validarUsuario,
} from '../../utils/usuarios';
import styles from './Formulario.module.css';

export default function UsuarioFormulario({ usuario, onGuardar, onCerrar }) {
  const editando = Boolean(usuario?._id);
  const [datos, setDatos] = useState(() => datosFormularioUsuario(usuario));
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cambiar = (campo) => (evento) => {
    const valor =
      evento.target.type === 'checkbox' ? evento.target.checked : evento.target.value;
    setDatos((previos) => ({ ...previos, [campo]: valor }));
    setErrores((previos) => {
      if (!previos[campo]) return previos;
      const siguientes = { ...previos };
      delete siguientes[campo];
      return siguientes;
    });
  };

  const cambiarCorreo = (evento) => {
    const valor = normalizarCorreo(evento.target.value);
    setDatos((previos) => ({ ...previos, correo: valor }));
    setErrores((previos) => {
      if (!previos.correo) return previos;
      const siguientes = { ...previos };
      delete siguientes.correo;
      return siguientes;
    });
  };

  const cambiarTelefono = (evento) => {
    const valor = digitosTelefono(evento.target.value);
    setDatos((previos) => ({ ...previos, telefono: valor }));
    setErrores((previos) => {
      if (!previos.telefono) return previos;
      const siguientes = { ...previos };
      delete siguientes.telefono;
      return siguientes;
    });
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    setErrorGeneral('');

    const siguientesErrores = validarUsuario(datos, { editando });
    if (Object.keys(siguientesErrores).length > 0) {
      setErrores(siguientesErrores);
      return;
    }

    setGuardando(true);
    try {
      await onGuardar(cuerpoUsuario(datos, { editando }));
    } catch (error) {
      if (esConflicto(error)) {
        const mensaje = mensajeDeError(error, 'No pudimos guardar la cuenta.');
        const campo = mensaje.toLowerCase().includes('correo') ? 'correo' : 'nombreusuario';
        setErrores((previos) => ({ ...previos, [campo]: mensaje }));
      } else {
        setErrorGeneral(mensajeDeError(error, 'No pudimos guardar la cuenta. Intenta de nuevo.'));
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialogo
      titulo={editando ? 'Editar cuenta' : 'Nueva cuenta'}
      descripcion={
        editando
          ? 'Actualiza datos de acceso, rol o estado. La contraseña solo cambia si escribes una nueva.'
          : 'Crea una cuenta administrativa o de apoyo. Las cuentas de clienta suelen crearse desde el registro público.'
      }
      onCerrar={onCerrar}
      bloqueado={guardando}
      ancho="lg"
    >
      <form className={styles.formulario} onSubmit={enviar} noValidate>
        <div className={styles.grupo}>
          <div className={styles.filaDos}>
            <Campo etiqueta="Nombre completo" htmlFor="usuario-nombrecompleto" error={errores.nombrecompleto}>
              <input
                id="usuario-nombrecompleto"
                className={styles.control}
                type="text"
                value={datos.nombrecompleto}
                onChange={cambiar('nombrecompleto')}
                placeholder="Ej. Laura Gómez"
                autoComplete="name"
                required
                aria-invalid={Boolean(errores.nombrecompleto)}
                aria-describedby={errores.nombrecompleto ? 'usuario-nombrecompleto-error' : undefined}
                data-autofoco
              />
            </Campo>

            <Campo etiqueta="Nombre de usuario" htmlFor="usuario-nombreusuario" error={errores.nombreusuario}>
              <input
                id="usuario-nombreusuario"
                className={styles.control}
                type="text"
                value={datos.nombreusuario}
                onChange={cambiar('nombreusuario')}
                placeholder="Ej. laura.admin"
                autoComplete="username"
                required
                aria-invalid={Boolean(errores.nombreusuario)}
                aria-describedby={errores.nombreusuario ? 'usuario-nombreusuario-error' : undefined}
              />
            </Campo>
          </div>

          <div className={styles.filaDos}>
            <Campo etiqueta="Correo" htmlFor="usuario-correo" error={errores.correo}>
              <input
                id="usuario-correo"
                className={styles.control}
                type="email"
                value={datos.correo}
                onChange={cambiarCorreo}
                placeholder="nombre@correo.com"
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                aria-invalid={Boolean(errores.correo)}
                aria-describedby={errores.correo ? 'usuario-correo-error' : undefined}
              />
            </Campo>

            <Campo etiqueta="Teléfono" htmlFor="usuario-telefono" error={errores.telefono}>
              <input
                id="usuario-telefono"
                className={styles.control}
                type="tel"
                value={formatearTelefono(datos.telefono)}
                onChange={cambiarTelefono}
                placeholder="312 345 6789"
                autoComplete="tel"
                inputMode="numeric"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={12}
                required
                aria-invalid={Boolean(errores.telefono)}
                aria-describedby={errores.telefono ? 'usuario-telefono-error' : undefined}
              />
            </Campo>
          </div>

          <div className={styles.filaDos}>
            <Campo etiqueta="Rol" htmlFor="usuario-rol" error={errores.rol}>
              <select
                id="usuario-rol"
                className={styles.control}
                value={datos.rol}
                onChange={cambiar('rol')}
                aria-invalid={Boolean(errores.rol)}
                aria-describedby={errores.rol ? 'usuario-rol-error' : undefined}
              >
                {ROLES_USUARIO.map((rol) => (
                  <option key={rol.valor} value={rol.valor}>
                    {rol.etiqueta}
                  </option>
                ))}
              </select>
            </Campo>

            <Campo
              etiqueta={editando ? 'Nueva contraseña' : 'Contraseña'}
              htmlFor="usuario-contrasena"
              error={errores.contrasena}
              ayuda={editando ? 'Déjala en blanco para conservar la contraseña actual.' : 'Mínimo 6 caracteres.'}
              opcional={editando}
            >
              <input
                id="usuario-contrasena"
                className={styles.control}
                type="password"
                value={datos.contrasena}
                onChange={cambiar('contrasena')}
                placeholder={editando ? 'Sin cambios' : 'Mínimo 6 caracteres'}
                autoComplete={editando ? 'new-password' : 'new-password'}
                aria-invalid={Boolean(errores.contrasena)}
                aria-describedby={errores.contrasena ? 'usuario-contrasena-error' : 'usuario-contrasena-ayuda'}
              />
            </Campo>
          </div>

          <Interruptor
            etiqueta="Cuenta activa"
            descripcion="Las cuentas inactivas no pueden iniciar sesión."
            checked={datos.activo}
            onChange={cambiar('activo')}
          />
        </div>

        {errorGeneral && (
          <p className={styles.errorGeneral} role="alert">
            {errorGeneral}
          </p>
        )}

        <div className={styles.acciones}>
          <Boton onClick={onCerrar} disabled={guardando}>
            Cancelar
          </Boton>
          <Boton type="submit" variante="primario" cargando={guardando}>
            {editando ? 'Guardar cambios' : 'Crear cuenta'}
          </Boton>
        </div>
      </form>
    </Dialogo>
  );
}
