# Arquitectura general de la solución

Proyecto: Portal de Encuestas Uniempresarial.
Fecha: 6 de diciembre de 2026.
Repositorios: backend `DAVMARTZ/Proyecto_Encuestas` y front `vvospina/ProyectoEncuestas_Front`.

---

## 1. Visión general

La solución es una aplicación web de tres capas. El front, una aplicación de una sola página (SPA), se ejecuta en el navegador o como app Android. El backend es un API REST que aplica las reglas de negocio. Una base de datos PostgreSQL guarda la información.

La autenticación se delega en Firebase, y el asistente de soporte usa un modelo de lenguaje externo (Gemini). Todo se empaqueta en contenedores Docker y se publica con un pipeline de CI/CD.

| Capa | Tecnología | Responsabilidad |
|---|---|---|
| Presentación | Angular 22 (sin zone.js, con signals), Bootstrap 5, Capacitor 8 para Android | Pantallas, validación de formularios, inicio de sesión con Firebase, QR |
| Servidor web | nginx (contenedor del front) | Sirve el front, reenvía `/api` al backend y añade cabeceras de seguridad |
| Lógica de negocio | Node.js 22, Express 4, TypeScript, arquitectura hexagonal | Reglas de encuestas, permisos, validación, analítica, asistente IA |
| Datos | PostgreSQL 16 con TypeORM 0.3 | Usuarios, roles, encuestas, preguntas, opciones, respuestas, cuotas del chat |
| Servicios externos | Firebase Authentication, Microsoft Entra ID (a través de Firebase), Firestore, Gemini | Identidad, ingreso institucional, réplica de la foto de perfil, IA |

---

## 2. Diagrama de contexto

![Diagrama de contexto](../Diagramas/01-contexto.png)

> Versión editable: [01-contexto.svg](../Diagramas/01-contexto.svg). El esquema en texto de abajo resume lo mismo.

```text
                         +---------------------------+
   Estudiante  --------> |                           | <-------- Administrador
   (navegador o Android) |   Portal de Encuestas     |           (navegador)
                         |   Uniempresarial          |
                         +---------------------------+
                           |          |           |
              inicio de    |          | resumen y | foto de perfil
              sesión       |          | soporte   | (réplica)
                           v          v           v
              +----------------+  +--------+  +-----------+
              | Firebase Auth  |  | Gemini |  | Firestore |
              |  + Microsoft   |  | (LLM)  |  |           |
              |    Entra ID    |  +--------+  +-----------+
              +----------------+
```

---

## 3. Diagrama de componentes y despliegue

![Componentes y despliegue](../Diagramas/02-componentes-despliegue.png)

> Versión editable: [02-componentes-despliegue.svg](../Diagramas/02-componentes-despliegue.svg). El esquema en texto de abajo resume lo mismo.

```text
 Equipo del usuario                         Servidor / Docker Compose (red encuestas_net)
 +--------------------------+              +------------------------------------------------------------+
 | Navegador o app Android  |   HTTP       |  frontend (nginx:alpine)            puerto 8083 -> 80        |
 |  Angular 22 (SPA)        | -----------> |   - archivos del front compilado                           |
 |  - AuthService (Firebase)|              |   - /api/*  --proxy-->  backend:3000                       |
 |  - Interceptor: Bearer   |              |   - CSP, X-Frame-Options, límite 30 peticiones/s           |
 |  - Lector y generador QR |              +------------------------------|-----------------------------+
 +------------|-------------+                                             | HTTP interno
              |                             +------------------------------v-----------------------------+
              | inicio de sesión            |  backend (node:22-alpine)       127.0.0.1:3000 -> 3000      |
              v (ventana emergente)         |   Express + TypeScript (hexagonal)                         |
     +------------------+  valida token     |   - authMiddleware -> firebase-admin.verifyIdToken         |
     | Firebase Auth    | <---------------- |   - roleMiddleware, validadores Joi, límites               |
     | (Microsoft Entra)|                   |   - GeminiAdapter  ----------------------------> Gemini    |
     +------------------+                   +------------------------------|-----------------------------+
                                                                           | TCP 5432 (TypeORM)
                                            +------------------------------v-----------------------------+
                                            |  db (postgres:16-alpine)        127.0.0.1:5433 -> 5432      |
                                            |   volumen persistente, init_database.sql al crear           |
                                            +------------------------------------------------------------+
```

