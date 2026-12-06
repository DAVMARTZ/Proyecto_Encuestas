# 🧪 Guía Completa de Pruebas en Postman — API Proyecto Encuestas

Guía paso a paso con **todos los endpoints vigentes** del backend (`http://localhost:3000/api`) y **ejemplos totalmente nuevos** listos para copiar y pegar en Postman.

> [!IMPORTANT]
> **Autenticación actual:** La API ya no usa login ni registro propios (`/users/login` y `POST /users` fueron retirados). Todas las rutas protegidas validan el **ID Token de Firebase** enviado en el header `Authorization: Bearer <idToken>`.

---

## 0. Configuración inicial en Postman

### Variables recomendadas (Collection / Environment)

| Variable           | Valor inicial de ejemplo           | Uso                                                  |
| :----------------- | :--------------------------------- | :--------------------------------------------------- |
| `baseUrl`        | `http://localhost:3000/api`      | URL base del servidor Express                        |
| `firebaseApiKey` | `AIzaSy...`                      | Web API Key de Firebase (está en el front)          |
| `adminToken`     | *(se obtiene con Firebase Auth)* | ID Token de cuenta con `role_id = 1` en PostgreSQL |
| `studentToken`   | *(se obtiene con Firebase Auth)* | ID Token de cuenta con `role_id = 2` en PostgreSQL |
| `surveyId`       | `1`                              | ID de encuesta en pruebas                            |
| `questionId`     | `1`                              | ID de pregunta en pruebas                            |
| `optionId`       | `1`                              | ID de opción en pruebas                             |

### Headers comunes en todas las peticiones a la API

```http
Authorization: Bearer {{adminToken}}
Content-Type: application/json
```

*(Usa `{{studentToken}}` en las peticiones de estudiante.)*

---

## 1. Obtener Token de Firebase (Prerrequisito)

### 1.1 Registrar un estudiante nuevo en Firebase (para pruebas)

* **Método y URL:** `POST https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={{firebaseApiKey}}`
* **Autenticación:** Ninguna (pública de Firebase)
* **Body (`raw` JSON):**

```json
{
  "email": "camilo.benitez2026@uniempresarial.edu.co",
  "password": "ClaveSegura2026*",
  "returnSecureToken": true
}
```

* **Respuesta (`200 OK`):** Copia el campo `idToken` en `{{studentToken}}`. Cuando hagas tu primera petición al backend (por ejemplo `GET /api/users/me`), el sistema creará automáticamente a este usuario en PostgreSQL con rol `STUDENT`.

### 1.2 Iniciar sesión en Firebase (Admin o Estudiante existente)

* **Método y URL:** `POST https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={{firebaseApiKey}}`
* **Body (`raw` JSON):**

```json
{
  "email": "admin.encuestas@uniempresarial.edu.co",
  "password": "TuPasswordAdmin",
  "returnSecureToken": true
}
```

* **Respuesta (`200 OK`):** Copia `idToken` en `{{adminToken}}` (o `{{studentToken}}`).

> **Tip:** Los tokens de Firebase vencen a los **60 minutos**. Si la API responde `401 Token inválido o expirado`, vuelve a ejecutar esta petición.

---

## 2. Salud del Servidor

### 2.1 Verificar estado de la API

* **Método y URL:** `GET {{baseUrl}}/health`
* **Acceso:** Público (sin token)
* **Respuesta esperada (`200 OK`):**

```json
{
  "status": "UP"
}
```

---

## 3. Usuarios (`/users`)

### 3.1 Obtener mi perfil (y auto-registrar en el primer ingreso)

* **Método y URL:** `GET {{baseUrl}}/users/me`
* **Acceso:** Cualquier usuario autenticado (`ADMIN` o `STUDENT`)
* **Respuesta esperada (`200 OK`):** Devuelve el usuario desde PostgreSQL (`id`, `name`, `email`, `avatarBase64`, `createdAt`, `status`, `roleId`).

### 3.2 Listar todos los usuarios

