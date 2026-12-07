# Manual técnico

Proyecto: Portal de Encuestas Uniempresarial.
Fecha: 6 de diciembre de 2026.
Dirigido a: desarrolladores y personal de soporte que instalen, configuren, mantengan o amplíen el sistema.

La visión de conjunto y los diagramas están en [Arquitectura general](../Arquitecturas/Docs/ARQUITECTURA-GENERAL.md).

---

## 1. Tecnologías y versiones

| Componente | Tecnología | Versión |
|---|---|---|
| Entorno de ejecución | Node.js | 22 (imágenes `node:22-alpine`) |
| Backend | Express, TypeScript | 4.21, 5.8 |
| Acceso a datos | TypeORM, `pg` | 0.3, 8.13 |
| Validación | Joi | 17.13 |
| Autenticación (servidor) | `firebase-admin` | 14.5 |
| Base de datos | PostgreSQL | 16 en Docker (compatible con 18 en local) |
| Front | Angular (sin zone.js, con signals), TypeScript | 22.2, 6.0 |
| Estilos | Bootstrap | 5.3 |
| Autenticación (cliente) | Firebase JS SDK | 12.18 |
| App móvil | Capacitor | 8.5 |
| QR | `qrcode` (generar), `jsqr` (leer) | 1.5, 1.4 |
| Pruebas | `node:test` + `tsx` (backend), Vitest (front), Newman 6.2 (Postman) | — |
| Contenedores | Docker, Docker Compose, nginx (alpine) | — |
| CI/CD | GitHub Actions, Docker Hub | — |

---

## 2. Estructura de los repositorios

### 2.1 Backend (`Proyecto_Encuestas`)

```text
src/
  index.ts                     Arranque: conecta la base y luego levanta el servidor
  domain/                      Modelos y puertos (interfaces). Sin dependencias externas
  application/                 Casos de uso y reglas de negocio
    chat/                      Asistente de ayuda, resumen IA y filtro de privacidad
  infraestrucure/
    bootstrap/                 Servidor HTTP
    config/                    Variables de entorno, base de datos, Firebase
    web/                       app.ts, authMiddleware, roleMiddleware, securityMiddleware
    routes/                    Rutas por recurso
    controller/                Controladores HTTP
    adapter/                   Implementación de los puertos (TypeORM y Gemini)
    entities/                  Entidades de TypeORM
    util/                      Validadores Joi, utilidades HTTP, compresión de imágenes
pruebas/                       Pruebas unitarias (*.test.ts), seguridad (seguridad.js), Newman (postman.js)
docs/                          Documentación del proyecto
init_database.sql              Esquema y datos semilla
ajuste_*.sql                   Ajustes para bases creadas antes
Dockerfile, docker-compose.yml, docker-compose.prod.yml, .github/workflows/ci-docker.yml
```

La carpeta se llama `infraestrucure` (sin la segunda "t"). Se conserva así porque las importaciones dependen de ese nombre.

### 2.2 Front (`ProyectoEncuestas_Front`)

```text
encuestas-ue/
  src/app/
    core/auth/                 AuthService, guards, interceptor, validador de correo institucional
    core/services/             Servicios del API, QR y chat
    core/config/               Inicialización de Firebase
    features/auth|admin|user|profile   Pantallas por módulo
    shared/                    Layout, widget de chat, componentes de interfaz, modelos
  src/environment/             environment.ts (no se versiona)
  android/                     Proyecto Android generado por Capacitor
  Dockerfile, nginx.conf
docker-compose.yml, .github/workflows/ci-docker.yml
```

---

## 3. Backend en detalle

### 3.1 Recorrido de una petición

