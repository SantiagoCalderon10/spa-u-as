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

