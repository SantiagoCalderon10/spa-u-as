import { useCallback, useEffect, useState } from 'react';
import {
  actualizarUsuario,
  crearUsuario,
  eliminarUsuario,
  getUsuarios,
} from '../api/usuarioService';
import { mensajeDeError } from '../utils/catalogo';

export function useUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async (signal) => {
    setCargando(true);
    setError('');

    try {
      const datos = await getUsuarios({ signal });
      setUsuarios(Array.isArray(datos) ? datos : []);
    } catch (err) {
      if (signal?.aborted) return;
      setError(mensajeDeError(err, 'No pudimos cargar las cuentas.'));
    } finally {
      if (!signal?.aborted) setCargando(false);
    }
  }, []);

  useEffect(() => {
    const control = new AbortController();
    cargar(control.signal);
    return () => control.abort();
  }, [cargar]);

  const crear = useCallback(async (datos) => {
    const usuario = await crearUsuario(datos);
    setUsuarios((previas) => [usuario, ...previas]);
    return usuario;
  }, []);

  const actualizar = useCallback(async (id, datos) => {
    const usuario = await actualizarUsuario(id, datos);
    setUsuarios((previas) => previas.map((item) => (item._id === id ? usuario : item)));
    return usuario;
  }, []);

  const eliminar = useCallback(async (id) => {
    await eliminarUsuario(id);
    setUsuarios((previas) => previas.filter((item) => item._id !== id));
  }, []);

  return { usuarios, cargando, error, recargar: cargar, crear, actualizar, eliminar };
}
