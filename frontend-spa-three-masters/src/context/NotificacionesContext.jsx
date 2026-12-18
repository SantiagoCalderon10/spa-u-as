import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';
import {
  eliminarNotificacion,
  eliminarNotificacionesLeidas,
  getNotificaciones,
  marcarNotificacionLeida,
  marcarTodasLeidas,
} from '../api/notificacionService';
import { useAuth } from './AuthContext';

const NotificacionesContext = createContext(null);

const INTERVALO = 45_000;

export function NotificacionesProvider({ children }) {
  const { usuario, autenticado } = useAuth();
  const { pathname } = useLocation();

  const [items, setItems] = useState([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const idUsuario = usuario?._id;

  const recargar = useCallback(
    async (signal) => {
      if (!autenticado) {
        setItems([]);
        setNoLeidas(0);
        return;
      }

      setCargando(true);
      try {
        const datos = await getNotificaciones({ signal });
        if (signal?.aborted) return;
        setItems(Array.isArray(datos?.items) ? datos.items : []);
        setNoLeidas(Number(datos?.noLeidas) || 0);
        setError('');
      } catch {
        if (!signal?.aborted) setError('No pudimos cargar tus avisos.');
      } finally {
        if (!signal?.aborted) setCargando(false);
      }
    },
    [autenticado]
  );

  useEffect(() => {
    if (!autenticado || !idUsuario) {
      setItems([]);
      setNoLeidas(0);
      return undefined;
    }

    const control = new AbortController();
    recargar(control.signal);

    const intervalo = setInterval(() => recargar(), INTERVALO);
    const alVolver = () => {
      if (document.visibilityState === 'visible') recargar();
    };
    document.addEventListener('visibilitychange', alVolver);

    return () => {
      control.abort();
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [autenticado, idUsuario, pathname, recargar]);

  const marcarLeida = useCallback(
    async (id) => {
      const aviso = items.find((notificacion) => notificacion._id === id);
      if (!aviso || aviso.leida) return;

      setItems((previas) =>
        previas.map((notificacion) =>
          notificacion._id === id ? { ...notificacion, leida: true } : notificacion
        )
      );
      setNoLeidas((previo) => Math.max(0, previo - 1));

      try {
        await marcarNotificacionLeida(id);
      } catch {
        recargar();
      }
    },
    [items, recargar]
  );

  const marcarTodas = useCallback(async () => {
    if (noLeidas === 0) return;
    setItems((previas) => previas.map((aviso) => ({ ...aviso, leida: true })));
    setNoLeidas(0);

    try {
      await marcarTodasLeidas();
    } catch {
      recargar();
    }
  }, [noLeidas, recargar]);

  const eliminarAviso = useCallback(
    async (id) => {
      const aviso = items.find((notificacion) => notificacion._id === id);
      if (!aviso) return;

      setItems((previas) => previas.filter((notificacion) => notificacion._id !== id));
      if (!aviso.leida) setNoLeidas((previo) => Math.max(0, previo - 1));

      try {
        await eliminarNotificacion(id);
      } catch {
        recargar();
      }
    },
    [items, recargar]
  );

  const limpiarLeidas = useCallback(async () => {
    const tieneLeidas = items.some((aviso) => aviso.leida);
    if (!tieneLeidas) return;

    setItems((previas) => previas.filter((aviso) => !aviso.leida));

    try {
      await eliminarNotificacionesLeidas();
    } catch {
      recargar();
    }
  }, [items, recargar]);

  const valor = useMemo(
    () => ({
      items,
      noLeidas,
      cargando,
      error,
      recargar,
      marcarLeida,
      marcarTodas,
      eliminarAviso,
      limpiarLeidas,
    }),
    [items, noLeidas, cargando, error, recargar, marcarLeida, marcarTodas, eliminarAviso, limpiarLeidas]
  );

  return (
    <NotificacionesContext.Provider value={valor}>
      {children}
    </NotificacionesContext.Provider>
  );
}

export function useNotificaciones() {
  const contexto = useContext(NotificacionesContext);
  if (!contexto) {
    throw new Error('useNotificaciones debe usarse dentro de NotificacionesProvider');
  }
  return contexto;
}
