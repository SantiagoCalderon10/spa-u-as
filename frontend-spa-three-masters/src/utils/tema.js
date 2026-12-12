/**
 * Sistema de temas por negocio.
 *
 * Cada negocio elige uno de los presets disponibles (vino, rosa, esmeralda,
 * azul marino o ámbar) y este módulo lo traduce a las variables CSS que ya usa
 * toda la aplicación: landing pública, catálogo, hero, navegación y panel de
 * administración.
 *
 * Reglas de diseño:
 *  - El preset define únicamente color. Nunca textos, imágenes ni tipografías.
 *  - Cada preset declara 21 colores base; de ahí salen los ~45 tokens del
 *    sistema, así que no hay que tocar los módulos CSS para re-tematizar.
 *  - Los colores claros (`textoClaro`, `textoClaroSuave`, `crema`) son texto
 *    sobre fondos oscuros: no los cambies por tonos medios o se pierde el
 *    contraste de la landing.
 */

export const PRESET_POR_DEFECTO = 'wine';

export const PRESETS = Object.freeze({
  wine: {
    etiqueta: 'Vino',
    primario: '#a33e59',
    primarioOscuro: '#882f47',
    primarioTenue: '#f4eaec',
    primarioClaro: '#d4a0b0',
    secundario: '#783e50',
    secundarioOscuro: '#5e2742',
    tinta: '#28111f',
    tintaProfunda: '#3d1e2b',
    // Acento de contraste: latón cálido contra el vino. Aporta el segundo
    // matiz de la paleta (antetítulos, iconos, reglas y numeración).
    acento: '#8a6116',
    superficie: '#faf6f4',
    superficieAlt: '#f3ece8',
    arena: '#f4eee6',
    crema: '#fff7fa',
    borde: '#e5dad4',
    bordeHover: '#c4b0a7',
    texto: '#3c3037',
    textoTitulo: '#20131b',
    textoSuave: '#64565e',
    textoClaro: '#cbb7be',
    textoClaroSuave: '#8a6570',
  },
  rose: {
    etiqueta: 'Rosa',
    primario: '#b5436b',
    primarioOscuro: '#93304f',
    primarioTenue: '#fbecf1',
    primarioClaro: '#e7aac0',
    secundario: '#9c3457',
    secundarioOscuro: '#7a2743',
    tinta: '#2c1120',
    tintaProfunda: '#43182e',
    // Terracota: contrapunto cálido y terroso al rosa.
    acento: '#9a5838',
    superficie: '#fdf7f9',
    superficieAlt: '#f9edf2',
    arena: '#fbf0f4',
    crema: '#fff7fb',
    borde: '#eedbe3',
    bordeHover: '#d5b2c1',
    texto: '#43323a',
    textoTitulo: '#26121d',
    textoSuave: '#6d5862',
    textoClaro: '#e0c3cf',
    textoClaroSuave: '#a8838f',
  },
  emerald: {
    etiqueta: 'Esmeralda',
    primario: '#1f7a5c',
    primarioOscuro: '#145c45',
    primarioTenue: '#e7f3ee',
    primarioClaro: '#9ecdb9',
    secundario: '#196a50',
    secundarioOscuro: '#114d3a',
    tinta: '#10251d',
    tintaProfunda: '#17352a',
    // Latón dorado: el contraste cálido clásico del verde esmeralda.
    acento: '#7c5c14',
    superficie: '#f5faf7',
    superficieAlt: '#e9f2ed',
    arena: '#eef6f1',
    crema: '#f7fdfa',
    borde: '#d7e6dd',
    bordeHover: '#b1ccbe',
    texto: '#2f3f38',
    textoTitulo: '#12251d',
    textoSuave: '#5a6d64',
    textoClaro: '#b6cdc2',
    textoClaroSuave: '#7d9a8d',
  },
  navy: {
    etiqueta: 'Azul marino',
    primario: '#2e4a7d',
    primarioOscuro: '#22385e',
    primarioTenue: '#e8eef7',
    primarioClaro: '#a9bcd8',
    secundario: '#27406d',
    secundarioOscuro: '#1b2e4f',
    tinta: '#101a2b',
    tintaProfunda: '#182742',
    // Cobre: complementa el azul frío con un cálido sofisticado.
    acento: '#8f5c35',
    superficie: '#f6f8fb',
    superficieAlt: '#eaeff6',
    arena: '#eff4fa',
    crema: '#f9fbff',
    borde: '#d8e0ea',
    bordeHover: '#b3c2d4',
    texto: '#313b4a',
    textoTitulo: '#131c2b',
    textoSuave: '#5c6675',
    textoClaro: '#bfc9d9',
    textoClaroSuave: '#8592a6',
  },
  amber: {
    etiqueta: 'Ámbar',
    primario: '#8a5a1e',
    primarioOscuro: '#6f4816',
    primarioTenue: '#f8efe1',
    primarioClaro: '#dfc08c',
    secundario: '#7a4f1a',
    secundarioOscuro: '#5f3d13',
    tinta: '#2b1d0c',
    tintaProfunda: '#40290f',
    // Verde petróleo: complementario del ámbar, evita la paleta monótona.
    acento: '#2a6a61',
    superficie: '#fdfaf4',
    superficieAlt: '#f7f0e4',
    arena: '#f9f2e5',
    crema: '#fffdf7',
    borde: '#e9ddc9',
    bordeHover: '#d4c0a1',
    texto: '#43382a',
    textoTitulo: '#2a1e10',
    textoSuave: '#6d6252',
    textoClaro: '#d8c8ab',
    textoClaroSuave: '#a2937a',
  },
});

