# Arquitectura y Soporte de Inteligencia Artificial
**Proyecto:** Sistema de Gestión de Citas Web Three Masters Spa  
**Asignatura:** Ingeniería de Software Orientada a Objetos (6° Semestre) — Universidad Surcolombiana  
**Equipo de Desarrollo:** Santiago Calderón Almario & Carlos Esteban Anacona Gonzalez  
**Entregable:** 11 — Apartado de Solución y Arquitectura Asistida por Inteligencia Artificial  

---

## 1. Propósito y Alcance

El uso de Inteligencia Artificial en el proyecto se concibió como una **herramienta técnica de aceleración y soporte de ingeniería**, nunca como un sustituto del criterio ni de las decisiones de diseño del equipo.

* **Lo que se realizó con asistencia de IA:** Generación de código repetitivo (*boilerplate*), borradores de esquemas y modelos de persistencia, aceleración de componentes de interfaz de usuario, estructuración de pruebas unitarias (`node --test`), análisis crítico de inconsistencias y redacción técnica preliminar.
* **Lo que NO se delegó a la IA (100% autoría humana):** La toma de requerimientos con Maryuri Cediel, el alcance del MVP, la arquitectura del sistema (Monolito Modular POO con Inyección de Dependencias), las reglas de negocio críticas (solapamiento de citas, guardas de baja de personal) y la aprobación final de cada entrega.

---

## 2. Herramientas y Modelos Utilizados

El desarrollo combinó dos ecosistemas de IA complementarios según la fase del ciclo de vida:

| Herramienta | Modelo / Versión | Período de Uso | Rol en el Proyecto |
| :--- | :--- | :--- | :--- |
| **Claude (Plan Gratuito)** | Claude 3.5 Sonnet | Semanas 1 a 2<br>(Octubre 2026) | **Cimentación y Análisis:** Estructuración de la propuesta inicial, elicitación y refinamiento de requerimientos, diseño conceptual y elaboración de borradores documentales. |
| **Google Antigravity + Opencode** | Gemini 2.5 / Flash & Pro | Semanas 2 a 4<br>(Noviembre 2026) | **Implementación y Código:** Asistencia directa en el IDE para la codificación modular del backend, creación de componentes frontend React y generación de suites de pruebas unitarias. |

---

## 3. Arquitectura de la Solución Asistida por IA

La integración de la IA no fue caótica ni mediante prompts aislados sin contexto. Se implementó una **arquitectura de ingeniería guiada por contexto cerrado**:

```mermaid
flowchart TD
    subgraph Contexto["1. Insumos y Contexto Cerrado"]
        Inst["Instrucciones del Project<br>(Reglas de rol y comportamiento)"]
        Know["Archivos de Conocimiento<br>(AGENTS.md, Requerimientos, Dominio)"]
    end

    subgraph Interaccion["2. Interacción y Conversación"]
        Prompt["Prompt Técnico del Ingeniero<br>(Petición acotada en piezas pequeñas)"]
        AI["Procesamiento del Modelo<br>(Claude / Antigravity)"]
    end

    subgraph Validacion["3. Control y Verificación Humana"]
        Rev["Revisión Crítica Humana<br>(¿Cumple POO? ¿Hay alucinación?)"]
        Test["Pruebas Unitarias y Linters<br>(node --test / oxlint)"]
    end

    subgraph Salida["4. Artefactos y Registro"]
        Code["Entregable Integrado<br>(Código en main / Documento PDF)"]
        Log["Bitácora de Decisiones<br>(docs/uso-de-ia.md / ADRs)"]
    end

    Inst --> AI
    Know --> AI
    Prompt --> AI
    AI --> Rev
    Rev -->|Rechazado / Ajuste| Prompt
    Rev -->|Aprobado| Test
    Test --> Code
    Rev --> Log
```

---

## 4. Instrucciones del Sistema (System Prompts) y Prompts Clave

