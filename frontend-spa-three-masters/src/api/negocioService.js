import axiosClient from './axiosClient';

export const getNegocio = async ({ signal } = {}) => {
  const response = await axiosClient.get('/negocio', { signal });
  return response.data;
};

/**
 * Actualización parcial de la configuración.
 * `cambios` solo lleva las secciones que se quieren modificar:
 * `{ identidad, contacto, redes, imagenes, tema, landing, operacion }`.
 */
export const actualizarNegocio = async (cambios) => {
  const response = await axiosClient.put('/negocio', cambios);
  return response.data;
};
