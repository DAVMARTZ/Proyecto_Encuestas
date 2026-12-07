# Product backlog

Proyecto: Portal de Encuestas Uniempresarial.
Fecha: 6 de diciembre de 2026.

Lista priorizada de todo lo que el producto necesita. El detalle y los criterios de aceptación de cada historia están en [02-Historias-de-usuario.md](02-Historias-de-usuario.md).
Prioridad MoSCoW: **M** debe tenerse, **S** debería tenerse, **C** podría tenerse. Puntos: estimación propuesta para validar con el equipo.

---

## 1. Épicas

| Épica | Nombre | Historias | Puntos |
|---|---|---|---|
| E1 | Acceso al portal | HU-01 a HU-05 | 18 |
| E2 | Perfil | HU-06, HU-07 | 8 |
| E3 | Administración de usuarios | HU-08, HU-09 | 8 |
| E4 | Encuestas | HU-10 a HU-15 | 27 |
| E5 | Responder encuestas | HU-16 a HU-19 | 18 |
| E6 | Resultados y analítica | HU-20 a HU-23 | 20 |
| E7 | Asistente con IA | HU-24 a HU-26 | 13 |
| E8 | Calidad, despliegue y documentación | HU-27 a HU-30 | 32 |
| | **Total** | **30 historias** | **144** |

---

## 2. Backlog priorizado

| Orden | ID | Historia | Épica | Prioridad | Puntos | Sprint | Estado |
|---|---|---|---|---|---|---|---|
| 1 | HU-02 | Inicio de sesión con correo y contraseña | E1 | M | 5 | 1 y 2 | Terminada |
| 2 | HU-01 | Registro con correo institucional | E1 | M | 3 | 1 | Terminada |
| 3 | HU-10 | Crear una encuesta en borrador | E4 | M | 8 | 1 y 2 | Terminada |
| 4 | HU-18 | Responder una encuesta | E5 | M | 8 | 2 | Terminada |
| 5 | HU-16 | Ver encuestas disponibles | E5 | M | 3 | 1 | Terminada |
| 6 | HU-12 | Publicar y volver a borrador | E4 | M | 3 | 2 | Terminada |
| 7 | HU-11 | Editar un borrador | E4 | M | 5 | 2 | Terminada |
| 8 | HU-08 | Gestionar usuarios | E3 | M | 5 | 2 | Terminada |
| 9 | HU-13 | Inactivar y reactivar | E4 | M | 3 | 2 | Terminada |
| 10 | HU-14 | Compartir por código QR | E4 | M | 3 | 1 | Terminada |
| 11 | HU-17 | Abrir una encuesta con el QR | E5 | M | 5 | 1 | Terminada |
| 12 | HU-20 | Resultados por encuesta y por estudiante | E6 | M | 5 | 2 | Terminada |
| 13 | HU-21 | Estadísticas por pregunta | E6 | M | 5 | 2 | Terminada |
| 14 | HU-28 | Pruebas de API y de seguridad | E8 | M | 8 | 2 y 3 | Terminada |
| 15 | HU-03 | Inicio de sesión con Microsoft | E1 | M | 5 | 4 | En revisión |
| 16 | HU-04 | Rol asignado según el correo | E1 | M | 3 | 4 | En revisión |
| 17 | HU-27 | Despliegue con Docker | E8 | M | 8 | 4 | Terminada |
| 18 | HU-29 | Pruebas funcionales y de rendimiento | E8 | M | 8 | 5 | Pendiente |
| 19 | HU-30 | Documentación del proyecto | E8 | M | 8 | 3 a 5 | En curso |
| 20 | HU-15 | Listado y detalle de encuestas | E4 | S | 5 | 2 y 4 | Terminada |
| 21 | HU-19 | Mis respuestas | E5 | S | 2 | 2 | Terminada |
| 22 | HU-06 | Consultar y editar mi perfil | E2 | S | 5 | 1 y 4 | Terminada |
| 23 | HU-22 | Dashboard por estudiante | E6 | S | 5 | 3 | Terminada |
| 24 | HU-23 | Analítica por grupo y salón | E6 | S | 5 | 4 | Terminada |
| 25 | HU-24 | Chatbot de soporte | E7 | S | 5 | 3 | Terminada |
| 26 | HU-25 | Resumen de resultados con IA | E7 | S | 5 | 3 | Terminada |
| 27 | HU-26 | Límite de uso del chat | E7 | S | 3 | 3 y 4 | Terminada |
| 28 | HU-05 | Recuperar contraseña y cerrar sesión | E1 | S | 2 | 1 y 2 | Terminada |
| 29 | HU-09 | Lista de estudiantes y roles | E3 | S | 3 | 2 y 3 | Terminada |
| 30 | HU-07 | Foto de perfil | E2 | C | 3 | 2 | Terminada |

"En revisión": implementada y probada en la rama `login-microsoft-roles`, pendiente de aprobación e integración en `main`.

---

## 3. Mejoras identificadas (sin historia asignada todavía)

| ID | Mejora | Origen |
|---|---|---|
| MJ-01 | Actualizar dependencias con avisos críticos (`websocket-driver`, `cross-spawn`) | Análisis de pruebas, hallazgos abiertos |
| MJ-02 | Evaluar TypeORM 1.x por los avisos de `glob` y `minimatch` | Análisis de pruebas |
| MJ-03 | El dashboard por estudiante debería responder 500 y no 400 ante datos internos incompletos | Análisis de pruebas |
| MJ-04 | Corregir las 7 pruebas unitarias del front que fallan ("should create") por falta de proveedores | Ejecución del 6 de diciembre |
| MJ-05 | Enlazar cuentas cuando una persona con contraseña entra luego con Microsoft | Revisión del login con Microsoft |
| MJ-06 | Rol automático leyendo el cargo del perfil de Microsoft (si la universidad lo diligencia) | Propuesta del 6 de diciembre |
| MJ-07 | Recompilar las imágenes de Docker Hub con el proyecto de Firebase que tiene Microsoft activado | Revisión del 6 de diciembre |
