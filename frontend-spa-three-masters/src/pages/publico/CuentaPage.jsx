import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useConfiguracion } from '../../context/ConfiguracionContext';
import CampoContrasena from '../../components/CampoContrasena';
import { mensajeDeError } from '../../utils/catalogo';
import { estiloFotoHero } from '../../utils/imagenes';
import {
  EJEMPLO_TELEFONO,
  MAX_TELEFONO_FORMATEADO,
  MENSAJES,
  correoValido,
  digitosTelefono,
  formatearTelefono,
  normalizarCorreo,
  telefonoValido,
} from '../../utils/validacion';
import styles from './Cuenta.module.css';

const DESTINO_POR_ROL = {
  cliente: '/cuenta/perfil',
  administrador: '/admin',
  profesional: '/profesional/agenda',
};

// Raíz de cada rol: permite respetar un enlace profundo (p. ej. /admin/citas)
// cuando la persona fue enviada aquí desde una ruta privada.
const RAIZ_POR_ROL = {
  cliente: '/cuenta',
  administrador: '/admin',
  profesional: '/profesional',
};

const REGISTRO_INICIAL = {
  nombrecompleto: '',
  correo: '',
  telefono: '',
  contrasena: '',
  confirmar: '',
};

const BENEFICIOS = [
  {
    titulo: 'Reservas más rápidas',
    descripcion: 'Tus datos quedan guardados para que agendes sin volver a escribirlos.',
  },
  {
    titulo: 'Tus citas en un solo lugar',
    descripcion: 'Consulta tus próximas citas y revisa tu historial cuando lo necesites.',
  },
  {
    titulo: 'Datos siempre al día',
    descripcion: 'Actualiza tu nombre, teléfono o correo desde tu perfil en cualquier momento.',
  },
];