* **Método y URL:** `GET {{baseUrl}}/users`
* **Query param opcional:** `?includeInactive=true` (incluye cuentas con `status = 0`)
* **Acceso:** Solo `ADMIN` (`roleId = 1`)

### 3.3 Listar estudiantes activos (para el Dashboard por persona)

* **Método y URL:** `GET {{baseUrl}}/users/students`
* **Acceso:** Solo `ADMIN`
* **Respuesta esperada (`200 OK`):**

```json
[
  {
    "id": 2,
    "name": "Camilo Benitez",
    "email": "camilo.benitez2026@uniempresarial.edu.co"
  }
]
```

### 3.4 Buscar usuario por correo

* **Método y URL:** `GET {{baseUrl}}/users/email/camilo.benitez2026@uniempresarial.edu.co`
* **Acceso:** Solo `ADMIN`

### 3.5 Consultar usuario por ID

* **Método y URL:** `GET {{baseUrl}}/users/2`
* **Acceso:** El propio usuario (`id` igual al del token) o `ADMIN`

### 3.6 Actualizar perfil de usuario (`PUT` o `PATCH`)

* **Método y URL:** `PUT {{baseUrl}}/users/2` *(también admite `PATCH {{baseUrl}}/users/2`)*
* **Acceso:** El propio usuario o `ADMIN`
* **Reglas:**
  * Un usuario normal solo puede editar `name` y `avatarBase64` (el correo y contraseña se manejan en Firebase).
  * `roleId` y `status` solo tienen efecto si los envía un `ADMIN` editando a **otro** usuario.
  * `avatarBase64` debe ser Data URI válido (`image/png`, `image/jpeg` o `image/webp`) menor a ~3 MB, o `null` / `""` para quitarla.
* **Body (`raw` JSON) — Editar nombre y avatar:**

```json
{
  "name": "Camilo Andrés Benítez Rojas",
  "avatarBase64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
}
```

* **Body (`raw` JSON) — Solo Admin cambiando rol de otro usuario:**

```json
{
  "name": "Camilo Andrés Benítez Rojas",
  "roleId": 1,
  "status": 1
}
```

### 3.7 Inactivar usuario (baja lógica)

* **Método y URL:**
  * `PATCH {{baseUrl}}/users/2/deactivate`
  * o `DELETE {{baseUrl}}/users/2`
* **Acceso:** Solo `ADMIN` *(un administrador no puede inactivar su propia cuenta; responde `400`)*.
* **Efecto:** Si ese usuario intenta usar la API, recibirá `403 El usuario se encuentra inactivo`.

### 3.8 Reactivar usuario

* **Método y URL:** `PATCH {{baseUrl}}/users/2/activate`
* **Acceso:** Solo `ADMIN`

---

## 4. Roles (`/roles`) — Todo requiere `ADMIN`

> [!NOTE]
> Los roles base `1` (`ADMIN`) y `2` (`STUDENT`) están protegidos: no se pueden renombrar ni inactivar (`400`).

### 4.1 Listar roles

* **Método y URL:** `GET {{baseUrl}}/roles` *(opcional `?includeInactive=true`)*

### 4.2 Obtener rol por ID

* **Método y URL:** `GET {{baseUrl}}/roles/1`

### 4.3 Crear un rol nuevo

* **Método y URL:** `POST {{baseUrl}}/roles`
* **Body (`raw` JSON):** *(se normaliza automáticamente a mayúsculas)*

```json
{
  "name": "coordinador_academico",
  "description": "Rol de consulta académica y seguimiento de facultades",
  "status": 1
}
```

* **Respuesta (`201 Created`):** `{ "message": "Rol creado con éxito", "roleId": 3 }`

### 4.4 Actualizar un rol

* **Método y URL:** `PUT {{baseUrl}}/roles/3`
* **Body (`raw` JSON):**

```json
{
  "name": "COORDINADOR_FACULTAD",
  "description": "Coordinador encargado de revisar indicadores semestrales"
}
```

