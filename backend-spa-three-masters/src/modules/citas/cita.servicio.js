import { createHash, randomBytes } from 'crypto';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../shared/errors/AppError.js';
import { EstadoCita, RolUsuario, TipoNotificacion } from '../../shared/enums.js';
import { Fecha } from '../../shared/utils/Fecha.js';
import { Hora } from '../../shared/utils/Hora.js';
import { Cita } from './models/domain/Cita.js';
import { Horario } from '../horarios/models/domain/Horario.js';

export class CitaServicio {
    constructor(
        citaRepositorio,
        servicioRepositorio,
        clienteServicio,
        horarioRepositorio,
        profesionalRepositorio,
        notificacionServicio = null
    ) {
        if (!citaRepositorio) {
            throw new ValidationError("CitaRepositorio es requerido para instanciar CitaServicio");
        }
        if (!servicioRepositorio) {
            throw new ValidationError("ServicioRepositorio es requerido para instanciar CitaServicio");
        }
        if (!clienteServicio) {
            throw new ValidationError("ClienteServicio es requerido para instanciar CitaServicio");
        }
        this.citaRepositorio = citaRepositorio;
        this.servicioRepositorio = servicioRepositorio;
        this.clienteServicio = clienteServicio;
        this.horarioRepositorio = horarioRepositorio || null;
        this.profesionalRepositorio = profesionalRepositorio || null;
        this.notificacionServicio = notificacionServicio;
    }

    generarToken() {
        const token = randomBytes(32).toString('hex');
        const tokenHash = createHash('sha256').update(token).digest('hex');
        return { token, tokenHash };
    }

    hashToken(token) {
        return createHash('sha256').update(token).digest('hex');
    }

    validarMotivo(motivo) {
        if (motivo !== undefined && typeof motivo !== 'string') {
            throw new ValidationError("El motivo de cancelación debe ser texto");
        }
    }

    /* Los avisos son best-effort: un fallo al notificar no revierte la cita. */
    async #notificar(cita, tipo, contexto = {}) {
        if (!this.notificacionServicio || !cita) return;

