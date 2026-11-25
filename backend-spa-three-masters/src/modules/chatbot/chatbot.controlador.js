export class ChatbotControlador {
  constructor(chatbotServicio) {
    this.chatbotServicio = chatbotServicio;
  }

  async responder(req, res, next) {
    try {
      const respuesta = await this.chatbotServicio.responder(req.body?.mensaje);
      return res.status(200).json(respuesta);
    } catch (error) {
      next(error);
    }
  }
}