/** Lista lista para pintar selectores de tema con su muestra de color. */
export function listarPresets() {
  return Object.entries(PRESETS).map(([id, preset]) => ({
    id,
    etiqueta: preset.etiqueta,
    primario: preset.primario,
    secundario: preset.secundario,
    acento: preset.acento,
    tinta: preset.tinta,
    superficie: preset.superficie,
  }));
}

export function esPresetValido(preset) {
  return Object.hasOwn(PRESETS, String(preset ?? '').toLowerCase());
}

export function resolverPreset(preset) {
  const clave = String(preset ?? '').toLowerCase();
  return PRESETS[clave] ?? PRESETS[PRESET_POR_DEFECTO];
}

/** Convierte un color hex a rgba() para sombras y superficies translúcidas. */
function aRgba(hex, alfa) {
  const limpio = String(hex).replace('#', '');
  const completo =
    limpio.length === 3
      ? limpio
          .split('')
          .map((caracter) => caracter + caracter)
          .join('')
      : limpio;

  const numero = Number.parseInt(completo, 16);
  const rojo = (numero >> 16) & 255;
  const verde = (numero >> 8) & 255;
  const azul = numero & 255;

  return `rgba(${rojo}, ${verde}, ${azul}, ${alfa})`;
}

/**
 * Traduce un preset a todas las variables CSS del sistema.
 * Devuelve un objeto `{ '--token': 'valor' }` sin tocar el DOM.
 */
