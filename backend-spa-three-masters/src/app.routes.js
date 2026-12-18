import { Router } from "express";
import { config } from "./config/config.js";
import { crearGuardia } from "./shared/middlewares/autorizacion.js";

// Auth
import { AuthServicio } from "./modules/auth/auth.servicio.js";
import { AuthControlador } from "./modules/auth/auth.controlador.js";
import { crearAuthRoutes } from "./modules/auth/auth.rutas.js";

// Citas
import { CitaRepositorio } from "./modules/citas/cita.repositorio.js";
import { CitaServicio } from "./modules/citas/cita.servicio.js";
import { CitaControlador } from "./modules/citas/cita.controlador.js";
import { crearCitaRoutes } from "./modules/citas/cita.routes.js";

// Servicios
import { ServicioRepositorio } from "./modules/servicios/servicio.repositorio.js";
import { ServicioServicio } from "./modules/servicios/servicio.servicio.js";
import { ServicioControlador } from "./modules/servicios/servicio.controller.js";
import { crearServicioRoutes } from "./modules/servicios/servicio.routes.js";

// Categorías
import { CategoriaRepositorio } from "./modules/categorias/categoria.repositorio.js";
import { CategoriaServicio } from "./modules/categorias/categoria.servicio.js";
import { CategoriaControlador } from "./modules/categorias/categoria.controlador.js";
import { crearCategoriaRoutes } from "./modules/categorias/categoria.routes.js";

// Usuarios
import { UsuarioRepositorio } from "./modules/usuarios/usuario.repositorio.js";
import { UsuarioServicio } from "./modules/usuarios/usuario.servicio.js";
import { UsuarioControlador } from "./modules/usuarios/usuario.controlador.js";
import { crearUsuarioRoutes } from "./modules/usuarios/usuario.routes.js";

// Profesionales
import { ProfesionalRepositorio } from "./modules/profesionales/profesional.repositorio.js";
import { ProfesionalServicio } from "./modules/profesionales/profesional.servicio.js";
import { ProfesionalControlador } from "./modules/profesionales/profesional.controlador.js";
import { crearProfesionalRoutes } from "./modules/profesionales/profesional.routes.js";

// Clientes
import { ClienteRepositorio } from "./modules/clientes/cliente.repositorio.js";
import { ClienteServicio } from "./modules/clientes/cliente.servicio.js";
import { ClienteControlador } from "./modules/clientes/cliente.controlador.js";
import { crearClienteRoutes } from "./modules/clientes/cliente.routes.js";

// Horarios
import { HorarioRepositorio } from "./modules/horarios/horario.repositorio.js";
import { HorarioServicio } from "./modules/horarios/horario.servicio.js";
import { HorarioControlador } from "./modules/horarios/horario.controlador.js";
import { crearHorarioRoutes } from "./modules/horarios/horario.routes.js";

// Asistente virtual
import { ChatbotServicio } from "./modules/chatbot/chatbot.servicio.js";
import { ChatbotControlador } from "./modules/chatbot/chatbot.controlador.js";
import { crearChatbotRoutes } from "./modules/chatbot/chatbot.routes.js";

// Subida de imágenes
import { crearUploadRoutes } from "./modules/uploads/upload.routes.js";

// Configuración del negocio (identidad, contacto, tema y textos)
import { NegocioRepositorio } from "./modules/negocio/negocio.repositorio.js";
import { NegocioServicio } from "./modules/negocio/negocio.servicio.js";
import { NegocioControlador } from "./modules/negocio/negocio.controlador.js";
import { crearNegocioRoutes } from "./modules/negocio/negocio.routes.js";

// Avisos internos de citas (centro de notificaciones)
import { NotificacionRepositorio } from "./modules/notificaciones/notificacion.repositorio.js";
import { NotificacionServicio } from "./modules/notificaciones/notificacion.servicio.js";
import { NotificacionControlador } from "./modules/notificaciones/notificacion.controlador.js";
import { crearNotificacionRoutes } from "./modules/notificaciones/notificacion.routes.js";

// Recuperación de contraseña (correo con token de un solo uso)
import { RecuperacionRepositorio } from "./modules/recuperacion/recuperacion.repositorio.js";
import { RecuperacionServicio } from "./modules/recuperacion/recuperacion.servicio.js";
import { RecuperacionControlador } from "./modules/recuperacion/recuperacion.controlador.js";
import { crearRecuperacionRoutes } from "./modules/recuperacion/recuperacion.routes.js";
import { crearAdaptadorCorreo } from "./modules/recuperacion/correo.adaptador.js";

