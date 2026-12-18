import mongoose from 'mongoose';
import { SolicitudRecuperacion } from '../domain/SolicitudRecuperacion.js';

const { Schema } = mongoose;

const solicitudSchema = new Schema(
  {
    usuario: {
      type: Schema.Types.ObjectId,
      ref: 'usuarios',
      required: true,
      index: true,
    },
    // SHA-256 del token opaco. Nunca se guarda el token en claro.
    hashToken: { type: String, required: true, unique: true, trim: true },
    expiraEn: { type: Date, required: true },
    usadaEn: { type: Date, default: null },
    ip: { type: String, default: '' },
  },
  { timestamps: true }
);

// TTL: MongoDB retira las solicitudes vencidas sin intervención manual.
solicitudSchema.index({ expiraEn: 1 }, { expireAfterSeconds: 0 });

solicitudSchema.loadClass(SolicitudRecuperacion);

export const SolicitudRecuperacionModel = mongoose.model(
  'recuperaciones',
  solicitudSchema
);