export function variablesDeTema(preset) {
  const p = resolverPreset(preset);

  return {
    // ------------------------------------------------ Marca
    '--color-brand-primary': p.primario,
    '--color-brand-primary-hover': p.primarioOscuro,
    '--color-brand-plum': p.tinta,
    '--color-brand-accent': p.acento,
    '--color-brand-soft': p.primarioTenue,

    // ------------------------------------------------ Superficies y bordes
    '--color-surface-page': p.superficie,
    '--color-surface-card': '#ffffff',
    '--color-surface-subtle': p.superficieAlt,
    '--color-border-subtle': p.borde,
    '--color-border-hover': p.bordeHover,

    // ------------------------------------------------ Texto
    '--color-text-title': p.textoTitulo,
    '--color-text-body': p.texto,
    '--color-text-muted': p.textoSuave,
    '--color-text-inverse': '#ffffff',

    // ------------------------------------------------ Sombras
    '--shadow-subtle': `0 4px 16px ${aRgba(p.tinta, 0.05)}`,
    '--shadow-elevated': `0 10px 30px ${aRgba(p.tinta, 0.09)}`,
    '--shadow-floating': `0 20px 48px ${aRgba(p.tinta, 0.13)}`,

    // ------------------------------------------------ Catálogo público
    '--catalog-surface': '#ffffff',
    '--catalog-ink': p.tintaProfunda,
    '--catalog-wine': p.secundario,
    '--catalog-muted': p.textoSuave,
    '--catalog-border': p.borde,

    // ------------------------------------------------ Hero y pilares
    '--hero-ink': p.tinta,
    '--hero-cream': p.crema,
    '--hero-rose': p.primario,
    '--hero-rose-soft': p.primarioClaro,
    '--hero-rose-muted': p.textoClaro,
    '--hero-footer': p.textoClaroSuave,
    '--hero-plum': p.tintaProfunda,
    '--hero-sand': p.arena,

    // Cortina (velo), destello y degradado de respaldo del hero. Antes eran
    // tonos vino fijos; ahora derivan de la tinta y el primario del preset para
    // que la portada cambie de color con el negocio.
    '--hero-veil-strong': aRgba(p.tinta, 1),
    '--hero-veil-mid': aRgba(p.tinta, 0.63),
    '--hero-veil-soft': aRgba(p.tinta, 0.53),
    '--hero-veil-clear': aRgba(p.tinta, 0),
    '--hero-glow': `color-mix(in srgb, ${p.primario} 55%, ${p.tinta})`,
    // Destello cálido con el acento: rompe el degradado monocromo.
    '--hero-glow-warm': `color-mix(in srgb, ${p.acento} 38%, ${p.tinta})`,
    '--hero-gradient-start': p.tinta,
    '--hero-gradient-mid': p.tintaProfunda,
    '--hero-gradient-end': p.secundario,

    // ------------------------------------------------ Navegación pública
    '--nav-surface': aRgba(p.superficie, 0.94),
    '--nav-border': p.borde,
    '--nav-ink': p.tintaProfunda,
    '--nav-accent': p.secundario,

    // ------------------------------------------------ Secciones de la landing
    '--landing-surface': p.arena,
    // Superficie alterna para romper la monotonía: arena con un tinte del
    // primario, más cálida/viva que un neutro plano.
    '--landing-surface-alt': `color-mix(in srgb, ${p.arena} 82%, ${p.primarioTenue})`,
    '--landing-plum': p.tintaProfunda,
    // Texto de acento sobre fondos oscuros: se aclara un punto para conservar
    // la luminosidad del rosa suave original de la landing.
    '--landing-rose-soft': `color-mix(in srgb, ${p.primarioClaro} 70%, white)`,
    '--landing-cream': p.crema,
    '--landing-muted': p.textoClaro,
    // Acento de contraste (segundo color) para antetítulos, iconos y detalles.
    '--landing-accent': p.acento,
    // Versión clara del acento para fondos oscuros (hero/pilares/bandas).
    '--landing-accent-on-dark': `color-mix(in srgb, ${p.acento} 42%, ${p.crema})`,
    '--landing-accent-soft': `color-mix(in srgb, ${p.acento} 12%, ${p.arena})`,
    '--landing-accent-border': `color-mix(in srgb, ${p.acento} 35%, ${p.borde})`,

    // ------------------------------------------------ Fondos y tonos compartidos
    // Relleno de las fotos que aún no se han subido (antes: degradado vino fijo).
    '--foto-vacia': `linear-gradient(135deg, ${p.primarioTenue} 0%, ${p.primarioClaro} 100%)`,
    '--foto-vacia-catalogo': `linear-gradient(135deg, ${p.primarioTenue} 0%, ${p.superficieAlt} 100%)`,
    // Superficies, bordes y textos neutros que estaban fijos en los CSS.
    '--tone-surface': '#ffffff',
    '--tone-surface-warm': p.superficie,
    '--tone-surface-soft': p.arena,
    '--tone-tint': p.primarioTenue,
    '--tone-tint-strong': p.superficieAlt,
    '--tone-border': p.borde,
    '--tone-border-strong': p.bordeHover,
    '--tone-text': p.texto,
    '--tone-text-muted': p.textoSuave,
    '--tone-text-subtle': `color-mix(in srgb, ${p.textoSuave} 72%, ${p.borde})`,
    // Sombras y anillos de marca (antes rgba() del vino original).
    '--tone-shadow-brand': aRgba(p.secundario, 0.16),
    '--tone-shadow-brand-strong': aRgba(p.secundario, 0.24),
    '--tone-shadow-brand-xs': `0 3px 8px ${aRgba(p.secundario, 0.2)}`,
    '--tone-shadow-brand-sm': `0 4px 12px ${aRgba(p.secundario, 0.16)}`,
    '--tone-shadow-brand-md': `0 9px 20px ${aRgba(p.secundario, 0.24)}`,
    '--tone-shadow-brand-pill': `0 6px 14px ${aRgba(p.secundario, 0.22)}`,
    '--tone-ring-brand': `0 0 0 3px ${aRgba(p.secundario, 0.12)}`,
    '--tone-ring-strong': `0 0 0 3px ${aRgba(p.primario, 0.14)}`,

    // ------------------------------------------------ Panel de administración
    '--admin-bg': p.superficieAlt,
    '--admin-surface': '#ffffff',
    '--admin-sidebar-from': '#ffffff',
    '--admin-sidebar-to': p.primarioTenue,
    '--admin-primary': p.secundario,
    '--admin-primary-dark': p.secundarioOscuro,
    '--admin-text': p.texto,
    '--admin-text-muted': p.textoSuave,
    '--admin-text-subtle': p.textoSuave,
    '--admin-border': p.borde,
    '--admin-table-head': p.superficieAlt,
    '--admin-accent-soft': p.primarioTenue,
    '--admin-accent-border': p.primarioClaro,
    '--admin-neutral-bg': p.superficieAlt,
    '--admin-neutral-text': p.textoSuave,
    // Controles de formulario (antes: #fbfaf9, #e2dbd7, #d3c9c6 y rgba vino)
    '--admin-field-bg': `color-mix(in srgb, ${p.superficieAlt} 60%, white)`,
    '--admin-field-border': p.borde,
    '--admin-field-border-hover': p.bordeHover,
    '--admin-field-placeholder': `color-mix(in srgb, ${p.textoSuave} 62%, ${p.borde})`,
    '--admin-focus-ring': `0 0 0 3px ${aRgba(p.secundario, 0.12)}`,
    '--admin-focus-ring-soft': `0 0 0 3px ${aRgba(p.secundario, 0.1)}`,
    '--admin-shadow-button': `0 2px 6px ${aRgba(p.secundarioOscuro, 0.18)}`,
    '--admin-shadow-button-hover': `0 5px 14px ${aRgba(p.secundarioOscuro, 0.24)}`,
    '--admin-shadow-active': `0 4px 10px ${aRgba(p.secundarioOscuro, 0.25)}`,
    '--admin-shadow-floating': `0 24px 60px ${aRgba(p.tinta, 0.2)}`,

    // ------------------------------------------------ Detalles globales
    '--color-selection-bg': p.primarioClaro,
    '--color-selection-text': p.tinta,
    '--scrollbar-thumb': p.bordeHover,
    '--scrollbar-thumb-hover': p.textoSuave,
  };
}

