import { Router } from 'express';

export function crearNotificacionRoutes(notificacionControlador, guardia) {
  const router = Router();

  router.use(guardia.autenticar);

  router.get('/', notificacionControlador.listar.bind(notificacionControlador));
  router.get('/resumen', notificacionControlador.resumen.bind(notificacionControlador));
  router.patch('/leer-todas', notificacionControlador.marcarTodasLeidas.bind(notificacionControlador));
  router.patch('/:id/leida', notificacionControlador.marcarLeida.bind(notificacionControlador));

  return router;
}
