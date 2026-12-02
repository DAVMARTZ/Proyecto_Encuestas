# Documento de pruebas

Proyecto: **Proyecto Encuestas**: backend `Proyecto_Encuestas` (Node.js, Express, TypeORM, PostgreSQL) y front `ProyectoEncuestas_Front` (Angular, Firebase).

Resultados: [Evidencias](../Evidencias/). Análisis: [ANALISIS.md](../Analisis/ANALISIS.md).

---

## 1. Objetivo y alcance

Comprobar que el API cumple su funcionalidad, sus reglas de negocio y sus controles de acceso, y que resiste ataques comunes.

| Tipo de prueba | Herramienta | Qué valida | Estado |
|---|---|---|---|
| Funcionales y de contrato del API | Postman y Newman | Cada endpoint, en casos de éxito y de error: códigos HTTP, contenido de la respuesta y reglas de negocio | **109 peticiones, 187 comprobaciones** |
| Seguridad | Suite propia en Node.js (`pruebas/seguridad.js`) | Autenticación, autorización, acceso a datos ajenos, asignación masiva, inyección, límites, fugas de información y límite de peticiones | **217 comprobaciones** |
| Unitarias | — | Módulos, componentes y servicios por separado | Pendiente |
| Funcionales de interfaz (E2E) | Cypress o Selenium | Recorridos completos en el navegador | Pendiente (Despliegues Continuos) |
| Rendimiento | JMeter, k6 o Artillery | Tiempos de respuesta y carga | Pendiente (Despliegues Continuos) |

---

## 2. Entorno de pruebas

Las ejecuciones registradas en `Evidencias/` usaron servicios **locales y aislados**:

| Componente | Configuración |
|---|---|
| API | Código de la rama `main`, puerto 3001 |
| Base de datos | PostgreSQL 18 temporal, cargado con `init_database.sql` |
| Autenticación | Emulador oficial de Firebase Authentication (proyecto `demo-encuestas`) |
| Usuarios | Una cuenta administradora enlazada al usuario 1 y una cuenta de estudiante |

No se usaron la base de desarrollo ni el proyecto real de Firebase.

---

## 3. Cómo ejecutar las pruebas

### 3.1 Colección de Postman (desde la aplicación)

1. Importa `Proyecto_Encuestas.postman_collection.json`, en la raíz del backend.
2. En las variables de la colección llena `baseUrl`, `firebaseApiKey`, `adminEmail`, `adminPassword`, `studentEmail` y `studentPassword`.
3. Ejecuta la colección completa con **Run collection**, en orden: cada carpeta guarda IDs que usa la siguiente.

### 3.2 Colección con Newman (consola)

Desde la raíz del backend, en PowerShell:

```powershell
$env:API_URL="http://localhost:3000/api"; $env:FIREBASE_API_KEY="API_KEY_WEB"; $env:ADMIN_EMAIL="correo-admin"; $env:ADMIN_PASSWORD="clave-admin"; $env:STUDENT_EMAIL="correo-estudiante"; $env:STUDENT_PASSWORD="clave-estudiante"; npm run test:api
```

Para usar el emulador de Firebase, agrega `$env:FIREBASE_AUTH_URL="http://127.0.0.1:9099/identitytoolkit.googleapis.com"`.

El comando guarda la evidencia en `docs/Pruebas/Evidencias`, y termina con código 1 si alguna prueba falla, lo que permite usarlo en CI/CD.

**Importante:**
- La cuenta administradora debe estar enlazada a un usuario con rol ADMIN.
- La cuenta de estudiante no debe ser administradora.
- La colección crea datos de prueba (un rol, una encuesta con preguntas y respuestas) y cambia el nombre del estudiante. Ejecútala sobre una base de pruebas, no sobre datos reales.

### 3.3 Suite de seguridad

Pasos completos en la sección 6 de `SEGURIDAD.md`. Resumen:

1. Arranca el emulador de Firebase.
2. Crea una base cuyo nombre contenga `prueba` o `test`.
3. Levanta el API apuntando a ambos.
4. Ejecuta `npm run test:security`.

