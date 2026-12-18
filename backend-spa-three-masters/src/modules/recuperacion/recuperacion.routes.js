import { Router } from 'express';

/** Rutas públicas: se montan bajo `/api/auth`. */
export function crearRecuperacionRoutes(recuperacionControlador) {
  const router = Router();

  router.post('/recuperar', recuperacionControlador.solicitar.bind(recuperacionControlador));
  router.post(
    '/recuperar/validar',
    recuperacionControlador.validar.bind(recuperacionControlador)
  );
  router.post(
    '/recuperar/confirmar',
    recuperacionControlador.confirmar.bind(recuperacionControlador)
  );

  return router;
}
