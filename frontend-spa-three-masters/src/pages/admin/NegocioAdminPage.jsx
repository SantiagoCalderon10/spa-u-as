import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import Campo from '../../components/admin/Campo';
import CampoImagen from '../../components/admin/CampoImagen';
import { useConfiguracion } from '../../context/ConfiguracionContext';
import { mensajeDeError } from '../../utils/catalogo';
import { listarPresets, PRESET_POR_DEFECTO, variablesDeTema } from '../../utils/tema';
import {
  correoValido,
  digitosTelefono,
  formatearTelefono,
  LONGITUD_TELEFONO,
  MENSAJES,
} from '../../utils/validacion';
import formulario from '../../components/admin/Formulario.module.css';
import page from './AdminPage.module.css';
import styles from './NegocioAdmin.module.css';

const PRESETS = listarPresets();

const IDS_CAMPOS = {
  'identidad.nombre': 'negocio-nombre',
  'identidad.faviconUrl': 'negocio-favicon',
  'contacto.telefono': 'negocio-telefono',
  'contacto.whatsapp': 'negocio-whatsapp',
  'contacto.correo': 'negocio-correo',
  'redes.instagram.url': 'negocio-instagram-url',
  'redes.facebook.url': 'negocio-facebook-url',
  'redes.tiktok.url': 'negocio-tiktok-url',
};

const REDES = [
  { clave: 'instagram', etiqueta: 'Instagram', ejemplo: 'https://instagram.com/tusalon' },
  { clave: 'facebook', etiqueta: 'Facebook', ejemplo: 'https://facebook.com/tusalon' },
  { clave: 'tiktok', etiqueta: 'TikTok', ejemplo: 'https://tiktok.com/@tusalon' },
];

/**
 * Fotos de la landing. `galeria` es una lista de 3 posiciones fijas: el
 * portafolio público siempre muestra tres trabajos, así que el índice importa.
 */
const IMAGENES = [
  {
    clave: 'hero',
    etiqueta: 'Portada (hero)',
    ayuda: 'Foto horizontal de la primera pantalla. Recomendado 1600 × 900.',
  },
  {
    clave: 'salon',
    etiqueta: 'Sección Salón',
    ayuda: 'Interior o ambiente del salón. Recomendado formato 4:3.',
  },
  {
    clave: 'cuidado',
    etiqueta: 'Sección Cuidado',
    ayuda: 'Detalle de un servicio o protocolo. Recomendado formato 4:3.',
  },
];

const GALERIA_IMAGENES = [
  { indice: 0, etiqueta: 'Trabajo 1' },
  { indice: 1, etiqueta: 'Trabajo 2' },
  { indice: 2, etiqueta: 'Trabajo 3' },
];

/**
 * Convierte la configuración del contexto en el estado editable del formulario.
 * Todos los campos son cadenas para que los `input` controlados funcionen igual
 * aunque la base devuelva números o `null`.
 */
function datosDe(configuracion = {}) {
  const identidad = configuracion.identidad ?? {};
  const contacto = configuracion.contacto ?? {};
  const redes = configuracion.redes ?? {};
  const imagenes = configuracion.imagenes ?? {};
  const tema = configuracion.tema ?? {};
  const landing = configuracion.landing ?? {};

  const red = (clave) => ({
    usuario: redes[clave]?.usuario ?? '',
    url: redes[clave]?.url ?? '',
  });

  const galeria = Array.isArray(imagenes.galeria) ? imagenes.galeria : [];

  return {
    identidad: {
      nombre: identidad.nombre ?? '',
      descriptor: identidad.descriptor ?? '',
      eslogan: identidad.eslogan ?? '',
      descripcion: identidad.descripcion ?? '',
      faviconUrl: identidad.faviconUrl ?? '',
    },
    contacto: {
      telefono: contacto.telefono ?? '',
      whatsapp: contacto.whatsapp ?? '',
      correo: contacto.correo ?? '',
      direccion: contacto.direccion ?? '',
      ciudad: contacto.ciudad ?? '',
    },
    redes: {
      instagram: red('instagram'),
      facebook: red('facebook'),
      tiktok: red('tiktok'),
    },
    imagenes: {
      hero: imagenes.hero ?? '',
      salon: imagenes.salon ?? '',
      cuidado: imagenes.cuidado ?? '',
      galeria: [0, 1, 2].map((indice) => galeria[indice] ?? ''),
    },
    tema: { preset: tema.preset ?? PRESET_POR_DEFECTO },
    landing: {
      filosofiaTitulo: landing.filosofiaTitulo ?? '',
      filosofiaTexto: landing.filosofiaTexto ?? '',
      cuidadoTitulo: landing.cuidadoTitulo ?? '',
      galeriaTitulo: landing.galeriaTitulo ?? '',
      invitacionMensaje: landing.invitacionMensaje ?? '',
    },
  };
}