1. **`securityHeaders`** agrega las cabeceras de seguridad.
2. **CORS** solo permite los orígenes de `FRONTEND_URL`.
3. **`rejectNullBytesInRequest`** rechaza bytes nulos en la URL y en las cabeceras.
4. **`rateLimit` global** limita a `RATE_LIMIT_MAX` peticiones por minuto y por IP.
5. **Parser JSON:** 4 MB solo para la actualización de perfil (foto); 256 KB para el resto.
6. **Límites adicionales:** 30 envíos de respuestas y 30 consultas al chat por minuto.
7. **Ruta:**
   1. `authenticateToken` valida el token de Firebase, el dominio, la verificación del correo y que el usuario esté activo.
   2. `authorizeRole` o `authorizeSelfOrAdmin` revisan el permiso.
   3. El controlador recibe la petición.
8. **Controlador → validador Joi → caso de uso (application) → puerto → adaptador → PostgreSQL.**
9. **Errores:** todo error pasa por `sendError` (`util/http-utils.ts`), que traduce así:
   - Errores de negocio: 400 por defecto. Si el mensaje indica que algo no existe, 404; si indica un conflicto, 409.
   - Registro duplicado en PostgreSQL (código `23505`): 409.
   - Datos inválidos para la base: 400.
   - Cualquier otro: 500 con un mensaje genérico. Nunca se envía el error original de la base.

### 3.2 Autenticación y roles

- **Usuarios:** el backend no guarda contraseñas. Cada petición trae `Authorization: Bearer <ID token de Firebase>`, que `firebase-admin` valida con el ID del proyecto (`FIREBASE_PROJECT_ID`).
- **Primer ingreso:** el usuario se crea en su primer ingreso y se enlaza por `firebase_uid`, nunca por correo.
- **Rol inicial:** ADMIN (1) si su correo está en `ADMIN_EMAILS`, STUDENT (2) en los demás casos. La lista solo asciende: no quita el rol a quien lo recibió desde el panel.
- **Microsoft:** se acepta aunque Firebase marque el correo como no verificado. Con correo y contraseña se exige el correo verificado (`REQUIRE_EMAIL_VERIFIED`).

### 3.3 Reglas de negocio implementadas

| Regla | Dónde |
|---|---|
| Encuesta nueva en Borrador (2); solo el Borrador se edita | `SurveyApplication`, `QuestionApplication`, `ResponseOptionApplication` |
| Publicar (1); volver a Borrador solo sin respuestas | `SurveyApplication` |
| Una respuesta por estudiante y encuesta | `SurveyResponseApplication` e índice `uq_survey_response_user` |
| No se responde una encuesta en Borrador, inactiva o cerrada | `SurveyResponseApplication` |
| Borrado lógico (`status = 0`) en todo | Adaptadores; las relaciones usan `ON DELETE RESTRICT` |
| El administrador no se inactiva a sí mismo; los roles base no se inactivan | `UserApplication`, `RoleApplication` |

### 3.4 Asistente con IA

- **`POST /api/chat/help`:** responde preguntas de uso con las guías de `docs/chatbot/`, según el rol.
- **`POST /api/chat/summary`** (solo admin): resume las estadísticas de una encuesta sin datos personales.
- **Proveedor:** `GeminiAdapter`, configurado con `LLM_API_KEY`, `LLM_MODEL`, `LLM_TIMEOUT_MS` y `LLM_MAX_OUTPUT_TOKENS`.
- **Cuotas:** se guardan en `chat_quota_usage`, por usuario por minuto, por usuario por día y en total por día.
- **Sin `LLM_API_KEY`:** el chat responde 503 y el resto del sistema funciona.

---

## 4. Front en detalle

- **`AuthService`:**
  - Inicia sesión con correo y contraseña o con Microsoft (`OAuthProvider('microsoft.com')` restringido al directorio de la universidad).
  - Mantiene el usuario, el perfil y el rol en signals.
  - Consulta el rol con `GET /api/users/me`.
- **`authInterceptor`:** agrega el token a cada petición al API.
- **Guards:** `authGuard` protege `/user/**` y `adminGuard` protege `/admin/**`. Esperan a que Firebase confirme la sesión.
- **QR:**
  - El detalle de la encuesta genera el QR con la URL `/user/responder-encuesta/:id` y permite descargarlo.
  - `scan-qr` lo lee con la cámara.