### 4.5 Inactivar un rol (baja lógica)

* **Método y URL:** `PATCH {{baseUrl}}/roles/3/deactivate` *(o `DELETE {{baseUrl}}/roles/3`)*

### 4.6 Reactivar un rol

* **Método y URL:** `PATCH {{baseUrl}}/roles/3/activate`

---

## 5. Encuestas (`/surveys`) — Ciclo de vida completo

Estados en base de datos: **`2` = Borrador** (inicial), **`1` = Publicada**, **`0` = Inactiva**.

### 5.1 Crear encuesta completa (nace en Borrador `status = 2`)

* **Método y URL:** `POST {{baseUrl}}/surveys`
* **Acceso:** Solo `ADMIN` *(el `userId` creador se toma siempre del token)*
* **Reglas clave:** `closeDate` si se envía debe ser una fecha futura en ISO 8601. Los `questionType` válidos son `"Escala"`, `"Abierta"` y `"Seleccion Multiple"`.
* **Body (`raw` JSON):**

```json
{
  "title": "Evaluación de Laboratorios y Conectividad Campus 2027-1",
  "description": "Encuesta semestral para medir el estado de las salas de cómputo, red Wi-Fi y soporte técnico.",
  "closeDate": "2027-06-30T23:59:59.000Z",
  "questions": [
    {
      "questionText": "¿Cómo calificas la estabilidad de la red Wi-Fi en los salones?",
      "questionType": "Escala",
      "isRequired": true,
      "displayOrder": 1,
      "options": [
        { "optionText": "1", "displayOrder": 1 },
        { "optionText": "2", "displayOrder": 2 },
        { "optionText": "3", "displayOrder": 3 },
        { "optionText": "4", "displayOrder": 4 },
        { "optionText": "5", "displayOrder": 5 }
      ]
    },
    {
      "questionText": "¿Qué recursos tecnológicos utilizas con mayor frecuencia?",
      "questionType": "Seleccion Multiple",
      "isRequired": true,
      "displayOrder": 2,
      "options": [
        { "optionText": "Salas de software especializado", "displayOrder": 1 },
        { "optionText": "Préstamo de portátiles", "displayOrder": 2 },
        { "optionText": "Pantallas interactivas en aulas", "displayOrder": 3 },
        { "optionText": "Red inalámbrica institucional", "displayOrder": 4 }
      ]
    },
    {
      "questionText": "¿Qué mejora prioritaria sugieres para el próximo semestre?",
      "questionType": "Abierta",
      "isRequired": false,
      "displayOrder": 3
    }
  ]
}
```

* **Respuesta (`201 Created`):**

```json
{
  "message": "Encuesta creada con éxito",
  "surveyId": 10
}
```

### 5.2 Listar encuestas

* **Método y URL:** `GET {{baseUrl}}/surveys`
  * Como **Estudiante**: solo devuelve encuestas publicadas (`status = 1`), sin `userId` ni `responseCount`, e incluye `questionCount` y `answered` (`true`/`false`).
  * Como **Admin**: puedes usar `GET {{baseUrl}}/surveys?includeInactive=true` para incluir borradores (`2`) e inactivas (`0`), además recibe `responseCount`.

### 5.3 Listar encuestas creadas por un usuario

* **Método y URL:** `GET {{baseUrl}}/users/1/surveys` *(opcional `?includeInactive=true`)*
* **Acceso:** Solo `ADMIN`

### 5.4 Obtener detalle completo de una encuesta (con preguntas y opciones)

* **Método y URL:** `GET {{baseUrl}}/surveys/{{surveyId}}`
* **Acceso:** Autenticado *(un estudiante solo puede ver encuestas en estado `1 = PUBLICADA`; si es borrador o inactiva responde `404`)*.

### 5.5 Actualizar datos generales de la encuesta (solo en Borrador)

