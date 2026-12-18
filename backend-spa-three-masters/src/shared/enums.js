export const EstadoCita = Object.freeze({
  CONFIRMADA: 'confirmada',
  CANCELADA: 'cancelada',
  COMPLETADA: 'completada',
  NO_ASISTIO: 'no_asistio',
});

export const RolUsuario = Object.freeze({
  CLIENTE: 'cliente',
  PROFESIONAL: 'profesional',
  ADMINISTRADOR: 'administrador',
});

/** Eventos que generan un aviso dentro de la aplicación. */
export const TipoNotificacion = Object.freeze({
  CITA_NUEVA: 'cita_nueva',
  CITA_CANCELADA: 'cita_cancelada',
  CITA_REPROGRAMADA: 'cita_reprogramada',
  CITA_COMPLETADA: 'cita_completada',
  CITA_NO_ASISTIDA: 'cita_no_asistida',
});

/**
 * Temas visuales disponibles para cada negocio.
 * Los valores deben coincidir con `PRESETS` en
 * `frontend-spa-three-masters/src/utils/tema.js`.
 */
export const PresetTema = Object.freeze({
  WINE: 'wine',
  ROSE: 'rose',
  EMERALD: 'emerald',
  NAVY: 'navy',
  AMBER: 'amber',
});