- **Configuración** (`src/environment/environment.ts`, no se versiona):
  - Contiene `apiUrl` y `firebaseConfig`.
  - En Docker se genera al compilar, a partir de los argumentos `FIREBASE_*`.
- **App Android:**

  ```powershell
  npm run build
  npx cap sync android
  ```

  Después se abre la carpeta `android/` en Android Studio.

---

## 5. Base de datos

### 5.1 Tablas

`roles`, `users`, `surveys`, `questions`, `response_options`, `survey_responses`, `response_details` y `chat_quota_usage`. Las relaciones están descritas en la arquitectura general, sección 7.

### 5.2 Crear o actualizar la base

| Caso | Qué ejecutar |
|---|---|
| Base nueva | `init_database.sql` (es idempotente; crea roles y el administrador semilla) |
| Base creada antes de integrar Firebase | `ajuste_firebase.sql` |
| Base creada con la versión anterior de `init_database.sql` (sin estado Borrador) | `ajuste_base_existente.sql` |
| Base anterior a los índices de seguridad | `ajuste_indices_y_seguridad.sql` |
| Base anterior al perfil extendido | `ajuste_perfil_extendido.sql` |
| Base anterior al asistente IA | `ajuste_chat_quota.sql` |

En Docker, `init_database.sql` se ejecuta solo cuando el volumen se crea por primera vez.

```powershell
Get-Content ajuste_perfil_extendido.sql | docker exec -i encuestas_db_local psql -U postgres -d proyecto_encuestas
```

`synchronize` de TypeORM está desactivado: el esquema solo cambia con scripts SQL.

### 5.3 Respaldo y restauración

```powershell
docker exec encuestas_db_local pg_dump -U postgres -d proyecto_encuestas -F c -f /tmp/respaldo.dump
```

```powershell
docker cp encuestas_db_local:/tmp/respaldo.dump .\respaldo.dump
```

Para restaurar en una base vacía, usa `pg_restore` con el mismo usuario.

---

## 6. Configuración

### 6.1 Variables del backend (`.env`, plantilla en `.env.example`)

| Variable | Obligatoria | Valor por defecto | Uso |
|---|---|---|---|
| `PORT` | Sí | — | Puerto HTTP |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Sí (salvo `DB_PORT` y `DB_PASSWORD`) | `DB_PORT=5432` | Conexión a PostgreSQL |
| `FIREBASE_PROJECT_ID` | Sí | — | Proyecto de Firebase. **Debe ser el mismo del front** |
| `FIREBASE_CHECK_REVOKED` | No | `false` | Revisar tokens revocados (requiere credenciales de servicio) |
| `TRUST_PROXY` | No | `1` | Número de proxies delante (nginx) para leer la IP real |
| `ALLOWED_EMAIL_DOMAIN` | No | `uniempresarial.edu.co` | Dominio permitido |
| `REQUIRE_EMAIL_VERIFIED` | No | `true` | Exigir correo verificado con correo y contraseña |
| `ADMIN_EMAILS` | No | vacío | Correos que entran como ADMIN, separados por coma |
| `FRONTEND_URL` | No | `http://localhost:4200` | Orígenes permitidos por CORS, separados por coma |
| `RATE_LIMIT_MAX` | No | `600` | Peticiones por minuto y por IP |
| `LLM_API_KEY` | No | vacío | Clave de Gemini; sin ella el chat responde 503 |
| `LLM_MODEL`, `LLM_TIMEOUT_MS`, `LLM_MAX_OUTPUT_TOKENS` | No | `gemini-3.5-flash-lite`, `20000`, `512` | Ajustes del modelo |
| `SUPPORT_WHATSAPP_URL` | No | vacío | Enlace de soporte humano del chat |
| `CHAT_RATE_LIMIT_PER_MIN`, `CHAT_DAILY_LIMIT`, `CHAT_GLOBAL_DAILY_LIMIT` | No | `10`, `50`, `200` | Cuotas del chat |

