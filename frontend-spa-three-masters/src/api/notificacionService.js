import axiosClient from './axiosClient';

export const getNotificaciones = async ({ signal, soloNoLeidas = false } = {}) => {
  const response = await axiosClient.get('/notificaciones', {
    signal,
    params: soloNoLeidas ? { leida: 'false' } : undefined,
  });
  return response.data;
};

export const marcarNotificacionLeida = async (id) => {
  const response = await axiosClient.patch(`/notificaciones/${id}/leida`);
  return response.data;
};

export const marcarTodasLeidas = async () => {
  const response = await axiosClient.patch('/notificaciones/leer-todas');
  return response.data;
};