La suite se niega a correr contra servicios que no sean locales.

---

## 4. Catálogo de casos de la colección

Los casos se ejecutan en este orden. "Esperado" es el código HTTP que comprueba la prueba. Además del código, la mayoría comprueba el contenido: campos, estados, listas y mensajes de error.

#### 1. Inicio de sesión (ejecutar primero)

| # | Caso | Método y ruta | Usuario | Esperado |
|---|---|---|---|---|
| 1 | Login administrador (Firebase) | `POST Firebase /v1/accounts:signInWithPassword` | — | 200 |
| 2 | Login estudiante (Firebase) | `POST Firebase /v1/accounts:signInWithPassword` | — | 200 |
| 3 | Primer ingreso del estudiante (lo crea como STUDENT) | `GET /users/me` | Estudiante | 200 |
| 4 | Sin token | `GET /users/me` | Sin sesión | 401 |
| 5 | Token inválido | `GET /users/me` | Token falso | 401 |

#### 2. Roles

| # | Caso | Método y ruta | Usuario | Esperado |
|---|---|---|---|---|
| 1 | Listar todos los roles (Activos) | `GET /roles` | Admin | 200 |
| 2 | Listar todos los roles (Incluye Inactivos) | `GET /roles?includeInactive=true` | Admin | 200 |
| 3 | Crear rol | `POST /roles` | Admin | 201 |
| 4 | Obtener Rol por ID | `GET /roles/{{roleId}}` | Admin | 200 |
| 5 | Actualizar rol | `PUT /roles/{{roleId}}` | Admin | 200 |
| 6 | Inactivar rol (Baja lógica) | `PATCH /roles/{{roleId}}/deactivate` | Admin | 200 |
| 7 | Reactivar rol | `PATCH /roles/{{roleId}}/activate` | Admin | 200 |
| 8 | Eliminar rol (DELETE lógico sin borrado físico) | `DELETE /roles/{{roleId}}` | Admin | 200 |
| 9 | Estudiante no puede listar roles | `GET /roles` | Estudiante | 403 |
| 10 | Crear rol sin nombre | `POST /roles` | Admin | 400 |
| 11 | Crear rol con nombre repetido | `POST /roles` | Admin | 409 |
| 12 | Rol con ID inválido | `GET /roles/abc` | Admin | 400 |
| 13 | Rol inexistente | `GET /roles/999999` | Admin | 404 |
| 14 | Rol base no se inactiva | `PATCH /roles/1/deactivate` | Admin | 400 |

#### 3. Usuarios

| # | Caso | Método y ruta | Usuario | Esperado |
|---|---|---|---|---|
| 1 | Obtener Perfil Propio (GET /users/me) | `GET /users/me` | Admin | 200 |
| 2 | Obtener Todos los Usuarios (Activos) | `GET /users` | Admin | 200 |
| 3 | Obtener Todos los Usuarios (Incluye Inactivos) | `GET /users?includeInactive=true` | Admin | 200 |
| 4 | Obtener Usuario por ID | `GET /users/{{userId}}` | Admin | 200 |
| 5 | Obtener Usuario por Email | `GET /users/email/admin@encuestas.com` | Admin | 200 |
| 6 | Actualizar Usuario | `PUT /users/{{userId}}` | Admin | 200 |
| 7 | Estudiante no puede listar usuarios | `GET /users` | Estudiante | 403 |
| 8 | Estudiante no puede ver a otro usuario | `GET /users/1` | Estudiante | 403 |
| 9 | Estudiante actualiza su nombre | `PUT /users/{{userId}}` | Estudiante | 200 |
| 10 | Estudiante actualiza su nombre con PATCH | `PATCH /users/{{userId}}` | Estudiante | 200 |
| 11 | Estudiante intenta volverse admin (se ignora) | `PUT /users/{{userId}}` | Estudiante | 200 |
| 12 | El estudiante sigue siendo STUDENT | `GET /users/me` | Estudiante | 200 |
| 13 | Correo con formato inválido | `GET /users/email/no-es-un-correo` | Admin | 400 |
| 14 | Usuario inexistente | `GET /users/999999` | Admin | 404 |
| 15 | El admin no se da de baja a sí mismo | `DELETE /users/1` | Admin | 400 |
| 16 | Inactivar Usuario (Baja Lógica PATCH) | `PATCH /users/{{userId}}/deactivate` | Admin | 200 |
| 17 | Usuario inactivo no puede entrar | `GET /users/me` | Estudiante | 403 |
| 18 | Eliminar Usuario (DELETE lógico) | `DELETE /users/{{userId}}` | Admin | 200 |
| 19 | Reactivar Usuario (PATCH) | `PATCH /users/{{userId}}/activate` | Admin | 200 |
| 20 | Usuario reactivado entra de nuevo | `GET /users/me` | Estudiante | 200 |

