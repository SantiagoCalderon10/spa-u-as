import mongoose from 'mongoose';
import { RolUsuario, TipoNotificacion } from '../../../../shared/enums.js';
import { Notificacion } from '../domain/Notificacion.js';

const { Schema } = mongoose;

const notificacionSchema = new Schema(
  {
    destinatario: {
      type: Schema.Types.ObjectId,
      ref: 'usuarios',
      required: true,
      index: true,
    },
    rol: {
      type: String,
      enum: Object.values(RolUsuario),
      required: true,
    },
    tipo: {
      type: String,
      enum: Object.values(TipoNotificacion),
      required: true,
    },
    cita: {
      type: Schema.Types.ObjectId,
      ref: 'citas',
      default: null,
    },
    titulo: { type: String, required: true, trim: true },
    mensaje: { type: String, required: true, trim: true },
    datos: { type: Schema.Types.Mixed, default: {} },
    enlaceAccion: { type: String, default: '' },
    leida: { type: Boolean, default: false },
    fechaLectura: { type: Date, default: null },
    fechaCreacion: { type: Date, default: Date.now },
    eventoClave: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

// Un mismo evento no se duplica para la misma cuenta, aunque se reintente.
notificacionSchema.index(
  { eventoClave: 1, destinatario: 1 },
  { unique: true, name: 'notificacion_evento_destinatario' }
);
notificacionSchema.index({ destinatario: 1, leida: 1, fechaCreacion: -1 });

notificacionSchema.loadClass(Notificacion);

export const NotificacionModel = mongoose.model('notificaciones', notificacionSchema);
