# 📋 Backend Encuestas (`Proyecto_Encuestas`)

Backend REST API construido con **Node.js + TypeScript + Express + TypeORM + PostgreSQL + Firebase Authentication**, siguiendo los principios de **Arquitectura Hexagonal (Ports & Adapters)** y **SOLID**.

> [!TIP]
> Si buscas la guía técnica detallada de arquitectura, diagrama ER, contratos de dominio y flujos internos, consulta [`DEV3.MD`](DEV3.MD).  
> Si buscas probar la API en Postman paso a paso con ejemplos actualizados, consulta [`POSTMAN_GUIA_PRUEBAS.md`](POSTMAN_GUIA_PRUEBAS.md).

---

## 🧠 ¿Qué es la Arquitectura Hexagonal?

La Arquitectura Hexagonal (**Ports & Adapters**) aísla el núcleo de negocio (**dominio**) de detalles externos como Express, TypeORM, PostgreSQL o Firebase.

> **El dominio no sabe que existe Express, ni PostgreSQL, ni TypeORM, ni Firebase. Solo conoce sus propias reglas y contratos.**

```text
┌──────────────────────────────────────────────────────────────────────┐
│                           INFRAESTRUCTURA                            │
│  ┌───────────────┐   ┌────────────────────────────────────────────┐  │
│  │ HTTP / Express│   │                 ADAPTADORES                │  │
│  │ Middlewares:  │──▶│  Controller ──▶ Application (Casos de uso) │  │
│  │ Security,     │   │                     │                      │  │
│  │ Firebase Auth,│   │               ┌─────▼──────┐               │  │
│  │ Role, Joi     │   │               │  DOMINIO   │               │  │
│  └───────────────┘   │               │  (Puertos) │               │  │
│                      │               └─────┬──────┘               │  │
│                      │                     │                      │  │
│                      │           *Adapter (TypeORM)               │  │
│                      └─────────────────────┼──────────────────────┘  │
│                                            ▼                         │
│                                      PostgreSQL DB                   │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 🗂️ Estructura Actual del Proyecto

```text
Proyecto_Encuestas/
├── src/
│   ├── index.ts                              ← Conecta PostgreSQL y arranca Express
│   ├── domain/                               ← 🔴 Núcleo puro (modelos y puertos)
│   │   ├── Role.ts / RolePort.ts
│   │   ├── User.ts / UserPort.ts
│   │   ├── Survey.ts / SurveyPort.ts
│   │   ├── Question.ts / QuestionPort.ts
│   │   ├── ResponseOption.ts / ResponseOptionPort.ts
│   │   └── SurveyResponse.ts / SurveyResponsePort.ts
│   ├── application/                          ← 🟡 Casos de uso y reglas de negocio
│   │   ├── RoleApplication.ts
│   │   ├── UserApplication.ts
│   │   ├── SurveyApplication.ts
│   │   ├── QuestionApplication.ts
│   │   ├── ResponseOptionApplication.ts
│   │   └── SurveyResponseApplication.ts
│   └── infraestrucure/                       ← 🟢 Express, TypeORM, Firebase y validaciones
│       ├── adapter/                          ← Implementan los puertos con TypeORM
│       ├── bootstrap/server.bootstrap.ts     ← Inicialización del servidor HTTP
│       ├── config/
│       │   ├── data-base.ts                  ← DataSource TypeORM (synchronize: false)
│       │   ├── environment-vars.ts           ← Validación de variables de entorno (Joi)
│       │   └── firebase.ts                   ← Inicialización de firebase-admin
│       ├── controller/                       ← Controladores HTTP (req/res)
│       ├── entities/                         ← Entidades TypeORM mapeadas a PostgreSQL
│       ├── routes/                           ← Enrutadores Express y wiring de capas
│       ├── util/                             ← Validadores Joi, http-utils.ts, imageCompressor.ts
│       └── web/
│           ├── app.ts                        ← Express App + CORS + límite 5 MB + error handlers
│           ├── authMiddleware.ts             ← Verifica token de Firebase y usuario activo
│           ├── roleMiddleware.ts             ← Control de acceso RBAC (ADMIN / propio usuario)
│           └── securityMiddleware.ts         ← Cabeceras de seguridad, rate limit, filtro null bytes
├── pruebas/
│   └── seguridad.js                          ← Suite automatizada de pruebas de seguridad HTTP
├── init_database.sql                         ← Esquema completo de PostgreSQL (idempotente)
├── ajuste_base_existente.sql                 ← Migración para bases creadas con versión previa
├── ajuste_firebase.sql                       ← Agrega firebase_uid y ajusta password_hash
├── Proyecto_Encuestas.postman_collection.json← Colección oficial de Postman
├── POSTMAN_GUIA_PRUEBAS.md                   ← Guía con ejemplos actualizados para Postman
├── DEV3.MD                                   ← Manual técnico integral del sistema
├── CAMBIOS.md                                ← Historial detallado de decisiones y cambios
├── SEGURIDAD.md                              ← Informe y controles de seguridad
├── .env.example                              ← Plantilla de variables de entorno
└── package.json
```

---

## ⚙️ Requisitos Previos

| Herramienta | Versión recomendada | Enlace |
| :--- | :--- | :--- |
| **Node.js** | v20 LTS o superior | https://nodejs.org |
| **npm** | Incluido con Node.js | — |
| **PostgreSQL** | v14 o superior | https://www.postgresql.org/download |
| **Firebase Project** | Proyecto activo en Firebase Auth | https://console.firebase.google.com |

---

## 🚀 Instalación y Configuración

### 1. Clonar el repositorio e instalar dependencias

```bash
git clone https://github.com/DAVMARTZ/Proyecto_Encuestas.git
cd Proyecto_Encuestas
npm install
```

### 2. Configurar variables de entorno

Copia `.env.example` como `.env` y completa tus datos:

```bash
cp .env.example .env
```

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=tu_contraseña
DB_NAME=proyecto_encuestas

# ID del proyecto de Firebase con el que el frontend inicia sesión
FIREBASE_PROJECT_ID=id_de_tu_proyecto_firebase

# Origen permitido por CORS (si son varios, separados por coma)
FRONTEND_URL=http://localhost:4200

# Límite de peticiones por minuto y por IP
RATE_LIMIT_MAX=600
```

