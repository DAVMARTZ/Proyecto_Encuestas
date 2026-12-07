# Historias de usuario

Proyecto: Portal de Encuestas Uniempresarial.
Fecha: 6 de diciembre de 2026.

Formato: *Como [rol], quiero [acción], para [beneficio].* Cada historia tiene criterios de aceptación (Dado / Cuando / Entonces), los requerimientos que cubre y sus tareas.
Puntos de historia en escala Fibonacci (1, 2, 3, 5, 8, 13). Son una estimación propuesta para validar con el equipo.
Prefijos de tarea: **BE** backend, **FE** front, **BD** base de datos, **QA** pruebas, **DOC** documentación, **OPS** infraestructura.

El [diagrama de casos de uso](../Arquitecturas/Diagramas/08-casos-de-uso.svg) muestra qué hace cada actor y a qué historia corresponde cada caso.

---

## Épica 1. Acceso al portal (AUT)

### HU-01. Registro con correo institucional
**Como** estudiante, **quiero** registrarme con mi correo institucional y una contraseña, **para** acceder al portal de encuestas.
Requerimientos: RF-01, RF-04. Puntos: 3. Prioridad: Alta.

**Criterios de aceptación**
1. Dado un correo `@uniempresarial.edu.co` y una contraseña de 6 o más caracteres, cuando me registro, entonces recibo un correo de verificación y vuelvo al inicio de sesión.
2. Dado un correo de otro dominio, cuando intento registrarme, entonces veo "Solo se permiten correos institucionales".
3. Dado un correo ya registrado, cuando intento registrarme, entonces veo "Ya existe una cuenta con este correo".

**Tareas**
- FE: formulario de registro con validación de dominio y de contraseña.
- FE: envío del correo de verificación y mensaje de confirmación.
- FE: traducción de los errores de Firebase.
- QA: casos de dominio inválido y de correo repetido.

### HU-02. Inicio de sesión con correo y contraseña
**Como** usuario, **quiero** iniciar sesión con mi correo y contraseña, **para** usar las funciones de mi rol.
Requerimientos: RF-02, RF-06, RF-09, RF-10. Puntos: 5. Prioridad: Alta.

**Criterios de aceptación**
1. Dado un correo verificado, cuando inicio sesión, entonces entro al dashboard (admin) o a las encuestas disponibles (estudiante).
2. Dado un correo sin verificar, cuando inicio sesión, entonces se me pide verificarlo y puedo reenviar el correo.
3. Dado un usuario inactivo, cuando inicio sesión, entonces veo "Tu cuenta se encuentra inactiva" y se cierra la sesión.
4. Dado que abrí una encuesta desde un QR sin sesión, cuando inicio sesión, entonces vuelvo a esa encuesta.

**Tareas**
- FE: pantalla de login, guard de rutas y retorno a la página solicitada.
- BE: middleware que valida el token de Firebase, el dominio, la verificación y el estado.
- BE: creación automática del usuario en el primer ingreso.
- QA: pruebas de token inválido, expirado, de otro proyecto y usuario inactivo.

### HU-03. Inicio de sesión con Microsoft
**Como** usuario de la universidad, **quiero** entrar con mi cuenta de Microsoft institucional, **para** no tener que crear otra contraseña.
Requerimientos: RF-03, RF-04. Puntos: 5. Prioridad: Alta.

**Criterios de aceptación**
1. Dada una cuenta Microsoft `@uniempresarial.edu.co`, cuando pulso "Iniciar sesión con Microsoft", entonces entro sin verificar el correo aparte.
2. Dada una cuenta Microsoft de otro dominio, cuando intento entrar, entonces veo "Solo se permiten correos institucionales" y no queda sesión abierta.
3. Dado que ya tengo cuenta con contraseña, cuando intento entrar con Microsoft, entonces se me indica que use correo y contraseña.

