import "dotenv/config";

function leerOrigenes(valor) {
  return String(valor || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origen) => origen.trim())
    .filter(Boolean);
}

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error(
    "Falta JWT_SECRET en las variables de entorno. Copia .env.example y define un secreto largo y aleatorio."
  );
}

if (jwtSecret.length < 32) {
  throw new Error("JWT_SECRET debe tener al menos 32 caracteres.");
}

function leerNumero(valor, porDefecto) {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero > 0 ? numero : porDefecto;
}

export const config = Object.freeze({
  puerto: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/three-masters",
  jwtSecret,
  jwtExpira: process.env.JWT_EXPIRA || "8h",
  corsOrigenes: leerOrigenes(process.env.CORS_ORIGENES),
  // URL pública del frontend; se usa para construir enlaces de recuperación.
  frontendUrl:
    process.env.FRONTEND_URL ||
    process.env.APP_URL ||
    "http://localhost:5173",
  // Almacenamiento de imágenes en la nube (Cloudinary).
  cloudinary: Object.freeze({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  }),
  // Correo transaccional para recuperación de contraseña.
  correo: Object.freeze({
    proveedor: process.env.CORREO_PROVEEDOR || "log",
    apiKey: process.env.CORREO_API_KEY || "",
    remitente: process.env.CORREO_REMITENTE || "",
    url: process.env.CORREO_API_URL || "",
  }),
  recuperacion: Object.freeze({
    expiracionMinutos: leerNumero(process.env.RECUPERACION_EXPIRA_MINUTOS, 30),
    maximoPorHora: leerNumero(process.env.RECUPERACION_MAXIMO_POR_HORA, 3),
  }),
});
