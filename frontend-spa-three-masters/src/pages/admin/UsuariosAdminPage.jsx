import { useCallback, useMemo, useState } from 'react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import Confirmacion from '../../components/admin/Confirmacion';
import UsuarioFormulario from '../../components/admin/UsuarioFormulario';
import { useAuth } from '../../context/AuthContext';
import { useUsuarios } from '../../hooks/useUsuarios';
import { mensajeDeError } from '../../utils/catalogo';
import {
  etiquetaRol,
  nombreUsuario,
  telefonoVisible,
  textoBusquedaUsuario,
} from '../../utils/usuarios';
import page from './AdminPage.module.css';
import styles from './UsuariosAdmin.module.css';

const FILTROS_ROL = [
  { valor: 'todos', etiqueta: 'Todos los roles' },
  { valor: 'cliente', etiqueta: 'Clientas' },
  { valor: 'profesional', etiqueta: 'Profesionales' },
  { valor: 'administrador', etiqueta: 'Administradores' },
];

const FILTROS_ESTADO = [
  { valor: 'todos', etiqueta: 'Todos los estados' },
  { valor: 'activo', etiqueta: 'Activas' },
  { valor: 'inactivo', etiqueta: 'Inactivas' },
];

function IconoBuscar() {
  return (
    <svg
      className={styles.iconoBusqueda}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function IconoUsuarios() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function IconoEscudo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 20 6v5c0 5.25-3.4 8.74-8 10-4.6-1.26-8-4.75-8-10V6l8-3Z" />
      <path d="m9 12 2 2 4-5" />
    </svg>
  );
}

function Esqueleto() {
  return (
    <div className={styles.esqueletoLista}>
      <p className={page.srOnly} role="status">Cargando cuentas…</p>
      {Array.from({ length: 5 }).map((_, indice) => (
        <div className={styles.esqueletoFila} key={indice} aria-hidden="true">
          <span className={`${page.esqueleto} ${styles.esqueletoNombre}`} />
          <span className={`${page.esqueleto} ${styles.esqueletoCorreo}`} />
          <span className={`${page.esqueleto} ${styles.esqueletoRol}`} />
          <span className={`${page.esqueleto} ${styles.esqueletoEstado}`} />
          <span className={`${page.esqueleto} ${styles.esqueletoAcciones}`} />
        </div>
      ))}
    </div>
  );
}

