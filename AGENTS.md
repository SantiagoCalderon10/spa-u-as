# AGENTS.md - Contexto, Arquitectura y Decisiones del Sistema
## Proyecto: Three Masters Spa (Spa de Uñas)
**Asignatura:** Ingeniería de Software Orientada a Objetos (6° Semestre - USCO)  
**Propósito:** Este documento define la arquitectura, lineamientos de diseño, decisiones formales de requerimientos (ADRs) y trazabilidad para guiar a cualquier agente o desarrollador que trabaje en el proyecto.

---

## 1. Visión General del Proyecto y Stack Tecnológico

Three Masters Spa es una solución de software orientada a la gestión y agendamiento de citas, catálogo de servicios, control de profesionales y administración de un salón de belleza y spa de uñas.

* **Backend (`backend-spa-three-masters/`):**
  - **Runtime & Entorno:** Node.js (ES Modules `"type": "module"`).
  - **Framework:** Express 5.3 (`app.js`, `app.routes.js`).
  - **Base de Datos & ORM/ODM:** MongoDB con Mongoose 9.
  - **Autenticación & Criptografía:** JWT (`jsonwebtoken`) con expiración configurable, `bcryptjs` para hashing de contraseñas (10 rondas), `crypto` para tokens opacos SHA-256 de citas públicas.
  - **Pruebas:** `node --test` (runner nativo de Node.js).

* **Frontend (`frontend-spa-three-masters/`):**
  - **Librería & Herramientas:** React 19, Vite 8, React Router v7.
  - **Estilos:** CSS Modules y variables CSS temáticas.
  - **Cliente HTTP:** Axios con instancia personalizada (`axiosClient.js`) e interceptores para inyección de token JWT y detección de expiración (401).
  - **PWA:** manifiesto y service worker propios en `public/` (sin `vite-plugin-pwa`), registrados solo en la build de producción.

---

## 2. Arquitectura de Software y Principios POO

El sistema aplica estrictamente principios de **Ingeniería de Software Orientada a Objetos (ISOO)** y patrones de diseño reconocidos:

```mermaid
graph LR
    Controlador["Controlador (HTTP)"] --> Servicio["Servicio (Lógica de Negocio)"]
    Servicio --> Dominio["Modelo de Dominio (Entidades POO)"]
    Servicio --> Repositorio["Repositorio (Abstracción de Datos)"]
    Repositorio --> Mongoose["Mongoose Models / MongoDB"]
```

1. **Inyección de Dependencias (Manual):**
   - Configurada centralizadamente en `backend-spa-three-masters/src/app.routes.js`.
   - Los repositorios se instancian primero y se inyectan en los servicios; los servicios se inyectan en los controladores.
2. **Patrón Modelo de Dominio (*Domain Model*):**
   - La lógica pura de negocio reside en clases de dominio POO independientes de la base de datos (ej. `src/modules/citas/models/domain/Cita.js`, `Servicio.js`, `Cliente.js`, `Hora.js`, `Fecha.js`).
   - Mongoose integra estas clases mediante `schema.loadClass(EntidadDominio)`.
3. **Patrón Repositorio (*Repository Pattern*):**
   - Aísla las consultas de Mongoose del resto de la aplicación (ej. `CitaRepositorio`, `ServicioRepositorio`, etc.).
4. **Manejo Centralizado de Errores Operacionales:**
   - Jerarquía basada en `AppError` (`src/shared/errors/AppError.js`):
     - `ValidationError` (400)
     - `UnauthorizedError` (401)
     - `ForbiddenError` (403)
     - `NotFoundError` (404)
     - `ConflictError` (409)
   - Capturados de forma global por `src/shared/middlewares/error.middleware.js`.

---

## 3. Decisiones de Requerimientos y Diseño (ADRs)

> [!IMPORTANT]
> Estas decisiones han sido aprobadas y constituyen la línea base del proyecto. Cualquier agente posterior **debe respetarlas y no proponer alternativas descartadas**.

