# Diagramas

Diagramas de arquitectura del front, del backend y general de la solución. Cada uno está en dos formatos:

- `.svg`: se ve nítido a cualquier tamaño y se puede editar con un editor de texto o con draw.io / Inkscape.
- `.png`: imagen lista para pegar en Word o en diapositivas (doble resolución).

La explicación de cada diagrama está en [ARQUITECTURA-GENERAL.md](../Docs/ARQUITECTURA-GENERAL.md).

| # | Diagrama | Qué muestra | Sección en la arquitectura |
|---|---|---|---|
| 1 | [Contexto](01-contexto.svg) | Estudiante y administrador frente al sistema y los servicios externos (Firebase con Microsoft, Gemini, Firestore) | 2 |
| 2 | [Componentes y despliegue](02-componentes-despliegue.svg) | Navegador o app Android, los tres contenedores de Docker Compose y sus puertos, y los servicios externos | 3 |
| 3 | [Backend hexagonal](03-backend-hexagonal.svg) | Dominio, aplicación e infraestructura; adaptadores de entrada y de salida | 4 |
| 4 | [Módulos del front](04-front-modulos.svg) | Rutas, guardas, funcionalidades de auth, admin y user, y los módulos core y shared | 5 |
| 5 | [Secuencia de inicio de sesión](05-secuencia-inicio-sesion.svg) | Ingreso con Microsoft, validación del token y asignación del rol con `ADMIN_EMAILS` | 6.1 |
| 6 | [Secuencia de respuesta por QR](06-secuencia-responder-qr.svg) | Generación del QR, escaneo, validaciones del envío y códigos de respuesta | 6.2 |
| 7 | [CI/CD](07-ci-cd.svg) | Disparadores, los tres trabajos de GitHub Actions, publicación en Docker Hub y despliegue | 9 |
| 8 | [Casos de uso](08-casos-de-uso.svg) | Estudiante, administrador y usuario general con sus 20 casos de uso, cada uno ligado a su historia de usuario | Artefacto de Software Design (ver [historias de usuario](../../Software-Design-y-Artefactos/02-Historias-de-usuario.md)) |

El modelo de la base de datos está en [`../Modelos/`](../Modelos/).

## Vista previa

![Contexto](01-contexto.png)

![Componentes y despliegue](02-componentes-despliegue.png)

![Backend hexagonal](03-backend-hexagonal.png)

![Módulos del front](04-front-modulos.png)

![Secuencia de inicio de sesión](05-secuencia-inicio-sesion.png)

![Secuencia de respuesta por QR](06-secuencia-responder-qr.png)

![CI/CD](07-ci-cd.png)

![Casos de uso](08-casos-de-uso.png)