* **Método y URL:** `PUT {{baseUrl}}/surveys/{{surveyId}}`
* **Acceso:** Solo `ADMIN` *(si ya está publicada o inactiva responde `400 Solo se pueden modificar encuestas en borrador`)*
* **Body (`raw` JSON):** *(el campo `status` es ignorado si se envía)*

```json
{
  "title": "Evaluación de Laboratorios, Wi-Fi y Soporte Técnico 2027-1",
  "description": "Versión ajustada con alcance a laboratorios de ingeniería y diseño.",
  "closeDate": "2027-07-15T23:59:59.000Z"
}
```

### 5.6 Publicar encuesta (`Borrador 2 -> Publicada 1`)

* **Método y URL:** `PATCH {{baseUrl}}/surveys/{{surveyId}}/publish`
* **Acceso:** Solo `ADMIN` *(valida fecha futura, ≥1 pregunta activa y opciones activas en preguntas cerradas)*.
* **Body:** vacío (`{}`)

### 5.7 Devolver a borrador (`Publicada 1 -> Borrador 2`)

* **Método y URL:** `PATCH {{baseUrl}}/surveys/{{surveyId}}/draft`
* **Acceso:** Solo `ADMIN` *(solo permitido si la encuesta tiene `0` respuestas; si ya tiene respuestas responde `400`)*.

### 5.8 Inactivar encuesta (baja lógica `-> 0`)

* **Método y URL:** `PATCH {{baseUrl}}/surveys/{{surveyId}}/deactivate` *(o `DELETE {{baseUrl}}/surveys/{{surveyId}}`)*
* **Acceso:** Solo `ADMIN`

### 5.9 Reactivar encuesta (`Inactiva 0 -> Publicada 1`)

* **Método y URL:** `PATCH {{baseUrl}}/surveys/{{surveyId}}/activate`
* **Acceso:** Solo `ADMIN`

---

## 6. Preguntas (`/questions`) — Solo `ADMIN`

> [!NOTE]
> Crear, editar, inactivar y reactivar preguntas **solo funciona mientras la encuesta padre está en `BORRADOR` (`status = 2`)**.

### 6.1 Listar preguntas de una encuesta

* **Método y URL:** `GET {{baseUrl}}/surveys/{{surveyId}}/questions` *(opcional `?includeInactive=true`)*

### 6.2 Obtener pregunta por ID

* **Método y URL:** `GET {{baseUrl}}/questions/{{questionId}}`

### 6.3 Agregar pregunta a una encuesta (por URL o por body)

* **Método y URL:**
  * `POST {{baseUrl}}/surveys/{{surveyId}}/questions` *(toma `surveyId` de la URL)*
  * o `POST {{baseUrl}}/questions` *(incluyendo `"surveyId": 10` en el body)*
* **Body (`raw` JSON) — Ejemplo pregunta de Selección Múltiple:**

```json
{
  "questionText": "¿En qué jornada utilizas principalmente los laboratorios?",
  "questionType": "Seleccion Multiple",
  "isRequired": true,
  "displayOrder": 4,
  "options": [
    { "optionText": "Mañana (7:00 a.m. - 12:00 m.)", "displayOrder": 1 },
    { "optionText": "Tarde (12:00 m. - 6:00 p.m.)", "displayOrder": 2 },
    { "optionText": "Noche (6:00 p.m. - 10:00 p.m.)", "displayOrder": 3 }
  ]
}
```

* **Respuesta (`201 Created`):** `{ "message": "Pregunta creada con éxito", "questionId": 35 }`

### 6.4 Actualizar una pregunta

* **Método y URL:** `PUT {{baseUrl}}/questions/{{questionId}}`
* **Body (`raw` JSON):**

```json
{
  "questionText": "¿En qué franja horaria utilizas los laboratorios con mayor frecuencia?",
  "isRequired": false,
  "displayOrder": 4
}
```

### 6.5 Inactivar / Reactivar pregunta (baja lógica)

