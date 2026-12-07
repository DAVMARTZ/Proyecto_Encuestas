# Especificación de requerimientos

Proyecto: Portal de Encuestas Uniempresarial (backend `Proyecto_Encuestas`, front `ProyectoEncuestas_Front`).
Fecha: 6 de diciembre de 2026.
Fuente: funcionalidades implementadas en el código, reglas de negocio acordadas por el equipo y requisitos de la asignatura.

---

## 1. Propósito y alcance

El sistema permite a la universidad crear encuestas, publicarlas, compartirlas por código QR y recoger las respuestas de los estudiantes con su cuenta institucional. Los administradores consultan resultados, estadísticas por grupo y salón, el avance de cada estudiante y un resumen redactado por inteligencia artificial.

**Actores**

| Actor | Descripción |
|---|---|
| Administrador (ADMIN, rol 1) | Personal de la universidad que gestiona encuestas, usuarios y resultados |
| Estudiante (STUDENT, rol 2) | Persona con correo institucional que responde encuestas |
| Firebase Authentication | Servicio externo que autentica con correo y contraseña o con Microsoft |
| Microsoft Entra ID | Directorio de la universidad usado en el ingreso con Microsoft |
| Gemini (LLM) | Servicio externo opcional para el asistente de soporte y el resumen con IA |

---

## 2. Requerimientos funcionales

Prioridad: **Alta** = indispensable para operar; **Media** = aporta valor importante; **Baja** = complemento.

### 2.1 Autenticación y cuentas (Módulo AUT)

| ID | Requerimiento | Prioridad | Implementación |
|---|---|---|---|
| RF-01 | El sistema debe permitir registrarse con nombre, correo institucional y contraseña, y enviar un correo de verificación | Alta | Front `register`, Firebase |
| RF-02 | El sistema debe permitir iniciar sesión con correo y contraseña solo cuando el correo esté verificado | Alta | Front `login`, `authMiddleware` |
| RF-03 | El sistema debe permitir iniciar sesión con la cuenta de Microsoft de la universidad | Alta | Front `loginWithMicrosoft`, `authMiddleware` |
| RF-04 | El sistema debe rechazar cualquier correo que no sea `@uniempresarial.edu.co`, con cualquier método de ingreso | Alta | `ALLOWED_EMAIL_DOMAIN` |
| RF-05 | El sistema debe permitir recuperar la contraseña por correo | Media | Front `forgot-password` |
| RF-06 | El sistema debe reenviar el correo de verificación cuando la persona lo solicite | Media | Front `login` |
| RF-07 | El sistema debe crear al usuario en su primer ingreso: ADMIN si su correo está en `ADMIN_EMAILS` y STUDENT en los demás casos | Alta | `UserApplication.getOrCreateSessionUser` |
| RF-08 | El sistema debe cerrar la sesión y mostrar una pantalla de sesión cerrada | Media | Front `session-closed` |
| RF-09 | El sistema debe impedir el ingreso de un usuario inactivo y explicarle el motivo | Alta | `authMiddleware` |
| RF-10 | Tras iniciar sesión, el sistema debe volver a la página que la persona pidió antes, por ejemplo una encuesta abierta desde un QR | Media | Front `afterLogin` |

### 2.2 Perfil (Módulo PER)

| ID | Requerimiento | Prioridad | Implementación |
|---|---|---|---|
| RF-11 | El usuario debe poder consultar su perfil | Alta | `GET /users/me` |
| RF-12 | El usuario debe poder editar nombre, biografía, carrera, semestre, código estudiantil, teléfono, grupo y salón | Media | `PUT /users/:id` |
| RF-13 | El usuario debe poder subir una foto de perfil PNG, JPEG o WEBP, que el sistema comprime | Baja | `imageCompressor` |
| RF-14 | Un estudiante no debe poder cambiar su propio rol, estado ni correo | Alta | `UserController`, validador |

### 2.3 Gestión de usuarios y roles (Módulo USR)

| ID | Requerimiento | Prioridad | Implementación |
|---|---|---|---|
| RF-15 | El administrador debe poder listar los usuarios, consultarlos por ID o por correo y editarlos | Alta | `GET /users`, `GET /users/:id`, `GET /users/email/:email` |
| RF-16 | El administrador debe poder inactivar y reactivar usuarios (baja lógica) | Alta | `PATCH /users/:id/deactivate`, `/activate`, `DELETE /users/:id` |
| RF-17 | El administrador no debe poder darse de baja a sí mismo | Alta | `UserApplication` |
| RF-18 | El administrador debe poder listar los estudiantes activos | Media | `GET /users/students` |
| RF-19 | El administrador debe poder gestionar roles (crear, editar, inactivar, reactivar); los roles base ADMIN y STUDENT no se inactivan | Baja | `/roles` |

### 2.4 Gestión de encuestas (Módulo ENC)