function urlValida(valor) {
  const limpio = String(valor ?? '').trim();
  if (!limpio) return true;

  try {
    const analizada = new URL(limpio);
    return analizada.protocol === 'http:' || analizada.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Reglas que repiten en cliente las validaciones del modelo de dominio. */
function validar(datos) {
  const errores = {};
  const nombre = datos.identidad.nombre.trim();

  if (!nombre) {
    errores['identidad.nombre'] = 'Escribe el nombre del negocio.';
  } else if (nombre.length < 2) {
    errores['identidad.nombre'] = 'El nombre debe tener al menos 2 caracteres.';
  }

  if (!urlValida(datos.identidad.faviconUrl)) {
    errores['identidad.faviconUrl'] = 'Usa una dirección que empiece por http:// o https://.';
  }

  const telefono = digitosTelefono(datos.contacto.telefono);
  if (!telefono) {
    errores['contacto.telefono'] = 'El teléfono del negocio es obligatorio.';
  } else if (telefono.length !== LONGITUD_TELEFONO) {
    errores['contacto.telefono'] = MENSAJES.telefono;
  }

  const whatsapp = digitosTelefono(datos.contacto.whatsapp);
  if (whatsapp && whatsapp.length !== LONGITUD_TELEFONO) {
    errores['contacto.whatsapp'] = MENSAJES.telefono;
  }

  const correo = datos.contacto.correo.trim();
  if (correo && !correoValido(correo)) {
    errores['contacto.correo'] = MENSAJES.correo;
  }

  for (const red of REDES) {
    if (!urlValida(datos.redes[red.clave].url)) {
      errores[`redes.${red.clave}.url`] =
        'Usa una dirección que empiece por http:// o https://.';
    }
  }

  for (const imagen of IMAGENES) {
    if (!urlValida(datos.imagenes[imagen.clave])) {
      errores[`imagenes.${imagen.clave}`] = 'Vuelve a subir la imagen.';
    }
  }

  datos.imagenes.galeria.forEach((url, indice) => {
    if (!urlValida(url)) {
      errores[`imagenes.galeria.${indice}`] = 'Vuelve a subir la imagen.';
    }
  });

  return errores;
}

function cuerpo(datos) {
  const limpiar = (valor) => String(valor ?? '').trim();

  return {
    identidad: {
      nombre: limpiar(datos.identidad.nombre),
      descriptor: limpiar(datos.identidad.descriptor),
      eslogan: limpiar(datos.identidad.eslogan),
      descripcion: limpiar(datos.identidad.descripcion),
      faviconUrl: limpiar(datos.identidad.faviconUrl),
    },
    contacto: {
      telefono: digitosTelefono(datos.contacto.telefono),
      whatsapp: digitosTelefono(datos.contacto.whatsapp),
      correo: limpiar(datos.contacto.correo),
      direccion: limpiar(datos.contacto.direccion),
      ciudad: limpiar(datos.contacto.ciudad),
    },
    redes: {
      instagram: {
        usuario: limpiar(datos.redes.instagram.usuario),
        url: limpiar(datos.redes.instagram.url),
      },
      facebook: {
        usuario: limpiar(datos.redes.facebook.usuario),
        url: limpiar(datos.redes.facebook.url),
      },
      tiktok: {
        usuario: limpiar(datos.redes.tiktok.usuario),
        url: limpiar(datos.redes.tiktok.url),
      },
    },
    imagenes: {
      hero: limpiar(datos.imagenes.hero),
      salon: limpiar(datos.imagenes.salon),
      cuidado: limpiar(datos.imagenes.cuidado),
      galeria: datos.imagenes.galeria.map((url) => limpiar(url)),
    },
    tema: { preset: datos.tema.preset },
    landing: {
      filosofiaTitulo: limpiar(datos.landing.filosofiaTitulo),
      filosofiaTexto: limpiar(datos.landing.filosofiaTexto),
      cuidadoTitulo: limpiar(datos.landing.cuidadoTitulo),
      galeriaTitulo: limpiar(datos.landing.galeriaTitulo),
      invitacionMensaje: limpiar(datos.landing.invitacionMensaje),
    },
  };
}

function Seccion({ id, titulo, descripcion, children }) {
  return (
    <section className={styles.seccion} aria-labelledby={id}>
      <header className={styles.seccionCabecera}>
        <h2 id={id} className={styles.seccionTitulo}>
          {titulo}
        </h2>
        {descripcion && <p className={styles.seccionTexto}>{descripcion}</p>}
      </header>
      <div className={styles.campos}>{children}</div>
    </section>
  );
}

function VistaPrevia({ datos, preset }) {
  const variables = useMemo(() => variablesDeTema(preset), [preset]);
  const nombre = datos.identidad.nombre.trim() || 'Tu salón';
  const descriptor = datos.identidad.descriptor.trim() || 'Manicura y spa de uñas';

  return (
    <div className={styles.preview} style={variables} aria-hidden="true">
      <div className={styles.previewNav}>
        <span className={styles.previewMarca}>{nombre}</span>
        <span className={styles.previewNavEnlaces}>Inicio · Servicios · Reservar</span>
      </div>

      <div className={styles.previewHero}>
        <p className={styles.previewEyebrow}>{descriptor}</p>
        <p className={styles.previewTitulo}>{nombre}</p>
        <span className={styles.previewBoton}>Reservar cita</span>
      </div>

      <div className={styles.previewPanel}>
        <div className={styles.previewSidebar}>
          <span className={styles.previewPuntoActivo} />
          <span className={styles.previewPunto} />
          <span className={styles.previewPunto} />
          <span className={styles.previewPunto} />
        </div>
        <div className={styles.previewContenido}>
          <p className={styles.previewPanelTitulo}>Panel de gestión</p>
          <span className={styles.previewTarjeta} />
          <span className={styles.previewChip}>Citas de hoy</span>
        </div>
      </div>
    </div>
  );
}

export default function NegocioAdminPage() {
  const {
    configuracion,
    guardar,
    cargando,
    error: errorConfiguracion,
    hayNegocio,
    recargar,
  } = useConfiguracion();

  const [datos, setDatos] = useState(() => datosDe(configuracion));
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState(null);

  // Evita que una recarga del contexto pise lo que la persona está escribiendo.
  const sucioRef = useRef(false);
  const [sucio, setSucio] = useState(false);

  const cerrarAviso = useCallback(() => setAviso(null), []);

  useEffect(() => {
    if (sucioRef.current) return;
    setDatos(datosDe(configuracion));
  }, [configuracion]);

  // Lleva el foco al primer campo inválido después de validar.
  useEffect(() => {
    const primero = Object.keys(errores)[0];
    if (!primero) return;
    const id = IDS_CAMPOS[primero];
    if (id) document.getElementById(id)?.focus();
  }, [errores]);

  const marcarSucio = () => {
    sucioRef.current = true;
    setSucio(true);
    if (errorGeneral) setErrorGeneral('');
  };

  const editar = (seccion, campo, valor, claveError) => {
    marcarSucio();
    setDatos((previos) => ({
      ...previos,
      [seccion]: { ...previos[seccion], [campo]: valor },
    }));

    const clave = claveError ?? `${seccion}.${campo}`;
    setErrores((previos) => {
      if (!previos[clave]) return previos;
      const copia = { ...previos };
      delete copia[clave];
      return copia;
    });
  };

  const editarRed = (claveRed, campo, valor) => {
    marcarSucio();
    setDatos((previos) => ({
      ...previos,
      redes: {
        ...previos.redes,
        [claveRed]: { ...previos.redes[claveRed], [campo]: valor },
      },
    }));

    const clave = `redes.${claveRed}.${campo}`;
    setErrores((previos) => {
      if (!previos[clave]) return previos;
      const copia = { ...previos };
      delete copia[clave];
      return copia;
    });
  };

  const elegirPreset = (preset) => {
    marcarSucio();
    setDatos((previos) => ({ ...previos, tema: { preset } }));
  };

  const editarImagen = (clave, valor) => {
    marcarSucio();
    setDatos((previos) => ({
      ...previos,
      imagenes: { ...previos.imagenes, [clave]: valor },
    }));

    const errorClave = `imagenes.${clave}`;
    setErrores((previos) => {
      if (!previos[errorClave]) return previos;
      const copia = { ...previos };
      delete copia[errorClave];
      return copia;
    });
  };

  const editarGaleria = (indice, valor) => {
    marcarSucio();
    setDatos((previos) => {
      const galeria = [...previos.imagenes.galeria];
      galeria[indice] = valor;
      return { ...previos, imagenes: { ...previos.imagenes, galeria } };
    });

    const errorClave = `imagenes.galeria.${indice}`;
    setErrores((previos) => {
      if (!previos[errorClave]) return previos;
      const copia = { ...previos };
      delete copia[errorClave];
      return copia;
    });
  };

  const descartar = () => {
    sucioRef.current = false;
    setSucio(false);
    setErrores({});
    setErrorGeneral('');
    setDatos(datosDe(configuracion));
  };

  const enviar = async (evento) => {
    evento.preventDefault();

    const nuevosErrores = validar(datos);
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      setAviso({
        tipo: 'error',
        mensaje: 'Revisa los campos marcados antes de guardar.',
      });
      return;
    }

    setGuardando(true);
    setErrorGeneral('');

    try {
      await guardar(cuerpo(datos));
      sucioRef.current = false;
      setSucio(false);
      setErrores({});
      setAviso({
        tipo: 'exito',
        mensaje: 'Los datos del negocio se guardaron. El sitio ya refleja los cambios.',
      });
    } catch (error) {
      setErrorGeneral(
        mensajeDeError(error, 'No pudimos guardar los datos del negocio. Intenta de nuevo.')
      );
    } finally {
      setGuardando(false);
    }
  };

  const preset = datos.tema.preset;

  return (
    <div className={page.pagina}>
      <header className={page.cabecera}>
        <div className={page.tituloBloque}>
          <h1 className={page.titulo}>Identidad del negocio</h1>
          <p className={page.intro}>
            Nombre, contacto, redes, fotos y colores con los que las clientas ven tu salón.
            Los cambios se aplican al sitio público y al panel en cuanto guardas.
          </p>
        </div>

        <div className={styles.accionesCabecera}>
          <Boton onClick={descartar} disabled={!sucio || guardando}>
            Descartar
          </Boton>
          <Boton
            tipo="submit"
            form="formulario-negocio"
            variante="primario"
            cargando={guardando}
            disabled={!sucio && hayNegocio}
          >
            Guardar cambios
          </Boton>
        </div>
      </header>

      <Aviso tipo={aviso?.tipo} mensaje={aviso?.mensaje} onCerrar={cerrarAviso} />

      {errorConfiguracion && (
        <div className={page.errorCarga} role="alert">
          <div>
            <strong>No pudimos sincronizar la configuración.</strong>
            <p>{errorConfiguracion}</p>
          </div>
          <Boton tamano="sm" onClick={recargar} cargando={cargando}>
            Reintentar
          </Boton>
        </div>
      )}

      {!hayNegocio && !cargando && (
        <div className={styles.invitacion} role="status">
          <strong>Esta instancia todavía no está configurada.</strong>
          <p>
            Completa al menos el <b>nombre</b> y el <b>teléfono</b>. Mientras no lo hagas,
            el sitio público sigue mostrando los textos de respaldo de fábrica.
          </p>
        </div>
      )}

      <form id="formulario-negocio" className={styles.formulario} onSubmit={enviar} noValidate>
        <fieldset className={styles.grupo} disabled={guardando}>
          <Seccion
            id="negocio-identidad"
            titulo="Identidad"
            descripcion="El nombre que aparece en la landing, el panel y los mensajes de WhatsApp."
          >
            <Campo
              etiqueta="Nombre del negocio"
              htmlFor="negocio-nombre"
              error={errores['identidad.nombre']}
              ayuda="Entre 2 y 60 caracteres. Es la marca que verán tus clientas."
            >
              <input
                id="negocio-nombre"
                className={formulario.control}
                type="text"
                value={datos.identidad.nombre}
                onChange={(evento) => editar('identidad', 'nombre', evento.target.value)}
                placeholder="Ej. Three Masters"
                autoComplete="organization"
                maxLength={60}
                aria-invalid={Boolean(errores['identidad.nombre'])}
                aria-describedby={
                  errores['identidad.nombre']
                    ? 'negocio-nombre-error'
                    : 'negocio-nombre-ayuda'
                }
              />
            </Campo>

            <div className={formulario.filaDos}>
              <Campo
                etiqueta="Descriptor"
                htmlFor="negocio-descriptor"
                opcional
                extra={`${datos.identidad.descriptor.length}/40`}
                ayuda="Acompaña al nombre, por ejemplo «Spa de uñas»."
              >
                <input
                  id="negocio-descriptor"
                  className={formulario.control}
                  type="text"
                  value={datos.identidad.descriptor}
                  onChange={(evento) =>
                    editar('identidad', 'descriptor', evento.target.value)
                  }
                  placeholder="Spa de uñas"
                  maxLength={40}
                />
              </Campo>

              <Campo
                etiqueta="Eslogan"
                htmlFor="negocio-eslogan"
                opcional
                extra={`${datos.identidad.eslogan.length}/120`}
                ayuda="Aparece en el título de la pestaña del navegador."
              >
                <input
                  id="negocio-eslogan"
                  className={formulario.control}
                  type="text"
                  value={datos.identidad.eslogan}
                  onChange={(evento) => editar('identidad', 'eslogan', evento.target.value)}
                  placeholder="Arte, cuidado y salud en uñas"
                  maxLength={120}
                />
              </Campo>
            </div>

            <Campo
              etiqueta="Descripción del salón"
              htmlFor="negocio-descripcion"
              opcional
              extra={`${datos.identidad.descripcion.length}/400`}
              ayuda="Se usa como texto de presentación cuando no hay un texto propio de la sección Salón."
            >
              <textarea
                id="negocio-descripcion"
                className={formulario.control}
                rows="3"
                value={datos.identidad.descripcion}
                onChange={(evento) =>
                  editar('identidad', 'descripcion', evento.target.value)
                }
                placeholder="Un espacio dedicado al cuidado de tus manos…"
                maxLength={400}
              />
            </Campo>

            <Campo
              etiqueta="Favicon"
              htmlFor="negocio-favicon"
              opcional
              error={errores['identidad.faviconUrl']}
              ayuda="Icono de la pestaña del navegador. Ideal cuadrado (PNG o JPG)."
            >
              <CampoImagen
                id="negocio-favicon"
                valor={datos.identidad.faviconUrl}
                carpeta="negocio"
                descritoPor={
                  errores['identidad.faviconUrl']
                    ? 'negocio-favicon-error'
                    : 'negocio-favicon-ayuda'
                }
                onCambiar={(url) => editar('identidad', 'faviconUrl', url)}
              />
            </Campo>
          </Seccion>

          <Seccion
            id="negocio-contacto"
            titulo="Contacto"
            descripcion="Estos datos alimentan los enlaces de WhatsApp, teléfono y el pie de página."
          >
            <div className={formulario.filaDos}>
              <Campo
                etiqueta="Teléfono"
                htmlFor="negocio-telefono"
                error={errores['contacto.telefono']}
                ayuda="10 dígitos. Es obligatorio: sin él no se pueden enviar avisos."
              >
                <input
                  id="negocio-telefono"
                  className={formulario.control}
                  type="tel"
                  inputMode="numeric"
                  value={formatearTelefono(datos.contacto.telefono)}
                  onChange={(evento) =>
                    editar('contacto', 'telefono', digitosTelefono(evento.target.value))
                  }
                  placeholder="312 345 6789"
                  maxLength={12}
                  autoComplete="tel"
                  aria-invalid={Boolean(errores['contacto.telefono'])}
                  aria-describedby={
                    errores['contacto.telefono']
                      ? 'negocio-telefono-error'
                      : 'negocio-telefono-ayuda'
                  }
                />
              </Campo>

              <Campo
                etiqueta="WhatsApp"
                htmlFor="negocio-whatsapp"
                opcional
                error={errores['contacto.whatsapp']}
                ayuda="Si lo dejas vacío, se usa el teléfono del negocio."
              >
                <input
                  id="negocio-whatsapp"
                  className={formulario.control}
                  type="tel"
                  inputMode="numeric"
                  value={formatearTelefono(datos.contacto.whatsapp)}
                  onChange={(evento) =>
                    editar('contacto', 'whatsapp', digitosTelefono(evento.target.value))
                  }
                  placeholder="312 345 6789"
                  maxLength={12}
                  aria-invalid={Boolean(errores['contacto.whatsapp'])}
                  aria-describedby={errores['contacto.whatsapp'] ? 'negocio-whatsapp-error' : undefined}
                />
              </Campo>
            </div>

            <div className={formulario.filaDos}>
              <Campo
                etiqueta="Correo de contacto"
                htmlFor="negocio-correo"
                opcional
                error={errores['contacto.correo']}
                ayuda="Solo se muestra como referencia; los avisos van por WhatsApp."
              >
                <input
                  id="negocio-correo"
                  className={formulario.control}
                  type="email"
                  value={datos.contacto.correo}
                  onChange={(evento) => editar('contacto', 'correo', evento.target.value)}
                  placeholder="hola@tusalon.com"
                  autoComplete="email"
                  aria-invalid={Boolean(errores['contacto.correo'])}
                  aria-describedby={
                    errores['contacto.correo'] ? 'negocio-correo-error' : 'negocio-correo-ayuda'
                  }
                />
              </Campo>

              <Campo
                etiqueta="Ciudad"
                htmlFor="negocio-ciudad"
                opcional
                ayuda="Por ejemplo, Neiva."
              >
                <input
                  id="negocio-ciudad"
                  className={formulario.control}
                  type="text"
                  value={datos.contacto.ciudad}
                  onChange={(evento) => editar('contacto', 'ciudad', evento.target.value)}
                  placeholder="Neiva"
                  maxLength={60}
                />
              </Campo>
            </div>

            <Campo
              etiqueta="Dirección"
              htmlFor="negocio-direccion"
              opcional
              extra={`${datos.contacto.direccion.length}/120`}
            >
              <input
                id="negocio-direccion"
                className={formulario.control}
                type="text"
                value={datos.contacto.direccion}
                onChange={(evento) => editar('contacto', 'direccion', evento.target.value)}
                placeholder="Calle 10 # 5-23, barrio Centro"
                maxLength={120}
                autoComplete="street-address"
              />
            </Campo>
          </Seccion>

          <Seccion
            id="negocio-redes"
            titulo="Redes sociales"
            descripcion="Si dejas una red vacía, su enlace desaparece del sitio (no queda un botón roto)."
          >
            {REDES.map((red) => (
              <div className={styles.red} key={red.clave}>
                <p className={styles.redTitulo}>{red.etiqueta}</p>
                <div className={formulario.filaDos}>
                  <Campo
                    etiqueta="Usuario"
                    htmlFor={`negocio-${red.clave}-usuario`}
                    opcional
                    ayuda="Sin la @, por ejemplo maryuricediel."
                  >
                    <input
                      id={`negocio-${red.clave}-usuario`}
                      className={formulario.control}
                      type="text"
                      value={datos.redes[red.clave].usuario}
                      onChange={(evento) =>
                        editarRed(red.clave, 'usuario', evento.target.value)
                      }
                      placeholder="tusalon"
                      maxLength={60}
                    />
                  </Campo>

                  <Campo
                    etiqueta="Enlace"
                    htmlFor={`negocio-${red.clave}-url`}
                    opcional
                    error={errores[`redes.${red.clave}.url`]}
                    ayuda={red.ejemplo}
                  >
                    <input
                      id={`negocio-${red.clave}-url`}
                      className={formulario.control}
                      type="url"
                      value={datos.redes[red.clave].url}
                      onChange={(evento) => editarRed(red.clave, 'url', evento.target.value)}
                      placeholder={red.ejemplo}
                      maxLength={300}
                      aria-invalid={Boolean(errores[`redes.${red.clave}.url`])}
                      aria-describedby={
                        errores[`redes.${red.clave}.url`]
                          ? `negocio-${red.clave}-url-error`
                          : `negocio-${red.clave}-url-ayuda`
                      }
                    />
                  </Campo>
                </div>
              </div>
            ))}
          </Seccion>

          <Seccion
            id="negocio-imagenes"
            titulo="Fotos del sitio"
            descripcion="Reemplaza las fotos de la portada, del salón, del cuidado y de la galería. Si dejas una vacía, se mantiene la foto de fábrica del sitio."
          >
            {IMAGENES.map((imagen) => (
              <div className={styles.imagen} key={imagen.clave}>
                <p className={styles.imagenTitulo}>{imagen.etiqueta}</p>
                <CampoImagen
                  id={`negocio-imagen-${imagen.clave}`}
                  valor={datos.imagenes[imagen.clave]}
                  carpeta="negocio"
                  descritoPor={`negocio-imagen-${imagen.clave}-ayuda`}
                  onCambiar={(url) => editarImagen(imagen.clave, url)}
                />
                <p
                  id={`negocio-imagen-${imagen.clave}-ayuda`}
                  className={styles.imagenAyuda}
                >
                  {imagen.ayuda}
                </p>
                {errores[`imagenes.${imagen.clave}`] && (
                  <p className={formulario.errorGrupo} role="alert">
                    {errores[`imagenes.${imagen.clave}`]}
                  </p>
                )}
              </div>
            ))}

            <div className={styles.imagen}>
              <p className={styles.imagenTitulo}>Galería «Nuestro trabajo»</p>
              <p className={styles.imagenAyuda}>
                Tres posiciones fijas, en el mismo orden en que aparecen en el sitio.
              </p>
              <div className={styles.galeria}>
                {GALERIA_IMAGENES.map((trabajo) => (
                  <div className={styles.galeriaItem} key={trabajo.indice}>
                    <p className={styles.galeriaEtiqueta}>{trabajo.etiqueta}</p>
                    <CampoImagen
                      id={`negocio-galeria-${trabajo.indice}`}
                      valor={datos.imagenes.galeria[trabajo.indice]}
                      carpeta="negocio"
                      descritoPor={`negocio-galeria-${trabajo.indice}-ayuda`}
                      onCambiar={(url) => editarGaleria(trabajo.indice, url)}
                    />
                    <p
                      id={`negocio-galeria-${trabajo.indice}-ayuda`}
                      className={styles.imagenAyuda}
                    >
                      Se muestra en la posición {trabajo.indice + 1} del portafolio.
                    </p>
                    {errores[`imagenes.galeria.${trabajo.indice}`] && (
                      <p className={formulario.errorGrupo} role="alert">
                        {errores[`imagenes.galeria.${trabajo.indice}`]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </Seccion>

          <Seccion
            id="negocio-tema"
            titulo="Colores del sitio y del panel"
            descripcion="Elige un tema. Cambia la landing pública y el panel de administración a la vez."
          >
            <div className={styles.temaLayout}>
              <div className={styles.temaColumna}>
                <div className={styles.presets} role="group" aria-label="Temas disponibles">
                  {PRESETS.map((opcion) => {
                    const activo = preset === opcion.id;

                    return (
                      <button
                        key={opcion.id}
                        type="button"
                        className={`${styles.preset} ${activo ? styles.presetActivo : ''}`}
                        onClick={() => elegirPreset(opcion.id)}
                        aria-pressed={activo}
                      >
                        <span className={styles.muestras} aria-hidden="true">
                          <span
                            className={styles.muestra}
                            style={{ backgroundColor: opcion.primario }}
                          />
                          <span
                            className={styles.muestra}
                            style={{ backgroundColor: opcion.secundario }}
                          />
                          <span
                            className={styles.muestra}
                            style={{ backgroundColor: opcion.acento }}
                          />
                          <span
                            className={styles.muestra}
                            style={{ backgroundColor: opcion.tinta }}
                          />
                        </span>
                        <span className={styles.presetNombre}>{opcion.etiqueta}</span>
                      </button>
                    );
                  })}
                </div>

                <p className={styles.temaNota}>
                  El tema se aplica al guardar. Si descartas el cambio, el sitio conserva
                  los colores actuales.
                </p>
              </div>

              <div className={styles.temaColumna}>
                <p className={styles.previewEtiqueta}>Vista previa</p>
                <VistaPrevia datos={datos} preset={preset} />
              </div>
            </div>
          </Seccion>

          <Seccion
            id="negocio-textos"
            titulo="Textos del sitio"
            descripcion="Opcional. Si un texto queda vacío, se usa el de fábrica para no dejar secciones en blanco."
          >
            <div className={formulario.filaDos}>
              <Campo
                etiqueta="Título de la filosofía"
                htmlFor="negocio-filosofia-titulo"
                opcional
                extra={`${datos.landing.filosofiaTitulo.length}/600`}
              >
                <input
                  id="negocio-filosofia-titulo"
                  className={formulario.control}
                  type="text"
                  value={datos.landing.filosofiaTitulo}
                  onChange={(evento) =>
                    editar('landing', 'filosofiaTitulo', evento.target.value)
                  }
                  placeholder="Un ritual para tus manos"
                  maxLength={600}
                />
              </Campo>

              <Campo
                etiqueta="Título de la galería"
                htmlFor="negocio-galeria-titulo"
                opcional
                extra={`${datos.landing.galeriaTitulo.length}/600`}
              >
                <input
                  id="negocio-galeria-titulo"
                  className={formulario.control}
                  type="text"
                  value={datos.landing.galeriaTitulo}
                  onChange={(evento) =>
                    editar('landing', 'galeriaTitulo', evento.target.value)
                  }
                  placeholder="Nuestro trabajo"
                  maxLength={600}
                />
              </Campo>
            </div>

            <Campo
              etiqueta="Texto de la filosofía"
              htmlFor="negocio-filosofia-texto"
              opcional
              extra={`${datos.landing.filosofiaTexto.length}/600`}
            >
              <textarea
                id="negocio-filosofia-texto"
                className={formulario.control}
                rows="3"
                value={datos.landing.filosofiaTexto}
                onChange={(evento) =>
                  editar('landing', 'filosofiaTexto', evento.target.value)
                }
                placeholder="Cuidamos cada detalle para que salgas con manos impecables…"
                maxLength={600}
              />
            </Campo>

            <div className={formulario.filaDos}>
              <Campo
                etiqueta="Título de cuidado"
                htmlFor="negocio-cuidado-titulo"
                opcional
                extra={`${datos.landing.cuidadoTitulo.length}/600`}
              >
                <input
                  id="negocio-cuidado-titulo"
                  className={formulario.control}
                  type="text"
                  value={datos.landing.cuidadoTitulo}
                  onChange={(evento) =>
                    editar('landing', 'cuidadoTitulo', evento.target.value)
                  }
                  placeholder="El cuidado también se nota"
                  maxLength={600}
                />
              </Campo>

              <Campo
                etiqueta="Mensaje de invitación"
                htmlFor="negocio-invitacion-mensaje"
                opcional
                extra={`${datos.landing.invitacionMensaje.length}/600`}
                ayuda="Acompaña el botón de reserva al final de la landing."
              >
                <input
                  id="negocio-invitacion-mensaje"
                  className={formulario.control}
                  type="text"
                  value={datos.landing.invitacionMensaje}
                  onChange={(evento) =>
                    editar('landing', 'invitacionMensaje', evento.target.value)
                  }
                  placeholder="Tu próximo momento de belleza empieza aquí."
                  maxLength={600}
                />
              </Campo>
            </div>
          </Seccion>
        </fieldset>

        {errorGeneral && (
          <p className={formulario.errorGeneral} role="alert">
            {errorGeneral}
          </p>
        )}

        <div className={styles.pie}>
          <p className={styles.pieNota}>
            {sucio
              ? 'Tienes cambios sin guardar.'
              : 'Sin cambios pendientes.'}
          </p>
          <div className={styles.pieAcciones}>
            <Boton onClick={descartar} disabled={!sucio || guardando}>
              Descartar
            </Boton>
            <Boton tipo="submit" variante="primario" cargando={guardando}>
              Guardar cambios
            </Boton>
          </div>
        </div>
      </form>
    </div>
  );
}
