import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  actualizarNegocio as actualizarNegocioApi,
  getNegocio,
} from '../api/negocioService';
import {
  CONTACTO,
  CUIDADO,
  EQUIPO,
  GALERIA,
  INVITACION,
  MARCA,
  REDES,
  SALON,
} from '../content/landing';
import {
  guardarConfiguracionCache,
  leerConfiguracionCache,
} from '../utils/configuracionCache';
import { aplicarTema, PRESET_POR_DEFECTO } from '../utils/tema';
import { digitosTelefono, formatearTelefono } from '../utils/validacion';

const ConfiguracionContext = createContext(null);

/**
 * Configuración del negocio: identidad, contacto, redes, tema y textos.
 *
 * Contrato de este contexto:
 *  - `configuracion`: lo que hay en la base, con la forma completa garantizada
 *    (los campos vacíos siguen vacíos). Es lo que edita el panel.
 *  - `contenido`: lo anterior con los textos de respaldo ya resueltos. Es lo
 *    que consumen los componentes públicos: nunca reciben `undefined`.
 *
 * Si la API falla, la app sigue funcionando con los textos actuales de
 * `content/landing.js`. Esa es la red de seguridad durante la migración.
 */

const ETIQUETAS_REDES = Object.freeze({
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
});

/** Estructura completa con la que la app puede trabajar sin sustos. */
function estructuraVacia() {
  return {
    identidad: {
      nombre: '',
      descriptor: '',
      eslogan: '',
      descripcion: '',
      logoUrl: '',
      faviconUrl: '',
    },
    contacto: {
      telefono: '',
      whatsapp: '',
      correo: '',
      direccion: '',
      ciudad: '',
    },
    redes: {
      instagram: { usuario: '', url: '' },
      facebook: { usuario: '', url: '' },
      tiktok: { usuario: '', url: '' },
    },
    imagenes: {
      hero: '',
      salon: '',
      cuidado: '',
      galeria: [],
    },
    tema: { preset: PRESET_POR_DEFECTO },
    landing: {
      filosofiaTitulo: '',
      filosofiaTexto: '',
      cuidadoTitulo: '',
      invitacionMensaje: '',
      galeriaTitulo: '',
    },
    operacion: {
      zonaHoraria: 'America/Bogota',
      moneda: 'COP',
      anticipacionMinimaHoras: 2,
      ventanaReservaDias: 60,
    },
  };
}

/** Evita que un valor inesperado de la API rompa los `spread`. */
function objeto(valor) {
  return valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
}

/** Rellena los huecos del documento con la estructura esperada. */
function normalizar(datos) {
  const base = estructuraVacia();
  const entrada = objeto(datos);
  const redes = objeto(entrada.redes);
  const imagenes = objeto(entrada.imagenes);

  return {
    identidad: { ...base.identidad, ...objeto(entrada.identidad) },
    contacto: { ...base.contacto, ...objeto(entrada.contacto) },
    redes: {
      instagram: { ...base.redes.instagram, ...objeto(redes.instagram) },
      facebook: { ...base.redes.facebook, ...objeto(redes.facebook) },
      tiktok: { ...base.redes.tiktok, ...objeto(redes.tiktok) },
    },
    imagenes: {
      ...base.imagenes,
      ...imagenes,
      galeria: Array.isArray(imagenes.galeria)
        ? imagenes.galeria.map((url) => String(url ?? ''))
        : [],
    },
    tema: { ...base.tema, ...objeto(entrada.tema) },
    landing: { ...base.landing, ...objeto(entrada.landing) },
    operacion: { ...base.operacion, ...objeto(entrada.operacion) },
  };
}

/**
 * Una red configurada reemplaza por completo a la de respaldo. No se mezclan
 * campos: si el salón borra su Instagram, no debe reaparecer el anterior.
 */
function resolverRed(configurada, porDefecto, clave) {
  const usuario = String(configurada?.usuario ?? '').trim();
  const url = String(configurada?.url ?? '').trim();

  if (!usuario && !url) {
    return { etiqueta: ETIQUETAS_REDES[clave], ...porDefecto };
  }

  return { etiqueta: ETIQUETAS_REDES[clave], usuario, url };
}