#### 4. Encuesta en borrador

| # | Caso | Método y ruta | Usuario | Esperado |
|---|---|---|---|---|
| 1 | Crear Encuesta | `POST /surveys` | Admin | 201 |
| 2 | Obtener Encuesta por ID (con preguntas y opciones) | `GET /surveys/{{surveyId}}` | Admin | 200 |
| 3 | Obtener Encuestas por Creador (GET /users/:userId/surveys) | `GET /users/{{userId}}/surveys` | Admin | 200 |
| 4 | Actualizar Encuesta | `PUT /surveys/{{surveyId}}` | Admin | 200 |
| 5 | Crear encuesta sin título | `POST /surveys` | Admin | 400 |
| 6 | Título de más de 200 caracteres | `POST /surveys` | Admin | 400 |
| 7 | Fecha de cierre en el pasado | `POST /surveys` | Admin | 400 |
| 8 | Estudiante no puede crear encuestas | `POST /surveys` | Estudiante | 403 |
| 9 | Encuesta con ID inválido | `GET /surveys/abc` | Admin | 400 |
| 10 | Encuesta inexistente | `GET /surveys/999999` | Admin | 404 |
| 11 | Estudiante no ve borradores | `GET /surveys/{{surveyId}}` | Estudiante | 404 |

#### 5. Preguntas (solo en borrador)

| # | Caso | Método y ruta | Usuario | Esperado |
|---|---|---|---|---|
| 1 | Crear Pregunta de Selección Múltiple con Opciones | `POST /surveys/{{surveyId}}/questions` | Admin | 201 |
| 2 | Crear Pregunta Abierta | `POST /surveys/{{surveyId}}/questions` | Admin | 201 |
| 3 | Crear Pregunta Temporal (para probar la baja lógica) | `POST /surveys/{{surveyId}}/questions` | Admin | 201 |
| 4 | Crear pregunta indicando la encuesta en el cuerpo (POST /questions) | `POST /questions` | Admin | 201 |
| 5 | Listar Preguntas de una Encuesta | `GET /surveys/{{surveyId}}/questions` | Admin | 200 |
| 6 | Obtener Pregunta por ID | `GET /questions/{{questionId}}` | Admin | 200 |
| 7 | Actualizar Pregunta | `PUT /questions/{{questionId}}` | Admin | 200 |
| 8 | Inactivar Pregunta (Baja lógica) | `PATCH /questions/{{questionId}}/deactivate` | Admin | 200 |
| 9 | Reactivar Pregunta | `PATCH /questions/{{questionId}}/activate` | Admin | 200 |
| 10 | Eliminar Pregunta (DELETE lógico) | `DELETE /questions/{{tempQuestionId}}` | Admin | 200 |
| 11 | Tipo de pregunta inválido | `POST /surveys/{{surveyId}}/questions` | Admin | 400 |
| 12 | Pregunta sin texto | `POST /surveys/{{surveyId}}/questions` | Admin | 400 |
| 13 | Estudiante no puede crear preguntas | `POST /surveys/{{surveyId}}/questions` | Estudiante | 403 |
| 14 | Pregunta inexistente | `GET /questions/999999` | Admin | 404 |