/**
 * Mantiene el color de la barra del navegador (y de la ventana instalada)
 * sincronizado con el preset del negocio. El manifiesto PWA trae el vino de
 * fábrica como respaldo; al cargar la configuración real esto lo corrige.
 */
export function sincronizarColorDeNavegador(color, doc) {
  const documento =
    doc ?? (typeof document !== 'undefined' ? document : null);
  if (!documento || !color) return;

  let etiqueta = documento.querySelector('meta[name="theme-color"]');
  if (!etiqueta) {
    etiqueta = documento.createElement('meta');
    etiqueta.setAttribute('name', 'theme-color');
    documento.head.appendChild(etiqueta);
  }

  etiqueta.setAttribute('content', color);
}

/**
 * Aplica el tema escribiendo las variables en el elemento raíz.
 * Devuelve las variables aplicadas para poder probarlo sin DOM.
 */
export function aplicarTema(preset, raiz) {
  const destino =
    raiz ?? (typeof document !== 'undefined' ? document.documentElement : null);
  if (!destino) return {};

  const variables = variablesDeTema(preset);
  for (const [nombre, valor] of Object.entries(variables)) {
    destino.style.setProperty(nombre, valor);
  }

  sincronizarColorDeNavegador(resolverPreset(preset).primario);

  return variables;
}