**Tareas**
- OPS: habilitar el proveedor Microsoft en Firebase y registrar la aplicación en Azure.
- FE: botón de Microsoft con el directorio de la universidad (`tenant`).
- FE: aceptar la sesión de Microsoft aunque Firebase no marque el correo como verificado.
- BE: aceptar el proveedor `microsoft.com` en la regla de correo verificado.
- OPS: permitir el marco de Firebase en la CSP del nginx.
- QA: simulación del ingreso con Microsoft en el emulador (sección I de la suite).

### HU-04. Rol asignado según el correo
**Como** administrador del sistema, **quiero** que el rol se asigne solo según el correo institucional, **para** no tener que cambiarlo a mano en la base.
Requerimientos: RF-07. Puntos: 3. Prioridad: Alta.

**Criterios de aceptación**
1. Dado un correo incluido en `ADMIN_EMAILS`, cuando entra por primera vez, entonces queda como ADMIN.
2. Dado un correo que no está en la lista, cuando entra, entonces queda como STUDENT.
3. Dado un estudiante que se agrega a la lista, cuando vuelve a entrar, entonces pasa a ADMIN.
4. Dado un administrador asignado desde el panel, cuando entra, entonces conserva su rol aunque no esté en la lista.

**Tareas**
- BE: variable `ADMIN_EMAILS` en la configuración.
- BE: asignación y ascenso de rol en `getOrCreateSessionUser`.
- QA: pruebas unitarias `sessionRole.test.ts`.
- DOC: `.env.example`, README y guía de Docker.

### HU-05. Recuperar contraseña y cerrar sesión
**Como** usuario, **quiero** recuperar mi contraseña y cerrar sesión, **para** mantener el control de mi cuenta.
Requerimientos: RF-05, RF-08. Puntos: 2. Prioridad: Media.

**Criterios de aceptación**
1. Dado un correo institucional, cuando pido recuperar la contraseña, entonces veo un mensaje de envío, exista o no la cuenta.
2. Cuando cierro sesión, entonces veo la pantalla de sesión cerrada y se borra el historial del chat.

**Tareas**
- FE: pantalla de recuperación y pantalla de sesión cerrada.
- FE: limpieza del estado y del historial del chat al salir.

---

## Épica 2. Perfil (PER)

### HU-06. Consultar y editar mi perfil
**Como** usuario, **quiero** ver y editar mis datos (carrera, semestre, código, teléfono, grupo, salón), **para** que la universidad tenga mi información al día.
Requerimientos: RF-11, RF-12, RF-14. Puntos: 5. Prioridad: Media.

**Criterios de aceptación**
1. Cuando abro mi perfil, entonces veo mis datos actuales.
2. Cuando guardo cambios válidos, entonces se actualizan y veo un mensaje de éxito.
3. Dado que soy estudiante, cuando envío un rol, estado o correo, entonces esos campos se ignoran.

**Tareas**
- BD: columnas del perfil extendido (`ajuste_perfil_extendido.sql`).
- BE: validador de actualización que descarta campos no permitidos.
- FE: pantallas de ver y editar perfil.
- QA: pruebas de asignación masiva (sección D).

### HU-07. Foto de perfil
**Como** usuario, **quiero** subir una foto de perfil, **para** personalizar mi cuenta.
Requerimientos: RF-13. Puntos: 3. Prioridad: Baja.

**Criterios de aceptación**
1. Dada una imagen PNG, JPEG o WEBP de hasta 2,5 MB, cuando la subo, entonces se comprime y se muestra.
2. Dado otro tipo de archivo o uno muy grande, entonces veo un error claro.

**Tareas**
- BE: compresión de la imagen y validación de tipo y tamaño.
- FE: selector de imagen con vista previa.
- QA: casos de avatar de otro tipo y avatar enorme (sección G).

---

## Épica 3. Administración de usuarios (USR)

### HU-08. Gestionar usuarios
**Como** administrador, **quiero** listar, consultar, editar, inactivar y reactivar usuarios, **para** controlar quién usa el portal.
Requerimientos: RF-15, RF-16, RF-17. Puntos: 5. Prioridad: Alta.