| Variable | Tipo | Requerida | Default | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `PORT` | number | ✅ | — | Puerto HTTP del servidor |
| `DB_HOST` | string | ✅ | — | Host de PostgreSQL |
| `DB_PORT` | number | ❌ | `5432` | Puerto de PostgreSQL |
| `DB_USER` | string | ✅ | — | Usuario de la base de datos |
| `DB_PASSWORD` | string | ❌ | `""` | Contraseña de PostgreSQL |
| `DB_NAME` | string | ✅ | — | Nombre de la base de datos |
| `FIREBASE_PROJECT_ID` | string | ✅ | — | ID del proyecto de Firebase (el mismo que usa el front) |
| `ALLOWED_EMAIL_DOMAIN` | string | ❌ | `uniempresarial.edu.co` | Único dominio de correo que puede ingresar |
| `REQUIRE_EMAIL_VERIFIED` | boolean | ❌ | `true` | Exige correo verificado al ingresar con correo y contraseña (con Microsoft no aplica) |
| `ADMIN_EMAILS` | string | ❌ | `""` | Correos que entran como ADMIN, separados por coma; los demás entran como STUDENT |
| `FRONTEND_URL` | string | ❌ | `http://localhost:4200` | Orígenes permitidos por CORS |
| `RATE_LIMIT_MAX` | number | ❌ | `600` | Peticiones máximas por minuto por IP |

La validación de estas variables se realiza al arrancar en [`environment-vars.ts`](src/infraestrucure/config/environment-vars.ts); si falta alguna requerida, la aplicación no inicia.

### 3. Preparar la base de datos en PostgreSQL

TypeORM está configurado con `synchronize: false` en [`data-base.ts`](src/infraestrucure/config/data-base.ts), por lo que las tablas se crean mediante los scripts SQL incluidos:

* **Base de datos nueva:**
  1. Crea la base de datos `proyecto_encuestas` en PostgreSQL.
  2. Ejecuta [`init_database.sql`](init_database.sql) (es seguro ejecutarlo más de una vez; crea roles `ADMIN` y `STUDENT` y el usuario administrador inicial).
  3. Enlaza el usuario administrador inicial con su UID real de Firebase:
     ```sql
     UPDATE users SET firebase_uid = 'UID_DE_LA_CUENTA_EN_FIREBASE' WHERE user_id = 1;
     ```
* **Base creada con una versión anterior del proyecto:** ejecuta una vez [`ajuste_base_existente.sql`](ajuste_base_existente.sql) y luego [`ajuste_firebase.sql`](ajuste_firebase.sql).

### 4. Ejecutar el servidor

```bash
# Modo desarrollo (recarga automática con tsx)
npm run dev

# Compilar TypeScript -> JavaScript en dist/
npm run build

# Ejecutar compilado en producción
npm run start

# Ejecutar suite de pruebas de seguridad (ver SEGURIDAD.md)
npm run test:security
```

---

## 🔐 Autenticación y Seguridad

* **Firebase Authentication:** El inicio de sesión, registro y recuperación de contraseña se realizan en Firebase (desde el frontend `ProyectoEncuestas_Front`). El backend ya no expone `/users/login` ni guarda contraseñas.
* **Validación en cada petición:** [`authMiddleware.ts`](src/infraestrucure/web/authMiddleware.ts) verifica el `Bearer Token` de Firebase con `firebase-admin`. En su primer ingreso, registra automáticamente al usuario en PostgreSQL como `STUDENT` (`role_id = 2`), enlazado exclusivamente por `firebase_uid`.
* **Autorización desde BD:** El rol y el estado activo (`status_user = 1`) se consultan en PostgreSQL en cada petición. Un token inválido responde `401` y un usuario inactivo responde `403`.
* **Protección HTTP ([`securityMiddleware.ts`](src/infraestrucure/web/securityMiddleware.ts)):** Cabeceras de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `CSP`, `HSTS`, `Cache-Control: no-store`), CORS restringido a `FRONTEND_URL`, límite de cuerpo JSON de `5 MB`, filtro de bytes nulos y rate limiting por IP.