export default function UsuariosAdminPage() {
  const { usuario: sesion } = useAuth();
  const { usuarios, cargando, error, recargar, crear, actualizar, eliminar } = useUsuarios();
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [formulario, setFormulario] = useState(null);
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [cambiandoEstado, setCambiandoEstado] = useState('');
  const [aviso, setAviso] = useState(null);

  const esCuentaPropia = useCallback(
    (usuario) => String(usuario?._id) === String(sesion?._id),
    [sesion?._id]
  );

  const cerrarAviso = useCallback(() => setAviso(null), []);

  const ordenados = useMemo(
    () =>
      [...usuarios].sort((a, b) =>
        nombreUsuario(a).localeCompare(nombreUsuario(b), 'es')
      ),
    [usuarios]
  );

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    return ordenados.filter((usuario) => {
      if (filtroRol !== 'todos' && usuario.rol !== filtroRol) return false;
      if (filtroEstado === 'activo' && usuario.activo === false) return false;
      if (filtroEstado === 'inactivo' && usuario.activo !== false) return false;
      if (termino && !textoBusquedaUsuario(usuario).includes(termino)) return false;
      return true;
    });
  }, [ordenados, busqueda, filtroRol, filtroEstado]);

  const totalActivas = usuarios.filter((u) => u.activo !== false).length;
  const totalAdmins = usuarios.filter((u) => u.rol === 'administrador').length;
  const totalClientes = usuarios.filter((u) => u.rol === 'cliente').length;
  const hayFiltros = busqueda.trim() || filtroRol !== 'todos' || filtroEstado !== 'todos';

  const abrirNuevo = () => setFormulario({ usuario: null });
  const abrirEditar = (usuario) => setFormulario({ usuario });
  const cerrarFormulario = () => setFormulario(null);

  const guardar = async (datos) => {
    if (formulario?.usuario?._id) {
      await actualizar(formulario.usuario._id, datos);
      setAviso({ tipo: 'exito', mensaje: `Cuenta de «${datos.nombrecompleto}» actualizada.` });
    } else {
      await crear(datos);
      setAviso({ tipo: 'exito', mensaje: `Cuenta de «${datos.nombrecompleto}» creada.` });
    }
    setFormulario(null);
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;
    if (esCuentaPropia(porEliminar)) {
      setAviso({ tipo: 'error', mensaje: 'No puedes eliminar tu propia cuenta.' });
      setPorEliminar(null);
      return;
    }
    setEliminando(true);
    try {
      await eliminar(porEliminar._id);
      setAviso({ tipo: 'exito', mensaje: `La cuenta de «${nombreUsuario(porEliminar)}» fue eliminada.` });
      setPorEliminar(null);
    } catch (err) {
      setAviso({
        tipo: 'error',
        mensaje: mensajeDeError(err, 'No pudimos eliminar la cuenta.'),
      });
    } finally {
      setEliminando(false);
    }
  };

  const alternarEstado = async (usuario) => {
    if (esCuentaPropia(usuario) && usuario.activo !== false) {
      setAviso({
        tipo: 'error',
        mensaje: 'No puedes desactivar tu propia cuenta mientras tienes la sesión abierta.',
      });
      return;
    }

    const siguienteActivo = usuario.activo === false;
    setCambiandoEstado(usuario._id);
    try {
      await actualizar(usuario._id, { activo: siguienteActivo });
      setAviso({
        tipo: 'exito',
        mensaje: siguienteActivo
          ? `La cuenta de «${nombreUsuario(usuario)}» quedó activa.`
          : `La cuenta de «${nombreUsuario(usuario)}» quedó inactiva.`,
      });
    } catch (err) {
      setAviso({
        tipo: 'error',
        mensaje: mensajeDeError(err, 'No pudimos cambiar el estado de la cuenta.'),
      });
    } finally {
      setCambiandoEstado('');
    }
  };

  return (
    <div className={page.pagina}>
      <header className={page.cabecera}>
        <div className={page.tituloBloque}>
          <h1 className={page.titulo}>Cuentas y accesos</h1>
          <p className={page.intro}>
            Administra las cuentas registradas, sus roles y su acceso al sistema. Para profesionales
            nuevas, usa el módulo de Profesionales para crear perfil y cuenta juntos.
          </p>
        </div>

        <Boton variante="primario" onClick={abrirNuevo}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Nueva cuenta
        </Boton>
      </header>

      <dl className={page.resumen} aria-label="Resumen de cuentas">
        <div className={page.resumenItem}>
          <dt>Total cuentas</dt>
          <dd><IconoUsuarios />{usuarios.length}</dd>
        </div>
        <div className={page.resumenItem}>
          <dt>Activas</dt>
          <dd><IconoEscudo />{totalActivas}</dd>
        </div>
        <div className={page.resumenItem}>
          <dt>Administradoras</dt>
          <dd>{totalAdmins}</dd>
        </div>
        <div className={page.resumenItem}>
          <dt>Clientas</dt>
          <dd>{totalClientes}</dd>
        </div>
      </dl>

      <Aviso tipo={aviso?.tipo} mensaje={aviso?.mensaje} onCerrar={cerrarAviso} />

      {error && (
        <div className={page.errorCarga} role="alert">
          <div>
            <strong>No pudimos cargar las cuentas.</strong>
            <p>{error}</p>
          </div>
          <Boton tamano="sm" onClick={() => recargar()}>Reintentar</Boton>
        </div>
      )}

      <div className={styles.panel}>
        <div className={styles.herramientas}>
          <div className={styles.busqueda}>
            <IconoBuscar />
            <input
              type="search"
              className={styles.entradaBusqueda}
              placeholder="Buscar por nombre, correo o teléfono"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              aria-label="Buscar cuentas"
            />
          </div>

          <div className={styles.filtros}>
            <select
              className={styles.select}
              value={filtroRol}
              onChange={(evento) => setFiltroRol(evento.target.value)}
              aria-label="Filtrar por rol"
            >
              {FILTROS_ROL.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>{opcion.etiqueta}</option>
              ))}
            </select>

            <select
              className={styles.select}
              value={filtroEstado}
              onChange={(evento) => setFiltroEstado(evento.target.value)}
              aria-label="Filtrar por estado"
            >
              {FILTROS_ESTADO.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>{opcion.etiqueta}</option>
              ))}
            </select>
          </div>

          <p className={styles.conteo} aria-live="polite">
            {filtrados.length} {filtrados.length === 1 ? 'cuenta' : 'cuentas'}
          </p>
        </div>

        {cargando ? (
          <Esqueleto />
        ) : filtrados.length === 0 ? (
          <div className={page.vacio}>
            <h2 className={page.vacioTitulo}>
              {usuarios.length === 0 ? 'No hay cuentas registradas' : 'No hay resultados'}
            </h2>
            <p className={page.vacioTexto}>
              {usuarios.length === 0
                ? 'Las cuentas aparecerán aquí cuando alguien se registre o cuando crees una cuenta manualmente.'
                : 'Prueba con otro nombre, correo o cambia los filtros.'}
            </p>
            {hayFiltros && usuarios.length > 0 && (
              <div className={page.vacioAcciones}>
                <Boton
                  onClick={() => {
                    setBusqueda('');
                    setFiltroRol('todos');
                    setFiltroEstado('todos');
                  }}
                >
                  Limpiar filtros
                </Boton>
              </div>
            )}
          </div>
        ) : (
          <div className={styles.tablaContenedor}>
            <table className={styles.tabla}>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Teléfono</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th className={styles.colAcciones}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((usuario) => {
                  const activo = usuario.activo !== false;
                  const ocupada = cambiandoEstado === usuario._id;
                  const propia = esCuentaPropia(usuario);
                  return (
                    <tr key={usuario._id}>
                      <td data-label="Nombre">
                        <div className={styles.nombreCelda}>
                          <span className={styles.nombre}>
                            {nombreUsuario(usuario)}
                            {propia && <span className={styles.etiquetaTu}>Tu cuenta</span>}
                          </span>
                          <span className={styles.usuario}>@{usuario.nombreusuario || 'sin-usuario'}</span>
                        </div>
                      </td>
                      <td data-label="Correo" className={styles.correo}>{usuario.correo || '—'}</td>
                      <td data-label="Teléfono">{telefonoVisible(usuario.telefono)}</td>
                      <td data-label="Rol">
                        <span className={`${styles.badge} ${styles[`rol_${usuario.rol}`] || ''}`}>
                          {etiquetaRol(usuario.rol)}
                        </span>
                      </td>
                      <td data-label="Estado">
                        <span className={`${styles.badge} ${activo ? styles.activo : styles.inactivo}`}>
                          {activo ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td data-label="Acciones" className={styles.colAcciones}>
                        <div className={styles.acciones}>
                          <Boton tamano="sm" variante="secundario" onClick={() => abrirEditar(usuario)}>
                            Editar
                          </Boton>
                          <Boton
                            tamano="sm"
                            variante="fantasma"
                            onClick={() => alternarEstado(usuario)}
                            cargando={ocupada}
                            disabled={ocupada || (propia && activo)}
                            title={propia && activo ? 'No puedes desactivar tu propia sesión.' : undefined}
                          >
                            {activo ? 'Desactivar' : 'Activar'}
                          </Boton>
                          <Boton
                            tamano="sm"
                            variante="peligroSuave"
                            onClick={() => setPorEliminar(usuario)}
                            disabled={ocupada || propia}
                            title={propia ? 'No puedes eliminar tu propia cuenta.' : undefined}
                          >
                            Eliminar
                          </Boton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formulario && (
        <UsuarioFormulario
          usuario={formulario.usuario}
          onGuardar={guardar}
          onCerrar={cerrarFormulario}
        />
      )}

      {porEliminar && (
        <Confirmacion
          titulo="Eliminar cuenta"
          textoConfirmar="Eliminar cuenta"
          cargando={eliminando}
          onConfirmar={confirmarEliminar}
          onCerrar={() => !eliminando && setPorEliminar(null)}
        >
          <p>
            Vas a eliminar la cuenta de <strong>{nombreUsuario(porEliminar)}</strong> ({porEliminar.correo}).
          </p>
          <p>
            Si la cuenta tiene historial o está vinculada a una profesional, el sistema lo bloqueará.
            En esos casos es mejor <strong>desactivarla</strong>.
          </p>
        </Confirmacion>
      )}
    </div>
  );
}