- Solo el front queda expuesto en la red (puerto 8083). El backend y la base escuchan únicamente en `127.0.0.1` del servidor.
- El navegador habla con un solo origen (`/api` pasa por nginx), así que el front no necesita CORS en producción.
- Los tres contenedores tienen chequeo de salud. El backend arranca solo cuando la base está sana, y el front solo cuando el backend lo está.

---

## 4. Arquitectura del backend (hexagonal)

![Backend hexagonal](../Diagramas/03-backend-hexagonal.png)

> Versión editable: [03-backend-hexagonal.svg](../Diagramas/03-backend-hexagonal.svg). El esquema en texto de abajo resume lo mismo.

```text
 Petición HTTP
      |
      v
 +-----------------------------  INFRAESTRUCTURA  ------------------------------+
 |  web/app.ts           cabeceras, CORS, límites, parser JSON, manejo de errores |
 |  web/authMiddleware   token de Firebase -> dominio -> verificación -> usuario  |
 |  web/roleMiddleware   authorizeRole(ADMIN) / authorizeSelfOrAdmin              |
 |  routes/*  ->  controller/*  (validadores en util/*)                           |
 +--------------------------------------|----------------------------------------+
                                        v
 +-----------------------------  APLICACIÓN  -----------------------------------+
 |  UserApplication, SurveyApplication, QuestionApplication,                     |
 |  ResponseOptionApplication, SurveyResponseApplication, RoleApplication,        |
 |  chat/HelpChatApplication, chat/SummaryApplication, chat/chatPrivacy           |
 |  -> reglas de negocio: borrador, publicación, una respuesta, baja lógica, roles |
 +--------------------------------------|----------------------------------------+
                                        v  usa interfaces (puertos)
 +-----------------------------  DOMINIO  --------------------------------------+
 |  Modelos: User, Role, Survey, Question, ResponseOption, SurveyResponse         |
 |  Puertos: UserPort, SurveyPort, QuestionPort, ..., LlmPort, ChatQuotaPort      |
 +--------------------------------------^----------------------------------------+
                                        |  implementan
 +-----------------------------  INFRAESTRUCTURA  ------------------------------+
 |  adapter/*Adapter (TypeORM)  ->  entities/*  ->  PostgreSQL                    |
 |  adapter/GeminiAdapter  ->  API de Gemini                                      |
 +-------------------------------------------------------------------------------+
```

La regla de dependencia es que el dominio no conoce Express, TypeORM ni Firebase. La aplicación solo usa puertos. Cambiar la base de datos o el proveedor de IA implica escribir un adaptador nuevo, sin tocar las reglas de negocio.

---

## 5. Arquitectura del front

![Módulos del front](../Diagramas/04-front-modulos.png)

> Versión editable: [04-front-modulos.svg](../Diagramas/04-front-modulos.svg).

| Carpeta | Contenido |
|---|---|
| `core/auth` | `AuthService` (Firebase, roles, sesión), `authGuard` y `adminGuard`, `authInterceptor` (agrega el token), validador de correo institucional |
| `core/services` | `EncuestasService` (API), `QrService`, `ChatService` y su historial |
| `core/config` | Inicialización de Firebase |
| `features/auth` | Login (correo o Microsoft), registro, recuperar contraseña, sesión cerrada |
| `features/admin` | Dashboard con resumen IA, dashboard por estudiante, encuestas (crear, detalle, resultados) |
| `features/user` | Encuestas disponibles, responder, lector QR, mis respuestas, confirmación |
| `features/profile` | Ver y editar perfil |
| `shared` | Layout, widget de chat, selector de fecha y loader propios, modelos y utilidades |

Las rutas `/admin/**` exigen `adminGuard` y las de `/user/**` exigen `authGuard`. El guard espera a que Firebase confirme la sesión antes de decidir, para no perder la página solicitada.

---

## 6. Flujos principales

### 6.1 Inicio de sesión y autorización

![Secuencia de inicio de sesión](../Diagramas/05-secuencia-inicio-sesion.png)