/** Convierte la configuración cruda en el contenido que pintan las pantallas. */
function resolverContenido(configuracion) {
  // Una instancia sin nombre significa "todavía no sembrada": ahí sí usamos los
  // textos y redes actuales como red de seguridad. Si el negocio ya tiene
  // nombre, un campo vacío es una decisión (ej. no tener Instagram) y no debe
  // resucitar los datos de Three Masters.
  const sembrado = Boolean(configuracion.identidad.nombre);
  const nombre = sembrado ? configuracion.identidad.nombre : MARCA.nombre;

  // Igual que las redes: un negocio ya sembrado sin teléfono NO debe heredar
  // el WhatsApp de Three Masters. Sería peor un enlace vacío que mandar a las
  // clientas al número equivocado.
  const telefono = sembrado
    ? digitosTelefono(configuracion.contacto.telefono)
    : digitosTelefono(configuracion.contacto.telefono) ||
      digitosTelefono(CONTACTO.telefono.valor);
  const whatsapp = digitosTelefono(configuracion.contacto.whatsapp) || telefono;

  const urlWhatsApp = whatsapp
    ? `https://wa.me/57${whatsapp}`
    : sembrado
      ? ''
      : CONTACTO.telefono.whatsapp;

  const enlaceTelefono = telefono
    ? `tel:+57${telefono}`
    : sembrado
      ? ''
      : CONTACTO.telefono.enlace;

  const sinRed = { usuario: '', url: '' };
  const redes = {
    instagram: resolverRed(
      configuracion.redes.instagram,
      sembrado ? sinRed : REDES.instagram,
      'instagram'
    ),
    facebook: resolverRed(
      configuracion.redes.facebook,
      sembrado ? sinRed : REDES.facebook,
      'facebook'
    ),
    tiktok: resolverRed(configuracion.redes.tiktok, sinRed, 'tiktok'),
  };

  // Fotos de las secciones. Una cadena vacía significa "sin foto propia": el
  // CSS conserva entonces la imagen de fábrica del sitio.
  const foto = (valor) => String(valor ?? '');
  const imagenes = configuracion.imagenes;

  return {
    imagenes: {
      hero: foto(imagenes.hero),
      salon: foto(imagenes.salon),
      cuidado: foto(imagenes.cuidado),
      galeria: GALERIA.trabajos.map((_, indice) =>
        foto(imagenes.galeria[indice])
      ),
    },
    marca: {
      nombre,
      descriptor:
        configuracion.identidad.descriptor || (sembrado ? '' : MARCA.descriptor),
      eslogan:
        configuracion.identidad.eslogan || (sembrado ? '' : MARCA.eslogan),
      logoUrl: configuracion.identidad.logoUrl || '',
      faviconUrl: configuracion.identidad.faviconUrl || '',
    },
    salon: {
      ...SALON,
      titulo: configuracion.landing.filosofiaTitulo || SALON.titulo,
      descripcion:
        configuracion.landing.filosofiaTexto ||
        configuracion.identidad.descripcion ||
        SALON.descripcion,
      fotoAlt: `Interior del salón ${nombre}`,
    },
    galeria: {
      ...GALERIA,
      titulo: configuracion.landing.galeriaTitulo || GALERIA.titulo,
      instagram: redes.instagram,
    },
    equipo: { ...EQUIPO },
    cuidado: {
      ...CUIDADO,
      titulo: configuracion.landing.cuidadoTitulo || CUIDADO.titulo,
      fotoAlt: `Detalle del protocolo de cuidado en ${nombre}`,
    },
    invitacion: {
      ...INVITACION,
      mensaje: configuracion.landing.invitacionMensaje || INVITACION.mensaje,
      url: urlWhatsApp,
    },
    contacto: {
      antetitulo: CONTACTO.antetitulo,
      titulo: CONTACTO.titulo,
      descripcion: CONTACTO.descripcion,
      telefono: {
        etiqueta: CONTACTO.telefono.etiqueta,
        valor: telefono
          ? `+57 ${formatearTelefono(telefono)}`
          : sembrado
            ? ''
            : CONTACTO.telefono.valor,
        enlace: enlaceTelefono,
        whatsapp: urlWhatsApp,
      },
      correo: configuracion.contacto.correo || '',
      direccion: configuracion.contacto.direccion || '',
      ciudad: configuracion.contacto.ciudad || '',
      redes,
    },
    redes,
  };
}

