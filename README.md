<div align="center">

#  Three Masters Spa
### Plataforma Integral de Agendamiento, Gestión de Citas y Administración para Salón de Belleza & Spa de Uñas

[![Node.js](https://img.shields.io/badge/Node.js-v20%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express 5](https://img.shields.io/badge/Express-v5.3-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![React 19](https://img.shields.io/badge/React-v19.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-v8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%209-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Image%20CDN-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)](https://cloudinary.com/)
[![Unit Tests](https://img.shields.io/badge/Tests-14%20Suites%20Escritas-orange?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/api/test.html)

<p align="center">
  <b>Proyecto Final de Ingeniería de Software Orientada a Objetos (ISOO - 6° Semestre)</b><br>
  <i>Universidad Surcolombiana (USCO) • Facultad de Ingeniería</i>
</p>

[✨ Características](#-características-principales) •
[🏛️ Arquitectura POO](#-arquitectura-de-software-y-principios-poo) •
[🧪 Pruebas Unitarias](#-estrategia-de-pruebas-unitarias-backend) •
[🚀 Instalación Local](#-instalación-y-puesta-en-marcha) •
[🌐 Despliegue](#-arquitectura-de-despliegue-en-la-nube) •
[👥 Roles & Vistas](#-estructura-de-roles-y-permisos) •
[📋 Documentación Scrum](#-documentación-scrum)

---

</div>

## 📖 Descripción del Proyecto

**Three Masters Spa** es una solución web integral diseñada para digitalizar, optimizar y automatizar el ciclo de vida completo de un centro de estética y cuidado de uñas. 

El sistema resuelve la fricción típica de reservas mediante un motor inteligente de disponibilidad en tiempo real, agendamiento sin obligatoriedad de registro previo, gestión segura de citas vía tokens criptográficos, integración de avisos vía **WhatsApp** y un panel analítico ejecutivo con métricas temporales para la toma de decisiones empresariales.

---

## 📋 Documentación Scrum

Los artefactos del proceso (34 historias de usuario, dos sprint backlogs con 120 tareas, burndown, review y retrospectiva) están en [`docs/scrum/`](docs/scrum/README.md). Incluyen una nota explicando qué partes son reconstrucción retrospectiva y cuáles corresponden a evidencia real del repositorio.

---

## ✨ Características Principales

### 👩‍🦰 Para Clientes & Invitadas
* **Agendamiento Inteligente en Tiempo Real:** Cálculo dinámico de franjas horarias libres en intervalos de 15 minutos, validando la jornada laboral de cada profesional y evitando solapamientos.
* **Reserva sin Fricción:** Posibilidad de reservar como invitada (solo nombre y WhatsApp) o como clienta registrada.
* **Autogestión por Enlace Seguro (Token SHA-256):** Cada cita confirmada genera un enlace único (`/cita/:token`) que permite consultar detalles y cancelar sin exponer identificadores internos de base de datos.
* **Historial y Perfil Personal:** Clientas registradas pueden consultar sus citas pasadas y activas, actualizar datos de contacto y gestionar sus reservas.

### 💅 Para Profesionales
* **Agenda Diaria y Futura:** Vista organizada de compromisos laborales con información detallada de clienta, servicio y duración.
* **Cancelación con Justificación Obligatoria:** Capacidad de cancelar citas asignadas exigiendo un motivo explícito para registro y posterior notificación a la clienta.

### 👑 Para la Administración
* **Dashboard Ejecutivo con Filtros Temporales:** KPIs en tiempo real (citas totales, confirmadas, completadas, ingresos recaudados) con selector reactivo: *Esta semana*, *Este mes*, *Este año* e *Histórico*.
* **Calendario Interactivo con Sincronización Bidireccional:** Visualizador mensual con indicador de días con citas; al seleccionar un día actúa como filtro y lista las citas en estricto orden cronológico.
* **Vista Calendario por Día:** Conmutador Tabla/Calendario en la agenda. Cada día se dibuja como una línea de tiempo con una columna por profesional: turnos resaltados, horas fuera de turno atenuadas, huecos libres con su duración, citas posicionadas por hora real (con carril propio si se solapan), línea de la hora actual y detalle de cada cita con sus acciones y recordatorio por WhatsApp.
* **Gestión Multimedia de Catálogo y Equipo:** Subida de imágenes persistentes a la nube (**Cloudinary**) mediante arrastrar y soltar con previsualización inmediata.
* **Control Total de Horarios y Catálogo:** CRUD de servicios, categorías de atención y franjas horarias semanales por profesional.
* **Canal Asistido de Notificaciones WhatsApp:** Generación instantánea de mensajes preformateados (`wa.me`) con detalles del servicio, horario y motivo de cancelación.

---

## 🏛️ Arquitectura de Software y Principios POO

El backend implementa una **Arquitectura en Capas Limpia (Layered Clean Architecture)** que prioriza los principios de la **Ingeniería de Software Orientada a Objetos (ISOO)** y desacopla la lógica de negocio de los detalles de infraestructura:

```mermaid
graph TD
    subgraph Cliente ["Capa de Presentación (Frontend SPA)"]
        UI["React 19 + Vite + CSS Modules"]
        Axios["Axios Client (Interceptors + Bearer JWT)"]
        UI --> Axios
    end

    subgraph Servidor ["Capa de Aplicación (Backend Express 5)"]
        Rutas["Enrutador Modular Express"]
        Guardia["Middlewares de Autenticación & RBAC"]
        Controlador["Controlador HTTP (Manejo Req/Res)"]
        Servicio["Servicio de Aplicación (Casos de Uso)"]
        
        Axios -->|Petición REST / JSON| Rutas
        Rutas --> Guardia
        Guardia --> Controlador
        Controlador --> Servicio
    end

    subgraph Dominio ["Capa de Dominio Puro (POO)"]
        Entidades["Clases de Dominio POO\n(Cita, Servicio, Horario, Categoria, Profesional, Cliente, Hora, Fecha)"]
        Servicio --> Entidades
    end

    subgraph Persistencia ["Capa de Infraestructura & Datos"]
        Repositorio["Patrón Repositorio (Abstracción de Consultas)"]
        Mongoose["Mongoose Models (loadClass POO)"]
        DB[(MongoDB Database)]
        CloudinaryAPI[("Cloudinary Media CDN")]
        
        Servicio --> Repositorio
        Repositorio --> Mongoose
        Mongoose --> DB
        Controlador -.->|Subida Multimedia| CloudinaryAPI
    end
```

### Principios y Patrones de Diseño Aplicados

1. **Patrón Modelo de Dominio (*Domain Model Pattern*):**
   - Las reglas esenciales de negocio residen en clases de dominio puras:
     - `Cita.js`: Validación de coherencia horaria (`validarHorario`), detección de solapamiento (`seSolapaCon`), máquina de estados de cancelación y reprogramación.
     - `Horario.js`: Verificación de cobertura de intervalo (`cubre`), duración en minutos y detección de cruces de turnos (`seSolapaCon`).
     - `Servicio.js`: Cálculo de hora fin según duración (`calcularHoraFin`), validación de precios no negativos y gestión de estado activo.
     - `Profesional.js`: Verificación de atención según especialidad (`atiende`), agregación y remoción de categorías.
     - `Cliente.js`: Normalización y saneamiento de nombres y teléfonos (`normalizarTelefono`), vinculación atómica de credenciales.
     - `Hora.js` / `Fecha.js`: Objetos de valor para validación de formato `HH:mm`, conversión a minutos y normalización UTC.
   - Los esquemas de Mongoose integran estas clases mediante `schema.loadClass(EntidadDominio)`, otorgando a cada documento recuperado los métodos del prototipo POO.

2. **Inversión de Control e Inyección de Dependencias Manual:**
   - Centralizada en `src/app.routes.js`. Los repositorios se instancian primero y se inyectan en los servicios; los servicios se inyectan en los controladores, garantizando alta cohesión, bajo acoplamiento y testabilidad inmediata.

3. **Patrón Repositorio (*Repository Pattern*):**
   - Aísla completamente la capa de persistencia y las consultas Mongoose del resto del sistema.

4. **Jerarquía Centralizada de Errores Operacionales:**
   - Basada en `AppError` con códigos HTTP estándar capturados por un middleware global:
     - `ValidationError` (400)
     - `UnauthorizedError` (401)
     - `ForbiddenError` (403)
     - `NotFoundError` (404)
     - `ConflictError` (409)

---

## 🛠️ Stack Tecnológico

| Capa / Componente | Tecnología | Propósito |
| :--- | :--- | :--- |
| **Backend Runtime** | Node.js v20+ (ES Modules) | Entorno de ejecución asíncrono y modular |
| **Framework HTTP** | Express 5.3 | Servidor RESTful y enrutamiento modular |
| **Base de Datos** | MongoDB con Mongoose 9 | Base de datos NoSQL con mapeo objeto-documento |
| **Seguridad & Auth** | JWT (`jsonwebtoken`) + `bcryptjs` + `crypto` | Autenticación stateless, cifrado de claves y tokens SHA-256 |
| **Gestión Multimedia** | Multer + Cloudinary SDK | Procesamiento en memoria y almacenamiento CDN de imágenes |
| **Frontend Framework** | React 19 + React Router v7 | Librería declarativa de interfaces SPA y enrutamiento |
| **Build Tool** | Vite 8 | Servidor de desarrollo ultrarrápido y empaquetador de producción |
| **Estilos & UI** | CSS Modules + Custom Design Tokens | Modularidad de estilos, diseño responsive y paleta temática |
| **Pruebas de Software** | Node.js Native Test Runner (`node --test`) | Ejecución de pruebas unitarias sin dependencias externas |
| **Calidad de Código** | Oxlint | Análisis estático de código ultrarrápido |

---

## 🧪 Estrategia de Pruebas Unitarias (Backend)

En cumplimiento de los requerimientos de verificación y validación formal de software, el sistema cuenta con **14 suites de pruebas unitarias dinámicas** ejecutadas con el runner nativo de Node.js (`node --test` y `node:assert/strict`):

```bash
backend-spa-three-masters/test/
├── Hora.test.js                 # Aritmética de minutos, formato HH:mm y adición de tiempo
├── Fecha.test.js                # Normalización a UTC medianoche y claves YYYY-MM-DD
├── Cita.test.js                 # Solapamiento y transiciones de estado de la entidad Cita
├── Cliente.test.js              # Sanitización de nombres y teléfonos; vinculación de cuenta
├── Horario.test.js              # Cobertura de intervalos y prevención de turnos solapados
├── HorarioCitasAfectadas.test.js # Detección de citas afectadas al editar o eliminar una franja
├── Servicio.test.js             # Hora final, precios no negativos y activación
├── Categoria.test.js            # Transición de estados activo/inactivo
├── Profesional.test.js          # Atención por especialidad y asignación dinámica
├── ProfesionalServicio.test.js  # Guardas de la baja definitiva
├── UsuarioServicio.test.js      # Validación de correo y teléfono
└── CatalogoDuplicados.test.js   # Nombres duplicados sin importar mayúsculas, tildes ni espacios

backend-spa-three-masters/tests/
├── auth.test.js   # Registro con rol forzado a cliente, login, token y middleware de roles
└── citas.test.js  # Flujo de CitaServicio: FN-03/04/06/07/19/24 y snapshot de la profesional
```

**Estado actual: 173 pruebas** (`node --test`). Para verificarlas:

```bash
cd backend-spa-three-masters
npm test
```

---

## 👥 Estructura de Roles y Permisos

| Rol | Vistas / Rutas Frontend | Capacidades Principales |
| :--- | :--- | :--- |
| **Público / Invitada** | `/`, `/reservar`, `/cita/:token`, `/cuenta` | Consulta de catálogo y equipo, reserva en tiempo real sin cuenta previa, consulta y cancelación asistida por token criptográfico. |
| **Clienta Registrada** | `/cuenta/perfil`, `/cuenta/citas/:id` | Historial completo de citas propias, edición de perfil y cancelación autenticada. |
| **Profesional** | `/profesional/agenda` | Agenda en tiempo real, consulta de clientas y servicios asignados, cancelación de citas con motivo obligatorio. |
| **Administrador** | `/admin/*` (`resumen`, `citas`, `servicios`, `categorias`, `profesionales`, `horarios`, `negocio`) | Control total del sistema, analítica ejecutiva dinámica con filtros temporales, reprogramación de citas, carga de fotos a CDN, configuración de la identidad, fotos de la landing y tema del negocio, y control de catálogo/personal. |

---

## 📂 Estructura del Repositorio

```text
spa-uñas/
├── backend-spa-three-masters/        # Backend REST API (Node.js + Express 5)
│   ├── src/
│   │   ├── config/                   # Configuración y variables de entorno validadas
│   │   ├── modules/                  # Módulos por dominio (arquitectura modular)
│   │   │   ├── auth/                 # Registro, login, emisión y verificación de JWT
│   │   │   ├── categorias/           # Catálogo de categorías
│   │   │   ├── citas/                # Núcleo de citas, estados y disponibilidad
│   │   │   ├── clientes/             # Ficha de clientas y sincronización de cuentas
│   │   │   ├── horarios/             # Turnos semanales por profesional
│   │   │   ├── negocio/              # Identidad, contacto, fotos, tema y textos por instancia
│   │   │   ├── profesionales/        # Perfiles profesionales y especialidades
│   │   │   ├── servicios/            # Catálogo de servicios y tarifas
│   │   │   ├── uploads/              # Carga de fotos a Cloudinary
│   │   │   └── usuarios/             # Cuentas del sistema y roles
│   │   ├── shared/                   # Utilidades, middlewares y jerarquía AppError
│   │   ├── app.js                    # Configuración de Express y middlewares globales
│   │   ├── app.routes.js             # Composición de módulos e inyección de dependencias
│   │   └── index.js                  # Inicialización del servidor HTTP y conexión a base de datos
│   ├── test/                         # Suite de 8 archivos de pruebas unitarias
│   ├── scripts/                      # Script de inicialización de administrador
│   └── package.json
│
├── frontend-spa-three-masters/       # Frontend SPA (React 19 + Vite)
│   ├── src/
│   │   ├── api/                      # Clientes Axios y endpoints de servicios
│   │   ├── assets/                   # Recursos estáticos y logotipos
│   │   ├── components/               # Componentes reutilizables (admin, layout, modal, etc.)
│   │   ├── context/                  # AuthContext (sesión) y ConfiguracionContext (negocio y tema)
│   │   ├── hooks/                    # useInstalacion (PWA: beforeinstallprompt y modo instalado)
│   │   ├── pages/                    # Vistas (públicas, clientas, admin, profesional)
│   │   ├── utils/                    # WhatsApp, fechas, validación, temas y registro del PWA
│   │   ├── App.jsx                   # Definición de rutas y jerarquía de vistas
│   │   └── index.css                 # Variables de diseño temáticas
│   ├── public/
│   │   ├── manifest.webmanifest      # Manifiesto PWA (nombre, iconos, atajos)
│   │   ├── sw.js                     # Service worker (app shell y modo offline)
│   │   ├── offline.html              # Página de respaldo sin conexión
│   │   └── icons/                    # Iconos instalables (SVG normal y maskable)
│   ├── vercel.json                   # Reescrituras SPA y cabeceras del PWA
│   ├── vite.config.js
│   └── package.json
│
├── AGENTS.md                         # Registro formal de arquitectura y decisiones (ADRs)
└── README.md                         # Documentación principal del proyecto
```

---

## 🚀 Instalación y Puesta en Marcha

### Prerrequisitos
* **Node.js** v20.0.0 o superior instalado.
* **MongoDB** (instancia local en `localhost:27017` o clúster en la nube con **MongoDB Atlas**).
* Cuenta de **Cloudinary** (opcional para desarrollo local; requerida para carga de imágenes en producción).

---

### Paso 1: Clonar el Repositorio
```bash
git clone https://github.com/tu-usuario/spa-three-masters.git
cd spa-three-masters
```

---

### Paso 2: Configuración del Backend

1. Entra a la carpeta del backend:
   ```bash
   cd backend-spa-three-masters
   npm install
   ```

2. Crea tu archivo de variables de entorno `.env` a partir de la plantilla:
   ```bash
   cp .env.example .env
   ```

3. Edita `.env` con tus configuraciones:
   ```env
   PORT=4000
   MONGO_URI=mongodb://127.0.0.1:27017/three-masters
   JWT_SECRET=super_secreto_largo_y_seguro_de_al_menos_32_caracteres_12345
   JWT_EXPIRA=8h
   CORS_ORIGENES=http://localhost:5173,http://127.0.0.1:5173

   # Cloudinary (opcional en local si no vas a subir fotos nuevas)
   CLOUDINARY_CLOUD_NAME=tu_cloud_name
   CLOUDINARY_API_KEY=tu_api_key
   CLOUDINARY_API_SECRET=tu_api_secret
   ```

4. Genera el usuario Administrador inicial por consola:
   ```bash
   npm run seed:admin
   ```

5. Siembra la identidad y el tema del salón (nombre, contacto, redes, textos). Acepta `--dry-run` para revisar y `--force` para sobrescribir una configuración existente:
   ```bash
   npm run seed:negocio
   ```
   *Sin este paso la app funciona con los textos de respaldo de Three Masters; una vez sembrada, todo se edita en `/admin/negocio`.*

6. Inicia el servidor en modo desarrollo:
   ```bash
   npm run dev
   ```
   *El servidor quedará escuchando en `http://localhost:4000`.*

---

### Paso 3: Configuración del Frontend

1. Abre una nueva terminal y navega al frontend:
   ```bash
   cd frontend-spa-three-masters
   npm install
   ```

2. Si requieres apuntar a un backend diferente al predeterminado (`http://localhost:4000/api`), crea un archivo `.env`:
   ```env
   VITE_API_URL=http://localhost:4000/api
   ```

3. Inicia la aplicación React con Vite:
   ```bash
   npm run dev
   ```
   *La aplicación estará disponible en `http://localhost:5173`.*

---

## 📱 PWA: Instalación y Modo Offline

La aplicación es instalable sin agregar dependencias de build: el manifiesto y el service worker viven en `public/` y se sirven tal cual.

| Archivo | Función |
| :--- | :--- |
| [`public/manifest.webmanifest`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/public/manifest.webmanifest) | Nombre, colores, iconos, atajos (`/reservar`, `/cuenta`) y `display: standalone`. |
| [`public/sw.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/public/sw.js) | App shell y assets con hash de la build cacheados al instalar; navegaciones red-primero con respaldo local; assets, imágenes y fuentes cache-primero; la API nunca se intercepta. |
| [`public/offline.html`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/public/offline.html) | Aviso de “sin conexión” con botón para reintentar. |
| [`public/icons/`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/public/icons) | `icono.svg` (uso general) e `icono-maskable.svg` (zona segura para Android). |
| [`src/utils/pwa.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/utils/pwa.js) | Registra el service worker solo en la build de producción y expone `activarVersionNueva()`. |
| [`src/hooks/useInstalacion.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/hooks/useInstalacion.js) | Escucha `beforeinstallprompt`, detecta el modo instalado y distingue iOS para guiar la instalación manual. |
| [`src/components/InstalarApp/InstalarApp.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/components/InstalarApp/InstalarApp.jsx) | Botón **Instalar app** en el pie de la landing (oscuro) y en el panel (claro); en iOS despliega los pasos manuales. |
| [`src/components/AvisoActualizacion/AvisoActualizacion.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/components/AvisoActualizacion/AvisoActualizacion.jsx) | Aviso de “nueva versión”: activa el service worker en espera (`activarVersionNueva`) y recarga. |
| [`src/utils/tema.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/utils/tema.js) | `aplicarTema()` sincroniza `<meta name="theme-color">` con el preset del negocio. |

**Probar en local.** El service worker solo se registra en producción y `localhost` cuenta como contexto seguro:

```bash
npm run build
npm run preview
```

En Chrome: *DevTools → Application → Manifest* (sin errores de instalabilidad), *Application → Service Workers* (activo) y *Lighthouse → PWA*. El botón **Instalar app** aparece en el pie del sitio (y en el panel de administración) cuando Chrome ya ofrece la instalación; en iOS muestra los pasos manuales. Para probar sin red: *DevTools → Network → Offline* y recargar; el shell aparece desde la caché y la agenda avisa que no hay datos.

**Actualizaciones.** Tras desplegar, sube `VERSION` en `public/sw.js` solo si cambió la estrategia; para contenido basta con el hash de Vite. El service worker nuevo queda en espera y la app muestra el aviso **“Hay una versión nueva”** abajo a la izquierda: al pulsar **Actualizar** se activa, toma el control y recarga, sin que nadie quede atrapado en una versión vieja.

**Límites y despliegue.**
* Sin conexión solo hay *app shell*: catálogo, disponibilidad y panel necesitan la API. No se cachean respuestas del backend a propósito.
* El sitio debe servirse por **HTTPS** (Vercel ya lo hace); `vercel.json` añade `Cache-Control: must-revalidate` a `sw.js`, `manifest.webmanifest` y `offline.html` para que una actualización llegue en la siguiente visita.
* Al cambiar la estrategia de caché del service worker, sube `VERSION` en `public/sw.js`.
* iOS instala desde *Compartir → Añadir a inicio* y usa `/logo.jpg` como `apple-touch-icon`.
* Cada instancia debe ajustar `name`, `short_name`, `description`, `background_color` y `theme_color` en el manifiesto: es un archivo estático y no lee la configuración del negocio. Los iconos aceptados por Chromium son PNG, SVG o WebP con `sizes`; para un lanzador Android con icono raster, exporta `icono-192.png` e `icono-512.png` y agrégalos al arreglo `icons`.

---

## 🌐 Arquitectura de Despliegue en la Nube

El proyecto está diseñado bajo una arquitectura desacoplada y sin estado (*stateless*), lo que permite alojar cada componente en el servicio gratuito más eficiente:

```mermaid
graph LR
    User([Navegador / Dispositivo Móvil]) -->|HTTPS| Vercel["Frontend SPA (Vercel)\nReact 19 + Vite"]
    Vercel -->|REST API (HTTPS / CORS)| Render["Backend API (Render)\nExpress 5 + Node.js"]
    Render -->|TCP Seguro| Atlas[("Base de Datos (MongoDB Atlas)\nClúster M0 Gratuito")]
    Render -->|API Upload| Cloudinary[("Almacenamiento CDN (Cloudinary)")]
```

* **Frontend (Vercel):** Se compila con `npm run build` y aprovecha el archivo [`vercel.json`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/vercel.json) para redirigir todas las peticiones a `index.html` (evitando errores 404 en rutas profundas).
* **Backend (Render):** Se despliega como un *Web Service* Node.js configurando el comando de inicio `node src/index.js` y las variables de entorno de producción.
* **Base de Datos (MongoDB Atlas):** Clúster gratuito M0 en la nube con réplicas y copias de seguridad automáticas.
* **Archivos Multimedia (Cloudinary):** Transformación, optimización y entrega rápida de imágenes vía CDN con compresión WebP automática.

---

## 📄 Decisiones de Requerimientos y Diseño (ADRs)

El desarrollo del proyecto se rige por decisiones formales documentadas en [`AGENTS.md`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/AGENTS.md):
* **ADR-01: Canal Exclusivo WhatsApp:** Se prioriza WhatsApp frente a correo o SMS por eliminar costos operativos y garantizar contacto directo con las usuarias mediante enlaces dinámicos `wa.me`.
* **ADR-02: Verificación Dinámica con Pruebas Unitarias:** Cumplimiento de estándares de calidad con el runner nativo de Node.js, cubriendo reglas de solapamiento, estados de cita y jornadas laborales.
* **ADR-03: Analítica Integrada en la UI:** Métricas ejecutivas directamente integradas en el panel administrativo, descartando exportaciones a PDF o Excel para mantener una experiencia 100% interactiva y reactiva.

---

## 👨‍💻 Autores & Créditos Académicos

Proyecto desarrollado en el marco del curso de **Ingeniería de Software Orientada a Objetos** del programa de **Ingeniería de Software / Sistemas** de la **Universidad Surcolombiana (USCO)**.
* **Semestre:** Carlos Esteban Anacona Gonzalez, Santiago Calderón Almario
* **Institución:** Universidad Surcolombiana (Neiva, Huila, Colombia).
* **Semestre:** 6° Semestre.
* **Año Lectivo:** 2026.

---

<div align="center">
  <sub>Diseñado y desarrollado con dedicación y buenas prácticas de ingeniería de software para <b>Three Masters Spa</b>. 💅✨</sub>
</div>