#### 6. Opciones de Respuesta (solo en borrador)

| # | Caso | Método y ruta | Usuario | Esperado |
|---|---|---|---|---|
| 1 | Crear Opción de Respuesta para una Pregunta | `POST /questions/{{questionId}}/options` | Admin | 201 |
| 2 | Crear opción indicando la pregunta en el cuerpo (POST /options) | `POST /options` | Admin | 201 |
| 3 | Listar Opciones de una Pregunta | `GET /questions/{{questionId}}/options` | Admin | 200 |
| 4 | Obtener Opción por ID | `GET /options/{{optionId}}` | Admin | 200 |
| 5 | Actualizar Opción | `PUT /options/{{optionId}}` | Admin | 200 |
| 6 | Inactivar Opción (Baja lógica) | `PATCH /options/{{optionId}}/deactivate` | Admin | 200 |
| 7 | Reactivar Opción | `PATCH /options/{{optionId}}/activate` | Admin | 200 |
| 8 | Eliminar Opción (DELETE lógico) | `DELETE /options/{{optionId}}` | Admin | 200 |
| 9 | Opción sin texto | `POST /questions/{{questionId}}/options` | Admin | 400 |
| 10 | Estudiante no puede crear opciones | `POST /questions/{{questionId}}/options` | Estudiante | 403 |
| 11 | Opción inexistente | `GET /options/999999` | Admin | 404 |

#### 7. Publicar

| # | Caso | Método y ruta | Usuario | Esperado |
|---|---|---|---|---|
| 1 | Obtener IDs para responder | `GET /surveys/{{surveyId}}` | Admin | 200 |
| 2 | Publicar Encuesta (Activar) | `PATCH /surveys/{{surveyId}}/publish` | Admin | 200 |
| 3 | Volver a borrador (solo sin respuestas) | `PATCH /surveys/{{surveyId}}/draft` | Admin | 200 |
| 4 | Publicar Encuesta de nuevo | `PATCH /surveys/{{surveyId}}/publish` | Admin | 200 |
| 5 | La encuesta quedó publicada (status 1) | `GET /surveys/{{surveyId}}` | Admin | 200 |
| 6 | Encuesta publicada no se edita | `PUT /surveys/{{surveyId}}` | Admin | 400 |
| 7 | Encuesta publicada no acepta preguntas | `POST /surveys/{{surveyId}}/questions` | Admin | 400 |
| 8 | Estudiante ve la encuesta publicada | `GET /surveys/{{surveyId}}` | Estudiante | 200 |
| 9 | Obtener Todas las Encuestas (Activas) | `GET /surveys` | Admin | 200 |
| 10 | Estudiante la ve en su lista | `GET /surveys` | Estudiante | 200 |

#### 8. Respuestas y Estadísticas

