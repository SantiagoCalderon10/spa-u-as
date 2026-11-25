import axiosClient from './axiosClient';

export const enviarMensajeChatbot = async (mensaje) => {
  const response = await axiosClient.post('/chatbot/mensaje', { mensaje });
  return response.data;
};