### ADR-01 (revisado): Canales y Flujos de Notificaciones
* **Decisión revisada:** el sistema **no depende de un único medio de comunicación**. Se combinan tres canales complementarios, según la cuenta y el contexto:
  1. **Aviso interno persistido** (campana con badge) para administración, profesionales y clientas con cuenta.
  2. **WhatsApp asistido** mediante enlaces `wa.me` con el mensaje prellenado: es el canal de salida hacia la clienta y el equipo mientras no se integre la API oficial.
  3. **Bandeja en la cuenta de la clienta**: el mismo aviso interno queda disponible en `/cuenta` cuando la clienta tiene usuario vinculado.
  - Correo/SMS siguen fuera de esta fase por costo y fricción, pero la decisión ya no los descarta por diseño: la capa de adaptadores permite agregarlos sin tocar la lógica de negocio. La API oficial de WhatsApp Business tampoco se integra todavía (número dedicado, verificación y aprobación de plantillas), por riesgo frente a la fecha de entrega.
* **Aviso interno:** el documento `Notificacion` guarda destinatario, rol, tipo, cita, `datos` y enlace de acción. La creación es idempotente por `eventoClave + destinatario` y **best-effort**: si falla, se registra el error pero no se revierte la cita. El enlace único con token de la clienta nunca se expone en avisos del equipo.
* **Adaptador de WhatsApp:** vive en el frontend ([`utils/reserva.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/utils/reserva.js) y [`utils/notificaciones.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/utils/notificaciones.js)); los mensajes incluyen servicio, profesional, fecha, hora y motivo, sin depender del token. Cuando se automatice, solo se reemplaza esa capa.
* **Datos de contacto públicos de la instancia original:** WhatsApp/teléfono `+57 320 914 4129`, Instagram `@maryuricediel` y Facebook `Maryury Cediel`, centralizados en [`content/landing.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/content/landing.js) como respaldo. En una instancia sembrada, los datos que manda `GET /api/negocio` tienen prioridad; no se heredan de Three Masters.
* **Matriz de destinatarios vigente:**
  1. **Cita nueva:** aviso a administración activa y a la profesional asignada; la clienta recibe la confirmación con su enlace único.
  2. **Cancela la clienta:** aviso a administración, profesional y a la propia clienta (si tiene cuenta). Se muestra confirmación por WhatsApp en la página pública.
  3. **Cancela la profesional:** aviso a administración y a la clienta; no se avisa de nuevo a quien cancela.
  4. **Cancela administración:** aviso a profesional y a la clienta, con motivo obligatorio. Tras cancelar en `CancelarCitaFormulario.jsx` el diálogo no se cierra y ofrece **“Avisar por WhatsApp”**.
  5. **Reprogramación:** aviso a administración, profesional y clienta.
  6. **Completada / no asistió:** registro interno para administración; si la acción la ejecuta la profesional, no se avisa de nuevo a quien la realiza (`omitirProfesional: true`). La clienta no cambia de estado por esta acción.
  7. **Baja definitiva de una profesional con citas futuras:** las citas canceladas avisan a administración y clienta; al terminar se listan **botones de WhatsApp por clienta** en `EliminarProfesionalFormulario.jsx`, cada uno con fecha, servicio y motivo.

### ADR-02: Estrategia de Pruebas de Software (Requisito Docente USCO)
* **Requisito del Docente:** Se debe evidenciar formalmente la verificación y validación del sistema mediante pruebas estáticas y, como mínimo, **pruebas unitarias dinámicas**.
* **Decisión de Implementación:**
  1. **Pruebas Estáticas:** Linters (`oxlint` en frontend y verificación de formato).
  2. **Pruebas Unitarias Backend:** Implementadas con el runner nativo de Node.js (`node --test`), sin dependencias pesadas adicionales.
  3. **Alcance de Pruebas Obligatorio:**
     - `Cita.js`: Validación de solapamiento (`seSolapaCon`), coherencia de horarios inicio/fin (`validarHorario`), transiciones válidas e inválidas de estado (`cancelar` con/sin motivo según rol, `reprogramar`, `completar`, `marcarNoAsistida`).
     - `Hora.js` y `Fecha.js`: Normalización UTC, clave YYYY-MM-DD, conversión a minutos, adición de duración y detección de fin de día.
     - `CitaServicio.js`: Cálculo de slots de disponibilidad (`obtenerDisponibilidad`) con mocks de repositorios de horarios y citas previas.
     - `ProfesionalServicio.js`: Guardas de la baja definitiva (bloqueos 409 por citas u horarios, motivo obligatorio, borrado de cuenta) con dobles de repositorios y reloj fijo.

### ADR-03: Baja definitiva de profesionales y preservación del historial
* **Decisión:** dar de baja a una profesional es un flujo explícito con guardas, no un `DELETE` directo.
* **Reglas implementadas en `ProfesionalServicio.eliminarProfesional`:**
  1. Si hay **citas confirmadas futuras**, la baja se bloquea con 409 salvo que se envíe `cancelarCitas: true` y un `motivo` de mínimo 3 caracteres. En ese caso las citas se conservan como `cancelada`, con `canceladaPor: administrador`, `motivoCancelacion` y `fechaCancelacion`.
  2. Si hay **horarios**, se eliminan solo con `eliminarHorarios: true`; de lo contrario se bloquea con 409.
  3. La **cuenta de acceso** solo se borra con `eliminarCuenta: true` y siempre que su rol sea `profesional`. Las cuentas de otro rol o inexistentes no rompen la baja.
  4. Todas las validaciones ocurren antes de borrar cualquier documento.
* **Historial:** `Cita` guarda un snapshot `profesional.nombre` al momento de agendar (mismo patrón que `servicio.name/price`). Si el perfil se elimina, el nombre sigue visible en el panel, en el historial de la clienta y en el enlace público.
* **Backfill obligatorio antes de la primera baja:** `npm run backfill:profesional-citas` (acepta `--dry-run`) rellena el snapshot en citas antiguas. Sin él, las citas previas a este cambio perderían el nombre al eliminar el perfil.
* **Frontend:** `EliminarProfesionalFormulario.jsx` muestra el resumen de citas/horarios, permite escribir el motivo, elegir **Conservar cuenta** o **Eliminar cuenta**, y al finalizar lista los botones de WhatsApp por clienta.

### ADR-04: Analíticas, Métricas y Descarte de Reportes Externos
* **Decisión:** **NO se generarán reportes exportables a PDF ni a Excel/CSV.**
* **Alcance Aprobado:**
  - El sistema mantendrá un **módulo analítico integrado en la UI** del Administrador (`ResumenAdminPage.jsx`):
    - Tarjetas de KPIs (citas de hoy, citas activas, canceladas, completadas y no asistió).
    - Estimaciones monetarias e ingresos recaudados y proyectados.
    - Filtros temporales dinámicos por **Semana**, **Mes** y **Año**.
    - Nivel de ocupación y distribución de carga por profesional.

---

## 4. Estructura de Roles y Accesos

| Rol | Alcance y Vistas | Permisos Clave |
| :--- | :--- | :--- |
| **Público / Invitado** | `/`, `/reservar`, `/cita/:token`, `/cuenta` | Consulta catálogo, revisa disponibilidad en tiempo real, reserva sin cuenta, gestiona o cancela su cita por token seguro. `/cuenta` es el **único acceso**: allí inicia sesión el equipo (`/admin`, `/profesional`) y la clienta, y también puede crear cuenta. `/admin/login` solo redirige. |
| **Cliente** | `/cuenta/perfil`, `/cuenta/citas/:id` | Gestiona su perfil (nombre, teléfono, correo), historial de citas propias y cancelación directa autenticada. |
| **Profesional** | `/profesional/agenda` | Consulta su agenda del día y fechas futuras en la misma vista **Tabla / Calendario** del panel administrativo, pero limitada a sus propias citas; visualiza clientas y servicios asignados, cancela citas justificando motivo y cierra sus citas como **completada** o **no asistió** desde la tabla y desde el detalle. No reprograma: esa acción queda en administración. Las rutas `/citas/mias/:id/completar` y `/citas/mias/:id/no-asistio` resuelven la profesional desde el token y rechazan citas ajenas (403) o que no estén confirmadas (409). |
| **Administrador** | `/admin/*` (`resumen`, `citas`, `servicios`, `categorias`, `profesionales`, `horarios`) | Control total, CRUD de catálogos y personal, reprogramación de citas, estadísticas con filtros temporales. |

---

## 5. Trazabilidad y Pendientes Técnicos (Backlog de Cierre)

Estado de las prioridades técnicas de cierre:

1. **Pruebas Unitarias & Conexión Total del Modelo de Dominio (Backend):** ✅ **COMPLETADO**
   - Suite formal de 9 archivos implementada con `node --test` y `node:assert/strict`:
     - [`Hora.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/Hora.test.js): validación, conversión y aritmética de horas.
     - [`Fecha.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/Fecha.test.js): normalización UTC y claves.
     - [`Cita.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/Cita.test.js): solapamientos, reglas de negocio de cancelación y transiciones de estado.
     - [`Cliente.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/Cliente.test.js): sanitización y vinculación de cuenta.
     - [`Horario.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/Horario.test.js): cobertura de turnos y solapamiento laboral.
     - [`Servicio.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/Servicio.test.js): cálculo de hora fin, validación de precio y activación/desactivación.
     - [`Categoria.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/Categoria.test.js): transiciones de estado activo/inactivo.
     - [`Profesional.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/Profesional.test.js): validación de atención según especialidad (`atiende`), agregación y remoción.
     - [`ProfesionalServicio.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/ProfesionalServicio.test.js): guards de la baja definitiva (citas futuras, horarios, motivo y cuenta) con reloj fijo.
   - Además, [`tests/citas.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/tests/citas.test.js) cubre el flujo de `CitaServicio.crearCita`, incluido el snapshot `profesional.nombre`.
   - [`CitaServicioProfesional.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/CitaServicioProfesional.test.js) cubre completar/no asistió desde la agenda profesional: perfil resuelto desde el token, cita ajena (403), cita no confirmada (409) y aviso interno con `omitirProfesional: true`.
   - Conexión activa en capas de servicio:
     - `cita.servicio.js`: usa `Horario.duracionMinutos` y `Horario.cubre` en cálculo de slots de disponibilidad.
     - `horario.servicio.js`: valida rangos con `Hora` y previene solapamientos con `Horario.seSolapaCon`.
     - `servicio.servicio.js`: valida precios con `Servicio.cambiarPrecio` y estados con `activar`/`desactivar`.
     - `categoria.servicio.js`: gestiona transiciones con `Categoria.activar`/`desactivar`.

2. **Filtros Temporales en Dashboard Admin:** ✅ **COMPLETADO**
   - Implementado en [`ResumenAdminPage.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/pages/admin/ResumenAdminPage.jsx) y [`ResumenAdmin.module.css`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/pages/admin/ResumenAdmin.module.css).
   - Selector reactivo segmentado: **Esta semana**, **Este mes**, **Este año** e **Histórico**.
   - Recalcula dinámicamente: KPIs superiores (citas del período, confirmadas, completadas, ingresos recaudados), distribución porcentual por estado y ranking de servicios más solicitados.

3. **Notificaciones multicanal (aviso interno + WhatsApp asistido):** ✅ **COMPLETADO**
   - Backend: módulo `src/modules/notificaciones/` con entidad POO, modelo Mongoose, repositorio idempotente, servicio de destinatarios, controlador y rutas autenticadas `GET /api/notificaciones`, `GET /api/notificaciones/resumen`, `PATCH /api/notificaciones/:id/leida` y `PATCH /api/notificaciones/leer-todas`. Enganchado en `CitaServicio` y en la baja de profesionales; los fallos al notificar no revierten la cita.
   - Frontend: `NotificacionesContext` con polling de 45 s y recarga al volver a la pestaña; campana con badge en panel admin, panel profesional y navbar de clientas. Cada aviso lleva enlace a la cita y botón de WhatsApp con el mensaje ya redactado según rol y evento.
   - Cobertura: nueva cita, cancelación por clienta/profesional/administración, baja de profesional, reprogramación y cambios a completada/no asistió. Suite `test/NotificacionServicio.test.js` con dobles de repositorios.
   - ✅ Aviso de cancelación con motivo a la clienta (botón “Avisar por WhatsApp” tras cancelar) y confirmación por WhatsApp en las páginas públicas de la cita.
   - ✅ Aviso a cada clienta afectada al dar de baja a una profesional y recordatorio desde el detalle de una cita en la vista de calendario.
   - ⬜ Automatización vía API oficial de WhatsApp Business (fuera de esta fase; ver ADR-01 revisada).

4. **Calendario Interactivo en el Panel de Citas:** ✅ **COMPLETADO**
   - Calendario mensual en [`CalendarioFiltroCitas.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/components/admin/CalendarioFiltroCitas.jsx), a la izquierda del panel de citas: días circulares, navegación mensual, punto en los días con citas, total del mes y atajos **Hoy** / **Ver toda la agenda**. En la vista de tabla el día actúa como filtro conmutador; en la vista de calendario es la fecha que se está mirando.
   - **Vista de calendario por día** en [`CalendarioDiaCitas.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/components/admin/CalendarioDiaCitas.jsx) (estilo agenda): una columna por profesional (`GET /horarios` + `GET /profesionales`), eje de horas, turnos resaltados, horas fuera de turno tramadas, huecos libres con duración, citas posicionadas por minutos con color por estado y carril cuando se solapan, resumen “citas · horas libres” por columna, línea de la hora actual, navegación día anterior/Hoy/día siguiente y estados vacíos que enlazan a `/admin/horarios`. Las citas de **45 min o menos** se renderizan en modo compacto (una sola línea con hora de inicio y clienta; el servicio queda en `title`/`aria-label`) para que no se recorte el contenido en móvil ni en la agenda del profesional, que reutiliza este mismo componente.
   - El conmutador **Tabla / Calendario** vive en [`CitasAdminPage.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/pages/admin/CitasAdminPage.jsx), recuerda la preferencia en `localStorage` y aplica los mismos filtros de búsqueda y estado. Cada bloque abre [`DetalleCitaCalendario.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/components/admin/DetalleCitaCalendario.jsx) con los datos, el estado, las acciones del menú de la tabla y el enlace de recordatorio por WhatsApp.
   - La agenda de la profesional reutiliza este mismo panel, estilos, calendario lateral, filtros y menú de acciones desde [`AgendaProfesionalPage.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/pages/profesional/AgendaProfesionalPage.jsx), alimentado por `GET /api/citas/mias`. **Completar** y **No asistió** se ejecutan tanto desde la tabla como desde el detalle; **Reprogramar** no se ofrece porque pertenece a administración.

5. **Subida de Imágenes del Catálogo y del Equipo:** ✅ **COMPLETADO**
   - Backend: módulo `src/modules/uploads/` con `multer` (memoria, máx. 5 MB, solo JPG/PNG/WEBP/AVIF) y `cloudinary` como almacenamiento persistente; ruta `POST /api/uploads` protegida con `guardia.soloAdministrador`. Devuelve `{ url }` y exige `carpeta` (`servicios` | `profesionales` | `negocio`).
   - Frontend: [`uploadService.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/api/uploadService.js) y [`CampoImagen.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/components/admin/CampoImagen.jsx) con arrastrar-y-soltar, vista previa, progreso y validación en cliente.
   - Reemplaza los campos de URL en `ServicioFormulario.jsx` y `ProfesionalFormulario.jsx`; `urlFoto` sigue siendo un `String`, por lo que el catálogo, el equipo y las tablas del panel no requieren cambios.
   - Variables requeridas: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (documentadas en `backend-spa-three-masters/.env.example`).

6. **Baja Definitiva de Profesionales con Preservación de Historial:** ✅ **COMPLETADO**
   - Backend: `GET /api/profesionales/:id/resumen-baja` y `DELETE /api/profesionales/:id` con opciones `cancelarCitas`, `eliminarHorarios`, `eliminarCuenta` y `motivo`. Toda la lógica vive en [`profesional.servicio.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/src/modules/profesionales/profesional.servicio.js) y se prueba en [`ProfesionalServicio.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/ProfesionalServicio.test.js).
   - Snapshot `profesional.nombre` en `Cita` + fallback en [`utils/citas.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/utils/citas.js).
   - Backfill: `npm run backfill:profesional-citas` (acepta `--dry-run`).
   - Frontend: [`EliminarProfesionalFormulario.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/components/admin/EliminarProfesionalFormulario.jsx) con resumen, motivo obligatorio, elección de cuenta y avisos por WhatsApp.

7. **Validación Normalizada de Correo y Teléfono:** ✅ **COMPLETADO**
   - Regla única en el frontend: [`utils/validacion.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/utils/validacion.js) exporta `correoValido`, `normalizarCorreo`, `digitosTelefono`, `formatearTelefono` y `telefonoValido`.
   - El correo se valida con formato `nombre@dominio.tld` en login admin, login/registro de clienta, perfil de clienta y formulario de profesional.
   - El teléfono solo acepta dígitos, máximo **10** y se muestra como `312 345 6789` mientras se escribe. El valor que viaja al backend es siempre de 10 dígitos. Si se pega con indicativo `+57`, se descarta el prefijo.
   - Defensa en profundidad en backend: `UsuarioServicio` (`crearUsuario`, `actualizarUsuario`, `actualizarPerfilCliente`) y `Cliente.normalizarTelefono` rechazan cualquier teléfono que no tenga exactamente 10 dígitos y cualquier correo sin formato válido. Cubierto por [`UsuarioServicio.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/UsuarioServicio.test.js) y [`Cliente.test.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/backend-spa-three-masters/test/Cliente.test.js).

8. **Configuración del negocio y temas por instancia (Fase 1 SaaS):** 🟡 **EN CURSO**
   - Un solo código y un despliegue + MongoDB por salón. La identidad (nombre, descriptor, eslogan, contacto, redes), las fotos de la landing y el tema viven en el documento único `Negocio` (`clave: 'principal'`).
   - Backend: `GET /api/negocio` (público, siempre `200`, `Cache-Control: no-store`) y `PUT /api/negocio` (solo administración, actualización parcial de `identidad`, `contacto`, `redes`, `imagenes`, `tema`, `landing` y `operacion`). Semilla: `npm run seed:negocio` (acepta `--dry-run` y `--force`).
   - Fotos: sección `imagenes` con `hero`, `salon`, `cuidado` y `galeria` (máximo 3). Una cadena vacía significa "sin foto propia": el CSS conserva su imagen de fábrica, así una instancia ya sembrada no pierde las fotos actuales. `frontend/src/utils/imagenes.js` (`estiloFoto`, `estiloFotoHero`) inyecta las URLs como variables CSS (`--foto`, `--hero-photo`) desde `ConfiguracionContext`.
   - Temas: cinco presets fijos —`wine`, `rose`, `emerald`, `navy`, `amber`— definidos en [`utils/tema.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/utils/tema.js) y replicados como enum en el backend. Generan ~60 tokens CSS; no hay selector libre de colores.
   - Capa visual completa: ningún módulo CSS conserva literales vino del diseño original. Los tokens cubren la cortina/destello/degradado del hero (`--hero-veil-*`, `--hero-glow`, `--hero-gradient-*`), los rellenos de fotos vacías (`--foto-vacia*`), las superficies neutras compartidas (`--tone-*`), las sombras y anillos de marca (`--tone-shadow-brand-*`, `--tone-ring-*`) y los controles del panel (`--admin-field-*`, `--admin-focus-ring*`, `--admin-shadow-button*`). Los colores semánticos de estado (verde/ámbar/rojo/azul) también están expuestos como `--color-*` y se mantienen fijos a propósito: no cambian con el preset.
   - Acento de contraste (segundo color de la paleta): cada preset declara `acento` —latón/terracota/dorado/cobre/petróleo— que se traduce en `--landing-accent` (texto y trazos sobre fondos claros), `--landing-accent-on-dark` (versión aclarada para el hero, pilares y bandas oscuras), `--landing-accent-soft`/`--landing-accent-border` (tintes para iconos, números y símbolos) y `--hero-glow-warm` (foco cálido del hero). Se usa en antetítulos con regla `::before`, iconos de beneficios/pilares, categorías del catálogo, especialidades del equipo y números de pasos de reserva. Los cinco acentos están calibrados para superar AA (≥4.5:1) sobre `--landing-surface` y `--landing-surface-alt`.
   - Ritmo entre secciones: la landing alterna `--landing-surface` (Salón, Galería), `--landing-surface-alt` (Catálogo, Cuidado), blanco (`--catalog-surface`: Equipo, Contacto) y bandas oscuras (Pilares, Invitación, Footer) con degradados de marca y bordes finos en acento. Catálogo, Equipo y Galería usan tarjetas blancas con borde, radio y sombra al hover. Los botones primarios comparten un mismo hover (fondo oscurecido con `color-mix`, elevación y sombra de marca), ya sin `filter: brightness()`.

   - Frontend: [`ConfiguracionContext.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/context/ConfiguracionContext.jsx) resuelve contenido y tema; la página [`NegocioAdminPage.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/pages/admin/NegocioAdminPage.jsx) (`/admin/negocio`, enlace **Negocio** del [`AdminLayout.jsx`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/layouts/AdminLayout.jsx)) edita identidad, contacto, redes, fotos del sitio (portada, salón, cuidado y las 3 posiciones de la galería), textos y preset con vista previa en vivo. Valida en cliente (nombre, teléfono de 10 dígitos, correo y URLs), lleva el foco al primer error, permite descartar y avisa al guardar; el favicon se sube con `carpeta: 'negocio'` (carpeta añadida a `CARPETAS_IMAGENES`). No expone `logoUrl` ni `operacion` porque todavía no tienen consumidor en la UI.
   - Red de seguridad: mientras la instancia no tenga `identidad.nombre` (sin sembrar) la landing usa [`content/landing.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/content/landing.js). Un negocio ya sembrado **no** hereda teléfono ni redes de Three Masters cuando esos campos están vacíos. La página muestra un aviso cuando la instancia aún no está sembrada y exige nombre y teléfono para poder guardar (regla del modelo `Negocio.validar()`).
   - Pendientes al cerrar la fase: eliminar el fallback `content/landing.js`, definir el nombre del producto y documentar el despliegue por cliente.

9. **PWA instalable con modo offline:** ✅ **COMPLETADO**
   - Sin dependencias nuevas (no se usó `vite-plugin-pwa`): el manifiesto y el service worker viven en `public/` y se sirven tal cual.
   - [`manifest.webmanifest`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/public/manifest.webmanifest): `display: standalone`, colores del preset vino, atajos a `/reservar` y `/cuenta`, iconos SVG `any` y `maskable` en [`public/icons/`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/public/icons) (Chromium acepta PNG, SVG o WebP con `sizes`; JPEG no cuenta para instalación).
   - [`public/sw.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/public/sw.js): precachea el app shell, [`offline.html`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/public/offline.html) y los assets con hash leídos del `index.html`; navegaciones red-primero con respaldo cacheado; assets, imágenes y fuentes cache-primero; **la API nunca se intercepta** (otro origen), así la agenda jamás muestra datos viejos. Activar borra cachés de versiones anteriores y `SKIP_WAITING` queda listo para el aviso de actualización.
   - [`src/utils/pwa.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/utils/pwa.js): registra `/sw.js` con scope `/` solo si `import.meta.env.PROD` (en `vite dev` el SW estorbaría al HMR). `main.jsx` lo invoca tras montar la app.
   - Instalación asistida: [`hooks/useInstalacion.js`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/hooks/useInstalacion.js) guarda `beforeinstallprompt` y detecta modo `standalone`/iOS; [`components/InstalarApp`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/components/InstalarApp/InstalarApp.jsx) pinta **Instalar app** en el pie de la landing (`oscuro`) y en el panel (`claro`), con instrucciones manuales en iOS y sin renderizarse si la app ya está instalada o el navegador no lo permite.
   - Aviso de versión nueva: [`components/AvisoActualizacion`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/components/AvisoActualizacion/AvisoActualizacion.jsx) escucha `updatefound`/`waiting`, llama a `activarVersionNueva()` y recarga. Vive en `App.jsx`, fuera de las rutas, y nunca se pinta en desarrollo.
   - `aplicarTema()` sincroniza `<meta name="theme-color">` con el primario del preset, y `index.html` declara manifiesto, `apple-touch-icon`, `apple-mobile-web-app-*` y `color-scheme`.
   - [`vercel.json`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/vercel.json): `Cache-Control: must-revalidate` para `sw.js`, `manifest.webmanifest` y `offline.html`, más `Service-Worker-Allowed: /`.
   - Verificación manual: `npm run build` + `npm run preview` (el SW solo existe en producción y `localhost` es contexto seguro), DevTools → Application → Manifest/Service Workers y Network → Offline. Sin conexión solo hay shell: disponibilidad, catálogo y panel requieren la API.
   - Pendientes: personalizar `name`/`short_name`/colores del manifiesto por instancia (es estático, no lee `Negocio`) y exportar `icono-192.png`/`icono-512.png` si se quiere icono raster en lanzadores Android.

10. **Experiencia móvil y acceso único:** ✅ **COMPLETADO**
   - **Un solo acceso:** [`CuentaPage`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/pages/publico/CuentaPage.jsx) (`/cuenta`) inicia sesión y permite crear cuenta. `RutaPrivada` redirige aquí conservando `state.desde`, y al entrar se respeta ese destino si pertenece al panel del rol (por ejemplo `/admin/citas`). `/admin/login` quedó como redirección para marcadores antiguos; se eliminó `LoginPage`. El cierre de sesión del equipo vuelve a `/cuenta` con el texto de gestión.
   - **Campos sin zoom en iOS:** `index.html` declara `viewport-fit=cover` e `interactive-widget=resizes-content`; los campos suben a 16px por debajo de 820px mediante la regla base de `index.css` y las reglas propias de `Cuenta`, `Reserva`, `PerfilCliente` y los controles de `Formulario` (los que usan las fichas del panel, incluida `Negocio`).
   - **Bordes seguros:** `env(safe-area-inset-*)` en la barra superior, el pie, los paneles de administración, el chatbot, el aviso de actualización, los diálogos y los menús flotantes.
   - **Menú móvil:** [`Navbar`](file:///c:/Users/ASUS/Documents/USCO/6%20SEMESTRE/Ingenieria%20de%20Sotfware%20Orientada%20a%20Objetos/Proyecto%20Final/spa-uñas/frontend-spa-three-masters/src/components/Navbar/Navbar.jsx) recupera la marca con monograma y añade un panel desplegable (enlaces, reserva y cuenta) por debajo de 1024px, con cierre por `Escape` y al navegar; los objetivos táctiles miden ≥44px.
   - **Lectura y selección:** se retiró el `user-select: none` global para poder copiar direcciones y teléfonos, y se conserva `touch-action: manipulation` para evitar el retardo táctil.
   - **Calendario del panel:** en ≤720px el eje de horas y las columnas se estrechan (variables `--calendario-eje` y `--calendario-columna`) para ver más profesionales antes de desplazar; la tabla de citas ya cambiaba a tarjetas a 1280px.


