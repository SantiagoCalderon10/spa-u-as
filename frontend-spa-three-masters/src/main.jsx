import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { leerConfiguracionCache } from './utils/configuracionCache.js'
import { aplicarTema, PRESET_POR_DEFECTO } from './utils/tema.js'
import { registrarPwa } from './utils/pwa.js'

// Tema base antes de montar React: usa el último preset conocido para evitar
// el flash del color de fábrica; si no hay caché, cae al preset por defecto.
const presetInicial = leerConfiguracionCache()?.tema?.preset || PRESET_POR_DEFECTO;
aplicarTema(presetInicial);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// PWA: modo offline e instalación. Solo se registra en la build de producción.
registrarPwa();
