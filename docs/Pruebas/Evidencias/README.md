# Evidencias de pruebas

Archivos generados por las ejecuciones. Se reemplazan en cada corrida.

| Archivo | Origen |
|---|---|
| `postman-resumen.md` | `npm run test:api`: totales y resultado por carpeta |
| `postman-ejecucion.txt` | `npm run test:api`: salida de consola, caso por caso |
| `postman-resultados.xml` | `npm run test:api`: reporte JUnit, legible por herramientas de CI/CD |
| `seguridad-resultado.txt` | `npm run test:security`: salida completa de la suite |

Los reportes no guardan contraseñas ni tokens. Las capturas de pantalla de Postman o del navegador también van en esta carpeta.
