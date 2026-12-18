import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  confirmarRecuperacion,
  validarTokenRecuperacion,
} from '../../api/recuperacionService';
import CampoContrasena from '../../components/CampoContrasena';
import { mensajeDeError } from '../../utils/catalogo';
import styles from './Recuperacion.module.css';

function leerToken(hash) {
  const params = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  return params.get('token') || '';
}

export default function NuevaContrasenaPage() {
  const ubicacion = useLocation();
  const navegar = useNavigate();
  const [token] = useState(() => leerToken(ubicacion.hash));
  const [estadoToken, setEstadoToken] = useState(token ? 'validando' : 'invalido');
  const [contrasena, setContrasena] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!token) return;

    const control = new AbortController();

    async function validar() {
      try {
        await validarTokenRecuperacion(token);
        if (!control.signal.aborted) setEstadoToken('valido');
      } catch {
        if (!control.signal.aborted) setEstadoToken('invalido');
      }
    }

    validar();
    return () => control.abort();
  }, [token]);

  function validarFormulario() {
    const nuevos = {};
    if (contrasena.length < 6) {
      nuevos.contrasena = 'Usa al menos 6 caracteres.';
    }
    if (confirmar !== contrasena) {
      nuevos.confirmar = 'Las contraseñas no coinciden.';
    }
    setErrores(nuevos);
    return Object.keys(nuevos).length === 0;
  }

  async function alGuardar(evento) {
    evento.preventDefault();
    setErrorGeneral('');
    if (!validarFormulario()) return;

    setGuardando(true);
    try {
      await confirmarRecuperacion(token, contrasena);
      navegar('/cuenta', {
        replace: true,
        state: { mensajeRecuperacion: 'Tu contraseña fue actualizada. Inicia sesión con la nueva contraseña.' },
      });
    } catch (err) {
      const estado = err?.response?.status;
      const mensaje = mensajeDeError(err, 'No pudimos actualizar tu contraseña. Pide un enlace nuevo.');
      setErrorGeneral(mensaje);
      // Un 400 indica token inválido/expirado o contraseña inválida; si el
      // token ya no sirve, llevamos a pedir uno nuevo.
      if (estado === 400 && !/contraseña/i.test(err?.response?.data?.error || '')) {
        setEstadoToken('invalido');
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <span className={styles.eyebrow}>Nueva contraseña</span>
        <h1 className={styles.title}>Crea una contraseña nueva</h1>
        <p className={styles.subtitle}>
          Elige una contraseña que recuerdes con facilidad. Al guardarla, las sesiones anteriores
          se cerrarán por seguridad.
        </p>

        <div className={styles.card}>
          {estadoToken === 'validando' && (
            <p className={styles.avisoInfo} role="status" aria-live="polite">
              Validando el enlace…
            </p>
          )}

          {estadoToken === 'invalido' && (
            <>
              <p className={styles.avisoError} role="alert">
                {errorGeneral ||
                  'Este enlace no es válido, ya fue usado o expiró. Pide uno nuevo para continuar.'}
              </p>
              <div className={styles.acciones}>
                <Link to="/recuperar" className={styles.primary}>
                  Pedir un enlace nuevo
                </Link>
                <Link to="/cuenta" className={styles.enlace}>
                  Volver a iniciar sesión
                </Link>
              </div>
            </>
          )}

          {estadoToken === 'valido' && (
            <form className={styles.form} onSubmit={alGuardar} noValidate>
              {errorGeneral && (
                <p className={styles.avisoError} role="alert">
                  {errorGeneral}
                </p>
              )}

              <div className={styles.field}>
                <label className={styles.label} htmlFor="nueva-contrasena">
                  Nueva contraseña
                </label>
                <CampoContrasena
                  className={styles.input}
                  id="nueva-contrasena"
                  name="contrasena"
                  autoComplete="new-password"
                  enterKeyHint="next"
                  value={contrasena}
                  onChange={(evento) => setContrasena(evento.target.value)}
                  aria-invalid={Boolean(errores.contrasena)}
                  aria-describedby={errores.contrasena ? 'nueva-contrasena-error' : undefined}
                />
                {errores.contrasena && (
                  <span className={styles.error} id="nueva-contrasena-error" role="alert">
                    {errores.contrasena}
                  </span>
                )}
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="confirmar-contrasena">
                  Repite la contraseña
                </label>
                <CampoContrasena
                  className={styles.input}
                  id="confirmar-contrasena"
                  name="confirmar"
                  autoComplete="new-password"
                  enterKeyHint="go"
                  value={confirmar}
                  onChange={(evento) => setConfirmar(evento.target.value)}
                  aria-invalid={Boolean(errores.confirmar)}
                  aria-describedby={errores.confirmar ? 'confirmar-contrasena-error' : undefined}
                />
                {errores.confirmar && (
                  <span className={styles.error} id="confirmar-contrasena-error" role="alert">
                    {errores.confirmar}
                  </span>
                )}
              </div>

              <div className={styles.acciones}>
                <button className={styles.primary} type="submit" disabled={guardando}>
                  {guardando ? 'Guardando…' : 'Guardar contraseña'}
                </button>
                <Link to="/cuenta" className={styles.enlace}>
                  Volver a iniciar sesión
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