| ID | Requerimiento | Prioridad | Implementación |
|---|---|---|---|
| RF-20 | El administrador debe poder crear una encuesta con título, descripción, fecha de cierre y preguntas | Alta | `POST /surveys`, front `create-survey` |
| RF-21 | Las preguntas deben poder ser de tipo Escala (calificación con estrellas), Abierta o Selección múltiple, obligatorias u opcionales y con orden | Alta | `questionValidator` |
| RF-22 | Toda encuesta nueva debe quedar en estado Borrador | Alta | `status = 2` |
| RF-23 | Solo una encuesta en Borrador debe poder editarse | Alta | `SurveyApplication` |
| RF-24 | El administrador debe poder publicar un borrador | Alta | `PATCH /surveys/:id/publish` |
| RF-25 | Una encuesta publicada sin respuestas debe poder volver a Borrador | Media | `PATCH /surveys/:id/draft` |
| RF-26 | El administrador debe poder inactivar y reactivar encuestas, preguntas y opciones (baja lógica) | Alta | `/deactivate`, `/activate` |
| RF-27 | El administrador debe poder agregar, editar y ordenar preguntas y opciones de un borrador | Alta | `/questions`, `/options` |
| RF-28 | La fecha de cierre no puede ser anterior a la fecha actual | Alta | `surveyValidator` |
| RF-29 | El sistema debe generar un código QR por encuesta publicada para compartirla | Alta | Front `qr.service` |
| RF-30 | El administrador debe poder ver el listado de encuestas y su detalle en vista dividida | Media | Front `surveys`, `survey-detail` |

### 2.5 Respuesta de encuestas (Módulo RES)

| ID | Requerimiento | Prioridad | Implementación |
|---|---|---|---|
| RF-31 | El estudiante debe ver solo las encuestas publicadas; los borradores y las inactivas no le aparecen | Alta | `GET /surveys` |
| RF-32 | El estudiante debe poder abrir una encuesta escaneando su QR con la cámara | Alta | Front `scan-qr` (jsQR) |
| RF-33 | El estudiante debe poder responder una encuesta una sola vez; se exige sesión iniciada | Alta | `POST /surveys/:surveyId/responses`, restricción única |
| RF-34 | El sistema debe validar que se respondan las preguntas obligatorias y que las opciones pertenezcan a la pregunta | Alta | `surveyResponseValidator` |
| RF-35 | Una encuesta en Borrador, inactiva o cerrada no debe recibir respuestas | Alta | `SurveyResponseApplication` |
| RF-36 | El estudiante debe poder consultar sus respuestas enviadas | Media | `GET /users/me/responses` |
| RF-37 | El sistema debe mostrar una confirmación al terminar de responder | Baja | Front `survey-success` |

### 2.6 Resultados y analítica (Módulo ANA)

| ID | Requerimiento | Prioridad | Implementación |
|---|---|---|---|
| RF-38 | El administrador debe poder ver las respuestas de una encuesta y las de cada estudiante | Alta | `GET /surveys/:surveyId/responses`, front `student-answers` |
| RF-39 | El administrador debe poder ver estadísticas por pregunta (conteos, promedios de escala), filtradas por rango de fechas | Alta | `GET /surveys/:surveyId/statistics` |
| RF-40 | El administrador debe poder ver un dashboard general con indicadores | Media | Front `dashboard` |
| RF-41 | El administrador debe poder ver el dashboard de cada estudiante: encuestas respondidas y pendientes | Media | `GET /students/:studentId/dashboard` |
| RF-42 | El administrador debe poder comparar la participación por grupo y por salón | Media | `GET /analytics/groups` |

### 2.7 Asistente con inteligencia artificial (Módulo IA)

| ID | Requerimiento | Prioridad | Implementación |
|---|---|---|---|
| RF-43 | Cualquier usuario con sesión debe poder hacer preguntas de uso del portal a un chatbot de soporte, con respuestas según su rol | Media | `POST /chat/help`, `docs/chatbot` |
| RF-44 | El chatbot debe ofrecer un enlace de soporte humano (WhatsApp) cuando no pueda resolver | Baja | `SUPPORT_WHATSAPP_URL` |
| RF-45 | El administrador debe poder generar un resumen redactado por IA de los resultados de una encuesta, sin datos personales | Media | `POST /chat/summary`, `chatPrivacy` |
| RF-46 | El sistema debe limitar el uso del chat por minuto, por día y por usuario | Media | `ChatQuotaAdapter` |

---

## 3. Requerimientos no funcionales

