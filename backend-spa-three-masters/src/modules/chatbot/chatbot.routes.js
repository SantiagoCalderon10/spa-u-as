import { Router } from 'express';

// El asistente es público: no expone datos privados ni envía mensajes.
export function crearChatbotRoutes(chatbotControlador) {
  const router = Router();

  router.post('/mensaje', chatbotControlador.responder.bind(chatbotControlador));

  return router;
}