Si falta una variable obligatoria o tiene un formato inválido, el backend no arranca y muestra cuál es (`environment-vars.ts`).

### 6.2 Configuración del front

| Entorno | Dónde |
|---|---|
| Desarrollo | `src/environment/environment.ts` y `environment.development.ts` (copiar de la plantilla del equipo; no se versionan) |
| Docker | Argumentos de compilación `API_URL` y `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`, leídos del `.env` del repositorio del front |

### 6.3 Configuración en Firebase y Microsoft (consola)

1. **Métodos de acceso:** en Authentication → Sign-in method deben estar activos **Correo/contraseña** y **Microsoft**. Microsoft necesita el ID y el secreto de una aplicación registrada en Azure.
2. **Aplicación en Azure:** su URI de redirección es `https://<proyecto>.firebaseapp.com/__/auth/handler`.
3. **Dominios autorizados:** en Authentication → Settings → Authorized domains deben estar `localhost` y el dominio donde se publique el front.
4. **Permiso de la universidad:** si al entrar con Microsoft aparece "Necesita aprobación del administrador", el área de TI de la universidad debe autorizar la aplicación.

---

## 7. Ejecución

### 7.1 Local, sin Docker

Backend (requiere PostgreSQL y el `.env` completo):

```powershell
npm install
npm run dev
```

Front:

```powershell
cd encuestas-ue
npm install
npm start
```

El front queda en `http://localhost:4200` y el API en `http://localhost:3000/api`.

### 7.2 Con Docker

Desde el backend, para levantar la base y el API compilando el código:

```powershell
docker compose up -d --build
```

Para levantar el sistema completo a partir de las imágenes publicadas en Docker Hub:

```powershell
docker compose -f docker-compose.prod.yml pull
```

```powershell
docker compose -f docker-compose.prod.yml up -d
```

Con eso el front queda en `http://localhost:8083`. Para comprobar que el API responde:

```powershell
curl http://localhost:8083/api/health
```

Debe responder `{"status":"UP","database":"connected"}`.

Comandos útiles:

| Acción | Comando |
|---|---|
| Ver registros del backend | `docker compose logs -f backend` |
| Detener conservando los datos | `docker compose down` |
| Detener y borrar la base (reinicio limpio) | `docker compose down -v` |
| Reiniciar solo el backend tras cambiar el `.env` | `docker compose up -d backend` |

La guía completa está en `DOCKER_Y_CICD.md` de cada repositorio.

---

## 8. Pruebas

| Tipo | Comando | Qué necesita |
|---|---|---|
| Unitarias del backend | `node --import tsx --test pruebas/*.test.ts` | Nada externo |
| Unitarias del front | `npx ng test --watch=false` | Nada externo |
| API (Postman con Newman) | `npm run test:api` | API levantada y cuentas admin y estudiante institucionales y verificadas |
| Seguridad | `npm run test:security` | API recién iniciada, emulador de Firebase Auth y base cuyo nombre contenga `prueba` o `test` |

El paso a paso y los resultados están en `docs/Pruebas/` y en `SEGURIDAD.md`.

---

## 9. Integración y entrega continua

Cada push o pull request a `main`, `integracion-y-dockerizacion` o `develop` ejecuta tres trabajos:

1. **Guardián de secretos:** revisa que no haya `.env`, claves o tokens en el repositorio.
2. **Compilar, auditar y probar:** `npm audit` falla con vulnerabilidades altas.
3. **Imagen Docker:** se construye y se publica en Docker Hub.

Secretos del repositorio en GitHub: `DOCKERHUB_USERNAME` y `DOCKERHUB_TOKEN`. El front, además, necesita las variables de Firebase para compilar.

Para publicar una versión, crea una etiqueta `vX.Y.Z`.

---

## 10. Mantenimiento

### 10.1 Agregar un endpoint (patrón hexagonal)

