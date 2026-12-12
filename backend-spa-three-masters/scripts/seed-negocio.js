import "dotenv/config";
import mongoose from "mongoose";

import { Negocio } from "../src/modules/negocio/models/domain/Negocio.js";
import {
  CLAVE_SINGLETON,
  NegocioModel,
} from "../src/modules/negocio/models/entities/Negocio.model.js";

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/three-masters";

const argumentos = new Set(process.argv.slice(2));
const DRY_RUN = argumentos.has("--dry-run");
const FORCE = argumentos.has("--force");
const AYUDA = argumentos.has("--help") || argumentos.has("-h");

const VARIABLES_OBLIGATORIAS = ["NEGOCIO_NOMBRE", "NEGOCIO_TELEFONO"];

function variable(nombre, porDefecto = "") {
  const valor = process.env[nombre];
  const limpio = valor === undefined || valor === null ? "" : String(valor).trim();
  return limpio || porDefecto;
}

function validarVariables() {
  const faltantes = VARIABLES_OBLIGATORIAS.filter(
    (nombre) => !variable(nombre)
  );

  if (faltantes.length > 0) {
    throw new Error(
      `Faltan variables de entorno: ${faltantes.join(", ")}. ` +
        "Revisa el bloque NEGOCIO_* de .env.example."
    );
  }
}

/** Galería del seed: conserva la posición y recorta solo los huecos finales. */
function galeriaDesdeEntorno() {
  const galeria = [
    variable("NEGOCIO_GALERIA_1"),
    variable("NEGOCIO_GALERIA_2"),
    variable("NEGOCIO_GALERIA_3"),
  ];

  while (galeria.length > 0 && !galeria[galeria.length - 1]) {
    galeria.pop();
  }

  return galeria;
}

/** Lee la configuración del negocio desde las variables de entorno. */
function desdeEntorno() {
  return {
    identidad: {
      nombre: variable("NEGOCIO_NOMBRE"),
      descriptor: variable("NEGOCIO_DESCRIPTOR"),
      eslogan: variable("NEGOCIO_ESLOGAN"),
      descripcion: variable("NEGOCIO_DESCRIPCION"),
      logoUrl: variable("NEGOCIO_LOGO_URL"),
      faviconUrl: variable("NEGOCIO_FAVICON_URL"),
    },
    contacto: {
      telefono: variable("NEGOCIO_TELEFONO"),
      whatsapp: variable("NEGOCIO_WHATSAPP"),
      correo: variable("NEGOCIO_CORREO"),
      direccion: variable("NEGOCIO_DIRECCION"),
      ciudad: variable("NEGOCIO_CIUDAD"),
    },
    redes: {
      instagram: {
        usuario: variable("NEGOCIO_INSTAGRAM_USUARIO"),
        url: variable("NEGOCIO_INSTAGRAM_URL"),
      },
      facebook: {
        usuario: variable("NEGOCIO_FACEBOOK_USUARIO"),
        url: variable("NEGOCIO_FACEBOOK_URL"),
      },
      tiktok: {
        usuario: variable("NEGOCIO_TIKTOK_USUARIO"),
        url: variable("NEGOCIO_TIKTOK_URL"),
      },
    },
    imagenes: {
      hero: variable("NEGOCIO_IMAGEN_HERO"),
      salon: variable("NEGOCIO_IMAGEN_SALON"),
      cuidado: variable("NEGOCIO_IMAGEN_CUIDADO"),
      galeria: galeriaDesdeEntorno(),
    },
    tema: { preset: variable("NEGOCIO_TEMA", "wine") },
    landing: {
      filosofiaTitulo: variable("NEGOCIO_LANDING_FILOSOFIA_TITULO"),
      filosofiaTexto: variable("NEGOCIO_LANDING_FILOSOFIA_TEXTO"),
      cuidadoTitulo: variable("NEGOCIO_LANDING_CUIDADO_TITULO"),
      invitacionMensaje: variable("NEGOCIO_LANDING_INVITACION_MENSAJE"),
      galeriaTitulo: variable("NEGOCIO_LANDING_GALERIA_TITULO"),
    },
    operacion: {
      zonaHoraria: variable("NEGOCIO_ZONA_HORARIA", "America/Bogota"),
      moneda: variable("NEGOCIO_MONEDA", "COP"),
      anticipacionMinimaHoras: variable("NEGOCIO_ANTICIPACION_HORAS", "2"),
      ventanaReservaDias: variable("NEGOCIO_VENTANA_DIAS", "60"),
    },
  };
}

/**
 * Construye el documento y lo valida con la clase de dominio ANTES de tocar
 * la base de datos: si un dato está mal, no se conecta ni escribe nada.
 */
function construirDocumento() {
  validarVariables();
  const datos = desdeEntorno();

  const documento = new NegocioModel({
    clave: CLAVE_SINGLETON,
    ...Negocio.porDefecto(),
  });

  documento.actualizarIdentidad(datos.identidad);
  documento.actualizarContacto(datos.contacto);
  documento.actualizarRedes(datos.redes);
  documento.actualizarImagenes(datos.imagenes);
  documento.actualizarLanding(datos.landing);
  documento.actualizarOperacion(datos.operacion);
  documento.cambiarTema(datos.tema.preset);

  documento.validar();
  return documento;
}

function mostrarAyuda() {
  console.log(`
Siembra la configuración del negocio de ESTA instancia.

Variables obligatorias:
  NEGOCIO_NOMBRE      Nombre comercial (ej. "Three Masters")
  NEGOCIO_TELEFONO    Celular de 10 dígitos (ej. 3209144129)

Variables opcionales: ver el bloque NEGOCIO_* de .env.example.

Uso:
  npm run seed:negocio              Crea la configuración si no existe
  npm run seed:negocio -- --force   Sobrescribe la existente
  npm run seed:negocio -- --dry-run Muestra el resultado sin escribir

Ejemplo (PowerShell):
  $env:NEGOCIO_NOMBRE="Three Masters"
  $env:NEGOCIO_TELEFONO="3209144129"
  npm run seed:negocio
`);
}

async function sembrar() {
  const documento = construirDocumento();

  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });

  const existente = await NegocioModel.findOne({ clave: CLAVE_SINGLETON });
  const nombre = documento.identidad.nombre;

  if (DRY_RUN) {
    console.log(
      existente
        ? `Vista previa: reemplazaría la configuración de «${existente.identidad.nombre}».`
        : "Vista previa: crearía la configuración (no existe todavía)."
    );
    console.log("No se escribió en la base de datos:");
    console.log(JSON.stringify(documento.toObject(), null, 2));
    return;
  }

  if (existente && !FORCE) {
    console.log(`La configuración de «${existente.identidad.nombre}» ya existe.`);
    console.log("No se modificó nada.");
    console.log(
      "Para sobrescribirla con los valores actuales: npm run seed:negocio -- --force"
    );
    return;
  }

  if (existente) {
    const plano = documento.toObject();
    delete plano._id;
    delete plano.clave; // es inmutable y nunca cambia
    delete plano.createdAt;
    delete plano.updatedAt;

    existente.set(plano);
    await existente.save();
    console.log(`Configuración de «${nombre}» actualizada (--force).`);
    return;
  }

  await documento.save();
  console.log(`Configuración de «${nombre}» creada.`);
}

if (AYUDA) {
  mostrarAyuda();
} else {
  sembrar()
    .catch((error) => {
      console.error("No se pudo sembrar la configuración del negocio:", error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}