**Criterios de aceptación**
1. Cuando inactivo un usuario, entonces queda con estado 0, no puede entrar y sus datos se conservan.
2. Cuando intento inactivarme a mí mismo, entonces el sistema lo impide.
3. Dado que soy estudiante, cuando llamo a estas rutas, entonces recibo 403.

**Tareas**
- BE: rutas de usuarios con `authorizeRole(ADMIN)`.
- BE: baja lógica y regla de no auto-inactivarse.
- QA: matriz de autorización (sección B) y carpeta "Usuarios" de Postman.

### HU-09. Lista de estudiantes y roles
**Como** administrador, **quiero** ver la lista de estudiantes activos y gestionar los roles, **para** organizar el seguimiento.
Requerimientos: RF-18, RF-19. Puntos: 3. Prioridad: Media.

**Tareas**
- BE: `GET /users/students` con solo datos de perfil.
- BE: CRUD de roles con protección de los roles base.
- QA: sin fuga de datos internos (sección H).

---

## Épica 4. Encuestas (ENC)

### HU-10. Crear una encuesta en borrador
**Como** administrador, **quiero** crear una encuesta con título, descripción, fecha de cierre y preguntas, **para** prepararla antes de publicarla.
Requerimientos: RF-20, RF-21, RF-22, RF-28. Puntos: 8. Prioridad: Alta.

**Criterios de aceptación**
1. Cuando guardo una encuesta válida, entonces queda en Borrador.
2. Dado un título vacío o una fecha de cierre pasada, entonces veo el campo marcado en rojo.
3. Dada una pregunta de selección múltiple con menos de 2 opciones u opciones repetidas, entonces no se guarda.

**Tareas**
- BE: validador de encuestas y preguntas (`surveyValidator`, `questionValidator`).
- BE: creación de encuesta con preguntas y opciones en una sola petición.
- FE: formulario de creación con validaciones y selector de fecha.
- QA: `surveyValidator.test.ts` y carpeta 4 de Postman.

### HU-11. Editar un borrador
**Como** administrador, **quiero** editar la encuesta, sus preguntas y opciones mientras está en borrador, **para** corregirla antes de publicar.
Requerimientos: RF-23, RF-27. Puntos: 5. Prioridad: Alta.

**Criterios de aceptación**
1. Dado un borrador, cuando edito, entonces se guardan los cambios.
2. Dada una encuesta publicada o inactiva, cuando intento editarla, entonces el sistema lo rechaza.

**Tareas**
- BE: regla "solo se edita el borrador" en encuestas, preguntas y opciones.
- FE: modo edición del formulario.
- QA: carpetas 5 y 6 de Postman.

### HU-12. Publicar y volver a borrador
**Como** administrador, **quiero** publicar una encuesta y, si nadie ha respondido, devolverla a borrador, **para** controlar cuándo está disponible.
Requerimientos: RF-24, RF-25. Puntos: 3. Prioridad: Alta.

**Tareas**
- BE: `PATCH /surveys/:id/publish` y `/draft` con la regla de respuestas.
- FE: botones de publicar y volver a borrador en el detalle.
- QA: carpeta 7 de Postman y reglas de negocio (sección F).

### HU-13. Inactivar y reactivar
**Como** administrador, **quiero** inactivar encuestas, preguntas y opciones sin borrarlas, **para** conservar el histórico.
Requerimientos: RF-26. Puntos: 3. Prioridad: Alta.

**Tareas**
- BE: rutas `deactivate` y `activate` con baja lógica.
- QA: carpeta 9 de Postman.

### HU-14. Compartir por código QR
**Como** administrador, **quiero** generar el QR de una encuesta publicada, **para** compartirla en clase.
Requerimientos: RF-29. Puntos: 3. Prioridad: Alta.

**Tareas**
- FE: servicio de QR y descarga de la imagen.
- FE: enlace del QR hacia la página de respuesta.

