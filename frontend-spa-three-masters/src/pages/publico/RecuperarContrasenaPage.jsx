import { useState } from 'react';
import { Link } from 'react-router-dom';
import { solicitarRecuperacion } from '../../api/recuperacionService';
import { useConfiguracion } from '../../context/ConfiguracionContext';
import { mensajeDeError } from '../../utils/catalogo';
import { enlaceWhatsApp, mensajeRecuperacionAsistida } from '../../utils/reserva';
import { MENSAJES, correoValido, normalizarCorreo } from '../../utils/validacion';
import styles from './Recuperacion.module.css';

export default function RecuperarContrasenaPage() {
  const { contenido } = useConfiguracion();
  const [correo, setCorreo] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const telefonoSoporte = contenido?.contacto?.whatsapp || contenido?.contacto?.telefono || '';
  const enlaceAyuda = telefonoSoporte
    ? enlaceWhatsApp(telefonoSoporte, mensajeRecuperacionAsistida({ correo, negocio: contenido }))
    : '';

  async function alEnviar(evento) {
    evento.preventDefault();
    setError('');

    if (!correoValido(correo)) {
      setError(MENSAJES.correo);
      return;
    }

    setEnviando(true);
    try {
      await solicitarRecuperacion(normalizarCorreo(correo));
      setEnviado(true);
    } catch (err) {
      setError(mensajeDeError(err, 'No pudimos enviar el enlace. Intenta de nuevo.'));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <span className={styles.eyebrow}>Recuperar contraseña</span>
        <h1 className={styles.title}>¿Olvidaste tu contraseña?</h1>
        <p className={styles.subtitle}>
          Escribe el correo de tu cuenta. Si existe, te enviaremos un enlace para crear una
          contraseña nueva.
        </p>

        <div className={styles.card}>
          {enviado ? (
            <div className={styles.avisoExito} role="status" aria-live="polite">
              Si la cuenta existe, enviamos un enlace para restablecer la contraseña. Revisa tu
              correo y la carpeta de spam. El enlace vence en 30 minutos y solo funciona una vez.
            </div>
          ) : (
            <form className={styles.form} onSubmit={alEnviar} noValidate>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="recuperar-correo">
                  Correo
                </label>
                <input
                  className={styles.input}
                  id="recuperar-correo"
                  name="correo"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="send"
                  value={correo}
                  onChange={(evento) => setCorreo(evento.target.value)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'recuperar-correo-error' : undefined}
                />
                {error && (
                  <span className={styles.error} id="recuperar-correo-error" role="alert">
                    {error}
                  </span>
                )}
              </div>

              <p className={styles.nota}>
                Por seguridad, no confirmamos si el correo está registrado.
              </p>

              <div className={styles.acciones}>
                <button className={styles.primary} type="submit" disabled={enviando}>
                  {enviando ? 'Enviando…' : 'Enviar enlace'}
                </button>
                <Link to="/cuenta" className={styles.enlace}>
                  Volver a iniciar sesión
                </Link>
              </div>
            </form>
          )}

          {enviado && (
            <div className={styles.acciones}>
              <Link to="/cuenta" className={styles.primary}>
                Ir a iniciar sesión
              </Link>
              <button type="button" className={styles.secondary} onClick={() => setEnviado(false)}>
                Usar otro correo
              </button>
            </div>
          )}
        </div>

        {enlaceAyuda && (
          <p className={styles.nota}>
            ¿No recibiste el correo?{' '}
            <a className={styles.enlace} href={enlaceAyuda} target="_blank" rel="noreferrer">
              Pide ayuda por WhatsApp
            </a>
            .
          </p>
        )}
      </div>
    </div>
  );
}
