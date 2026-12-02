# Análisis consolidado de pruebas

Fecha: 1 de diciembre de 2026.
Casos y forma de ejecución: [PRUEBAS.md](../Documentos/PRUEBAS.md). Resultados en bruto: [Evidencias](../Evidencias/).

---

## 1. Resumen

| Prueba | Resultado | Lectura |
|---|---|---|
| Colección de Postman con Newman | **109/109 peticiones, 187/187 comprobaciones** | Todos los endpoints responden lo esperado en éxito y en error |
| Repetición de la colección sobre la misma base | **Sin fallos** | La colección se puede ejecutar varias veces sin limpiar datos |
| Control negativo (contraseña incorrecta a propósito) | **39 fallos detectados**, salida con error | Las comprobaciones sí detectan problemas: no pasan "en vacío" |
| Suite de seguridad | **217/217** | Ningún ataque probado tuvo éxito |
| Errores internos (500) durante todas las pruebas | **0** | Toda entrada inválida termina en un error controlado |
| Dependencias de producción (`npm audit`) | **Backend: 2 críticas y 8 moderadas. Front: 1 crítica** | Avisos publicados después del 8 de noviembre; ver sección 4 |

---

## 2. Cobertura

**Por endpoint:** las 48 rutas del API (más `/health`, que es pública) están cubiertas. La suite de seguridad prueba todas sin sesión y como estudiante. La colección de Postman pasa por las 48 y prueba su funcionamiento, en éxito y en error.

**Por tipo de caso en la colección:**

| Tipo | Ejemplos |
|---|---|
| Éxito | Crear, consultar, editar, publicar, responder, estadísticas, dashboard por estudiante |
| Sin sesión o token falso (401) | Sin token, token inválido |
| Permisos (403) | Estudiante intentando listar roles o usuarios, crear encuestas, preguntas u opciones, ver estadísticas o dashboards |
| Datos inválidos (400) | Sin título, título demasiado largo, fecha de cierre pasada, tipo de pregunta desconocido, ID no numérico, filtro de fecha inválido |
| No existe (404) | Rol, usuario, encuesta, pregunta y opción inexistentes; borradores e inactivas ocultos al estudiante |
| Conflicto (409) | Rol repetido, responder dos veces |
| Reglas de negocio | Solo se edita un borrador; vuelve a borrador solo sin respuestas; una inactiva no recibe respuestas; el admin no se da de baja a sí mismo; un rol base no se inactiva; el estudiante no puede cambiarse el rol |
| Baja lógica | Usuarios, roles, preguntas, opciones y encuestas se inactivan y siguen guardados (`status 0`) |

---

## 3. Hallazgos y correcciones realizadas a partir de las pruebas

### 3.1 Seguridad (revisión del 8 de noviembre de 2026)

La primera medición resistió **169 de 195** ataques. Tras las correcciones llegó a **196 de 196**; hoy, con las rutas nuevas, son 217.

| Hallazgo | Corrección |
|---|---|
| Sin límite de peticiones | Límite por IP y por minuto (`RATE_LIMIT_MAX`) |
| Textos y listas sin tamaño máximo (7 casos) | Límites en todos los validadores |
| Bytes nulos y textos muy largos causaban error 500 | Filtro del cuerpo y traducción a error 400 |
| El filtro de bytes nulos se desbordaba con JSON muy anidado (detectado por la propia suite) | Se revisa el cuerpo sin interpretarlo |
| Listado de roles público | Solo para administradores |
| Sin cabeceras de seguridad y con `X-Powered-By` | Middleware de cabeceras |
| `/health` revelaba tecnologías | Solo responde `{ "status": "UP" }` |
| El estudiante recibía el ID del creador y el total de respuestas | Se retiran de sus respuestas |
| Una opción llamada `__proto__` no se contaba | Conteo sobre un objeto sin prototipo |
| Vulnerabilidades altas en dependencias | Actualizaciones sin saltos de versión mayor |

Detalle completo en `SEGURIDAD.md`.

### 3.2 Funcionales

| Hallazgo | Corrección |
|---|---|
| Las actualizaciones aceptaban campos no permitidos, que se colaban hasta la base | El validador descarta todo campo no declarado |
| Las fechas del front se mostraban un día antes | Conversión a la zona horaria local |
| La colección dejaba al estudiante inactivo si se repetía | Se reordenó: el estudiante se reactiva dentro de la misma carpeta |
| Al pedir una página de administrador sin sesión se perdía la página solicitada | El guard espera la sesión antes de decidir |

### 3.3 Revisión del 1 de diciembre de 2026

Se revisaron los cambios posteriores del equipo: lista de estudiantes y dashboard por estudiante. Ambos quedaron cubiertos en las dos suites y **no presentaron fallos**.

---

## 4. Hallazgos abiertos

| # | Hallazgo | Riesgo real | Recomendación |
|---|---|---|---|
| 1 | `websocket-driver` (crítica, backend y front): denegación de servicio | Bajo: lo trae Firebase para conexiones en tiempo real, que el proyecto no usa | `npm audit fix` en ambos proyectos (sin cambio de versión mayor) |
| 2 | `cross-spawn` (crítica, backend): inyección de comandos | Bajo: solo en Windows al ejecutar archivos `.bat`, algo que la aplicación no hace con datos del usuario | `npm audit fix` |
| 3 | `glob` y `minimatch` vía `typeorm` (moderadas) | Bajo: solo intervienen al cargar archivos en el arranque | Requiere TypeORM 1.x (versión mayor); evaluar aparte |
| 4 | El dashboard por estudiante responde 400 si faltan datos internos de una respuesta | Bajo: no debería ocurrir con datos íntegros | Responder 500, porque no es un error de quien llama |

---

## 5. Lo que estas pruebas no cubren

| Pendiente | Dónde se aborda |
|---|---|
| Pruebas unitarias de módulos, componentes y servicios | Electiva II |
| Pruebas de interfaz con Cypress o Selenium | Despliegues Continuos |
| Pruebas de rendimiento con JMeter, k6 o Artillery | Despliegues Continuos |
| Automatización en CI/CD (`npm run test:api` ya está listo para usarse en un pipeline) | Despliegues Continuos |
| Inicio de sesión con Microsoft con una cuenta real | Requiere configurar el proveedor en Firebase y Azure |
| Reglas de Firestore y restricción de la API key | Configuración en la consola de Firebase y Google Cloud |

---

## 6. Conclusión

El API responde correctamente a los 109 casos funcionales y resiste los 217 ataques probados, sin errores internos. Las correcciones que surgieron de las pruebas están aplicadas y verificadas. Quedan abiertos los avisos de dependencias de la sección 4, que se corrigen sin cambios de versión mayor, y los tipos de prueba de la sección 5, que corresponden a las siguientes etapas.
