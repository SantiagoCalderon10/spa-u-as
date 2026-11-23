import { useCallback, useLayoutEffect, useId, useRef, useState } from 'react';
import styles from './TextoExpandible.module.css';

/**
 * Texto limitado a varias líneas con control «Leer más» sólo cuando hace falta.
 *
 * El botón detiene la propagación del clic para poder usarse dentro de tarjetas
 * seleccionables (por ejemplo, la elección de servicio del agendamiento) sin
 * disparar la acción del contenedor.
 *
 * @param {object} props
 * @param {string} props.texto Contenido a mostrar.
 * @param {number} [props.lineas=2] Líneas visibles mientras está recortado.
 * @param {string} [props.className] Clase externa para heredar tipografía y color.
 */
export default function TextoExpandible({
  texto,
  lineas = 2,
  className = '',
  etiquetaMas = 'Leer más',
  etiquetaMenos = 'Ver menos',
}) {
  const idTexto = useId();
  const referencia = useRef(null);
  const [expandido, setExpandido] = useState(false);
  const [desborda, setDesborda] = useState(false);

  const medir = useCallback(() => {
    const elemento = referencia.current;
    if (!elemento || expandido) return;
    setDesborda(elemento.scrollHeight > elemento.clientHeight + 1);
  }, [expandido]);

  useLayoutEffect(() => {
    medir();
  }, [medir, texto, lineas]);

  useLayoutEffect(() => {
    const elemento = referencia.current;
    if (!elemento || typeof ResizeObserver === 'undefined') return undefined;

    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [medir]);

  if (!texto) return null;

  return (
    <span className={`${styles.contenedor} ${className}`.trim()}>
      <span
        ref={referencia}
        id={idTexto}
        className={`${styles.texto} ${expandido ? '' : styles.recortado}`.trim()}
        style={expandido ? undefined : { '--lineas-texto': lineas }}
      >
        {texto}
      </span>
      {desborda && (
        <button
          type="button"
          className={styles.control}
          aria-expanded={expandido}
          aria-controls={idTexto}
          onClick={(evento) => {
            evento.stopPropagation();
            setExpandido((valor) => !valor);
          }}
        >
          {expandido ? etiquetaMenos : etiquetaMas}
        </button>
      )}
    </span>
  );
}