* **Inactivar:** `PATCH {{baseUrl}}/questions/{{questionId}}/deactivate` *(o `DELETE {{baseUrl}}/questions/{{questionId}}`)*
* **Reactivar:** `PATCH {{baseUrl}}/questions/{{questionId}}/activate`

---

## 7. Opciones de Respuesta (`/options`) — Solo `ADMIN`

> [!NOTE]
> Al igual que las preguntas, las opciones solo pueden modificarse mientras la encuesta está en **Borrador** (`status = 2`) y no permiten dos opciones con el mismo `displayOrder` dentro de la misma pregunta.

### 7.1 Listar opciones de una pregunta

* **Método y URL:** `GET {{baseUrl}}/questions/{{questionId}}/options` *(opcional `?includeInactive=true`)*

### 7.2 Obtener una opción por ID

* **Método y URL:** `GET {{baseUrl}}/options/{{optionId}}`

### 7.3 Agregar una opción a una pregunta

* **Método y URL:**
  * `POST {{baseUrl}}/questions/{{questionId}}/options`
  * o `POST {{baseUrl}}/options` *(enviando `"questionId": 35` en el body)*
* **Body (`raw` JSON):**

```json
{
  "optionText": "Sábados (8:00 a.m. - 4:00 p.m.)",
  "displayOrder": 4
}
```

* **Respuesta (`201 Created`):** `{ "message": "Opción de respuesta creada con éxito", "optionId": 88 }`

### 7.4 Actualizar una opción

* **Método y URL:** `PUT {{baseUrl}}/options/{{optionId}}`
* **Body (`raw` JSON):**

```json
{
  "optionText": "Fines de semana (Sábados)",
  "displayOrder": 4
}
```

### 7.5 Inactivar / Reactivar opción (baja lógica)

* **Inactivar:** `PATCH {{baseUrl}}/options/{{optionId}}/deactivate` *(o `DELETE {{baseUrl}}/options/{{optionId}}`)*
* **Reactivar:** `PATCH {{baseUrl}}/options/{{optionId}}/activate`

---

## 8. Respuestas, Estadísticas y Dashboards

### 8.1 Responder una encuesta (Estudiante o Admin con sesión)

* **Método y URL:** `POST {{baseUrl}}/surveys/{{surveyId}}/responses`
* **Acceso:** Cualquier usuario autenticado (`{{studentToken}}`)
* **Reglas clave:**
  * La encuesta debe estar **publicada** (`status = 1`) y antes de `closeDate`.
  * **Solo 1 envío por usuario y encuesta** (si intenta enviar de nuevo responde `409 Ya respondiste esta encuesta.`).
  * Preguntas `Escala`: enviar 1 `optionId` válido.
  * Preguntas `Seleccion Multiple`: puedes enviar varios objetos con el mismo `questionId` y distinto `optionId` (sin repetir `optionId`).
  * Preguntas `Abierta`: enviar `responseText` (máx. 2000 caracteres) y sin `optionId`.
* **Body (`raw` JSON):** *(reemplaza los IDs con los reales devueltos por `GET /surveys/{{surveyId}}`)*

```json
{
  "details": [
    {
      "questionId": 31,
      "optionId": 75
    },
    {
      "questionId": 32,
      "optionId": 81
    },
    {
      "questionId": 32,
      "optionId": 84
    },
    {
      "questionId": 33,
      "responseText": "Ampliar la cobertura Wi-Fi en el bloque C y renovar los equipos de la sala 204."
    }
  ]
}
```

* **Respuesta (`201 Created`):**

```json
{
  "message": "Respuestas enviadas y guardadas con éxito",
  "surveyResponseId": 12
}
```

### 8.2 Consultar mis encuestas respondidas ("Mis respuestas")

* **Método y URL:** `GET {{baseUrl}}/users/me/responses`
* **Acceso:** Cualquier usuario autenticado (`{{studentToken}}`)

### 8.3 Consultar todas las respuestas detalladas de una encuesta

* **Método y URL:** `GET {{baseUrl}}/surveys/{{surveyId}}/responses`
* **Acceso:** Solo `ADMIN` (`{{adminToken}}`)