| # | Caso | Método y ruta | Usuario | Esperado |
|---|---|---|---|---|
| 1 | Responder sin la pregunta obligatoria | `POST /surveys/{{surveyId}}/responses` | Estudiante | 400 |
| 2 | Responder una encuesta inexistente | `POST /surveys/999999/responses` | Estudiante | 404 |
| 3 | Enviar Respuestas de Encuesta | `POST /surveys/{{surveyId}}/responses` | Admin | 201 |
| 4 | Estudiante responde la encuesta | `POST /surveys/{{surveyId}}/responses` | Estudiante | 201 |
| 5 | Responder dos veces | `POST /surveys/{{surveyId}}/responses` | Estudiante | 409 |
| 6 | Con respuestas ya no vuelve a borrador | `PATCH /surveys/{{surveyId}}/draft` | Admin | 400 |
| 7 | Mis respuestas (usuario de la sesión) | `GET /users/me/responses` | Admin | 200 |
| 8 | Mis respuestas del estudiante | `GET /users/me/responses` | Estudiante | 200 |
| 9 | Consultar Respuestas Detalladas de la Encuesta | `GET /surveys/{{surveyId}}/responses` | Admin | 200 |
| 10 | Consultar Estadísticas y Métricas Consolidadas (GET /surveys/:id/statistics) | `GET /surveys/{{surveyId}}/statistics` | Admin | 200 |
| 11 | Estudiante no ve estadísticas | `GET /surveys/{{surveyId}}/statistics` | Estudiante | 403 |
| 12 | Filtro de fecha inválido | `GET /surveys/{{surveyId}}/statistics?from=no-es-fecha` | Admin | 400 |
| 13 | Listar estudiantes activos (GET /users/students) | `GET /users/students` | Admin | 200 |
| 14 | Estudiante no lista estudiantes | `GET /users/students` | Estudiante | 403 |
| 15 | Dashboard de un estudiante (GET /students/:studentId/dashboard) | `GET /students/{{userId}}/dashboard` | Admin | 200 |
| 16 | Estudiante no ve dashboards | `GET /students/{{userId}}/dashboard` | Estudiante | 403 |
| 17 | Dashboard con ID inválido | `GET /students/abc/dashboard` | Admin | 400 |
| 18 | Dashboard del administrador | `GET /students/1/dashboard` | Admin | 404 |

#### 9. Cierre de la encuesta

| # | Caso | Método y ruta | Usuario | Esperado |
|---|---|---|---|---|
| 1 | Inactivar Encuesta (Baja lógica) | `PATCH /surveys/{{surveyId}}/deactivate` | Admin | 200 |
| 2 | Estudiante no ve la encuesta inactiva | `GET /surveys/{{surveyId}}` | Estudiante | 404 |
| 3 | Encuesta inactiva no recibe respuestas | `POST /surveys/{{surveyId}}/responses` | Admin | 400 |
| 4 | Reactivar Encuesta | `PATCH /surveys/{{surveyId}}/activate` | Admin | 200 |
| 5 | Eliminar Encuesta (DELETE lógico) | `DELETE /surveys/{{surveyId}}` | Admin | 200 |
| 6 | Baja lógica: la encuesta sigue guardada (status 0) | `GET /surveys/{{surveyId}}` | Admin | 200 |

---

## 5. Suite de seguridad

| Sección | Qué intenta |
|---|---|
| A. Autenticación | Entrar sin token, con tokens falsos, expirados o de otro proyecto, o como usuario inactivo; apropiarse del correo del administrador |
| B. Autorización | Las 48 rutas sin token, y las de administrador como estudiante |
| C. Datos de otros | Ver o modificar perfiles ajenos, borradores y encuestas inactivas |
| D. Asignación masiva | Enviar rol, estado, dueño, UID o `__proto__` en el cuerpo |
| E. Inyección | SQL en rutas, filtros y cuerpo; objetos en lugar de texto; HTML; bytes nulos |
| F. Reglas de negocio | Responder borradores o inactivas, responder dos veces, envíos simultáneos, editar publicadas, dashboard por estudiante |
| G. Límites de recursos | Cuerpos, textos y listas enormes; JSON muy anidado |
| H. Fugas de información | Trazas, mensajes de base de datos, cabeceras, CORS, datos internos |
| I. Límite de peticiones | Ráfagas de peticiones |

---

## 6. Resultados

| Prueba | Resultado | Evidencia |
|---|---|---|
| Colección de Postman con Newman | 109 de 109 peticiones y 187 de 187 comprobaciones correctas, en dos ejecuciones seguidas | `postman-resumen.md`, `postman-ejecucion.txt`, `postman-resultados.xml` |
| Suite de seguridad | 217 de 217 correctas | `seguridad-resultado.txt` |

Para comprobar que la colección sí detecta errores, se ejecutó también con una contraseña de estudiante incorrecta: marcó 39 comprobaciones fallidas y terminó con error, como se esperaba.

El análisis de estos resultados y las correcciones que se hicieron a partir de las pruebas están en [ANALISIS.md](../Analisis/ANALISIS.md).