### 4.1. Instrucciones Base del Project (Reglas de Rol y Comportamiento)
Para mantener a la IA dentro de los límites estrictos de la ingeniería de software, se configuró el siguiente **System Prompt permanente**:

> **Rol:** Eres un asistente de ingeniería de software para un equipo de dos estudiantes (USCO) que desarrolla una aplicación web para un spa de uñas de Garzón, Huila. Apoyas con criterio profesional; el equipo decide, tú propones, explicas, revisas y documentas.  
> **Reglas obligatorias:**  
> 1. *No inventes requisitos del negocio:* Todo lo que no provenga de una entrevista, del docente o de un documento del spa es una hipótesis. Márcala como "HIPÓTESIS" e indica cómo validarla.  
> 2. *Alternativas antes de código:* Antes de dar código, propón alternativas con ventajas y desventajas, y recomienda una. Código solo cuando se pida o cuando la decisión ya esté tomada.  
> 3. *Piezas pequeñas:* Trabaja en piezas pequeñas (una función, un endpoint, un diagrama). No generes módulos enteros sin que se pida.  
> 4. *Sé crítico:* Señala riesgos, contradicciones y vacíos en lo que el equipo plantee. No apruebes por cortesía.  
> 5. *No asumas funcionalidades:* Si falta información, pregunta una sola cosa a la vez o lista los supuestos.  
> 6. *Contexto primero:* Consulta el contexto del proyecto (`AGENTS.md`, modelo de dominio) antes de responder. Si algo lo contradice, avisa.  
> 7. *Verificación técnica:* Lo técnico se verifica con documentación oficial (Express, Mongoose, React, Node.js).  
> 8. *Coherencia y trazabilidad:* Requisitos, UML, modelo de datos y código deben decir lo mismo. Cada elemento debe rastrearse a su origen.  
> 9. *Registro de decisiones:* Cuando una respuesta cambie una regla, recuerda anotarla en la bitácora (`docs/uso-de-ia.md`).  
> 10. *Privacidad estricta:* Prohibido pedir o usar credenciales o datos reales de clientes.  
> **Formato:** Español directo y conciso.

---

### 4.2. Prompts Representativos Reales por Entregable

* **Prompt de Arranque Inicial (Claude Gratuito - Análisis):**
  > *"Realización de una aplicación web de Spa de Uñas utilizando el stack MERN. Necesito crear un Backend que contenga la API para la gestión de un salón de uñas."*  
  *(A partir de este prompt, Claude propuso la estructura base modular que posteriormente el equipo acopló a la arquitectura POO exigida por la USCO).*
* **Prompt para Lógica de Disponibilidad (Antigravity - Código):**
  > *"Con base en la clase de dominio Cita y el método validarHorario(), implementa el método seSolapaCon(otraCita) para que detecte solapamientos estrictos dentro de la misma fecha y manicurista, considerando que las horas están en formato string 'HH:mm'."*
* **Prompt para Pruebas Unitarias (Calidad):**
  > *"Genera una suite de pruebas unitarias nativas con 'node:test' y 'assert/strict' para CitaServicio.crearCita, simulando con mocks el repositorio de citas y verificando que lance ConflictError si hay solapamiento."*

---

## 5. Mecanismos de Control Aplicados

Para evitar alucinaciones, código inseguro o desviación de requerimientos, se establecieron cuatro filtros de control:

1. **Protocolo de "Hipótesis":** Si la IA sugería una funcionalidad no respaldada por la entrevista con Maryuri Cediel (ej. propuso pago de anticipos con tarjeta), se marcaba como *HIPÓTESIS* y era descartada por el equipo para el MVP.
2. **Desarrollo en Piezas Atómicas:** Se prohibió la generación masiva de módulos completos. Se avanzó clase por clase, función por función y endpoint por endpoint.
3. **Revisión Humana Cruzada:** Todo fragmento de código generado por IA fue revisado obligatoriamente por el compañero de equipo antes de fusionarse en `main`.
4. **Verificación Automatizada:** Ningún código propuesto por IA se consideró válido sin compilar con `oxlint` y pasar la suite de pruebas unitarias dinámicas (`node --test`).