| ID | Categoría | Requerimiento | Cómo se verifica |
|---|---|---|---|
| RNF-01 | Seguridad | Toda ruta, salvo `/health`, exige un token de Firebase válido; el rol se lee de la base de datos en cada petición | Suite de seguridad, sección A y B |
| RNF-02 | Seguridad | Solo ingresan correos `@uniempresarial.edu.co`; el correo y contraseña exige correo verificado | Suite de seguridad, sección I |
| RNF-03 | Seguridad | Ningún usuario accede a datos de otro sin permiso de administrador | Suite de seguridad, sección C |
| RNF-04 | Seguridad | Las entradas se validan con esquemas Joi que descartan campos no declarados (sin asignación masiva) | Suite de seguridad, sección D |
| RNF-05 | Seguridad | Consultas parametrizadas con TypeORM; ninguna entrada hostil produce error 500 ni filtra detalles internos | Suite de seguridad, secciones E y H |
| RNF-06 | Seguridad | Límite de peticiones por IP: 600 por minuto en general, 30 envíos de respuestas y 30 consultas al chat por minuto | Suite de seguridad, sección J |
| RNF-07 | Seguridad | Cabeceras de seguridad (CSP, HSTS, `nosniff`, `X-Frame-Options`), CORS restringido y sin `X-Powered-By` | Suite de seguridad, sección H |
| RNF-08 | Privacidad | El estudiante no recibe IDs internos ni conteos de otros; la IA recibe solo datos agregados y sin datos personales | Pruebas `chatPrivacy.test.ts` |
| RNF-09 | Integridad | Borrados siempre lógicos (`status 0`); nunca se elimina un registro | Revisión de código y pruebas de baja lógica |
| RNF-10 | Integridad | Una respuesta por estudiante y encuesta, garantizada también por restricción única en la base | Suite de seguridad, sección F |
| RNF-11 | Rendimiento | Las respuestas del API deben tardar menos de 1 segundo con 50 usuarios concurrentes | Pendiente: pruebas con JMeter |
| RNF-12 | Rendimiento | Las fotos de perfil se comprimen y los listados no cargan imágenes | Revisión de código |
| RNF-13 | Disponibilidad | El sistema se levanta con Docker Compose y expone un chequeo de salud (`/api/health`) | `docker compose up`, healthchecks |
| RNF-14 | Mantenibilidad | Backend con arquitectura hexagonal (dominio, aplicación, infraestructura) y TypeScript estricto | Revisión de arquitectura |
| RNF-15 | Mantenibilidad | Integración y entrega continua: build, pruebas unitarias, auditoría de dependencias y publicación de imágenes en Docker Hub | `.github/workflows/ci-docker.yml` |
| RNF-16 | Usabilidad | Interfaz en español, adaptable a móvil y con mensajes de error claros | Pruebas funcionales (pendiente Cypress) |
| RNF-17 | Usabilidad | El estudiante responde una encuesta en máximo 3 pasos desde el QR | Prueba funcional |
| RNF-18 | Portabilidad | El front funciona en navegadores modernos y como app Android con Capacitor | Prueba manual |
| RNF-19 | Configuración | Ningún secreto se versiona; todo se configura por variables de entorno | CI: chequeo de archivos prohibidos |
| RNF-20 | Disponibilidad | Sin clave del LLM, el portal funciona completo y el chat responde 503 controlado | `chatController.test.ts` |

---

## 4. Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | Se necesita sesión iniciada para responder una encuesta |
| RN-02 | Un estudiante responde cada encuesta una sola vez |
| RN-03 | Estados de encuesta: 2 Borrador, 1 Publicada, 0 Inactiva. Solo el Borrador se edita |
| RN-04 | Una encuesta publicada sin respuestas puede volver a Borrador |
| RN-05 | Solo existen los roles ADMIN y STUDENT |
| RN-06 | Todo borrado es lógico |
| RN-07 | Solo ingresan correos `@uniempresarial.edu.co` |
| RN-08 | Los correos de `ADMIN_EMAILS` entran como ADMIN; la lista nunca quita el rol de administrador |
| RN-09 | El administrador no puede inactivarse a sí mismo |

---

## 5. Matriz de trazabilidad resumida

| Módulo | Requerimientos | Historias de usuario | Pruebas que lo cubren |
|---|---|---|---|
| AUT | RF-01 a RF-10 | HU-01 a HU-05 | Seguridad A, I; Postman carpeta 1 "Inicio de sesión"; `sessionRole.test.ts`, `emailDomain.test.ts` |
| PER | RF-11 a RF-14 | HU-06, HU-07 | Postman carpeta 3 "Usuarios"; Seguridad D |
| USR | RF-15 a RF-19 | HU-08, HU-09 | Postman carpetas 2 "Roles" y 3 "Usuarios"; Seguridad B |
| ENC | RF-20 a RF-30 | HU-10 a HU-15 | Postman carpetas 4 a 7 y 9; Seguridad F; `surveyValidator.test.ts` |
| RES | RF-31 a RF-37 | HU-16 a HU-19 | Postman carpeta 8 "Respuestas y Estadísticas"; Seguridad F, G |
| ANA | RF-38 a RF-42 | HU-20 a HU-23 | Postman carpeta 8; Seguridad H |
| IA | RF-43 a RF-46 | HU-24 a HU-26 | `chatController.test.ts`, `chatPrivacy.test.ts`, `chatQuotaAdapter.test.ts`, `chatValidator.test.ts` |

El detalle de cada historia está en [02-Historias-de-usuario.md](02-Historias-de-usuario.md).
