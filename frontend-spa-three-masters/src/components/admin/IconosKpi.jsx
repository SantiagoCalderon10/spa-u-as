/**
 * Iconos SVG para las cifras de resumen del panel.
 *
 * Comparten trazo, grosor y tamaño con los que ya usa el módulo de servicios.
 * El color se hereda (`currentColor`) y se define en AdminPage.module.css.
 */

function Icono({ children }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function IconoCalendario() {
  return (
    <Icono>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </Icono>
  );
}

export function IconoCheckCirculo() {
  return (
    <Icono>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.3 2.6 2.6L16.5 9" />
    </Icono>
  );
}

export function IconoCheckDoble() {
  return (
    <Icono>
      <path d="m2.5 12.5 4 4 7-8" />
      <path d="m10 16.5 2 2 9.5-10" />
    </Icono>
  );
}

export function IconoMoneda() {
  return (
    <Icono>
      <circle cx="12" cy="12" r="9" />
      <path d="M15 8.8c-.8-.9-1.9-1.4-3.2-1.4-1.8 0-3 1-3 2.3 0 3.1 6.4 1.2 6.4 4.4 0 1.4-1.3 2.5-3.3 2.5-1.5 0-2.8-.6-3.6-1.6" />
      <path d="M12 5.5v13" />
    </Icono>
  );
}

export function IconoSol() {
  return (
    <Icono>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Icono>
  );
}

export function IconoCategoria() {
  return (
    <Icono>
      <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
      <path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
    </Icono>
  );
}

export function IconoPausa() {
  return (
    <Icono>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 9v6M14 9v6" />
    </Icono>
  );
}

export function IconoDestello() {
  return (
    <Icono>
      <path d="M13.5 2.5 5 13h6l-.5 8.5L19 11h-6l.5-8.5Z" />
    </Icono>
  );
}

export function IconoLista() {
  return (
    <Icono>
      <path d="M9 6h12M9 12h12M9 18h12" />
      <path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
    </Icono>
  );
}

export function IconoReloj() {
  return (
    <Icono>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 1.9" />
    </Icono>
  );
}

export function IconoEquipo() {
  return (
    <Icono>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20v-1.5A4.5 4.5 0 0 1 7.5 14h3A4.5 4.5 0 0 1 15 18.5V20" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M17.5 14.4A4.5 4.5 0 0 1 21 18.5V20" />
    </Icono>
  );
}

export function IconoVincular() {
  return (
    <Icono>
      <circle cx="8" cy="8" r="3.2" />
      <path d="M2.5 19v-1.2A4.3 4.3 0 0 1 6.8 13.5h2.4a4.3 4.3 0 0 1 3.3 1.5" />
      <path d="M15 14.5h6M18 11.5v6" />
    </Icono>
  );
}