function IconoCheck() {
  return (
    <svg
      className={styles.beneficioIcono}
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M6.5 10.2 8.9 12.6 13.8 7.6"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function CuentaPage() {
  const { usuario, iniciarSesion, registrar } = useAuth();
  const { contenido } = useConfiguracion();
  const navegar = useNavigate();
  const ubicacion = useLocation();

  const [modo, setModo] = useState('login');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [registro, setRegistro] = useState(REGISTRO_INICIAL);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [aviso, setAviso] = useState(() => ubicacion.state?.mensajeRecuperacion || '');
  const [enviando, setEnviando] = useState(false);

  const solicitado = ubicacion.state?.desde?.pathname ?? '';
  // Quien viene rebotado de /admin o /profesional encuentra el mismo acceso,
  // con el texto del equipo en lugar del de clientas.
  const esEquipo =
    solicitado.startsWith('/admin') || solicitado.startsWith('/profesional');

  const destinoDe = (rol) => {
    const raiz = RAIZ_POR_ROL[rol];
    if (!raiz) return '/';
    if (solicitado && (solicitado === raiz || solicitado.startsWith(`${raiz}/`))) {
      return solicitado;
    }
    return DESTINO_POR_ROL[rol] ?? raiz;
  };

  if (usuario) {
    return <Navigate to={destinoDe(usuario.rol)} replace />;
  }

  const cambiarModo = (nuevo) => {
    setModo(nuevo);
    setErrores({});
    setErrorGeneral('');
    setAviso('');
  };

  const validarLogin = () => {
    const nuevos = {};
    if (!correo.trim()) {
      nuevos.correo = 'Escribe tu correo.';
    } else if (!correoValido(correo)) {
      nuevos.correo = MENSAJES.correo;
    }
    if (!contrasena) nuevos.contrasena = 'Escribe tu contraseña.';
    setErrores(nuevos);
    return Object.keys(nuevos).length === 0;
  };

  const validarRegistro = () => {
    const nuevos = {};

    if (registro.nombrecompleto.trim().length < 3) {
      nuevos.nombrecompleto = 'Escribe tu nombre completo.';
    }
    if (!correoValido(registro.correo)) {
      nuevos.correo = MENSAJES.correo;
    }
    if (!telefonoValido(registro.telefono)) {
      nuevos.telefono = MENSAJES.telefono;
    }
    if (registro.contrasena.length < 6) {
      nuevos.contrasena = 'Usa al menos 6 caracteres.';
    }
    if (registro.confirmar !== registro.contrasena) {
      nuevos.confirmar = 'Las contraseñas no coinciden.';
    }

    setErrores(nuevos);
    return Object.keys(nuevos).length === 0;
  };

  const alEntrar = async (evento) => {
    evento.preventDefault();
    setErrorGeneral('');
    if (!validarLogin()) return;

    setEnviando(true);
    try {
      const cuenta = await iniciarSesion(normalizarCorreo(correo), contrasena);
      navegar(destinoDe(cuenta?.rol), { replace: true });
    } catch (error) {
      setErrorGeneral(
        mensajeDeError(error, 'No pudimos iniciar sesión. Revisa tus datos e intenta de nuevo.')
      );
    } finally {
      setEnviando(false);
    }
  };

  const alRegistrar = async (evento) => {
    evento.preventDefault();
    setErrorGeneral('');
    if (!validarRegistro()) return;

    const correoNormalizado = normalizarCorreo(registro.correo);
    const telefono = digitosTelefono(registro.telefono);

    setEnviando(true);
    try {
      await registrar({
        nombreusuario: correoNormalizado.split('@')[0] || 'clienta',
        correo: correoNormalizado,
        telefono,
        nombrecompleto: registro.nombrecompleto.trim(),
        contrasena: registro.contrasena,
      });
      navegar('/cuenta/perfil', { replace: true });
    } catch (error) {
      setErrorGeneral(
        mensajeDeError(error, 'No pudimos crear tu cuenta. Revisa tus datos e intenta de nuevo.')
      );
    } finally {
      setEnviando(false);
    }
  };

  const campoRegistro = (nombre) => {
    const esTelefono = nombre === 'telefono';
    const esCorreo = nombre === 'correo';
    const esContrasena = nombre === 'contrasena' || nombre === 'confirmar';
    const esNombre = nombre === 'nombrecompleto';

    return {
      id: `registro-${nombre}`,
      name: nombre,
      value: registro[nombre],
      onChange: (evento) => {
        const valor = esTelefono
          ? formatearTelefono(evento.target.value)
          : evento.target.value;
        setRegistro((previo) => ({ ...previo, [nombre]: valor }));
      },
      // Teclados y correctores adecuados en el celular: el correo nunca se
      // capitaliza y las contraseñas no se "corrigen" solas.
      inputMode: esTelefono ? 'tel' : esCorreo ? 'email' : undefined,
      autoCapitalize: esNombre ? 'words' : esCorreo || esContrasena ? 'none' : undefined,
      autoCorrect: esCorreo || esContrasena ? 'off' : undefined,
      spellCheck: esCorreo || esContrasena ? false : undefined,
      enterKeyHint: nombre === 'confirmar' ? 'go' : 'next',
      'aria-invalid': Boolean(errores[nombre]),
      'aria-describedby': errores[nombre] ? `registro-${nombre}-error` : undefined,
      ...(esTelefono
        ? { maxLength: MAX_TELEFONO_FORMATEADO, placeholder: EJEMPLO_TELEFONO }
        : {}),
    };
  };

  const nombreNegocio = contenido.marca.nombre || 'Three Masters';

  return (
    <div className={styles.page}>
      <section
        className={styles.visual}
        style={estiloFotoHero(contenido.imagenes.hero)}
        aria-label={esEquipo ? 'Acceso del equipo' : 'Beneficios de tu cuenta'}
      >
        <div className={styles.visualInner}>
          <Link to="/" className={styles.marca}>
            {nombreNegocio}
          </Link>

          <div className={styles.visualCopy}>
            <span className={styles.eyebrow}>
              {esEquipo ? 'Espacio de gestión' : 'Tu espacio en ' + nombreNegocio}
            </span>
            <h1 className={styles.visualTitle}>
              {esEquipo ? (
                <>
                  Acceso del
                  <br />
                  equipo
                </>
              ) : (
                <>
                  Tu belleza,
                  <br />
                  a tu ritmo
                </>
              )}
            </h1>
            <p className={styles.visualLead}>
              {esEquipo
                ? 'Ingresa con tu cuenta de administración o profesional para gestionar la agenda y el catálogo del atelier.'
                : 'Crea tu cuenta y disfruta una experiencia más personal: reserva más rápido, lleva el control de tus citas y mantén tus datos al día.'}
            </p>

            {!esEquipo && (
              <ul className={styles.beneficios}>
                {BENEFICIOS.map((beneficio) => (
                  <li key={beneficio.titulo} className={styles.beneficio}>
                    <IconoCheck />
                    <span className={styles.beneficioTexto}>
                      <strong className={styles.beneficioTitulo}>{beneficio.titulo}</strong>
                      <span className={styles.beneficioDescripcion}>{beneficio.descripcion}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className={styles.visualNota}>
            {esEquipo
              ? 'Acceso reservado para el equipo del salón.'
              : 'La cuenta es opcional: también puedes reservar sin crearla.'}
          </p>
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="cuenta-form-title">
        <div className={styles.panelInner}>
          <header className={styles.panelHeader}>
            <span className={styles.panelEyebrow}>
              {modo === 'login' ? 'Bienvenida' : 'Registro'}
            </span>
            <h2 key={`titulo-${modo}-${esEquipo}`} className={styles.cardTitle} id="cuenta-form-title">
              {modo === 'login'
                ? esEquipo
                  ? 'Inicia sesión'
                  : 'Bienvenida de nuevo'
                : 'Crea tu cuenta'}
            </h2>
            <p className={styles.panelSubtitle}>
              {modo === 'login'
                ? 'Ingresa tus datos para continuar.'
                : 'Completa tus datos y empieza a disfrutar de los beneficios de tu cuenta.'}
            </p>
          </header>

          <div className={styles.card}>
            {!esEquipo && (
              <div className={styles.tabs} role="tablist" aria-label="Entrar o crear cuenta">
                <button
                  type="button"
                  role="tab"
                  aria-selected={modo === 'login'}
                  className={`${styles.tab} ${modo === 'login' ? styles.tabActive : ''}`}
                  onClick={() => cambiarModo('login')}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={modo === 'registro'}
                  className={`${styles.tab} ${modo === 'registro' ? styles.tabActive : ''}`}
                  onClick={() => cambiarModo('registro')}
                >
                  Crear cuenta
                </button>
              </div>
            )}

            {aviso && !errorGeneral && (
              <p className={styles.avisoExito} role="status" aria-live="polite">
                {aviso}
              </p>
            )}

            {errorGeneral && (
              <p className={styles.errorGeneral} role="alert">
                {errorGeneral}
              </p>
            )}

            {modo === 'login' ? (
              <form key={`formulario-${modo}`} className={styles.form} onSubmit={alEntrar} noValidate>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="cuenta-correo">
                    Correo
                  </label>
                  <input
                    className={styles.input}
                    id="cuenta-correo"
                    name="correo"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="next"
                    value={correo}
                    onChange={(evento) => setCorreo(evento.target.value)}
                    aria-invalid={Boolean(errores.correo)}
                    aria-describedby={errores.correo ? 'cuenta-correo-error' : undefined}
                  />
                  {errores.correo && (
                    <span className={styles.error} id="cuenta-correo-error" role="alert">
                      {errores.correo}
                    </span>
                  )}
                </div>

                <div className={styles.field}>
                  <label className={styles.label} htmlFor="cuenta-contrasena">
                    Contraseña
                  </label>
                  <CampoContrasena
                    className={styles.input}
                    id="cuenta-contrasena"
                    name="contrasena"
                    autoComplete="current-password"
                    enterKeyHint="go"
                    value={contrasena}
                    onChange={(evento) => setContrasena(evento.target.value)}
                    aria-invalid={Boolean(errores.contrasena)}
                    aria-describedby={
                      errores.contrasena ? 'cuenta-contrasena-error' : undefined
                    }
                  />
                  {errores.contrasena && (
                    <span className={styles.error} id="cuenta-contrasena-error" role="alert">
                      {errores.contrasena}
                    </span>
                  )}
                  <p className={styles.accionSecundaria}>
                    <Link to="/recuperar" className={styles.textLink}>
                      ¿Olvidaste tu contraseña?
                    </Link>
                  </p>
                </div>

                <button className={styles.primary} type="submit" disabled={enviando}>
                  {enviando ? 'Entrando…' : 'Entrar'}
                </button>
              </form>
            ) : (
              <form key={`formulario-${modo}`} className={styles.form} onSubmit={alRegistrar} noValidate>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="registro-nombrecompleto">
                    Nombre completo
                  </label>
                  <input
                    className={styles.input}
                    type="text"
                    autoComplete="name"
                    {...campoRegistro('nombrecompleto')}
                  />
                  {errores.nombrecompleto && (
                    <span
                      className={styles.error}
                      id="registro-nombrecompleto-error"
                      role="alert"
                    >
                      {errores.nombrecompleto}
                    </span>
                  )}
                </div>

                <div className={styles.fieldGrid}>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="registro-correo">
                      Correo
                    </label>
                    <input
                      className={styles.input}
                      type="email"
                      autoComplete="email"
                      {...campoRegistro('correo')}
                    />
                    {errores.correo && (
                      <span className={styles.error} id="registro-correo-error" role="alert">
                        {errores.correo}
                      </span>
                    )}
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="registro-telefono">
                      Teléfono
                    </label>
                    <input
                      className={styles.input}
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      {...campoRegistro('telefono')}
                    />
                    {errores.telefono && (
                      <span className={styles.error} id="registro-telefono-error" role="alert">
                        {errores.telefono}
                      </span>
                    )}
                  </div>
                </div>

                <div className={styles.fieldGrid}>
                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="registro-contrasena">
                      Contraseña
                    </label>
                    <CampoContrasena
                      className={styles.input}
                      autoComplete="new-password"
                      {...campoRegistro('contrasena')}
                    />
                    {errores.contrasena && (
                      <span
                        className={styles.error}
                        id="registro-contrasena-error"
                        role="alert"
                      >
                        {errores.contrasena}
                      </span>
                    )}
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor="registro-confirmar">
                      Repite la contraseña
                    </label>
                    <CampoContrasena
                      className={styles.input}
                      autoComplete="new-password"
                      {...campoRegistro('confirmar')}
                    />
                    {errores.confirmar && (
                      <span
                        className={styles.error}
                        id="registro-confirmar-error"
                        role="alert"
                      >
                        {errores.confirmar}
                      </span>
                    )}
                  </div>
                </div>

                <p className={styles.hint}>
                  Usa el mismo nombre y teléfono con los que reservaste antes para ver tus
                  citas anteriores.
                </p>

                <button className={styles.primary} type="submit" disabled={enviando}>
                  {enviando ? 'Creando cuenta…' : 'Crear mi cuenta'}
                </button>
              </form>
            )}
          </div>

          {!esEquipo && (
            <p className={styles.alternativa}>
              ¿Solo quieres agendar?{' '}
              <Link to="/reservar" className={styles.textLink}>
                Reserva como invitada
              </Link>
              .
            </p>
          )}

          <p className={styles.pie}>
            <Link to="/" className={styles.textLink}>
              Volver al inicio
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
