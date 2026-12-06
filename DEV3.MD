# 📘 DEV3.MD — Manual Técnico Integral del Sistema de Encuestas

> **Documento Oficial de Arquitectura, Dominio, Base de Datos, Seguridad, Flujos y API Reference.**  
> Este documento consolida el estado completo del proyecto (`Proyecto_Encuestas` + integración con `ProyectoEncuestas_Front`), detallando cada capa, entidad, caso de uso, adaptador, regla de negocio, flujo de comunicación y endpoint vigente.

---

## 📑 Tabla de Contenidos
1. [Visión General del Proyecto](#-visión-general-del-proyecto)
2. [Principios de Arquitectura Hexagonal & SOLID](#-principios-de-arquitectura-hexagonal--solid)
3. [Stack Tecnológico](#-stack-tecnológico)
4. [Modelo de Base de Datos & Persistencia](#-modelo-de-base-de-datos--persistencia)
5. [Estructura del Proyecto y Catálogo de Archivos](#-estructura-del-proyecto-y-catálogo-de-archivos)
6. [Trazabilidad y Flujo de Comunicación](#-trazabilidad-y-flujo-de-comunicación)
7. [Módulos del Negocio y Reglas Implementadas](#-módulos-del-negocio-y-reglas-implementadas)
8. [Seguridad, Middlewares y Contrato de Errores](#-seguridad-middlewares-y-contrato-de-errores)
9. [Catálogo Completo de Endpoints (API Reference)](#-catálogo-completo-de-endpoints-api-reference)
10. [Integración con el Frontend (`ProyectoEncuestas_Front`)](#-integración-con-el-frontend-proyectoencuestas_front)
11. [Guía de Pruebas con Postman y Entorno de Desarrollo](#-guía-de-pruebas-con-postman-y-entorno-de-desarrollo)

---

## 🎯 Visión General del Proyecto

El **Sistema de Gestión de Encuestas** es una plataforma backend RESTful diseñada para administrar el ciclo de vida completo de encuestas institucionales, académicas o empresariales, desde su diseño en borrador hasta la analítica general e individual por estudiante.

### 👥 Actores y Roles del Negocio
* **ADMIN (Administrador — `roleId: 1`):** Control total de la plataforma: gestión de roles y usuarios, diseño y edición de encuestas en borrador, publicación/reactivación/inactivación, retorno a borrador (si no hay respuestas), consulta de respuestas detalladas, dashboard general de estadísticas y dashboard individual por estudiante.
* **STUDENT / ENCUESTADO (`roleId: 2`):** Se registra e inicia sesión con Firebase, consulta encuestas publicadas y vigentes, responde cada encuesta una sola vez (incluyendo acceso por QR) y revisa su historial en "Mis respuestas".

### 🔄 Ciclo de Vida de una Encuesta
```mermaid
stateDiagram-v2
    [*] --> Borrador: POST /surveys (status = 2)
    Borrador --> Borrador: Editar título/fecha/preguntas/opciones
    Borrador --> Publicada: PATCH /surveys/:id/publish (status = 1)
    Publicada --> Publicada: POST /surveys/:id/responses (1 vez por usuario)
    Borrador --> Inactiva: PATCH /surveys/:id/deactivate (status = 0)
    Publicada --> Inactiva: PATCH /surveys/:id/deactivate (status = 0)
    Publicada --> Borrador: PATCH /surveys/:id/draft (solo si tiene 0 respuestas)
    Inactiva --> Publicada: PATCH /surveys/:id/activate (status = 1)
```

---

## 🏛️ Principios de Arquitectura Hexagonal & SOLID

La arquitectura hexagonal (**Ports & Adapters**) aísla completamente las reglas de negocio del framework web (Express), de Firebase, del ORM (TypeORM) y del motor de base de datos (PostgreSQL).

```mermaid
flowchart TD
    subgraph EXTERNO ["1. Mundo Exterior (Clientes HTTP / Postman / Frontend Angular)"]
        HTTP_REQ["Petición HTTP (JSON + Token Bearer de Firebase)"]
    end

    subgraph INFRAESTRUCTURA ["2. Capa de Infraestructura (src/infraestrucure)"]
        SEC["securityMiddleware (Headers, Rate Limit, Null Bytes, CORS)"]
        AUTH["authMiddleware (Firebase Admin + Usuario activo en BD)"]
        ROLE["roleMiddleware (authorizeRole / authorizeSelfOrAdmin)"]
        ROUTER["Express Routes (*Routes.ts)"]
        CONTROLLER["Controllers (*Controller.ts + parseId + Joi + sendError)"]
        ADAPTER["TypeORM Adapters (*Adapter.ts)"]
        ENTITIES["TypeORM Entities (*Entity.ts)"]
        DB[(PostgreSQL Database)]
    end

    subgraph APLICACION ["3. Capa de Aplicación (src/application)"]
        APP_SERVICES["Casos de Uso (*Application.ts)"]
    end

    subgraph DOMINIO ["4. Capa de Dominio (src/domain) - NÚCLEO PURO"]
        PORTS["Puertos / Contratos (*Port.ts)"]
        MODELS["Modelos e Interfaces Puras"]
    end

    HTTP_REQ --> SEC
    SEC --> AUTH
    AUTH --> ROLE
    ROLE --> ROUTER
    ROUTER --> CONTROLLER
    CONTROLLER --> APP_SERVICES
    APP_SERVICES --> PORTS
    ADAPTER -.->|Implementa| PORTS
    APP_SERVICES --> ADAPTER
    ADAPTER --> ENTITIES
    ENTITIES --> DB
```

### 💎 Aplicación de Principios SOLID
1. **Single Responsibility Principle (SRP):**
   - El *Controller* valida formato HTTP (`parseId`, esquemas Joi) y delega respuestas/errores (`sendError`).
   - La capa *Application* encapsula únicamente reglas de negocio y transiciones de estado.
   - El *Adapter* traduce entre entidades ORM y objetos puros del dominio.
   - Los middlewares transversales separan seguridad HTTP (`securityMiddleware`), autenticación (`authMiddleware`) y autorización (`roleMiddleware`).
2. **Open/Closed Principle (OCP):**
   - El dominio define contratos abiertos a extensión mediante nuevos adaptadores sin modificar la capa de aplicación.
3. **Liskov Substitution Principle (LSP):**
   - Cada adaptador implementa íntegramente su `*Port` respetando tipos, precondiciones y poscondiciones.
4. **Interface Segregation Principle (ISP):**
   - Puertos dedicados por agregado ([`UserPort.ts`](src/domain/UserPort.ts), [`SurveyPort.ts`](src/domain/SurveyPort.ts), [`QuestionPort.ts`](src/domain/QuestionPort.ts), [`ResponseOptionPort.ts`](src/domain/ResponseOptionPort.ts), [`RolePort.ts`](src/domain/RolePort.ts), [`SurveyResponsePort.ts`](src/domain/SurveyResponsePort.ts)) y modelos ligeros como `SessionUser` y `StudentSummary` para evitar cargar datos pesados (como `avatarBase64`) en cada request.
5. **Dependency Inversion Principle (DIP):**
   - Toda la capa `src/application/` depende exclusivamente de interfaces de dominio (`*Port`), nunca de TypeORM ni de Express.

---

## 🛠️ Stack Tecnológico

| Componente | Tecnología | Versión / Propósito |
| :--- | :--- | :--- |
| **Entorno de Ejecución** | Node.js / TypeScript | Node v20+ / TypeScript `^5.8.2` |
| **Framework HTTP** | Express.js | `^4.21.2` |
| **ORM & Persistencia** | TypeORM | `^0.3.20` (`synchronize: false`, `logging: false`) |
| **Motor de Base de Datos** | PostgreSQL | v14+ (`SERIAL`, `BYTEA`, `TIMESTAMPTZ`, índices únicos parciales) |
| **Validación de Payloads** | Joi | `^17.13.3` (variables de entorno, bodys y query params) |
| **Autenticación** | Firebase Authentication (`firebase-admin`) | `^14.5.0` (verificación por `FIREBASE_PROJECT_ID`) |
| **Compresión de Archivos** | Node.js `zlib` | Gzip nivel 9 para avatares en `BYTEA` |
| **Runner de Desarrollo** | `tsx` | `^4.19.3` (`tsx watch src/index.ts`) |

---

## 🗄️ Modelo de Base de Datos & Persistencia

El sistema implementa **identificadores numéricos enteros autoincrementales (`SERIAL`)** y una política estricta de **baja lógica sin borrado físico**:
- En tablas generales (`roles`, `users`, `questions`, `response_options`, `survey_responses`, `response_details`): `1 = ACTIVO`, `0 = INACTIVO`.
- En `surveys`: `2 = BORRADOR` (por defecto), `1 = PUBLICADA`, `0 = INACTIVA`.
- Regla de unicidad en respuestas: índice único parcial `uq_survey_response_user ON survey_responses(survey_id, user_id) WHERE status = 1`.
- Scripts SQL disponibles: [`init_database.sql`](init_database.sql) (idempotente), [`ajuste_base_existente.sql`](ajuste_base_existente.sql) y [`ajuste_firebase.sql`](ajuste_firebase.sql).

### Diagrama Entidad-Relación (Mermaid)
```mermaid
erDiagram
    roles ||--o{ users : "role_id"
    users ||--o{ surveys : "user_id"
    users ||--o{ survey_responses : "user_id"
    surveys ||--o{ questions : "survey_id"
    surveys ||--o{ survey_responses : "survey_id"
    questions ||--o{ response_options : "question_id"
    questions ||--o{ response_details : "question_id"
    survey_responses ||--o{ response_details : "survey_response_id"
    response_options ||--o{ response_details : "option_id"

    roles {
        int role_id PK
        varchar name UK
        varchar description
        smallint status
    }

    users {
        int user_id PK
        varchar name
        varchar email UK
        varchar firebase_uid UK
        varchar password_hash "nullable / en desuso"
        timestamptz created_at
        smallint status_user
        int role_id FK
        bytea photo_data
        varchar photo_mime_type
    }

    surveys {
        int survey_id PK
        varchar title
        text description
        timestamptz created_at
        timestamptz close_date
        smallint status "0=Inactiva, 1=Publicada, 2=Borrador"
        int user_id FK
    }

    questions {
        int question_id PK
        text question_text
        varchar question_type "Escala | Abierta | Seleccion Multiple"
        boolean is_required
        int display_order
        smallint status
        int survey_id FK
    }

    response_options {
        int option_id PK
        varchar option_text
        int display_order
        smallint status
        int question_id FK
    }

    survey_responses {
        int survey_response_id PK
        timestamptz submitted_at
        smallint status
        int survey_id FK
        int user_id FK
    }

    response_details {
        int detail_id PK
        text response_text
        smallint status
        int survey_response_id FK
        int question_id FK
        int option_id FK
    }
```

---

## 📁 Estructura del Proyecto y Catálogo de Archivos

```text
Proyecto_Encuestas/
├── .env                                        # Variables de entorno locales (fuera de Git)
├── .env.example                                # Plantilla oficial de variables de entorno
├── package.json                                # Dependencias y scripts (dev, build, start, test:security)
├── tsconfig.json                               # Configuración estricta de TypeScript
├── init_database.sql                           # Esquema PostgreSQL limpio e idempotente
├── ajuste_base_existente.sql                   # Migración para bases de versión anterior
├── ajuste_firebase.sql                         # Migración para añadir firebase_uid y hacer opcional password_hash
├── Proyecto_Encuestas.postman_collection.json  # Colección oficial de Postman
├── POSTMAN_GUIA_PRUEBAS.md                     # Guía paso a paso con payloads nuevos para Postman
├── README.MD                                   # Guía rápida de instalación y uso
├── CAMBIOS.md                                  # Registro detallado de decisiones y cambios
├── SEGURIDAD.md                                # Informe de auditoría y pruebas de seguridad
├── DEV3.MD                                     # Documentación técnica maestra (este archivo)
├── pruebas/
│   └── seguridad.js                            # Suite automatizada de ataques/seguridad HTTP (npm run test:security)
└── src/
    ├── index.ts                                # Arranque ordenado: primero connectDB(), luego ServerBootstrap
    │
    ├── domain/                                 # 🔴 NÚCLEO DE DOMINIO (Puro, sin dependencias externas)
    │   ├── Role.ts                             # Interface Role y constantes ROLES (ADMIN=1, STUDENT=2)
    │   ├── RolePort.ts                         # Puerto de persistencia para Roles
    │   ├── User.ts                             # Interfaces User y SessionUser (con firebaseUid)
    │   ├── UserPort.ts                         # Puerto de Usuarios + StudentSummary
    │   ├── Survey.ts                           # Interface Survey y SURVEY_STATUS (0, 1, 2)
    │   ├── SurveyPort.ts                       # Puerto de Encuestas
    │   ├── Question.ts                         # Interface Question y QuestionType
    │   ├── QuestionPort.ts                     # Puerto de Preguntas
    │   ├── ResponseOption.ts                   # Interface ResponseOption
    │   ├── ResponseOptionPort.ts               # Puerto de Opciones de Respuesta
    │   ├── SurveyResponse.ts                   # Modelos SurveyResponse y ResponseDetail
    │   └── SurveyResponsePort.ts               # Puerto de Respuestas + SurveyStatistics + StudentDashboard
    │
    ├── application/                            # 🟡 CASOS DE USO (Lógica del Negocio)
    │   ├── RoleApplication.ts                  # Normalización, duplicados y protección de roles base (1 y 2)
    │   ├── UserApplication.ts                  # getOrCreateSessionUser por UID, consulta y baja lógica
    │   ├── SurveyApplication.ts                # Borrador, publicación, retorno a borrador, filtros por rol
    │   ├── QuestionApplication.ts              # Validación de tipos y restricción de edición a borrador
    │   ├── ResponseOptionApplication.ts        # Validación de orden único y restricción a borrador
    │   └── SurveyResponseApplication.ts        # Validación de envíos, 1 respuesta/usuario, stats y StudentDashboard
    │
    └── infraestrucure/                         # 🟢 INFRAESTRUCTURA (Conexión al exterior)
        ├── adapter/                            # Adaptadores TypeORM
        │   ├── RoleAdapter.ts
        │   ├── UserAdapter.ts                  # Incluye consulta liviana de sesión, estudiantes activos y gzip
        │   ├── SurveyAdapter.ts                # Guardado en cascada y carga ordenada por displayOrder
        │   ├── QuestionAdapter.ts              # Cascade options y filtro por estado
        │   ├── ResponseOptionAdapter.ts
        │   └── SurveyResponseAdapter.ts        # Envío, conteos, mis respuestas, estadísticas y student dashboard
        ├── bootstrap/
        │   └── server.bootstrap.ts             # Levanta el servidor HTTP en envs.PORT
        ├── config/
        │   ├── data-base.ts                    # DataSource PostgreSQL (synchronize: false, logging: false)
        │   ├── environment-vars.ts             # Validación Joi de .env
        │   └── firebase.ts                     # Inicializa firebase-admin con FIREBASE_PROJECT_ID
        ├── controller/                         # Controladores HTTP de Express
        │   ├── RoleController.ts
        │   ├── UserController.ts
        │   ├── SurveyController.ts
        │   ├── QuestionController.ts
        │   ├── ResponseOptionController.ts
        │   └── SurveyResponseController.ts
        ├── entities/                           # Entidades ORM TypeORM
        │   ├── RoleEntity.ts
        │   ├── User.ts
        │   ├── Survey.ts
        │   ├── QuestionEntity.ts
        │   ├── ResponseOptionEntity.ts
        │   ├── SurveyResponseEntity.ts
        │   └── ResponseDetailEntity.ts
        ├── routes/                             # Enrutadores Express y composición (wiring)
        │   ├── RoleRoutes.ts
        │   ├── UserRoutes.ts
        │   ├── SurveyRoutes.ts
        │   ├── QuestionRoutes.ts
        │   ├── ResponseOptionRoutes.ts
        │   └── surveyResponseRoutes.ts
        ├── util/                               # Validadores Joi y utilidades
        │   ├── email-validation.ts
        │   ├── http-utils.ts                   # parseId() y sendError() centralizados
        │   ├── imageCompressor.ts              # Compresión/descompresión gzip para avatares
        │   ├── questionValidator.ts
        │   ├── role-validation.ts
        │   ├── surveyResponseValidator.ts      # Payload de envío + filtros de estadísticas (?from=&to=)
        │   ├── surveyValidator.ts
        │   ├── survey-update-validation.ts
        │   └── user-update-validation.ts
        └── web/
            ├── app.ts                          # Express App: middlewares globales, rutas, 404 y error handler
            ├── authMiddleware.ts               # Verificación de Firebase ID Token y estado del usuario
            ├── roleMiddleware.ts               # authorizeRole(), authorizeSelfOrAdmin(), isAdmin()
            └── securityMiddleware.ts           # Cabeceras HTTP, rateLimit() y rejectNullBytes()
```

---

## ⚡ Trazabilidad y Flujo de Comunicación

Secuencia típica de una petición protegida (ej. crear pregunta en una encuesta en borrador):

```mermaid
sequenceDiagram
    autonumber
    actor Cliente as Cliente HTTP (Frontend / Postman)
    participant SecMW as securityMiddleware
    participant AuthMW as authMiddleware
    participant RoleMW as roleMiddleware
    participant Controller as QuestionController
    participant App as QuestionApplication
    participant Port as QuestionPort / SurveyPort
    participant Adapter as Adapters (TypeORM)
    participant DB as PostgreSQL

    Cliente->>SecMW: POST /api/surveys/1/questions (Bearer Firebase Token)
    SecMW->>AuthMW: Cabeceras, Rate Limit, JSON ≤5MB y sin bytes nulos
    AuthMW->>AuthMW: firebaseAuth.verifyIdToken(token)
    AuthMW->>DB: getOrCreateSessionUser(uid) y verifica status = 1
    alt Token inválido / usuario inactivo
        AuthMW-->>Cliente: 401 Unauthorized / 403 Forbidden
    end
    AuthMW->>RoleMW: req.user = { userId, email, roleId }
    RoleMW->>RoleMW: authorizeRole(ROLES.ADMIN)
    alt Rol diferente de ADMIN
        RoleMW-->>Cliente: 403 Forbidden
    end
    RoleMW->>Controller: Pasa validación RBAC
    Controller->>Controller: parseId() + loadQuestionData(req.body) [Joi]
    Controller->>App: createQuestion(data)
    App->>Port: ensureSurveyIsDraft(surveyId) + validar tipo
    Port->>Adapter: Ejecuta consulta y persistencia TypeORM
    Adapter->>DB: INSERT questions (+ response_options en cascada)
    DB-->>Adapter: Retorna questionId
    Adapter-->>Controller: Retorna questionId
    Controller-->>Cliente: 201 Created { message, questionId }
```

---

## 🧩 Módulos del Negocio y Reglas Implementadas

### 1. Módulo: Roles (`roles`)
* **Nombres normalizados** en mayúsculas y únicos (`ADMIN = 1`, `STUDENT = 2`).
* **Protección de roles base:** `RoleApplication` impide renombrar o inactivar los roles `1` y `2`.
* **Acceso:** Todas las rutas de roles requieren `ADMIN`.

### 2. Módulo: Usuarios (`users`)
* **Autenticación delegada a Firebase:** El backend no maneja registro, login ni contraseñas. En el primer ingreso de un token válido de Firebase, `UserApplication.getOrCreateSessionUser` crea el usuario en PostgreSQL enlazado **solo por `firebaseUid`** con rol `STUDENT`.
* **Edición segura:** `PUT /users/:id` solo permite al usuario editar su `name` y `avatarBase64` (Data URI PNG/JPEG/WEBP hasta ~3 MB, comprimido con `gzip` en `BYTEA`). Solo un `ADMIN` puede cambiar `roleId` o `status` de **otro** usuario; nadie puede inactivar su propia cuenta ni cambiar su propio rol/estado.
* **Listado de estudiantes activos:** `GET /users/students` expone `{ id, name, email }` de estudiantes activos para el dashboard individual.

### 3. Módulo: Encuestas (`surveys`)
* **Borrador obligatorio:** Toda encuesta se crea con `status = 2` (`SURVEY_STATUS.DRAFT`) y su `userId` se toma del token.
* **Edición restringida:** `PUT /surveys/:id`, al igual que altas/bajas/edición de preguntas y opciones, solo se permite mientras la encuesta esté en **Borrador**.
* **Reglas de publicación (`publish`) y reactivación (`activate`):** Exigen fecha de cierre futura (si existe), al menos una pregunta activa y, para preguntas de `Escala` o `Seleccion Multiple`, al menos una opción activa.
* **Retorno a borrador (`PATCH /surveys/:id/draft`):** Permite regresar una encuesta publicada a borrador únicamente si todavía tiene `0` respuestas.
* **Visibilidad por rol:** Los estudiantes solo ven encuestas publicadas (`status = 1`), sin `userId` creador ni `responseCount`, e incluyendo `questionCount` y `answered` (`boolean`).

### 4. Módulo: Preguntas y Opciones (`questions` & `response_options`)
* **Tipos permitidos:** `'Escala'`, `'Abierta'` y `'Seleccion Multiple'`.
* **Orden automático y único:** Si no se envía `displayOrder`, se asigna al final. Las opciones dentro de una misma pregunta no pueden repetir `displayOrder`.

### 5. Módulo: Respuestas, Estadísticas y Dashboards (`survey_responses` & `response_details`)
* **Validación estricta de envíos (`POST /surveys/:surveyId/responses`):**
  - Exige sesión iniciada (`userId` tomado del token).
  - La encuesta debe estar publicada (`status = 1`) y vigente (`closeDate > now`).
  - **Una respuesta por usuario y encuesta:** Validado en aplicación e impuesto en PostgreSQL con el índice único `uq_survey_response_user` (responde `409 Conflict` ante duplicados o envíos simultáneos).
  - Verifica pertenencia y estado activo de cada pregunta/opción, respuestas obligatorias, ausencia de opciones repetidas en selección múltiple y coherencia entre tipo de pregunta (`Abierta` con texto vs. cerradas con `optionId`).
* **Mis respuestas (`GET /users/me/responses`):** Historial de encuestas contestadas por el usuario autenticado, ordenadas por `displayOrder`.
* **Estadísticas consolidadas (`GET /surveys/:surveyId/statistics`):** Admite `?from=` y `?to=` en ISO 8601. Calcula `totalSubmissions`, `totalStudents`, `studentsAnswered`, `participation` (%), `averageScore`, conteo de sentimiento (`positive`: 4-5, `neutral`: 3, `negative`: 1-2), conteos de opciones usando `Object.create(null)` (protección contra *Prototype Pollution*) y respuestas abiertas.
* **Dashboard por estudiante (`GET /students/:studentId/dashboard`):** Devuelve la ficha del estudiante activo, sus `answeredSurveys` con cada pregunta/respuesta y sus `pendingSurveys` (publicadas y vigentes aún sin contestar).

---

## 🛡️ Seguridad, Middlewares y Contrato de Errores

Implementado en [`securityMiddleware.ts`](src/infraestrucure/web/securityMiddleware.ts), [`app.ts`](src/infraestrucure/web/app.ts) y [`http-utils.ts`](src/infraestrucure/util/http-utils.ts):

* **Cabeceras de seguridad:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `Strict-Transport-Security`, `Cache-Control: no-store`, y `x-powered-by` deshabilitado.
* **Límites de entrada:** JSON máximo de `5 MB`, filtro `rejectNullBytes` (`\u0000`), validación estricta de IDs enteros con `parseId()` (evita desbordamientos en PostgreSQL), y límite de peticiones por IP configurable vía `RATE_LIMIT_MAX` (`429 Too Many Requests`).
* **CORS:** Restringido a los orígenes configurados en `FRONTEND_URL`.
* **Formato único de errores:** Todas las respuestas de error devuelven `{ "error": "mensaje" }`, ocultando detalles internos de PostgreSQL o stack traces al cliente.

| Código | Significado |
| :--- | :--- |
| `400` | Datos inválidos (Joi), ID de ruta inválido, JSON malformado o regla de estado incumplida |
| `401` | Falta token o token de Firebase inválido/expirado |
| `403` | Permisos insuficientes (rol distinto a `ADMIN` / perfil ajeno) o usuario inactivo |
| `404` | Recurso o ruta inexistente (o estudiante consultando encuesta borrador/inactiva) |
| `409` | Registro duplicado (rol/correo repetido, orden duplicado o encuesta ya respondida) |
| `413` | Cuerpo de la petición mayor a `5 MB` |
| `429` | Límite de peticiones por IP superado |
| `500` | Error interno (el detalle se registra únicamente en logs del servidor) |

---

## 📡 Catálogo Completo de Endpoints (API Reference)

**Base URL:** `http://localhost:3000/api`

### 🩺 0. Salud
| Método | Endpoint | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Público | Responde `{ "status": "UP" }`. |

### 🎭 1. Módulo: Roles
| Método | Endpoint | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/roles` | Token (`ADMIN`) | Lista roles activos (`?includeInactive=true` para todos). |
| `GET` | `/roles/:id` | Token (`ADMIN`) | Obtiene un rol por ID. |
| `POST` | `/roles` | Token (`ADMIN`) | Crea un rol nuevo. |
| `PUT` | `/roles/:id` | Token (`ADMIN`) | Actualiza un rol (roles 1 y 2 protegidos). |
| `PATCH` | `/roles/:id/deactivate` | Token (`ADMIN`) | Inactiva lógicamente un rol (`status = 0`). |
| `PATCH` | `/roles/:id/activate` | Token (`ADMIN`) | Reactiva un rol (`status = 1`). |
| `DELETE` | `/roles/:id` | Token (`ADMIN`) | Baja lógica equivalente a inactivar. |

### 👤 2. Módulo: Usuarios
| Método | Endpoint | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/users/me` | Token | Perfil del usuario autenticado (y creación automática en primer ingreso). |
| `GET` | `/users` | Token (`ADMIN`) | Lista todos los usuarios (`?includeInactive=true` opcional). |
| `GET` | `/users/students` | Token (`ADMIN`) | Lista estudiantes activos (`{ id, name, email }`). |
| `GET` | `/users/email/:email` | Token (`ADMIN`) | Consulta un usuario por correo. |
| `GET` | `/users/:id` | Token (Propio o `ADMIN`) | Consulta un usuario por ID. |
| `PUT` / `PATCH` | `/users/:id` | Token (Propio o `ADMIN`) | Actualiza `name`, `avatarBase64` (y `roleId`/`status` solo si `ADMIN` sobre otro usuario). |
| `PATCH` | `/users/:id/deactivate` | Token (`ADMIN`) | Inactiva un usuario (no permite auto-inactivarse). |
| `PATCH` | `/users/:id/activate` | Token (`ADMIN`) | Reactiva un usuario. |
| `DELETE` | `/users/:id` | Token (`ADMIN`) | Baja lógica vía DELETE. |

### 📋 3. Módulo: Encuestas
| Método | Endpoint | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/surveys` | Token | Lista encuestas publicadas (`?includeInactive=true` solo `ADMIN`). Incluye `questionCount`, `answered` y `responseCount` (para `ADMIN`). |
| `GET` | `/surveys/:id` | Token | Detalle de encuesta con preguntas y opciones ordenadas por `displayOrder`. |
| `GET` | `/users/:userId/surveys` | Token (`ADMIN`) | Encuestas creadas por un usuario (`?includeInactive=true` opcional). |
| `POST` | `/surveys` | Token (`ADMIN`) | Crea encuesta en **Borrador** (`status = 2`), con `questions` y `options` opcionales en cascada. |
| `PUT` | `/surveys/:id` | Token (`ADMIN`) | Actualiza `title`, `description` y `closeDate` (solo en borrador). |
| `PATCH` | `/surveys/:id/publish` | Token (`ADMIN`) | Publica un borrador (`2 -> 1`). |
| `PATCH` | `/surveys/:id/draft` | Token (`ADMIN`) | Devuelve a borrador (`1 -> 2`) si tiene 0 respuestas. |
| `PATCH` | `/surveys/:id/deactivate` | Token (`ADMIN`) | Inactiva encuesta (`status = 0`). |
| `PATCH` | `/surveys/:id/activate` | Token (`ADMIN`) | Reactiva encuesta (`0 -> 1`). |
| `DELETE` | `/surveys/:id` | Token (`ADMIN`) | Baja lógica vía DELETE. |

### ❓ 4. Módulo: Preguntas
| Método | Endpoint | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/surveys/:surveyId/questions` | Token (`ADMIN`) | Lista preguntas de una encuesta (`?includeInactive=true` opcional). |
| `GET` | `/questions/:id` | Token (`ADMIN`) | Consulta una pregunta por ID. |
| `POST` | `/surveys/:surveyId/questions` | Token (`ADMIN`) | Crea pregunta en encuesta borrador (acepta `options`). |
| `POST` | `/questions` | Token (`ADMIN`) | Igual al anterior enviando `surveyId` en el body. |
| `PUT` | `/questions/:id` | Token (`ADMIN`) | Actualiza pregunta (solo en encuesta borrador). |
| `PATCH` | `/questions/:id/deactivate` | Token (`ADMIN`) | Inactiva pregunta (solo en borrador). |
| `PATCH` | `/questions/:id/activate` | Token (`ADMIN`) | Reactiva pregunta (solo en borrador). |
| `DELETE` | `/questions/:id` | Token (`ADMIN`) | Baja lógica vía DELETE. |

### 🔘 5. Módulo: Opciones de Respuesta
| Método | Endpoint | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/questions/:questionId/options` | Token (`ADMIN`) | Lista opciones de una pregunta (`?includeInactive=true` opcional). |
| `GET` | `/options/:id` | Token (`ADMIN`) | Consulta una opción por ID. |
| `POST` | `/questions/:questionId/options` | Token (`ADMIN`) | Agrega opción a pregunta (encuesta borrador). |
| `POST` | `/options` | Token (`ADMIN`) | Igual al anterior enviando `questionId` en el body. |
| `PUT` | `/options/:id` | Token (`ADMIN`) | Actualiza `optionText`, `displayOrder` o `status` (solo en borrador). |
| `PATCH` | `/options/:id/deactivate` | Token (`ADMIN`) | Inactiva opción (solo en borrador). |
| `PATCH` | `/options/:id/activate` | Token (`ADMIN`) | Reactiva opción (solo en borrador). |
| `DELETE` | `/options/:id` | Token (`ADMIN`) | Baja lógica vía DELETE. |

### 📝 6. Módulo: Respuestas, Estadísticas y Dashboards
| Método | Endpoint | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/surveys/:surveyId/responses` | Token | Envía respuestas a una encuesta (máx. 1 vez por usuario). |
| `GET` | `/users/me/responses` | Token | Encuestas respondidas por el usuario autenticado. |
| `GET` | `/surveys/:surveyId/responses` | Token (`ADMIN`) | Lista respuestas detalladas (`userName`, `userEmail`, `details`). |
| `GET` | `/surveys/:surveyId/statistics` | Token (`ADMIN`) | Estadísticas consolidadas (`?from=` y `?to=` opcionales en ISO). |
| `GET` | `/students/:studentId/dashboard` | Token (`ADMIN`) | Dashboard individual: datos del estudiante, `answeredSurveys` y `pendingSurveys`. |

**Ejemplo de respuesta (`GET /surveys/1/statistics`):**
```json
{
  "surveyId": 1,
  "totalSubmissions": 15,
  "totalStudents": 20,
  "studentsAnswered": 15,
  "participation": 75,
  "averageScore": 4.3,
  "sentiment": {
    "positive": 12,
    "neutral": 2,
    "negative": 1
  },
  "questionsSummary": [
    {
      "questionId": 1,
      "questionText": "¿Cómo calificaría la claridad de las explicaciones?",
      "questionType": "Escala",
      "totalAnswers": 15,
      "optionsCount": { "1": 0, "2": 1, "3": 2, "4": 5, "5": 7 },
      "sentiment": { "positive": 12, "neutral": 2, "negative": 1 },
      "average": 4.2
    },
    {
      "questionId": 2,
      "questionText": "¿Qué mejoras sugiere?",
      "questionType": "Abierta",
      "totalAnswers": 8,
      "openAnswers": ["Excelente metodología práctica.", "Más ejercicios guiados."]
    }
  ]
}
```

---

## 🔗 Integración con el Frontend (`ProyectoEncuestas_Front`)

El frontend en Angular 22 + Capacitor (`ProyectoEncuestas_Front/encuestas-ue`) se comunica con esta API bajo el siguiente esquema:

* **Autenticación:** Usa **Firebase Authentication** (correo/contraseña, OAuth de Microsoft y recuperación por correo) + Firestore para la foto de perfil. `authInterceptor` adjunta el ID Token de Firebase únicamente a las peticiones dirigidas a `environment.apiUrl` (`http://localhost:3000/api`).
* **Protección de rutas:** `authGuard` (con soporte `returnUrl` para enlaces QR) y `adminGuard` (consulta `roleId` desde `GET /users/me`). Si el backend responde `403`, el cliente cierra sesión automáticamente.
* **Vistas de Administrador:**
  - `admin/dashboard`: Resumen por estado, filtros por estado/fechas, KPIs, clasificación positiva/neutra/negativa, selección múltiple y respuestas abiertas.
  - `admin/student-dashboard`: Búsqueda de estudiantes activos (`/users/students`) y vista de respondidas/pendientes (`/students/:id/dashboard`).
  - `admin/surveys`: Listado, generación de QR, detalle de solo lectura (`survey-detail`), creación/edición exclusiva de borradores (`create-survey`) y acciones de estado (`publicar`, `volverABorrador`, `inactivar`, `reactivar`), además de resultados por encuesta y por estudiante.
* **Vistas de Estudiante:**
  - `user/available-surveys`: Listado de encuestas publicadas y vigentes con indicador de ya respondida.
  - `user/scan-qr`: Escáner con cámara (`jsQR`) o código manual.
  - `user/surveys`: Formulario reactivo con **calificación interactiva de estrellas** para preguntas de tipo `ESCALA`, opciones múltiples y respuestas abiertas.
  - `user/responses`: Pantalla "Mis respuestas" conectada a `GET /users/me/responses`.

---

## 🚀 Guía de Pruebas con Postman y Entorno de Desarrollo

1. **Base de datos:** Ejecuta [`init_database.sql`](init_database.sql) (o los scripts de ajuste si ya tenías tablas creadas) y enlaza el UID de Firebase del administrador en la tabla `users`.
2. **Servidor local:**
   ```bash
   npm install
   npm run dev
   ```
3. **Suite de seguridad:**
   ```bash
   npm run test:security
   ```
   *(Requiere el emulador de Firebase y una base temporal cuyo nombre incluya `prueba` o `test`; ver [`SEGURIDAD.md`](SEGURIDAD.md)).*
4. **Pruebas manuales en Postman:**
   * Consulta [`POSTMAN_GUIA_PRUEBAS.md`](POSTMAN_GUIA_PRUEBAS.md) para ver ejemplos nuevos de cada petición y el flujo completo paso a paso.
   * O importa directamente [`Proyecto_Encuestas.postman_collection.json`](Proyecto_Encuestas.postman_collection.json) completando en Variables `firebaseApiKey`, `adminEmail`, `adminPassword`, `studentEmail` y `studentPassword`.