### HU-15. Listado y detalle de encuestas
**Como** administrador, **quiero** ver mis encuestas y su detalle en una vista dividida, **para** encontrarlas rápido.
Requerimientos: RF-30. Puntos: 5. Prioridad: Media.

**Tareas**
- FE: listado con estados y vista dividida de detalle.
- BE: listado de encuestas del administrador.

---

## Épica 5. Responder encuestas (RES)

### HU-16. Ver encuestas disponibles
**Como** estudiante, **quiero** ver las encuestas publicadas, **para** saber cuáles me faltan.
Requerimientos: RF-31. Puntos: 3. Prioridad: Alta.

**Tareas**
- BE: filtro por rol en `GET /surveys` y retiro de datos internos.
- FE: pantalla de encuestas disponibles.

### HU-17. Abrir una encuesta con el QR
**Como** estudiante, **quiero** escanear el QR con la cámara, **para** abrir la encuesta sin buscarla.
Requerimientos: RF-32, RF-10. Puntos: 5. Prioridad: Alta.

**Tareas**
- FE: lector de QR con la cámara (jsQR) y mensaje si la encuesta no está disponible.
- FE: soporte en Android con Capacitor.

### HU-18. Responder una encuesta
**Como** estudiante, **quiero** responder la encuesta una sola vez, **para** dar mi opinión.
Requerimientos: RF-33, RF-34, RF-35, RF-37. Puntos: 8. Prioridad: Alta.

**Criterios de aceptación**
1. Cuando envío respuestas válidas, entonces veo la confirmación.
2. Dado que ya respondí, cuando intento enviar otra vez, entonces veo que ya la respondí (409).
3. Dada una pregunta obligatoria sin responder, entonces no se envía.
4. Dada una encuesta en borrador, inactiva o cerrada, entonces no se puede responder.

**Tareas**
- BD: restricción única por estudiante y encuesta.
- BE: validador de respuestas y reglas de estado y fecha.
- BE: límite de 30 envíos por minuto.
- FE: formulario de respuesta con estrellas para la escala y pantalla de éxito.
- QA: envíos simultáneos, respuesta doble y entradas hostiles (secciones E, F, G).

### HU-19. Mis respuestas
**Como** estudiante, **quiero** consultar las encuestas que ya respondí, **para** llevar mi registro.
Requerimientos: RF-36. Puntos: 2. Prioridad: Media.

**Tareas**
- BE: `GET /users/me/responses`.
- FE: pantalla "Mis respuestas".

---

## Épica 6. Resultados y analítica (ANA)

### HU-20. Resultados por encuesta y por estudiante
**Como** administrador, **quiero** ver las respuestas de cada encuesta y de cada estudiante, **para** analizar los resultados.
Requerimientos: RF-38. Puntos: 5. Prioridad: Alta.

**Tareas**
- BE: `GET /surveys/:surveyId/responses`.
- FE: pantallas de resultados y de respuestas de un estudiante.

### HU-21. Estadísticas por pregunta
**Como** administrador, **quiero** ver conteos y promedios por pregunta en un rango de fechas, **para** tomar decisiones.
Requerimientos: RF-39, RF-40. Puntos: 5. Prioridad: Alta.

**Tareas**
- BE: `GET /surveys/:surveyId/statistics` con filtros de fecha.
- FE: gráficas en el dashboard.
- QA: conteo correcto incluso con opciones llamadas `__proto__`.

### HU-22. Dashboard por estudiante
**Como** administrador, **quiero** ver qué encuestas respondió y cuáles tiene pendientes cada estudiante, **para** hacer seguimiento.
Requerimientos: RF-41. Puntos: 5. Prioridad: Media.

**Tareas**
- BE: `GET /students/:studentId/dashboard`.
- FE: pantalla "Por estudiante".
- QA: casos de estudiante inexistente, inactivo o administrador (404).

### HU-23. Analítica por grupo y salón
**Como** administrador, **quiero** comparar la participación por grupo y por salón, **para** identificar dónde reforzar.
Requerimientos: RF-42. Puntos: 5. Prioridad: Media.