function leerConfiguracionInicial() {
  const guardada = leerConfiguracionCache();
  return guardada ? normalizar(guardada) : null;
}

export function ConfiguracionProvider({ children }) {
  // Hidrata desde la última config conocida para evitar el flash de marca/tema
  // de fábrica. La API sigue siendo la fuente de verdad y se consulta igual.
  const [configuracion, setConfiguracion] = useState(
    () => leerConfiguracionInicial() ?? normalizar(null)
  );
  const [cargando, setCargando] = useState(() => !leerConfiguracionInicial());
  const [error, setError] = useState(null);

  // Primera carga: configuración pública del negocio.
  useEffect(() => {
    let vigente = true;
    const controlador = new AbortController();

    getNegocio({ signal: controlador.signal })
      .then((datos) => {
        if (!vigente) return;
        setConfiguracion(normalizar(datos));
        guardarConfiguracionCache(datos);
        setError(null);
      })
      .catch((fallo) => {
        if (!vigente || fallo?.code === 'ERR_CANCELED') return;
        // No es fatal: los textos de respaldo mantienen la landing viva.
        setError('No pudimos cargar la configuración del negocio.');
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
      controlador.abort();
    };
  }, []);

  const recargar = useCallback(async () => {
    setCargando(true);
    try {
      const datos = await getNegocio();
      setConfiguracion(normalizar(datos));
      guardarConfiguracionCache(datos);
      setError(null);
      return datos;
    } catch {
      setError('No pudimos cargar la configuración del negocio.');
      return null;
    } finally {
      setCargando(false);
    }
  }, []);

  /** Guarda cambios parciales. Solo administración puede llegar hasta aquí. */
  const guardar = useCallback(async (cambios) => {
    const datos = await actualizarNegocioApi(cambios);
    setConfiguracion(normalizar(datos));
    guardarConfiguracionCache(datos);
    setError(null);
    return datos;
  }, []);

  const preset = configuracion.tema.preset;

  // Tema: cualquier cambio de preset repinta toda la aplicación.
  useEffect(() => {
    aplicarTema(preset);
  }, [preset]);

  const contenido = useMemo(
    () => resolverContenido(configuracion),
    [configuracion]
  );

  // Título y favicon de la pestaña, también configurables por negocio.
  useEffect(() => {
    const { nombre, eslogan, faviconUrl } = contenido.marca;
    document.title = eslogan ? `${nombre} | ${eslogan}` : nombre;

    if (!faviconUrl) return;

    let enlace = document.querySelector('link[rel="icon"]');
    if (!enlace) {
      enlace = document.createElement('link');
      enlace.rel = 'icon';
      document.head.appendChild(enlace);
    }
    enlace.href = faviconUrl;
    // El HTML declara `type="image/jpeg"` para el logo de fábrica; si el
    // negocio sube otro formato, es mejor dejar que el navegador lo deduzca.
    enlace.removeAttribute('type');
  }, [contenido.marca]);

  const valor = useMemo(
    () => ({
      configuracion,
      contenido,
      preset,
      cargando,
      error,
      // Una instancia sin sembrar no tiene nombre: el panel lo usa para
      // invitar a configurarla en lugar de guardar datos a ciegas.
      hayNegocio: Boolean(configuracion.identidad.nombre),
      recargar,
      guardar,
    }),
    [configuracion, contenido, preset, cargando, error, recargar, guardar]
  );

  return (
    <ConfiguracionContext.Provider value={valor}>
      {children}
    </ConfiguracionContext.Provider>
  );
}

export function useConfiguracion() {
  const contexto = useContext(ConfiguracionContext);
  if (!contexto) {
    throw new Error('useConfiguracion debe usarse dentro de ConfiguracionProvider');
  }
  return contexto;
}