---

## 6. Reglas de Negocio Inmutables y Límites Impuestos

Se configuró un "muro de contención" (*guardrails*) explícito en las instrucciones del proyecto:

* **Contexto inmutable:**
  - El sistema maneja únicamente servicios de uñas (manicura y pedicura); barbería y peluquería quedan **estrictamente fuera**.
  - La cita nace confirmada y no exige cuenta previa para la clienta.
  - La fecha se almacena en medianoche UTC (`00:00:00.000Z`) y las horas en `"HH:mm"`.
  - El precio del servicio y el nombre de la profesional se congelan al agendar mediante *snapshots* inmutables.
* **Prohibiciones directas a la IA:**
  - Prohibido proponer bases de datos relacionales SQL (la base es MongoDB con Mongoose).
  - Prohibido sugerir frameworks de pruebas pesados (como Jest o Mocha); se utiliza exclusivamente el runner nativo de Node.js.
  - Prohibido diseñar sistemas de correo SMTP o SMS; el canal de contacto asistido es exclusivamente WhatsApp (`wa.me`).

---

## 7. Agentes, Skills y Componentes Técnicos

En el entorno de desarrollo avanzado con **Antigravity y Opencode** se utilizaron capacidades y extensiones especializadas:

* **Skill Especializada en Interfaz de Usuario (UI / Generative UI):**
  - Utilizada para garantizar que los componentes de React 19 mantuvieran un estándar visual impecable, maquetando vistas accesibles, responsivas y alineadas con la paleta de colores del salón (tonos vino, rosa palo y neutrales claros) mediante CSS Modules.
* **Componente de Integración Opencode:**
  - Puente entre el modelo de lenguaje y el espacio de trabajo local para la navegación sintáctica del árbol de archivos y ejecución de diagnósticos de código en tiempo real.
* **Generación de Hojas de Cálculo (.xlsx / .csv):**
  - Componente utilizado para transformar la lista de 120 tareas y el burndown chart de Scrum en formatos de hoja de cálculo estructurados para exportación a PDF.

---

## 8. Matriz de Uso de IA por Entregable

| Entregable Oficial | Nivel de Asistencia de IA | Tarea Realizada por la IA | Control Humano / Decisión del Equipo |
| :--- | :---: | :--- | :--- |
| **01. Proceso de Desarrollo** | Medio | Redacción preliminar y esquemas Mermaid. | Validación de hitos H1 a H6 y fechas reales. |
| **02. Prototipo en Figma** | Nulo | No participó. | Diseñado 100% manualmente por el equipo. |
| **03. Propuesta PMO** | Bajo | Estructuración inicial de plantillas. | Alcance, tarifas y compromisos pactados con el cliente. |
| **04. Requerimientos** | Medio | Redacción de criterios INVEST. | Validación estricta con la entrevista real de Maryuri Cediel. |
| **05. Historias de Usuario** | Medio | Desglose inicial de criterios de aceptación. | Priorización MoSCoW y ajuste de roles por el PO. |
| **06. Pila del Producto** | Bajo | Cálculo estimativo de horas por puntos. | Asignación de sprints y compromiso de capacidad. |
| **07. Lista de Tareas** | Medio | Sugerencia de tareas técnicas por historia. | Verificación de dependencias y asignación de responsables. |
| **08. Arquitectura (SAD)** | Medio | Borradores de texto descriptivo de capas. | Elección de Monolito Modular y Modelo de Dominio. |
| **09. Diagramas UML** | Medio | Sintaxis PlantUML y Mermaid para diagramas. | Corrección de asociaciones, visibilidad y multiplicidad. |
| **10. Lógica de Datos** | Alto | Estructuración del documento y ejemplos JSON. | Decisión de Snapshot Pattern e índices compuestos. |
| **11. Apartado de IA** | Medio | Consolidación y formato del reporte. | Verificación ética y transparencia metodológica. |