        try {
            if (tipo === TipoNotificacion.CITA_NUEVA) {
                await this.notificacionServicio.avisarCitaNueva(cita, contexto);
            } else {
                await this.notificacionServicio.avisarCambioEstado(cita, {
                    ...contexto,
                    tipo,
                });
            }
        } catch (error) {
            console.error(
                `No se pudieron crear los avisos de la cita ${cita._id}: ${error.message}`
            );
        }
    }

    async #clienteDe(cita) {
        if (!cita?.idCliente) return null;
        try {
            return await this.clienteServicio.obtenerClientePorId(cita.idCliente);
        } catch {
            return null;
        }
    }

    #datosAnteriores(cita) {
        if (!cita) return null;
        return {
            fecha: cita.fecha,
            horaInicio: cita.horaInicio,
            horaFin: cita.horaFin,
        };
    }

    async crearCita(datosCita, contexto = {}) {
        if (!datosCita) {
            throw new ValidationError("Los datos de la cita son requeridos");
        }

        const { idProfesional, idCliente, idServicio, fecha, horaInicio } = datosCita;

        if (!idProfesional || !idCliente || !idServicio || !fecha || !horaInicio) {
            throw new ValidationError("Profesional, cliente, servicio, fecha y hora de inicio son obligatorios");
        }

        if (!Hora.esValida(horaInicio)) {
            throw new ValidationError("La hora de inicio debe tener formato HH:mm");
        }

        const servicio = await this.servicioRepositorio.obtenerServicioPorId(idServicio);
        if (!servicio) {
            throw new NotFoundError(`Servicio con id ${idServicio} no encontrado`);
        }
        if (servicio.activo === false) {
            throw new ConflictError("El servicio no está activo");
        }

        let fechaNormalizada;
        try {
            fechaNormalizada = Fecha.normalizar(fecha);
        } catch (error) {
            throw new ValidationError(error.message);
        }

        let horaFin;
        try {
            horaFin = servicio.calcularHoraFin(horaInicio);
        } catch (error) {
            throw new ValidationError(error.message);
        }

        // Guardamos el nombre de la profesional junto a la cita para que el
        // historial siga siendo legible si después se elimina su perfil.
        let nombreProfesional = null;
        if (this.profesionalRepositorio) {
            const profesional = await this.profesionalRepositorio.obtenerProfesionalPorId(idProfesional);
            if (!profesional) {
                throw new NotFoundError(`Profesional con id ${idProfesional} no encontrado`);
            }
            nombreProfesional =
                profesional.idUsuario?.nombrecompleto ?? profesional.nombrecompleto ?? null;
        }

        const datosNuevaCita = {
            fecha: fechaNormalizada,
            horaInicio,
            horaFin,
            idProfesional,
            idCliente,
            idServicio,
            profesional: {
                nombre: nombreProfesional,
            },
            servicio: {
                name: servicio.nombre,
                price: servicio.precio,
            },
            estado: EstadoCita.CONFIRMADA,
        };

        const citaCandidata = Object.assign(new Cita(), datosNuevaCita);
        citaCandidata.validarHorario();

        const citasDelDia = await this.citaRepositorio.obtenerCitasConfirmadasPorProfesionalYFecha(
            idProfesional,
            fechaNormalizada,
            Fecha.finDelDia(fecha)
        );

        const citaSolapada = citasDelDia.find((existente) => citaCandidata.seSolapaCon(existente));
        if (citaSolapada) {
            throw new ConflictError("El profesional ya tiene una cita confirmada en ese horario");
        }

        const { token, tokenHash } = this.generarToken();

        const citaCreada = await this.citaRepositorio.crearCita({
            ...datosNuevaCita,
            tokenHash,
        });

        const citaRespuesta = citaCreada.toObject ? citaCreada.toObject() : { ...citaCreada };
        delete citaRespuesta.tokenHash;

        await this.#notificar(citaCreada, TipoNotificacion.CITA_NUEVA, {
            ...contexto,
            profesionalNombre: nombreProfesional,
        });

        return { cita: citaRespuesta, enlaceToken: token };
    }

    async crearCitaPublica(datosCita, usuario = null) {
        if (!datosCita) {
            throw new ValidationError("Los datos de la cita son requeridos");
        }

        const esCliente = usuario?.rol === RolUsuario.CLIENTE;
        if (!esCliente && !datosCita.cliente) {
            throw new ValidationError("Los datos de la clienta son requeridos");
        }

        // Si la clienta tiene sesión, la cita queda en su cuenta aunque el
        // formulario venga con otros datos. El id sale del token, no del body.
        const cliente = esCliente
            ? await this.clienteServicio.obtenerMiCliente(usuario._id, usuario)
            : await this.clienteServicio.obtenerOCrearCliente(datosCita.cliente);

        return await this.crearCita(
            {
                idProfesional: datosCita.idProfesional,
                idCliente: cliente._id,
                idServicio: datosCita.idServicio,
                fecha: datosCita.fecha,
                horaInicio: datosCita.horaInicio,
            },
            {
                cliente,
                clienteNombre: cliente.nombre,
                clienteTelefono: cliente.telefono,
            }
        );
    }

    async obtenerDisponibilidad({ idProfesional, idServicio, fecha }) {
        if (!idProfesional) {
            throw new ValidationError("El id del profesional es requerido");
        }
        if (!idServicio) {
            throw new ValidationError("El id del servicio es requerido");
        }
        if (!fecha) {
            throw new ValidationError("La fecha es requerida");
        }

        if (!this.horarioRepositorio) {
            throw new ValidationError("HorarioRepositorio es requerido para obtener disponibilidad");
        }

        const servicio = await this.servicioRepositorio.obtenerServicioPorId(idServicio);
        if (!servicio) {
            throw new NotFoundError(`Servicio con id ${idServicio} no encontrado`);
        }
        if (servicio.activo === false) {
            throw new ConflictError("El servicio no está activo");
        }

        const duracionServicio = Number(servicio.duracion) || 0;
        if (duracionServicio <= 0) {
            throw new ValidationError("El servicio no tiene una duración válida");
        }

        let fechaNormalizada;
        try {
            fechaNormalizada = Fecha.normalizar(fecha);
        } catch (error) {
            throw new ValidationError(error.message);
        }

        const fechaClave = Fecha.clave(fechaNormalizada);
        const diaSemana = fechaNormalizada.getUTCDay();

        const horarios = await this.horarioRepositorio.obtenerPorProfesional(idProfesional);
        const horariosEncontrados = (horarios || []).filter(
            (horario) => Number(horario.diaSemana) === Number(diaSemana)
        );

        if (horariosEncontrados.length === 0) {
            return {
                fecha: fechaClave,
                idProfesional,
                idServicio,
                duracionMinutos: duracionServicio,
                slots: [],
                mensaje: "El profesional no atiende este día",
            };
        }

        const horariosDelDia = horariosEncontrados.map((horario) =>
            Object.assign(
                new Horario(),
                horario.toObject ? horario.toObject() : horario
            )
        );

        for (const horarioDelDia of horariosDelDia) {
            if (!Hora.esValida(horarioDelDia.horaInicio) || !Hora.esValida(horarioDelDia.horaFin)) {
                throw new ValidationError("El horario del profesional tiene horas inválidas");
            }
        }

        horariosDelDia.sort(
            (a, b) => Hora.aMinutos(a.horaInicio) - Hora.aMinutos(b.horaInicio)
        );

        const horariosConCapacidad = horariosDelDia.filter(
            (horarioDelDia) => horarioDelDia.duracionMinutos >= duracionServicio
        );

        if (horariosConCapacidad.length === 0) {
            return {
                fecha: fechaClave,
                idProfesional,
                idServicio,
                duracionMinutos: duracionServicio,
                horario: {
                    horaInicio: horariosDelDia[0].horaInicio,
                    horaFin: horariosDelDia[horariosDelDia.length - 1].horaFin,
                },
                horarios: horariosDelDia.map((horario) => ({
                    horaInicio: horario.horaInicio,
                    horaFin: horario.horaFin,
                })),
                slots: [],
                mensaje: "La jornada laboral no es suficiente para cubrir la duración de este servicio",
            };
        }

        const citasConfirmadas = await this.citaRepositorio.obtenerCitasConfirmadasPorProfesionalYFechaExacta(
            idProfesional,
            fechaNormalizada
        );

        const citasComparables = (citasConfirmadas || []).map((existente) => {
            const citaExistente = existente.toObject ? existente.toObject() : existente;
            return Object.assign(new Cita(), {
                fecha: citaExistente.fecha,
                horaInicio: citaExistente.horaInicio,
                horaFin: citaExistente.horaFin,
                idProfesional: citaExistente.idProfesional || idProfesional,
            });
        });

        const intervalos = 60;
        const slots = [];
        const horasAgregadas = new Set();

        for (const horarioDelDia of horariosConCapacidad) {
            const inicioMinutos = Hora.aMinutos(horarioDelDia.horaInicio);
            const finMinutos = Hora.aMinutos(horarioDelDia.horaFin);

            for (let cursor = inicioMinutos; cursor + duracionServicio <= finMinutos; cursor += intervalos) {
                const horaInicioSlot = Hora.aTexto(cursor);
                const horaFinSlot = Hora.aTexto(cursor + duracionServicio);

                if (horasAgregadas.has(horaInicioSlot)) {
                    continue;
                }

                if (!horarioDelDia.cubre(horaInicioSlot, horaFinSlot)) {
                    continue;
                }

                const citaCandidata = Object.assign(new Cita(), {
                    fecha: fechaNormalizada,
                    horaInicio: horaInicioSlot,
                    horaFin: horaFinSlot,
                    idProfesional,
                });

                const solapado = citasComparables.some((existente) =>
                    citaCandidata.seSolapaCon(existente)
                );

                if (!solapado) {
                    horasAgregadas.add(horaInicioSlot);
                    slots.push({
                        horaInicio: horaInicioSlot,
                        horaFin: horaFinSlot,
                        disponible: true,
                    });
                }
            }
        }

        return {
            fecha: fechaClave,
            idProfesional,
            idServicio,
            duracionMinutos: duracionServicio,
            horario: {
                horaInicio: horariosDelDia[0].horaInicio,
                horaFin: horariosDelDia[horariosDelDia.length - 1].horaFin,
            },
            horarios: horariosDelDia.map((horario) => ({
                horaInicio: horario.horaInicio,
                horaFin: horario.horaFin,
            })),
            slots,
        };
    }

    async obtenerCitaPorId(id) {
        if (!id) {
            throw new ValidationError("El id de la cita es requerido");
        }

        const cita = await this.citaRepositorio.obtenerCitaPorId(id);
        if (!cita) {
            throw new NotFoundError(`Cita con id ${id} no encontrada`);
        }

        return cita;
    }

    async obtenerCitas() {
        return await this.citaRepositorio.obtenerCitas();
    }

    /**
     * Resuelve el perfil profesional de la cuenta autenticada.
     * El idUsuario viene del token, no de la petición.
     */
    async #obtenerPerfilProfesional(idUsuario) {
        if (!this.profesionalRepositorio) {
            throw new ValidationError("ProfesionalRepositorio es requerido para la agenda profesional");
        }
        if (!idUsuario) {
            throw new ValidationError("No se pudo identificar la cuenta autenticada");
        }

        const perfil = await this.profesionalRepositorio.obtenerPorUsuario(idUsuario);
        if (!perfil) {
            throw new NotFoundError("Esta cuenta no tiene un perfil profesional vinculado");
        }

        return perfil;
    }

    /**
     * Cita perteneciente a la agenda de la profesional autenticada. El perfil
     * se resuelve desde el token, nunca desde el cuerpo de la petición.
     */
    async #obtenerCitaDeProfesional(id, idUsuario, accion = 'gestionar') {
        const perfil = await this.#obtenerPerfilProfesional(idUsuario);
        const cita = await this.obtenerCitaPorId(id);

        if (String(cita.idProfesional) !== String(perfil._id)) {
            throw new ForbiddenError(
                `No puedes ${accion} una cita que no está asignada a tu agenda`
            );
        }

        return { cita, perfil };
    }

    async obtenerCitasDeProfesional(idUsuario) {
        const perfil = await this.#obtenerPerfilProfesional(idUsuario);
        return await this.citaRepositorio.obtenerCitasPorProfesional(perfil._id);
    }

    // Historial de la clienta autenticada, resuelto desde el token.
    async obtenerCitasDeCliente(idUsuario, usuario) {
        const cliente = await this.clienteServicio.obtenerMiCliente(idUsuario, usuario);
        return await this.citaRepositorio.obtenerCitasPorCliente(cliente._id);
    }

    async obtenerCitaDeCliente(id, idUsuario, usuario) {
        const cliente = await this.clienteServicio.obtenerMiCliente(idUsuario, usuario);
        const cita = await this.citaRepositorio.obtenerCitaDeClientePorId(id, cliente._id);
        if (!cita) {
            throw new NotFoundError(`Cita con id ${id} no encontrada`);
        }
        return cita;
    }

    // La clienta cancela desde su cuenta, sin usar el token del enlace.
    async cancelarCitaDeCliente(id, idUsuario, usuario, motivo) {
        this.validarMotivo(motivo);

        const cliente = await this.clienteServicio.obtenerMiCliente(idUsuario, usuario);
        const cita = await this.citaRepositorio.obtenerCitaDeClientePorId(id, cliente._id);
        if (!cita) {
            throw new NotFoundError(`Cita con id ${id} no encontrada`);
        }

        cita.cancelar(RolUsuario.CLIENTE, motivo);
        const guardada = await this.citaRepositorio.guardar(cita);

        await this.#notificar(guardada, TipoNotificacion.CITA_CANCELADA, {
            actorRol: RolUsuario.CLIENTE,
            motivo,
            cliente,
            clienteNombre: cliente.nombre,
            clienteTelefono: cliente.telefono,
            idUsuarioCliente: cliente.idUsuario,
        });

        return guardada;
    }

    async cancelarCitaDeProfesional(id, idUsuario, motivo) {
        this.validarMotivo(motivo);

        const { cita, perfil } = await this.#obtenerCitaDeProfesional(
            id,
            idUsuario,
            'cancelar'
        );

        cita.cancelar(RolUsuario.PROFESIONAL, motivo);
        const guardada = await this.citaRepositorio.guardar(cita);
        const cliente = await this.#clienteDe(guardada);

        await this.#notificar(guardada, TipoNotificacion.CITA_CANCELADA, {
            actorRol: RolUsuario.PROFESIONAL,
            actorNombre: perfil?.nombrecompleto ?? '',
            motivo,
            cliente,
        });

        return guardada;
    }

    /** Cierra una cita propia ya atendida desde la agenda de la profesional. */
    async completarCitaDeProfesional(id, idUsuario) {
        const { cita } = await this.#obtenerCitaDeProfesional(id, idUsuario, 'completar');

        cita.completar();
        const guardada = await this.citaRepositorio.guardar(cita);

        await this.#notificar(guardada, TipoNotificacion.CITA_COMPLETADA, {
            actorRol: RolUsuario.PROFESIONAL,
            actorNombre: cita.profesional?.nombre ?? '',
            omitirProfesional: true,
            cliente: await this.#clienteDe(guardada),
        });

        return guardada;
    }

    /** Registra la inasistencia desde la agenda de la profesional. */
    async marcarNoAsistidaDeProfesional(id, idUsuario) {
        const { cita } = await this.#obtenerCitaDeProfesional(
            id,
            idUsuario,
            'marcar como no asistida'
        );

        cita.marcarNoAsistida();
        const guardada = await this.citaRepositorio.guardar(cita);

        await this.#notificar(guardada, TipoNotificacion.CITA_NO_ASISTIDA, {
            actorRol: RolUsuario.PROFESIONAL,
            actorNombre: cita.profesional?.nombre ?? '',
            omitirProfesional: true,
            cliente: await this.#clienteDe(guardada),
        });

        return guardada;
    }

    async obtenerCitaPorToken(token) {
        if (!token || typeof token !== 'string') {
            throw new ValidationError("El enlace de la cita es requerido");
        }

        const cita = await this.citaRepositorio.obtenerCitaPorTokenHash(this.hashToken(token));
        if (!cita) {
            throw new NotFoundError("Enlace de cita no válido");
        }

        return cita;
    }

    async cancelarCitaPorToken(token, motivo) {
        this.validarMotivo(motivo);
        const cita = await this.obtenerCitaPorToken(token);
        cita.cancelar(RolUsuario.CLIENTE, motivo);
        const guardada = await this.citaRepositorio.guardar(cita);
        const cliente = await this.#clienteDe(guardada);

        await this.#notificar(guardada, TipoNotificacion.CITA_CANCELADA, {
            actorRol: RolUsuario.CLIENTE,
            motivo,
            cliente,
        });

        return guardada;
    }

    async actualizarCita(id, datosActualizados) {
        if (!id) {
            throw new ValidationError("El id de la cita es requerido");
        }
        if (!datosActualizados) {
            throw new ValidationError("Los datos de la cita son requeridos");
        }

        const citaExistente = await this.obtenerCitaPorId(id);
        if (!citaExistente.esEditable()) {
            throw new ConflictError("Solo se pueden actualizar citas en estado confirmada");
        }

        const camposPermitidos = ["fecha", "horaInicio", "horaFin"];
        const camposNoPermitidos = Object.keys(datosActualizados).filter(
            (campo) => !camposPermitidos.includes(campo)
        );

        if (camposNoPermitidos.length > 0) {
            throw new ValidationError(
                `Por ahora solo se puede reprogramar la cita. Campos no permitidos: ${camposNoPermitidos.join(", ")}`
            );
        }

        return await this.reprogramarCita(id, {
            nuevaFecha: datosActualizados.fecha,
            nuevaHoraInicio: datosActualizados.horaInicio,
            nuevaHoraFin: datosActualizados.horaFin,
        });
    }

    async eliminarCita(id) {
        if (!id) {
            throw new ValidationError("El id de la cita es requerido");
        }

        await this.obtenerCitaPorId(id);
        return await this.citaRepositorio.eliminarCita(id);
    }

    // --- Métodos que ejecutan reglas de negocio sobre el documento de dominio ---

    async cancelarCita(id, { rolUsuario, motivo } = {}) {
        if (!Object.values(RolUsuario).includes(rolUsuario)) {
            throw new ValidationError("El rol de quien cancela no es válido");
        }
        this.validarMotivo(motivo);

        const cita = await this.obtenerCitaPorId(id);

        cita.cancelar(rolUsuario, motivo);
        const guardada = await this.citaRepositorio.guardar(cita);
        const cliente = await this.#clienteDe(guardada);

        await this.#notificar(guardada, TipoNotificacion.CITA_CANCELADA, {
            actorRol: rolUsuario,
            motivo,
            cliente,
        });

        return guardada;
    }

    async reprogramarCita(id, { nuevaFecha, nuevaHoraInicio } = {}) {
        const cita = await this.obtenerCitaPorId(id);

        if (!nuevaFecha || !nuevaHoraInicio) {
            throw new ValidationError("Se requiere nueva fecha y hora de inicio para reprogramar");
        }

        if (!Hora.esValida(nuevaHoraInicio)) {
            throw new ValidationError("La nueva hora de inicio debe tener formato HH:mm");
        }

        const servicio = await this.servicioRepositorio.obtenerServicioPorId(cita.idServicio);
        if (!servicio) {
            throw new NotFoundError(`Servicio con id ${cita.idServicio} no encontrado`);
        }

        let nuevaHoraFin;
        try {
            nuevaHoraFin = servicio.calcularHoraFin(nuevaHoraInicio);
        } catch (error) {
            throw new ValidationError(error.message);
        }

        const anterior = this.#datosAnteriores(cita);
        cita.reprogramar(nuevaFecha, nuevaHoraInicio, nuevaHoraFin);

        const citasDelDia = await this.citaRepositorio.obtenerCitasConfirmadasPorProfesionalYFecha(
            cita.idProfesional,
            cita.fecha,
            Fecha.finDelDia(nuevaFecha)
        );

        const citaSolapada = citasDelDia.find(
            (existente) =>
                String(existente._id) !== String(cita._id) &&
                cita.seSolapaCon(existente)
        );

        if (citaSolapada) {
            throw new ConflictError("El profesional ya tiene una cita confirmada en ese horario");
        }

        const guardada = await this.citaRepositorio.guardar(cita);
        await this.#notificar(guardada, TipoNotificacion.CITA_REPROGRAMADA, {
            actorRol: RolUsuario.ADMINISTRADOR,
            anterior,
            cliente: await this.#clienteDe(guardada),
        });

        return guardada;
    }

    async completarCita(id) {
        const cita = await this.obtenerCitaPorId(id);

        cita.completar();
        const guardada = await this.citaRepositorio.guardar(cita);

        await this.#notificar(guardada, TipoNotificacion.CITA_COMPLETADA, {
            actorRol: RolUsuario.ADMINISTRADOR,
            cliente: await this.#clienteDe(guardada),
        });

        return guardada;
    }

    async marcarNoAsistida(id) {
        const cita = await this.obtenerCitaPorId(id);

        cita.marcarNoAsistida();
        const guardada = await this.citaRepositorio.guardar(cita);

        await this.#notificar(guardada, TipoNotificacion.CITA_NO_ASISTIDA, {
            actorRol: RolUsuario.ADMINISTRADOR,
            cliente: await this.#clienteDe(guardada),
        });

        return guardada;
    }
}