const appRouter = Router();

// Repositorios compartidos
const citaRepo = new CitaRepositorio();
const horRepo = new HorarioRepositorio();
const servRepo = new ServicioRepositorio();
const cliRepo = new ClienteRepositorio();
const profRepo = new ProfesionalRepositorio();

// Servicios y controladores
const horServ = new HorarioServicio(horRepo, citaRepo);
const horCtrl = new HorarioControlador(horServ);

const servServ = new ServicioServicio(servRepo);
const servCtrl = new ServicioControlador(servServ);

const usuRepo = new UsuarioRepositorio();
const usuServ = new UsuarioServicio(usuRepo, {
  profesionalRepositorio: profRepo,
  clienteRepositorio: cliRepo,
});
const usuCtrl = new UsuarioControlador(usuServ);

const cliServ = new ClienteServicio(cliRepo, usuServ);
const cliCtrl = new ClienteControlador(cliServ);

const notRepo = new NotificacionRepositorio();
const notServ = new NotificacionServicio(notRepo, {
  usuarioRepositorio: usuRepo,
  profesionalRepositorio: profRepo,
  clienteRepositorio: cliRepo,
});
const notCtrl = new NotificacionControlador(notServ);

const citaServ = new CitaServicio(citaRepo, servRepo, cliServ, horRepo, profRepo, notServ);
const citaCtrl = new CitaControlador(citaServ);

const catRepo = new CategoriaRepositorio();
const catServ = new CategoriaServicio(catRepo);
const catCtrl = new CategoriaControlador(catServ);

const profServ = new ProfesionalServicio(profRepo, {
  citaRepositorio: citaRepo,
  horarioRepositorio: horRepo,
  usuarioServicio: usuServ,
  notificacionServicio: notServ,
});
const profCtrl = new ProfesionalControlador(profServ);

const negRepo = new NegocioRepositorio();
const negServ = new NegocioServicio(negRepo);
const negCtrl = new NegocioControlador(negServ);

const chatServ = new ChatbotServicio(servServ, profServ, citaServ, negServ);
const chatCtrl = new ChatbotControlador(chatServ);

// Autenticación y guardias por rol
const authServ = new AuthServicio(usuServ, {
  jwtSecret: config.jwtSecret,
  jwtExpira: config.jwtExpira,
});
const authCtrl = new AuthControlador(authServ);
const guardia = crearGuardia(authServ);

// Recuperación de contraseña por correo (token opaco de un solo uso)
const recuperacionRepo = new RecuperacionRepositorio();
const correoAdaptador = crearAdaptadorCorreo(config.correo);
const recuperacionServ = new RecuperacionServicio(usuServ, recuperacionRepo, correoAdaptador, {
  frontendUrl: config.frontendUrl,
  expiracionMinutos: config.recuperacion.expiracionMinutos,
  maximoPorHora: config.recuperacion.maximoPorHora,
  nombreNegocio: async () => {
    const negocio = await negServ.obtenerNegocio();
    return negocio?.identidad?.nombre || "Three Masters";
  },
});
const recuperacionCtrl = new RecuperacionControlador(recuperacionServ);

// Montaje de módulos bajo /api
appRouter.use("/auth", crearAuthRoutes(authCtrl, guardia));
appRouter.use("/auth", crearRecuperacionRoutes(recuperacionCtrl));
appRouter.use("/horarios", crearHorarioRoutes(horCtrl, guardia));
appRouter.use("/servicios", crearServicioRoutes(servCtrl, guardia));
appRouter.use("/clientes", crearClienteRoutes(cliCtrl, guardia));
appRouter.use("/citas", crearCitaRoutes(citaCtrl, guardia));
appRouter.use("/categorias", crearCategoriaRoutes(catCtrl, guardia));
appRouter.use("/usuarios", crearUsuarioRoutes(usuCtrl, guardia));
appRouter.use("/profesionales", crearProfesionalRoutes(profCtrl, guardia));
appRouter.use("/negocio", crearNegocioRoutes(negCtrl, guardia));
appRouter.use("/notificaciones", crearNotificacionRoutes(notCtrl, guardia));
appRouter.use("/chatbot", crearChatbotRoutes(chatCtrl));
appRouter.use("/uploads", crearUploadRoutes(guardia));

export default appRouter;
