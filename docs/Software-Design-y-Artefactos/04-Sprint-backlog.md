# Sprint backlog

Proyecto: Portal de Encuestas Uniempresarial.
Fecha: 6 de diciembre de 2026.

Los sprints 1 a 4 se reconstruyeron a partir del historial de commits de los dos repositorios (fechas, autores y mensajes). El sprint 5 es la planeación de lo que falta. Los responsables corresponden al autor de los commits; el equipo puede ajustarlos.

**Equipo**

| Integrante | Usuario en GitHub | Enfoque principal |
|---|---|---|
| DAVMARTZ | DAVMARTZ | Backend: estructura inicial, autenticación y documentación |
| Natalia Farfan | Nartish-14 | Backend y front: integración con Firebase, seguridad, pruebas y documentación |
| Valery Ospina | vvospina | Front: autenticación, perfil, encuestas, QR y Android |
| Zullie Diaz | Zullie Diaz | Backend y front: entidades, integración, dashboard por persona y asistente IA |
| Sebastián López | SebastianLopez21 | Base de datos, Docker, CI/CD y analítica |

Estados de tarea: **Hecha**, **En revisión**, **Pendiente**.

---

## Sprint 1. Base del sistema (14 al 29 de septiembre de 2026)

**Objetivo:** tener el registro, el inicio de sesión, la creación de encuestas y el QR funcionando de punta a punta.
**Historias:** HU-01, HU-02, HU-05, HU-06, HU-10, HU-14, HU-16, HU-17. **Puntos terminados en el sprint:** 14 (HU-01, HU-14, HU-16, HU-17; las demás se cerraron en sprints siguientes).

| Tarea | Historia | Descripción | Responsable | Estado |
|---|---|---|---|---|
| T1.1 | — | Crear los repositorios y la estructura hexagonal del backend | DAVMARTZ | Hecha |
| T1.2 | HU-10 | Módulo de encuestas en el backend | Natalia Farfan | Hecha |
| T1.3 | HU-10 | Entidades, adaptadores y rutas | Zullie Diaz | Hecha |
| T1.4 | HU-10 | Ajustes del modelo de base de datos | Sebastián López | Hecha |
| T1.5 | HU-02 | Primer mecanismo de autenticación y pruebas iniciales | DAVMARTZ | Hecha |
| T1.6 | HU-01 | Registro con Firebase en el front | Valery Ospina | Hecha |
| T1.7 | HU-05 | Restablecer contraseña con Firebase | Valery Ospina | Hecha |
| T1.8 | HU-06 | Pantalla de perfil | Valery Ospina | Hecha |
| T1.9 | HU-16 | Consultar encuestas y pestaña de respuestas | Valery Ospina | Hecha |
| T1.10 | HU-14 | Generar el QR como servicio del front | Valery Ospina | Hecha |
| T1.11 | HU-17 | App Android con Capacitor | Valery Ospina | Hecha |
| T1.12 | HU-17 | Botón y pestaña para leer el QR | Natalia Farfan | Hecha |
| T1.13 | — | Primera integración del front con el backend | Zullie Diaz | Hecha |

---

## Sprint 2. Integración, seguridad y reglas de negocio (7 al 8 de noviembre de 2026)

**Objetivo:** conectar todas las pantallas al backend con Firebase y aplicar las reglas de negocio y la seguridad.
**Historias:** HU-02, HU-07, HU-08, HU-09, HU-11, HU-12, HU-13, HU-15, HU-18, HU-19, HU-20, HU-21, HU-28. **Puntos terminados en el sprint:** 54.

| Tarea | Historia | Descripción | Responsable | Estado |
|---|---|---|---|---|
| T2.1 | — | Funcionalidades, detalles y diseños nuevos en backend y front | DAVMARTZ | Hecha |
| T2.2 | HU-02 | Validar tokens de Firebase en el backend y crear el usuario en su primer ingreso | Natalia Farfan | Hecha |
| T2.3 | HU-08 | Roles ADMIN y STUDENT, permisos por ruta y baja lógica de usuarios | Natalia Farfan | Hecha |
| T2.4 | HU-11, HU-12 | Estado Borrador real, publicar y volver a borrador | Natalia Farfan | Hecha |
| T2.5 | HU-13 | Baja lógica de encuestas, preguntas y opciones | Natalia Farfan | Hecha |
| T2.6 | HU-18 | Una respuesta por estudiante y validación de respuestas | Natalia Farfan | Hecha |
| T2.7 | — | Esquema SQL sin borrados y scripts de ajuste | Natalia Farfan | Hecha |
| T2.8 | HU-28 | Suite de pruebas de seguridad (196 de 196) | Natalia Farfan | Hecha |
| T2.9 | HU-28 | Informe de seguridad y colección de Postman | Natalia Farfan | Hecha |
| T2.10 | HU-15, HU-19, HU-20, HU-21 | Conectar el front al backend y completar las pantallas | Natalia Farfan | Hecha |
| T2.11 | — | Actualizar Angular y dependencias por vulnerabilidades | Natalia Farfan | Hecha |

---

## Sprint 3. Seguimiento, pruebas y asistente IA (23 de noviembre al 2 de diciembre de 2026)

**Objetivo:** seguimiento por estudiante, pruebas completas del API y asistente con inteligencia artificial.
**Historias:** HU-09, HU-18, HU-22, HU-24, HU-25, HU-26, HU-28, HU-30. **Puntos terminados en el sprint:** 26.

