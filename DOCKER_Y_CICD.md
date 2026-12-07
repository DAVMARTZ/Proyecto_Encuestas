# Guía de Docker, CI/CD y Merge hacia `main` — Backend (`Proyecto_Encuestas`)

Esta guía explica cómo cualquier integrante del equipo puede levantar el backend con Docker en local, usar las imágenes publicadas en Docker Hub y hacer el merge seguro hacia `main`.

---

## 1. Levantar Backend + PostgreSQL en local con Docker

### Requisitos previos
- Tener instalado [Docker Desktop](https://www.docker.com/products/docker-desktop/) en ejecución.

### Pasos
1. Clona el repositorio y entra a la carpeta:
   ```bash
   git clone https://github.com/DAVMARTZ/Proyecto_Encuestas.git
   cd Proyecto_Encuestas
   ```
2. Crea tu archivo `.env` a partir de la plantilla (`.env` **nunca** se sube a Git):
   ```bash
   cp .env.example .env
   ```
   Edita `.env` y completa como mínimo:
   - `DB_PASSWORD` (clave local de PostgreSQL)
   - `FIREBASE_PROJECT_ID` (ID del proyecto Firebase del equipo). **Debe ser el mismo proyecto con el que inicia sesión el front** (su `FIREBASE_PROJECT_ID` al compilar la imagen); si es otro, todos los ingresos responden "Token inválido o expirado"
   - `ADMIN_EMAILS` (correos `@uniempresarial.edu.co` que entran como administradores, separados por coma; los demás entran como estudiantes)
   - `LLM_API_KEY` (opcional; si queda vacío el asistente IA devuelve `503` controlado)
3. Construye y levanta los contenedores:
   ```bash
   docker compose up -d --build
   ```
   *(En Windows si el repo está dentro de OneDrive, antepone `$env:DOCKER_BUILDKIT="0"; $env:COMPOSE_DOCKER_CLI_BUILD="0"`).*
4. Verifica que la API y la base de datos estén operativas:
   ```bash
   curl http://127.0.0.1:3000/api/health
   # Respuesta esperada: {"status":"UP","database":"connected"}
   ```
5. Comandos útiles del día a día:
   ```bash
   docker compose logs -f backend   # Ver logs en tiempo real
   docker compose down              # Detener contenedores (conserva los datos de PostgreSQL)
   docker compose down -v           # Detener y borrar volumen de BD (reinicio limpio)
   ```

> **Si ya tenías una BD creada anteriormente**, aplica las migraciones idempotentes:
> ```bash
> docker exec -i encuestas_db_local psql -U postgres -d proyecto_encuestas < ajuste_indices_y_seguridad.sql
> docker exec -i encuestas_db_local psql -U postgres -d proyecto_encuestas < ajuste_perfil_extendido.sql
> ```

---

## 2. Levantar el stack completo desde Docker Hub (sin compilar)

Si ya se publicaron las imágenes en Docker Hub, cualquier equipo o servidor puede levantar **PostgreSQL + Backend + Frontend** en segundos:

1. En tu `.env` define:
   ```env
   DOCKERHUB_USERNAME=sebastianlo
   IMAGE_TAG=latest
   ```
   *(Para probar la versión de integración usa `IMAGE_TAG=integracion-y-dockerizacion` o una versión exacta como `1.0.0`).*
2. Descarga y levanta:
   ```bash
   docker compose -f docker-compose.prod.yml pull
   docker compose -f docker-compose.prod.yml up -d
   ```
3. Abre la app en `http://localhost:8083`.

---

## 3. Pipeline CI/CD automático (`.github/workflows/ci-docker.yml`)

Cada `push` o `pull_request` ejecuta 3 etapas obligatorias:
1. **Guardián de `.env` y secretos:** falla si alguien intenta subir `.env`, llaves privadas o credenciales quemadas.
2. **Compilación, auditoría y pruebas:** `npm ci`, `npm audit --omit=dev --audit-level=high`, `npm run build` y `pruebas/*.test.ts`.
3. **Docker Build & Push a Docker Hub:**
   - **Pull Request:** solo valida el `Dockerfile` (no publica).
   - **Push a `integracion-y-dockerizacion` / `develop`:** publica `:integracion-y-dockerizacion` y `:sha-<commit>`.
   - **Push / Merge a `main`:** publica `:main`, `:sha-<commit>` y `:latest`.
   - **Tag semántico (`v1.0.0`):** publica `:1.0.0` y `:1.0`.

---

## 4. Cómo hacer el Merge hacia `main` (Flujo recomendado)

### Opción A — Pull Request en GitHub (Recomendado)
1. Asegúrate de tener tus cambios en tu rama (`integracion-y-dockerizacion`) y actualizados con `main`:
   ```bash
   git fetch origin
   git merge origin/main
   git push origin integracion-y-dockerizacion
   ```
2. En GitHub abre **Pull requests → New pull request**:
   - **base:** `main` ← **compare:** `integracion-y-dockerizacion`
   - O desde consola con GitHub CLI:
     ```bash
     gh pr create --base main --head integracion-y-dockerizacion --title "Integración seguridad, analítica por grupo/salón y CI/CD Docker" --fill
     ```
3. Espera a que los 3 checks del workflow queden en **verde (✓)**.
4. Haz clic en **Merge pull request → Confirm merge**.
5. Al integrarse en `main`, GitHub Actions publicará automáticamente la imagen `:main` y `:latest` en Docker Hub.

### Opción B — Merge directo por consola (solo si no hay protección de rama)
```bash
git checkout main
git pull origin main
git merge --no-ff integracion-y-dockerizacion
git push origin main
```
