import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { aplicarTema, PRESET_POR_DEFECTO } from './utils/tema.js'
import { registrarPwa } from './utils/pwa.js'

// Tema base mientras el negocio se carga desde la API.
aplicarTema(PRESET_POR_DEFECTO);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// PWA: modo offline e instalación. Solo se registra en la build de producción.
registrarPwa();