---

## 📡 Resumen de Endpoints (`/api`)

**Base URL:** `http://localhost:3000/api`

| Módulo | Endpoints principales | Acceso |
| :--- | :--- | :--- |
| **Salud** | `GET /health` | Público |
| **Roles** | `GET /roles`, `GET /roles/:id`, `POST /roles`, `PUT /roles/:id`, `PATCH /roles/:id/(activate\|deactivate)`, `DELETE /roles/:id` | `ADMIN` |
| **Usuarios** | `GET /users/me`, `GET /users/:id`, `PUT\|PATCH /users/:id` | Autenticado / Propio o `ADMIN` |
| **Usuarios (Admin)** | `GET /users`, `GET /users/students`, `GET /users/email/:email`, `PATCH /users/:id/(activate\|deactivate)`, `DELETE /users/:id` | `ADMIN` |
| **Encuestas** | `GET /surveys`, `GET /surveys/:id` | Autenticado |
| **Encuestas (Admin)** | `GET /users/:userId/surveys`, `POST /surveys`, `PUT /surveys/:id`, `PATCH /surveys/:id/(publish\|draft\|activate\|deactivate)`, `DELETE /surveys/:id` | `ADMIN` |
| **Preguntas** | `GET /surveys/:surveyId/questions`, `GET /questions/:id`, `POST /surveys/:surveyId/questions`, `POST /questions`, `PUT /questions/:id`, `PATCH /questions/:id/(activate\|deactivate)`, `DELETE /questions/:id` | `ADMIN` (solo editable en borrador) |
| **Opciones** | `GET /questions/:questionId/options`, `GET /options/:id`, `POST /questions/:questionId/options`, `POST /options`, `PUT /options/:id`, `PATCH /options/:id/(activate\|deactivate)`, `DELETE /options/:id` | `ADMIN` (solo editable en borrador) |
| **Respuestas** | `POST /surveys/:surveyId/responses`, `GET /users/me/responses` | Autenticado (1 respuesta por encuesta) |
| **Métricas y Dashboards** | `GET /surveys/:surveyId/responses`, `GET /surveys/:surveyId/statistics?from=&to=`, `GET /students/:studentId/dashboard` | `ADMIN` |

Para ver todos los cuerpos JSON de ejemplo y pruebas detalladas, revisa [`POSTMAN_GUIA_PRUEBAS.md`](POSTMAN_GUIA_PRUEBAS.md) o importa [`Proyecto_Encuestas.postman_collection.json`](Proyecto_Encuestas.postman_collection.json).

---

## 📦 Dependencias Principales

### Producción
| Paquete | Versión | Uso |
| :--- | :--- | :--- |
| `express` | ^4.21.2 | Servidor HTTP y enrutamiento REST |
| `typeorm` | ^0.3.20 | Mapeo objeto-relacional (PostgreSQL) |
| `pg` | ^8.13.3 | Driver de PostgreSQL |
| `firebase-admin` | ^14.5.0 | Verificación de ID Tokens de Firebase |
| `joi` | ^17.13.3 | Validación de variables de entorno y payloads |
| `cors` | ^2.8.6 | Control de orígenes permitidos |
| `dotenv` | ^16.4.7 | Carga de variables desde `.env` |
| `reflect-metadata` | ^0.2.2 | Soporte de decoradores de TypeORM |

### Desarrollo
| Paquete | Versión | Uso |
| :--- | :--- | :--- |
| `typescript` | ^5.8.2 | Compilador TypeScript |
| `tsx` | ^4.19.3 | Ejecución y watch mode directo en TS |
| `@types/express`, `@types/cors`, `@types/node`, `@types/pg` | — | Definiciones de tipos |

---

## 📚 Documentación Complementaria

* [`DEV3.MD`](DEV3.MD) — Manual técnico integral (arquitectura, diagrama ER, trazabilidad y API Reference completo).
* [`POSTMAN_GUIA_PRUEBAS.md`](POSTMAN_GUIA_PRUEBAS.md) — Ejemplos listos para probar cada endpoint en Postman.
* [`CAMBIOS.md`](CAMBIOS.md) — Decisiones de negocio y registro de cambios.
* [`SEGURIDAD.md`](SEGURIDAD.md) — Auditoría de seguridad, límites y ejecución de `npm run test:security`.

---

## 👤 Autor

**Malory Farfan** y equipo — Proyecto Backend de Encuestas (Arquitectura Hexagonal con Node.js + TypeScript).
