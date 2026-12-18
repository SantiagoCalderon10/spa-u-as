import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import RutaPrivada from './components/admin/RutaPrivada';
import AvisoActualizacion from './components/AvisoActualizacion/AvisoActualizacion';
import ChatbotFlotante from './components/chatbot/ChatbotFlotante';
import { AuthProvider } from './context/AuthContext';
import { ConfiguracionProvider } from './context/ConfiguracionContext';
import { NotificacionesProvider } from './context/NotificacionesContext';
import AdminLayout from './layouts/AdminLayout';
import ProfesionalLayout from './layouts/ProfesionalLayout';
import PublicLayout from './layouts/PublicLayout';
import CategoriasAdminPage from './pages/admin/CategoriasAdminPage';
import CitasAdminPage from './pages/admin/CitasAdminPage';
import HorariosAdminPage from './pages/admin/HorariosAdminPage';
import NegocioAdminPage from './pages/admin/NegocioAdminPage';
import ProfesionalesAdminPage from './pages/admin/ProfesionalesAdminPage';
import ResumenAdminPage from './pages/admin/ResumenAdminPage';
import ServiciosAdminPage from './pages/admin/ServiciosAdminPage';
import UsuariosAdminPage from './pages/admin/UsuariosAdminPage';
import AgendaProfesionalPage from './pages/profesional/AgendaProfesionalPage';
import LandingPage from './pages/LandingPage';
import CitaTokenPage from './pages/publico/CitaTokenPage';
import CuentaPage from './pages/publico/CuentaPage';
import DetalleCitaPage from './pages/publico/DetalleCitaPage';
import NuevaContrasenaPage from './pages/publico/NuevaContrasenaPage';
import PerfilClientePage from './pages/publico/PerfilClientePage';
import RecuperarContrasenaPage from './pages/publico/RecuperarContrasenaPage';
import ReservaPage from './pages/publico/ReservaPage';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

/**
 * `/admin/login` sobrevive solo por enlaces antiguos y marcadores: el acceso
 * vive únicamente en `/cuenta`. Se conserva el destino solicitado para volver
 * a él después de iniciar sesión.
 */
function RedirigirAcceso() {
  const ubicacion = useLocation();
  // Sin destino previo se asume que viene del panel: así el acceso muestra el
  // texto del equipo en lugar del de clientas.
  const estado = ubicacion.state ?? { desde: { pathname: '/admin' } };
  return <Navigate to="/cuenta" replace state={estado} />;
}

function App() {
  return (
    <ConfiguracionProvider>
      <AuthProvider>
        <BrowserRouter>
          <NotificacionesProvider>
            <ScrollToTop />
            <ChatbotFlotante />
            <AvisoActualizacion />
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route element={<PublicLayout />}>
                <Route path="reservar" element={<ReservaPage />} />
                <Route path="cita/:token" element={<CitaTokenPage />} />
                <Route path="cuenta" element={<CuentaPage />} />
                <Route path="recuperar" element={<RecuperarContrasenaPage />} />
                <Route path="recuperar/nueva" element={<NuevaContrasenaPage />} />
                <Route element={<RutaPrivada roles={['cliente']} loginPath="/cuenta" />}>
                  <Route path="cuenta/perfil" element={<PerfilClientePage />} />
                  <Route path="cuenta/citas/:id" element={<DetalleCitaPage />} />
                </Route>
              </Route>
              <Route path="/admin/login" element={<RedirigirAcceso />} />
              <Route element={<RutaPrivada roles={['administrador']} />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="resumen" replace />} />
                  <Route path="resumen" element={<ResumenAdminPage />} />
                  <Route path="citas" element={<CitasAdminPage />} />
                  <Route path="servicios" element={<ServiciosAdminPage />} />
                  <Route path="categorias" element={<CategoriasAdminPage />} />
                  <Route path="profesionales" element={<ProfesionalesAdminPage />} />
                  <Route path="usuarios" element={<UsuariosAdminPage />} />
                  <Route path="horarios" element={<HorariosAdminPage />} />
                  <Route path="negocio" element={<NegocioAdminPage />} />
                </Route>
              </Route>
              <Route element={<RutaPrivada roles={['profesional']} />}>
                <Route path="/profesional" element={<ProfesionalLayout />}>
                  <Route index element={<Navigate to="agenda" replace />} />
                  <Route path="agenda" element={<AgendaProfesionalPage />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </NotificacionesProvider>
        </BrowserRouter>
      </AuthProvider>
    </ConfiguracionProvider>
  );
}

export default App;
