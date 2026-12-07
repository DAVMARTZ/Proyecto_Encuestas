# Estado de los entregables y artefactos faltantes

Proyecto: Portal de Encuestas Uniempresarial.
Fecha: 6 de diciembre de 2026.

---

## 1. Entregables que pide la asignatura

Estado: **Listo**, **Parcial** (existe algo, falta completarlo) o **Pendiente**.

| # | Entregable | Estado | Dónde está o dónde va | Qué falta |
|---|---|---|---|---|
| 1 | Dockerizar | Listo | `Dockerfile`, `docker-compose.yml`, `docker-compose.prod.yml`, `DOCKER_Y_CICD.md` (backend y front) | Recompilar las imágenes de Docker Hub con el proyecto de Firebase correcto (MJ-07) |
| 2 | Pruebas de API con Postman | Listo | `Proyecto_Encuestas.postman_collection.json`, `docs/Pruebas/Documentos/PRUEBAS.md`, `npm run test:api` | Volver a ejecutar con cuentas institucionales verificadas tras los cambios de acceso |
| 3 | Pruebas funcionales (Cypress o Selenium) | Pendiente | `docs/Pruebas/` | Todo (HU-29, T5.2) |
| 4 | Pruebas de rendimiento con JMeter | Pendiente | `docs/Pruebas/` | Todo (HU-29, T5.3) |
| 5 | Automatización de pruebas | Parcial | `.github/workflows/ci-docker.yml` ejecuta las pruebas unitarias | Agregar Newman, la suite de seguridad y Cypress al pipeline (T5.4) |
| 6 | Análisis consolidado de todas las pruebas | Parcial | `docs/Pruebas/Analisis/ANALISIS.md` | Incluir Cypress, JMeter y la sección nueva de seguridad (T5.5) |
| 7 | Servicio externo (Firebase y QR) | Listo | Firebase Authentication, QR en el front | — |
| 8 | Chatbot de soporte | Listo | `POST /chat/help`, `docs/chatbot/` | Configurar `LLM_API_KEY` en el ambiente de entrega |
| 9 | Documentos del proyecto | Parcial | `docs/Software-Design-y-Artefactos/` (esta carpeta) | Los artefactos de la sección 2 |
| 10 | Arquitectura del front | Pendiente | `docs/Arquitecturas/Docs/` y `Diagramas/` | Documento propio (T5.6); ya existe el diagrama `04-front-modulos` como base |
| 11 | Arquitectura del back | Pendiente | `docs/Arquitecturas/Docs/` y `Diagramas/` | Documento propio (T5.6); ya existe el diagrama `03-backend-hexagonal` como base |
| 12 | Arquitectura de la base de datos | Pendiente | `docs/Arquitecturas/Docs/` | Todo (T5.6) |
| 13 | Arquitectura general | Listo | `docs/Arquitecturas/Docs/ARQUITECTURA-GENERAL.md` y 7 diagramas en `docs/Arquitecturas/Diagramas/` (SVG y PNG: contexto, componentes y despliegue, backend hexagonal, módulos del front, secuencias de inicio de sesión y QR, CI/CD) | — |
| 14 | Modelo de la base de datos | Parcial | `init_database.sql` | Diagrama entidad-relación y diccionario de datos en `docs/Arquitecturas/Modelos/` (T5.7) |
| 15 | Documentación del API | Parcial | `DEV3.MD`, `POSTMAN_GUIA_PRUEBAS.md`, colección de Postman | Documento ordenado por recurso en `docs/ApiDocs/` (T5.8) |
| 16 | Manual técnico | Listo | `docs/Manuales/MANUAL-TECNICO.md` | — |
| 17 | Manual de instalación | Parcial | `README.MD`, `DOCKER_Y_CICD.md` | Unificarlo en `docs/Manuales/` (T5.9) |
| 18 | Manual de usuario | Parcial | `docs/chatbot/guia-admin.md`, `guia-estudiante.md` | Versión con capturas de pantalla en `docs/Manuales/` (T5.9) |
| 19 | Evidencia y análisis de pruebas | Parcial | `docs/Pruebas/Evidencias/` | Evidencias de Cypress y JMeter (T5.5) |
| 20 | Presentación final | Pendiente | `docs/` | Todo (T5.10) |

---

## 2. Artefactos de diseño: qué hay y qué falta

| Artefacto | Estado | Archivo |
|---|---|---|
| Requerimientos funcionales y no funcionales | Listo | [01-Requerimientos.md](01-Requerimientos.md) |
| Reglas de negocio | Listo | [01-Requerimientos.md](01-Requerimientos.md), sección 4 |
| Matriz de trazabilidad (requerimiento, historia, prueba) | Listo, resumida | [01-Requerimientos.md](01-Requerimientos.md), sección 5 |
| Historias de usuario con criterios de aceptación y tareas | Listo | [02-Historias-de-usuario.md](02-Historias-de-usuario.md) |
| Product backlog con épicas y prioridades | Listo | [03-Product-backlog.md](03-Product-backlog.md) |
| Sprint backlog por sprint con tareas y responsables | Listo | [04-Sprint-backlog.md](04-Sprint-backlog.md) |

**Artefactos que se recomienda agregar** (ordenados por utilidad para la entrega):

| # | Artefacto | Para qué sirve | Esfuerzo |
|---|---|---|---|
| 1 | Documento de visión y alcance | Problema, objetivos, alcance, fuera de alcance y supuestos en una página | Bajo |
| 2 | Diagrama y especificación de casos de uso | Ya está el diagrama (`docs/Arquitecturas/Diagramas/08-casos-de-uso`); falta, si lo piden, la especificación textual de cada caso | Bajo |
| 3 | Mockups o capturas de las pantallas | Respaldo visual de las historias; sirve también para el manual de usuario | Bajo (capturas del sistema actual) |
| 4 | Definición de Listo (DoR) y de Terminado (DoD) | Criterios del equipo para empezar y cerrar una historia | Bajo |
| 5 | Matriz de riesgos | Riesgos técnicos y de proyecto con su mitigación (por ejemplo, el permiso de la universidad para Microsoft) | Bajo |
| 6 | Diagramas de secuencia de los flujos clave | Ya están el ingreso con Microsoft y responder por QR (`Diagramas/05` y `06`); falta el del resumen con IA | Bajo |
| 7 | Gráfica de burndown por sprint | Avance del equipo; se arma con los puntos de [04-Sprint-backlog.md](04-Sprint-backlog.md) | Bajo |
| 8 | Actas de sprint review y retrospectiva | Qué se entregó y qué se mejoró en cada sprint | Bajo a medio, según la memoria del equipo |
| 9 | Plan de pruebas | Estrategia, tipos de prueba, ambientes y criterios de salida; une Postman, seguridad, Cypress y JMeter | Medio |
| 10 | Glosario | Términos del proyecto: borrador, baja lógica, rol, token, tenant | Bajo |

---

## 3. Orden sugerido para completar lo que falta

1. Arquitecturas y modelo de datos (puntos 10 a 14): se derivan del código y alimentan los manuales.
2. Documentación del API (punto 15): se arma a partir de `DEV3.MD` y la colección de Postman.
3. Pruebas con Cypress y JMeter, y su automatización (puntos 3 a 5).
4. Análisis consolidado y evidencias (puntos 6 y 19).
5. Manuales técnico, de instalación y de usuario (puntos 16 a 18).
6. Artefactos recomendados 1 a 5 de la sección 2.
7. Presentación final (punto 20).
