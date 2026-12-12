import mongoose from 'mongoose';
import { Negocio, PRESETS_DISPONIBLES, PRESET_POR_DEFECTO } from '../domain/Negocio.js';

const { Schema } = mongoose;

// Cada instancia maneja UN negocio, así que la colección guarda un único
// documento. `clave` con índice único evita que un error de concurrencia
// (por ejemplo, dos seeds a la vez) cree configuraciones duplicadas.
const CLAVE_SINGLETON = 'principal';

const redSchema = new Schema(
  {
    usuario: { type: String, default: '', trim: true, maxlength: 60 },
    url: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { _id: false }
);

const identidadSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true, maxlength: 60 },
    descriptor: { type: String, default: '', trim: true, maxlength: 40 },
    eslogan: { type: String, default: '', trim: true, maxlength: 120 },
    descripcion: { type: String, default: '', trim: true, maxlength: 400 },
    logoUrl: { type: String, default: '', trim: true, maxlength: 300 },
    faviconUrl: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { _id: false }
);

const contactoSchema = new Schema(
  {
    telefono: { type: String, required: true, trim: true },
    whatsapp: { type: String, default: '', trim: true },
    correo: { type: String, default: '', trim: true, lowercase: true, maxlength: 120 },
    direccion: { type: String, default: '', trim: true, maxlength: 120 },
    ciudad: { type: String, default: '', trim: true, maxlength: 60 },
  },
  { _id: false }
);

const redesSchema = new Schema(
  {
    instagram: { type: redSchema, default: () => ({}) },
    facebook: { type: redSchema, default: () => ({}) },
    tiktok: { type: redSchema, default: () => ({}) },
  },
  { _id: false }
);

const imagenesSchema = new Schema(
  {
    hero: { type: String, default: '', trim: true, maxlength: 300 },
    salon: { type: String, default: '', trim: true, maxlength: 300 },
    cuidado: { type: String, default: '', trim: true, maxlength: 300 },
    galeria: { type: [String], default: [] },
  },
  { _id: false }
);

const temaSchema = new Schema(
  {
    preset: {
      type: String,
      enum: PRESETS_DISPONIBLES,
      default: PRESET_POR_DEFECTO,
    },
  },
  { _id: false }
);

const landingSchema = new Schema(
  {
    filosofiaTitulo: { type: String, default: '', trim: true, maxlength: 600 },
    filosofiaTexto: { type: String, default: '', trim: true, maxlength: 600 },
    cuidadoTitulo: { type: String, default: '', trim: true, maxlength: 600 },
    invitacionMensaje: { type: String, default: '', trim: true, maxlength: 600 },
    galeriaTitulo: { type: String, default: '', trim: true, maxlength: 600 },
  },
  { _id: false }
);

const operacionSchema = new Schema(
  {
    zonaHoraria: { type: String, default: 'America/Bogota', trim: true },
    moneda: { type: String, default: 'COP', trim: true, uppercase: true, maxlength: 3 },
    anticipacionMinimaHoras: { type: Number, default: 2, min: 0, max: 72 },
    ventanaReservaDias: { type: Number, default: 60, min: 1, max: 365 },
  },
  { _id: false }
);

const negocioSchema = new Schema(
  {
    clave: {
      type: String,
      default: CLAVE_SINGLETON,
      unique: true,
      immutable: true,
    },
    identidad: { type: identidadSchema, required: true },
    contacto: { type: contactoSchema, required: true },
    redes: { type: redesSchema, default: () => ({}) },
    imagenes: { type: imagenesSchema, default: () => ({}) },
    tema: { type: temaSchema, default: () => ({}) },
    landing: { type: landingSchema, default: () => ({}) },
    operacion: { type: operacionSchema, default: () => ({}) },
  },
  { timestamps: true }
);

// La clase de dominio solo contiene reglas puras; Mongoose le pasa los datos.
negocioSchema.loadClass(Negocio);

export const NegocioModel = mongoose.model('negocio', negocioSchema);
export { CLAVE_SINGLETON };