> Versión editable: [05-secuencia-inicio-sesion.svg](../Diagramas/05-secuencia-inicio-sesion.svg). El esquema en texto de abajo resume lo mismo.

```text
 Usuario          Front (Angular)            Firebase Auth          Backend (Express)             PostgreSQL
   | correo o Microsoft |                          |                       |                           |
   |------------------->| signIn...()              |                       |                           |
   |                    |------------------------->|                       |                           |
   |                    |<----- ID token (JWT) ----|                       |                           |
   |                    | GET /api/users/me  Authorization: Bearer <token> |                           |
   |                    |------------------------------------------------->|                           |
   |                    |                          |   verifyIdToken       |                           |
   |                    |                          |<----------------------|                           |
   |                    |                          |  ¿dominio institucional? ¿correo verificado      |
   |                    |                          |   o ingreso con Microsoft?                        |
   |                    |                          |                       | buscar por firebase_uid   |
   |                    |                          |                       |-------------------------->|
   |                    |                          |                       | crear o ascender según    |
   |                    |                          |                       | ADMIN_EMAILS              |
   |                    |<------------------------- perfil con roleId -----|                           |
   |<-- dashboard admin o encuestas del estudiante |                       |                           |
```

El rol nunca viaja en el token: se lee de la base en cada petición. Cambiar el rol de alguien tiene efecto inmediato.

### 6.2 Responder una encuesta desde un QR

![Secuencia de respuesta por QR](../Diagramas/06-secuencia-responder-qr.png)

> Versión editable: [06-secuencia-responder-qr.svg](../Diagramas/06-secuencia-responder-qr.svg).

1. El administrador publica la encuesta y el front genera el QR con la URL `/user/responder-encuesta/:id`.
2. El estudiante lo escanea con la cámara (jsQR). Si no tiene sesión, inicia sesión y vuelve a la misma encuesta.
3. El front envía `POST /api/surveys/:surveyId/responses`.
4. El backend valida el estado (publicada y vigente), las preguntas obligatorias, que las opciones pertenezcan a la pregunta y que el estudiante no haya respondido antes. La base lo garantiza también con un índice único.

### 6.3 Resumen con inteligencia artificial

1. El administrador pide el resumen de una encuesta (`POST /api/chat/summary`).
2. El backend calcula las estadísticas agregadas y quita datos personales de las respuestas abiertas (`chatPrivacy`).
3. El backend revisa la cuota (`chat_quota_usage`) y llama a Gemini con un tiempo máximo de respuesta.
4. Sin clave del LLM, el portal sigue funcionando y el chat responde 503 controlado.

---

## 7. Datos

| Tabla | Relación | Notas |
|---|---|---|
| `roles` | 1 → N `users` | Roles base: 1 ADMIN, 2 STUDENT |
| `users` | N → 1 `roles`; 1 → N `surveys`, `survey_responses` | `email` y `firebase_uid` únicos; perfil extendido; foto comprimida |
| `surveys` | N → 1 `users` (creador); 1 → N `questions` | `status`: 2 Borrador, 1 Publicada, 0 Inactiva; `close_date` |
| `questions` | N → 1 `surveys`; 1 → N `response_options` | Tipo, obligatoria, orden único por encuesta |
| `response_options` | N → 1 `questions` | Orden único por pregunta |
| `survey_responses` | N → 1 `surveys` y `users` | Una respuesta activa por estudiante y encuesta (índice único) |
| `response_details` | N → 1 `survey_responses`, `questions`, `response_options` | Opción elegida o texto abierto |
| `chat_quota_usage` | — | Contador por alcance (usuario por minuto, usuario por día, global por día) y ventana de tiempo |

Todas las relaciones usan `ON DELETE RESTRICT` y todas las tablas tienen `status`: los borrados son lógicos. El esquema completo está en `init_database.sql`; los scripts `ajuste_*.sql` actualizan bases creadas antes.

---

## 8. Seguridad por capas