1. **Dominio:** agrega el método al puerto (`domain/*Port.ts`) y, si hace falta, el modelo.
2. **Adaptador:** impleméntalo en `infraestrucure/adapter/*Adapter.ts`.
3. **Aplicación:** escribe la regla de negocio en `application/*Application.ts`. Lanza `new Error("mensaje")` para errores de negocio.
4. **Validación:** crea el validador Joi en `infraestrucure/util/` con `.unknown(false)`.
5. **Controlador:** agrega el método en `controller/`.
6. **Ruta:** regístrala en `routes/` con `authenticateToken` y el permiso que corresponda.
7. **Pruebas:** agrega la prueba unitaria y el caso en la colección de Postman; si la ruta tiene permisos, agrégala también a la matriz de la suite de seguridad.

### 10.2 Tareas frecuentes

| Tarea | Cómo |
|---|---|
| Dar rol de administrador | Agregar el correo a `ADMIN_EMAILS` y reiniciar el backend; la persona queda como admin en su siguiente ingreso. También puede hacerlo otro administrador con `PATCH /api/users/:id` (`roleId: 1`) |
| Quitar el rol de administrador | Otro administrador lo cambia con `PATCH /api/users/:id` (`roleId: 2`); nadie puede cambiar su propio rol, y quitarlo de `ADMIN_EMAILS` no lo baja |
| Desactivar un usuario | `PATCH /api/users/:id/deactivate` (nunca borrar filas) |
| Cambiar el dominio permitido | `ALLOWED_EMAIL_DOMAIN` en el backend y `ALLOWED_EMAIL_DOMAIN` en `institutional-email.validator.ts` del front |
| Actualizar dependencias | `npm audit` y `npm audit fix` sin `--force`; los cambios de versión mayor se prueban aparte |

### 10.3 Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| Todo ingreso responde "Token inválido o expirado" | `FIREBASE_PROJECT_ID` del backend distinto al proyecto del front | Usar el mismo proyecto en los dos |
| "Este método de inicio de sesión aún no está habilitado" | Proveedor apagado en ese proyecto de Firebase | Activarlo en la consola (sección 6.3) |
| El botón de Microsoft dice que el navegador bloqueó la ventana | Ventanas emergentes bloqueadas | Permitirlas para el sitio |
| "Necesita aprobación del administrador" en Microsoft | La universidad exige autorizar aplicaciones | Solicitarlo a TI de la universidad |
| "Ese correo ya tiene una cuenta con contraseña" | La persona se registró antes con contraseña | Entrar con correo y contraseña |
| "Debes verificar tu correo institucional" | Cuenta de correo y contraseña sin verificar | Abrir el enlace del correo o reenviarlo desde el login |
| "Solo se permiten correos institucionales" | Correo de otro dominio | Usar la cuenta `@uniempresarial.edu.co` |
| 429 "Demasiadas peticiones" | Se superó un límite por IP | Esperar un minuto; en pruebas, subir `RATE_LIMIT_MAX` |
| El backend no arranca | Variable obligatoria faltante o base no disponible | Revisar `docker compose logs backend` |
| El chat responde 503 | `LLM_API_KEY` vacía o servicio de IA caído | Configurar la clave; el resto del portal funciona |
| Error de conexión a Docker en Windows | Docker Desktop cerrado | Abrir Docker Desktop y esperar a que el motor esté listo |

---

## 11. Documentación relacionada

| Documento | Contenido |
|---|---|
| `docs/Arquitecturas/Docs/ARQUITECTURA-GENERAL.md` | Componentes, despliegue, flujos y decisiones |
| `docs/Software-Design-y-Artefactos/` | Requerimientos, historias de usuario y backlogs |
| `DEV3.MD` | Referencia de endpoints |
| `docs/Pruebas/` y `SEGURIDAD.md` | Pruebas, evidencias y análisis |
| `README.MD` y `DOCKER_Y_CICD.md` | Instalación |
| `CAMBIOS.md` | Registro de cambios |
