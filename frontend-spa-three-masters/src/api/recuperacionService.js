import axiosClient from './axiosClient';

export async function solicitarRecuperacion(correo) {
  const response = await axiosClient.post('/auth/recuperar', { correo });
  return response.data;
}

export async function validarTokenRecuperacion(token) {
  const response = await axiosClient.post('/auth/recuperar/validar', { token });
  return response.data;
}

export async function confirmarRecuperacion(token, contrasena) {
  const response = await axiosClient.post('/auth/recuperar/confirmar', {
    token,
    contrasena,
  });
  return response.data;
}