| Capa | Control |
|---|---|
| Identidad | Firebase Authentication; solo `@uniempresarial.edu.co`; correo verificado o ingreso con Microsoft |
| Autorización | Rol leído de la base en cada petición; `authorizeRole` y `authorizeSelfOrAdmin` por ruta |
| Entrada | Validadores Joi que descartan campos no declarados; IDs numéricos estrictos; filtro de bytes nulos |
| Abuso | Límite global por IP (600/min), 30 envíos de respuestas por minuto, cuotas del chat; en nginx, 30 peticiones/s |
| Transporte y navegador | CSP, HSTS, `nosniff`, `X-Frame-Options`, sin `X-Powered-By`, CORS restringido |
| Errores | Mensajes controlados; los errores de PostgreSQL nunca llegan al cliente (`sendError`) |
| Datos | Borrado lógico, restricciones e índices únicos en la base; IA solo con datos agregados |
| Secretos | Variables de entorno; el pipeline bloquea archivos `.env` y claves en el repositorio |

El detalle y las pruebas están en `SEGURIDAD.md` y `docs/Pruebas/`.

---

## 9. Integración y entrega continua

![CI/CD](../Diagramas/07-ci-cd.png)

> Versión editable: [07-ci-cd.svg](../Diagramas/07-ci-cd.svg).

Los dos repositorios tienen un pipeline en GitHub Actions (`.github/workflows/ci-docker.yml`). Se ejecuta en cada push o pull request a `main`, `integracion-y-dockerizacion` y `develop`, y con etiquetas `v*.*.*`.

1. **Guardián de secretos:** falla si hay archivos `.env`, `environment.ts` reales o claves en el código.
2. **Compilar, auditar y probar:** `npm ci`, `npm audit` (falla con vulnerabilidades altas), compilación y pruebas unitarias.
3. **Docker:** construye la imagen y la publica en Docker Hub con etiquetas por rama y versión.

`docker-compose.prod.yml` levanta la base, el backend y el front a partir de esas imágenes.

---

## 10. Decisiones de arquitectura

| # | Decisión | Motivo | Consecuencia |
|---|---|---|---|
| D1 | Arquitectura hexagonal en el backend | Separar reglas de negocio de frameworks y facilitar pruebas | Más archivos por módulo (puerto, adaptador, aplicación) |
| D2 | Autenticación con Firebase en lugar de contraseñas propias | No guardar contraseñas; ingreso con Microsoft y verificación de correo listos | Dependencia de un servicio externo; el backend solo necesita el ID del proyecto |
| D3 | Rol en la base, no en el token | Cambios de rol inmediatos y sin manipulación desde el cliente | Una consulta liviana por petición |
| D4 | Rol inicial según `ADMIN_EMAILS` | Asignar administradores sin editar la base a mano | La lista solo asciende; para quitar el rol se usa el panel |
| D5 | Borrado lógico en todas las tablas | Conservar el histórico de encuestas y respuestas | Las consultas filtran por `status` |
| D6 | nginx como proxy del API | Un solo origen, sin CORS en el navegador, cabeceras centralizadas | La CSP debe permitir los dominios de Firebase |
| D7 | IA opcional y con datos agregados | Controlar costo y privacidad | Sin clave, el chat responde 503 y el resto funciona |
| D8 | QR generado y leído en el front | Sin carga extra en el servidor; funciona en Android | El QR contiene solo la URL de la encuesta |
| D9 | Docker y CI/CD para todo el sistema | Mismo entorno para todo el equipo y despliegue repetible | Las imágenes del front llevan la configuración de Firebase al compilarse |

---

## 11. Atributos de calidad

| Atributo | Cómo lo atiende la arquitectura | Requerimientos |
|---|---|---|
| Seguridad | Sección 8 | RNF-01 a RNF-08 |
| Integridad | Restricciones en la base, una respuesta por estudiante, borrado lógico | RNF-09, RNF-10 |
| Mantenibilidad | Hexagonal, TypeScript, validadores separados, pruebas automáticas | RNF-14, RNF-15 |
| Disponibilidad | Docker con chequeos de salud y reinicio automático; IA desacoplada | RNF-13, RNF-20 |
| Rendimiento | Listados sin fotos, fotos comprimidas, índices, compresión gzip en nginx | RNF-11, RNF-12 |
| Portabilidad | Contenedores y app Android con Capacitor | RNF-18 |

Los requerimientos están en `docs/Software-Design-y-Artefactos/01-Requerimientos.md`.
