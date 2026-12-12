import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { enviarMensajeChatbot } from '../../api/chatbotService';
import { CHATBOT } from '../../content/chatbot';
import { useConfiguracion } from '../../context/ConfiguracionContext';
import { mensajeDeError } from '../../utils/catalogo';
import styles from './ChatbotFlotante.module.css';

let consecutivo = 0;

function crearMensaje(autor, texto, acciones = []) {
  consecutivo += 1;
  return { id: consecutivo, autor, texto, acciones };
}

export default function ChatbotFlotante() {
  const { contenido } = useConfiguracion();
  const whatsapp = contenido.contacto.telefono.whatsapp;
  const saludo = CHATBOT.saludo.replace('{negocio}', contenido.marca.nombre);
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState(() => [
    crearMensaje(
      'bot',
      CHATBOT.saludo,
      CHATBOT.opciones.map((opcion) => ({ etiqueta: opcion, tipo: 'mensaje', valor: opcion }))
    ),
  ]);
  const [entrada, setEntrada] = useState('');
  const [cargando, setCargando] = useState(false);
  const navigate = useNavigate();
  const finHistorial = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const cerrarConEscape = (evento) => {
      if (evento.key === 'Escape') setAbierto(false);
    };
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [abierto]);

  useEffect(() => {
    if (abierto) finHistorial.current?.scrollIntoView({ block: 'end' });
  }, [abierto, mensajes, cargando]);

  async function enviar(texto) {
    const contenido = String(texto ?? '').trim();
    if (!contenido || cargando) return;

    setMensajes((actuales) => [...actuales, crearMensaje('usuario', contenido)]);
    setEntrada('');
    setCargando(true);

    try {
      const respuesta = await enviarMensajeChatbot(contenido);
      setMensajes((actuales) => [
        ...actuales,
        crearMensaje('bot', respuesta.respuesta, respuesta.acciones ?? []),
      ]);
    } catch (error) {
      setMensajes((actuales) => [
        ...actuales,
        crearMensaje('bot', mensajeDeError(error, CHATBOT.error)),
      ]);
    } finally {
      setCargando(false);
    }
  }

  function ejecutarAccion(accion) {
    if (accion.tipo === 'ruta') {
      setAbierto(false);
      navigate(accion.valor);
      return;
    }
    if (accion.tipo === 'mensaje') enviar(accion.valor);
  }

  function renderAccion(accion, indice) {
    const clave = `${accion.tipo}-${indice}`;

    if (accion.tipo === 'whatsapp') {
      if (!whatsapp) return null;
      return (
        <a
          key={clave}
          className={styles.accion}
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
        >
          {accion.etiqueta}
        </a>
      );
    }

    return (
      <button
        key={clave}
        type="button"
        className={styles.accion}
        disabled={cargando && accion.tipo === 'mensaje'}
        onClick={() => ejecutarAccion(accion)}
      >
        {accion.etiqueta}
      </button>
    );
  }

  return (
    <div className={styles.contenedor}>
      {abierto && (
        <section id="chatbot-panel" className={styles.panel} aria-label={CHATBOT.titulo}>
          <header className={styles.cabecera}>
            <div>
              <p className={styles.antetitulo}>Estamos para ayudarte</p>
              <h2 className={styles.titulo}>{CHATBOT.titulo}</h2>
            </div>
            <button
              type="button"
              className={styles.cerrar}
              aria-label="Cerrar asistente"
              onClick={() => setAbierto(false)}
            >
              ×
            </button>
          </header>

          <div className={styles.historial} role="log" aria-live="polite">
            {mensajes.map((mensaje) => (
              <div
                key={mensaje.id}
                className={`${styles.burbuja} ${
                  mensaje.autor === 'usuario' ? styles.usuario : styles.bot
                }`}
              >
                <p className={styles.texto}>
                  {mensaje.texto === CHATBOT.saludo ? saludo : mensaje.texto}
                </p>
                {mensaje.acciones.length > 0 && (
                  <div className={styles.acciones}>
                    {mensaje.acciones.map(renderAccion)}
                  </div>
                )}
              </div>
            ))}
            {cargando && <p className={styles.escribiendo}>{CHATBOT.escribiendo}</p>}
            <div ref={finHistorial} />
          </div>

          <form
            className={styles.formulario}
            onSubmit={(evento) => {
              evento.preventDefault();
              enviar(entrada);
            }}
          >
            <input
              className={styles.campo}
              type="text"
              value={entrada}
              maxLength={300}
              placeholder="Escribe tu pregunta…"
              aria-label="Escribe tu pregunta para el asistente"
              onChange={(evento) => setEntrada(evento.target.value)}
            />
            <button
              className={styles.enviar}
              type="submit"
              aria-label="Enviar mensaje"
              disabled={cargando || !entrada.trim()}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 12h15M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={styles.disparador}
        aria-label={abierto ? 'Cerrar asistente' : 'Abrir asistente'}
        aria-expanded={abierto}
        aria-controls="chatbot-panel"
        onClick={() => setAbierto((valor) => !valor)}
      >
        {abierto ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path
              d="M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 19.5l1.3-4.2A7.5 7.5 0 1 1 20 11.5Z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M9 11.5h6M9 14.5h4" strokeLinecap="round" />
          </svg>
        )}
      </button>
    </div>
  );
}