| Tarea | Historia | Descripción | Responsable | Estado |
|---|---|---|---|---|
| T3.1 | HU-18 | Calificación con estrellas en las preguntas de escala | Valery Ospina | Hecha |
| T3.2 | HU-22 | Dashboard por persona en backend y front | Zullie Diaz | Hecha |
| T3.3 | HU-09 | Lista de estudiantes activos | Zullie Diaz | Hecha |
| T3.4 | HU-28 | Suite de seguridad con las rutas nuevas (217 de 217) | Natalia Farfan | Hecha |
| T3.5 | HU-28 | Colección de Postman con éxito y error (109 peticiones) y Newman | Natalia Farfan | Hecha |
| T3.6 | HU-30 | Carpeta `docs` con documento, evidencias y análisis de pruebas | Natalia Farfan | Hecha |
| T3.7 | HU-24, HU-25, HU-26 | Asistente IA en el backend (chat de ayuda, resumen y cuotas) | Zullie Diaz | Hecha |
| T3.8 | HU-24, HU-25 | Chat y resumen IA en el front | Zullie Diaz | Hecha |

---

## Sprint 4. Despliegue y acceso institucional (5 al 6 de diciembre de 2026)

**Objetivo:** dejar el sistema dockerizado con CI/CD y el acceso restringido a la cuenta institucional.
**Historias:** HU-03, HU-04, HU-06, HU-15, HU-23, HU-26, HU-27. **Puntos terminados en el sprint:** 26, más 8 en revisión (HU-03 y HU-04).

| Tarea | Historia | Descripción | Responsable | Estado |
|---|---|---|---|---|
| T4.1 | HU-27 | Dockerfile de backend y front, docker-compose local y de producción | Sebastián López | Hecha |
| T4.2 | HU-27 | Pipeline de CI/CD con publicación en Docker Hub | Sebastián López | Hecha |
| T4.3 | HU-06 | Perfil extendido con grupo y salón | Sebastián López | Hecha |
| T4.4 | HU-23 | Analítica segmentada por grupo y salón | Sebastián López | Hecha |
| T4.5 | HU-15 | Loader, vista dividida y opciones A-D en el front | Sebastián López | Hecha |
| T4.6 | — | Endurecimiento de seguridad (dominio institucional, correo verificado, límites) | Sebastián López | Hecha |
| T4.7 | HU-30 | Ajustes en los archivos de documentación | DAVMARTZ | Hecha |
| T4.8 | HU-03 | Diagnóstico del ingreso con Microsoft | Natalia Farfan | Hecha |
| T4.9 | HU-03 | Botón de Microsoft, regla de correo verificado y CSP del nginx | Natalia Farfan | En revisión |
| T4.10 | HU-04 | Rol por `ADMIN_EMAILS` con pruebas unitarias | Natalia Farfan | En revisión |
| T4.11 | HU-28 | Suite de seguridad con dominio, Microsoft y roles (230 de 230) | Natalia Farfan | En revisión |
| T4.12 | HU-30 | Artefactos de diseño: requerimientos, historias y backlogs | Natalia Farfan | En revisión |
| T4.13 | HU-30 | Documento de arquitectura general con diagramas | Natalia Farfan | En revisión |
| T4.14 | HU-30 | Manual técnico | Natalia Farfan | En revisión |

---

## Sprint 5. Pruebas finales y entrega (planeado, desde el 7 de diciembre de 2026)

**Objetivo:** completar las pruebas que pide la asignatura, la documentación y la presentación final.
**Historias:** HU-29, HU-30. **Puntos planeados:** 16, más las mejoras MJ-01 a MJ-07 que el equipo priorice.

| Tarea | Historia | Descripción | Responsable | Estado |
|---|---|---|---|---|
| T5.1 | HU-03 | Probar el ingreso con Microsoft con cuentas reales y obtener el permiso de la universidad si lo pide | Por asignar | Pendiente |
| T5.2 | HU-29 | Pruebas funcionales con Cypress: login, crear, publicar, responder, resultados | Por asignar | Pendiente |
| T5.3 | HU-29 | Plan y ejecución de pruebas de rendimiento con JMeter | Por asignar | Pendiente |
| T5.4 | HU-29 | Ejecutar Postman, seguridad y Cypress en el pipeline de CI | Por asignar | Pendiente |
| T5.5 | HU-29 | Evidencias y análisis consolidado de todas las pruebas | Por asignar | Pendiente |
| T5.6 | HU-30 | Arquitectura del front, del backend y de la base de datos (la general está en T4.13) | Por asignar | Pendiente |
| T5.7 | HU-30 | Modelo de la base de datos (diagrama entidad-relación) | Por asignar | Pendiente |
| T5.8 | HU-30 | Documentación del API | Por asignar | Pendiente |
| T5.9 | HU-30 | Manual de instalación y de usuario (el técnico está en T4.14) | Por asignar | Pendiente |
| T5.10 | HU-30 | Presentación final | Por asignar | Pendiente |
| T5.11 | — | Corregir las 7 pruebas unitarias del front que fallan (MJ-04) | Por asignar | Pendiente |
| T5.12 | — | Actualizar dependencias con avisos críticos (MJ-01) | Por asignar | Pendiente |

---

## Resumen de velocidad

| Sprint | Puntos terminados | Acumulado | Pendiente del total (144) |
|---|---|---|---|
| 1 | 14 | 14 | 130 |
| 2 | 54 | 68 | 76 |
| 3 | 26 | 94 | 50 |
| 4 | 26 (más 8 en revisión) | 120 | 24 |
| 5 | 16 planeados | — | — |

Las historias que abarcan varios sprints cuentan sus puntos en el sprint donde se terminaron.