### 8.4 Consultar estadísticas agregadas de una encuesta (Dashboard general)

* **Método y URL:** `GET {{baseUrl}}/surveys/{{surveyId}}/statistics`
* **Query params opcionales (filtro por fechas ISO):**
  `GET {{baseUrl}}/surveys/{{surveyId}}/statistics?from=2026-11-01T00:00:00.000Z&to=2027-12-31T23:59:59.999Z`
* **Acceso:** Solo `ADMIN`
* **Respuesta incluye:** `totalSubmissions`, `totalStudents`, `studentsAnswered`, `participation` (%), `averageScore`, `sentiment` (`positive`, `neutral`, `negative`) y `questionsSummary`.

### 8.5 Consultar dashboard individual de un estudiante

* **Método y URL:** `GET {{baseUrl}}/students/2/dashboard`
* **Acceso:** Solo `ADMIN`
* **Respuesta (`200 OK`):** Incluye `student` (`id`, `name`, `email`), `answeredSurveys` (encuestas contestadas con preguntas/respuestas) y `pendingSurveys` (encuestas publicadas y abiertas que aún no responde).

---

## 9. Orden sugerido para probar todo el flujo en Postman

1. `GET /api/health` → Confirmar servidor arriba (`200`).
2. Firebase `signInWithPassword` (Admin) → Guardar `{{adminToken}}`.
3. `GET /api/users/me` (con `{{adminToken}}`) → Confirmar `roleId: 1`.
4. `POST /api/surveys` → Crear encuesta nueva en **Borrador** (`surveyId`).
5. `POST /api/surveys/{{surveyId}}/questions` y `POST /api/questions/{{questionId}}/options` → Probar edición mientras está en borrador.
6. `PATCH /api/surveys/{{surveyId}}/publish` → Publicar la encuesta.
7. Firebase `signUp` / `signInWithPassword` (Estudiante) → Guardar `{{studentToken}}`.
8. `GET /api/surveys` y `GET /api/surveys/{{surveyId}}` (con `{{studentToken}}`) → Obtener los IDs reales de preguntas y opciones.
9. `POST /api/surveys/{{surveyId}}/responses` (con `{{studentToken}}`) → Enviar respuestas (`201`) y repetir una vez más para confirmar bloqueo `409`.
10. `GET /api/users/me/responses` (con `{{studentToken}}`) → Verificar historial del estudiante.
11. `GET /api/surveys/{{surveyId}}/statistics`, `GET /api/surveys/{{surveyId}}/responses`, `GET /api/users/students` y `GET /api/students/{{studentId}}/dashboard` (con `{{adminToken}}`) → Verificar métricas completas.
12. `PATCH /api/surveys/{{surveyId}}/deactivate` y `PATCH /api/surveys/{{surveyId}}/activate` → Probar baja lógica y reactivación.

---

## 10. Códigos de respuesta esperados

| Código | Significado en la API                                                                                   |
| :------ | :------------------------------------------------------------------------------------------------------ |
| `200` | Consulta, actualización o cambio de estado exitoso                                                     |
| `201` | Recurso creado (`roleId`, `surveyId`, `questionId`, `optionId`, `surveyResponseId`)           |
| `400` | Error de validación Joi, ID inválido, regla de estado incumplida o JSON malformado                    |
| `401` | Falta header `Authorization: Bearer ...` o token de Firebase inválido/expirado                       |
| `403` | Usuario sin rol `ADMIN` en ruta restringida, usuario intentando editar perfil ajeno o cuenta inactiva |
| `404` | Recurso o ruta inexistente (o estudiante consultando borrador/inactiva)                                 |
| `409` | Registro duplicado (rol repetido o estudiante respondiendo encuesta por segunda vez)                    |
| `413` | Payload superior a `5 MB`                                                                             |
| `429` | Límite de peticiones por IP excedido (`RATE_LIMIT_MAX`)                                              |
