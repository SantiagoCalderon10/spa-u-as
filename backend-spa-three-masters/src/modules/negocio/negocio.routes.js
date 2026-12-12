import { Router } from "express";

export function crearNegocioRoutes(negocioControlador, guardia) {
  const router = Router();

  // Identidad pública: la consume la landing, el panel y los mensajes de
  // WhatsApp. Solo expone datos que el salón ya publica.
  router.get("/", negocioControlador.obtenerNegocio.bind(negocioControlador));

  // Edición: solo administración.
  router.put(
    "/",
    guardia.soloAdministrador,
    negocioControlador.actualizarNegocio.bind(negocioControlador)
  );

  return router;
}