---

## 9. Registro de Decisiones Relevantes Asistidas por IA

Tomado de la bitácora oficial del proyecto (`docs/uso-de-ia/uso-de-ia.md`):

| Fecha | Decisión Técnica | Qué recomendó la IA | Qué decidió el equipo y por qué | Artefactos Afectados |
| :--- | :--- | :--- | :--- | :--- |
| **2026-10-29** | Hero público del sistema | Usar una fotografía de stock con variable CSS. | **Aceptado:** Se dejó degradado elegante de respaldo con CSS ya que la imagen binaria no se había exportado aún desde Figma. | `Hero.module.css` |
| **2026-11-02** | Esquema de Autenticación | Almacenar token en cookies `httpOnly`. | **Corregido por el equipo:** Se adoptó Bearer token en encabezado `Authorization` por compatibilidad directa con `axiosClient` sin requerir CSRF en esta fase. | `auth.servicio.js`, `autorizacion.js` |
| **2026-11-02** | Panel de la profesional | Reutilizar endpoints de administración con filtro en frontend. | **Rechazado por el equipo:** Se crearon endpoints y rutas exclusivas con validación estricta de pertenencia en backend por seguridad. | `citas.routes.js`, `CitaControlador.js` |
| **2026-11-03** | Vínculo de historial clienta | Requerir verificación por SMS para vincular citas. | **Ajustado por el equipo:** Se vincula temporalmente por teléfono y nombre normalizados en el primer login para no agregar costos de pasarela SMS en el MVP. | `cliente.servicio.js`, `Cliente.js` |
| **2026-11-04** | Cancelación autenticada | Reconstruir el link público de token. | **Rechazado por el equipo:** El token original no se almacena en base de datos (solo su hash SHA-256); se implementó cancelación privada por ID de cita. | `citas.servicio.js`, `MisCitasPage.jsx` |

---

## 10. Errores Detectados y Correcciones del Equipo

La supervisión constante permitió detectar fallas típicas de los LLMs:
1. **Intento de usar paquetes obsoletos o externos:** La IA intentó sugerir dependencias externas como `moment.js` o `date-fns` para cálculo de horas; el equipo corrigió esto exigiendo el uso de las clases de dominio propias `Hora.js` y `Fecha.js` basadas en el estándar de JavaScript.
2. **Propuesta de claves foráneas relacionales:** La IA sugirió en varias ocasiones relaciones relacionales rígidas con borrado en cascada automático; el equipo corrigió esto forzando la lógica en la capa de servicio con guardas de negocio (ADR-03).
3. **Omisión de normalización de cadenas:** Inicialmente la IA comparaba nombres y teléfonos con coincidencia exacta sensible a mayúsculas y espacios; el equipo corrigió agregando normalización (`trim`, `toLowerCase`, descarte de tildes y extracción de 10 dígitos).

---

## 11. Privacidad y Consideraciones Éticas

* **Cero datos reales compartidos:** En ningún momento se introdujeron nombres reales, números telefónicos verdaderos de clientas ni datos bancarios en los prompts de IA. Todos los ejemplos y pruebas utilizaron datos sintéticos estructurados (ficticios).
* **Ausencia de secretos en prompts:** Las credenciales de base de datos (`MONGODB_URI`), llaves secretas de JWT y credenciales de Cloudinary jamás fueron enviadas a los modelos; se manejaron localmente a través de variables de entorno `.env`.
* **Honestidad académica:** El uso de Inteligencia Artificial se declara de manera abierta y transparente en cumplimiento con el reglamento de la Universidad Surcolombiana y las directrices de INNOVASOFT IX.