**Tareas**
- BE: `GET /analytics/groups`.
- FE: vista de analítica segmentada.

---

## Épica 7. Asistente con IA (IA)

### HU-24. Chatbot de soporte
**Como** usuario, **quiero** preguntarle al chatbot cómo usar el portal, **para** resolver dudas sin esperar a soporte.
Requerimientos: RF-43, RF-44. Puntos: 5. Prioridad: Media.

**Criterios de aceptación**
1. Dado que soy estudiante, cuando pregunto, entonces la respuesta se basa en la guía del estudiante.
2. Dado que el servicio de IA no está configurado, cuando pregunto, entonces recibo un mensaje controlado (503).

**Tareas**
- BE: `POST /chat/help` con guías por rol (`docs/chatbot`).
- BE: adaptador de Gemini con tiempo máximo de respuesta.
- FE: widget de chat con historial de la sesión.
- QA: `chatController.test.ts`, `chatValidator.test.ts`.

### HU-25. Resumen de resultados con IA
**Como** administrador, **quiero** un resumen redactado de los resultados, **para** presentar conclusiones rápido.
Requerimientos: RF-45. Puntos: 5. Prioridad: Media.

**Tareas**
- BE: `POST /chat/summary` con datos agregados y sin datos personales.
- FE: panel "Resumen IA" en el dashboard.
- QA: `chatPrivacy.test.ts`.

### HU-26. Límite de uso del chat
**Como** responsable del sistema, **quiero** limitar el uso del chat, **para** controlar el costo del servicio de IA.
Requerimientos: RF-46. Puntos: 3. Prioridad: Media.

**Tareas**
- BD: tabla `chat_quota_usage`.
- BE: límites por minuto, por día y por usuario, y límite global diario.
- QA: `chatQuotaAdapter.test.ts`.

---

## Épica 8. Calidad, despliegue y documentación (transversal)

### HU-27. Despliegue con Docker
**Como** integrante del equipo, **quiero** levantar todo el sistema con un comando, **para** probarlo igual en cualquier equipo.
Requerimientos: RNF-13, RNF-15. Puntos: 8.

**Tareas**
- OPS: Dockerfile del backend y del front (nginx).
- OPS: `docker-compose.yml` local y `docker-compose.prod.yml` con imágenes de Docker Hub.
- OPS: pipeline de CI/CD en GitHub Actions.
- DOC: `DOCKER_Y_CICD.md`.

### HU-28. Pruebas de API y de seguridad
**Como** equipo, **queremos** pruebas automáticas del API y de seguridad, **para** detectar errores antes de entregar.
Requerimientos: RNF-01 a RNF-10. Puntos: 8.

**Tareas**
- QA: colección de Postman con casos de éxito y error, ejecutada con Newman (`npm run test:api`).
- QA: suite de seguridad (`npm run test:security`).
- DOC: documento de pruebas, evidencias y análisis en `docs/Pruebas`.

### HU-29. Pruebas funcionales y de rendimiento
**Como** equipo, **queremos** probar la interfaz y el rendimiento, **para** asegurar que el portal responde bien con muchos estudiantes.
Requerimientos: RNF-11, RNF-16, RNF-17. Puntos: 8. Estado: pendiente.

**Tareas**
- QA: pruebas funcionales con Cypress de los flujos principales (login, crear, publicar, responder).
- QA: plan y ejecución de pruebas de carga con JMeter.
- OPS: ejecutar las pruebas en el pipeline.
- DOC: evidencias y análisis consolidado.

### HU-30. Documentación del proyecto
**Como** equipo, **queremos** la documentación completa, **para** entregar y mantener el sistema.
Puntos: 8. Estado: en curso.

**Tareas**
- DOC: artefactos de diseño (este documento, requerimientos y backlogs).
- DOC: arquitectura (front, back, base de datos y general) y modelo de datos.
- DOC: documentación del API.
- DOC: manuales técnico, de instalación y de usuario.
- DOC: presentación final.
