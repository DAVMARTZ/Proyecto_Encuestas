/**
 * Ejecuta la colección de Postman con Newman y guarda la evidencia en docs/Pruebas/Evidencias.
 *
 * Las credenciales se leen de variables de entorno y nunca se escriben en los reportes.
 * Cómo ejecutarla: ver docs/Pruebas/Documentos/PRUEBAS.md.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const newman = require("newman");

const RAIZ = path.join(__dirname, "..");
const COLECCION = path.join(RAIZ, "Proyecto_Encuestas.postman_collection.json");
const EVIDENCIAS = path.join(RAIZ, "docs", "Pruebas", "Evidencias");

const variables = {
  baseUrl: process.env.API_URL || "http://localhost:3000/api",
  firebaseAuthUrl: process.env.FIREBASE_AUTH_URL || "https://identitytoolkit.googleapis.com",
  firebaseApiKey: process.env.FIREBASE_API_KEY,
  adminEmail: process.env.ADMIN_EMAIL,
  adminPassword: process.env.ADMIN_PASSWORD,
  studentEmail: process.env.STUDENT_EMAIL,
  studentPassword: process.env.STUDENT_PASSWORD,
};

const faltan = Object.entries(variables).filter(([, valor]) => !valor).map(([nombre]) => nombre);
if (faltan.length) {
  console.error("Faltan variables de entorno para: " + faltan.join(", "));
  console.error("Necesarias: FIREBASE_API_KEY, ADMIN_EMAIL, ADMIN_PASSWORD, STUDENT_EMAIL, STUDENT_PASSWORD (opcionales: API_URL, FIREBASE_AUTH_URL)");
  process.exit(2);
}

fs.mkdirSync(EVIDENCIAS, { recursive: true });

newman.run(
  {
    collection: COLECCION,
    envVar: Object.entries(variables).map(([key, value]) => ({ key, value })),
    reporters: ["cli", "junit"],
    reporter: { junit: { export: path.join(EVIDENCIAS, "postman-resultados.xml") } },
  },
  (error, resumen) => {
    if (error) {
      console.error("ERROR EN LA EJECUCION", error.message);
      process.exit(2);
    }

    const { stats, timings } = resumen.run;
    const fallos = resumen.run.failures;
    const lineas = [
      "# Resultado de la colección de Postman",
      "",
      `Fecha: ${new Date().toLocaleString("es-CO")}`,
      `API: ${variables.baseUrl}`,
      `Duración: ${((timings.completed - timings.started) / 1000).toFixed(1)} s`,
      "",
      "| Medición | Total | Fallidas |",
      "|---|---|---|",
      `| Peticiones | ${stats.requests.total} | ${stats.requests.failed} |`,
      `| Pruebas (assertions) | ${stats.assertions.total} | ${stats.assertions.failed} |`,
      "",
      "## Detalle por carpeta",
      "",
      "| Carpeta | Peticiones | Pruebas | Fallidas |",
      "|---|---|---|---|",
    ];

    const porCarpeta = new Map();
    for (const ejecucion of resumen.run.executions) {
      const carpeta = ejecucion.item.parent()?.name ?? "Sin carpeta";
      const fila = porCarpeta.get(carpeta) ?? { peticiones: 0, pruebas: 0, fallidas: 0 };
      fila.peticiones++;
      for (const prueba of ejecucion.assertions ?? []) {
        fila.pruebas++;
        if (prueba.error) fila.fallidas++;
      }
      porCarpeta.set(carpeta, fila);
    }
    for (const [carpeta, fila] of porCarpeta) {
      lineas.push(`| ${carpeta} | ${fila.peticiones} | ${fila.pruebas} | ${fila.fallidas} |`);
    }

    lineas.push("", "## Fallos", "");
    if (fallos.length === 0) {
      lineas.push("Ninguno.");
    } else {
      for (const fallo of fallos) {
        lineas.push(`- **${fallo.source?.name ?? "?"}**: ${fallo.error?.test ?? ""} — ${fallo.error?.message ?? ""}`);
      }
    }

    fs.writeFileSync(path.join(EVIDENCIAS, "postman-resumen.md"), lineas.join("\n") + "\n");
    console.log(`\nEvidencia guardada en ${path.relative(RAIZ, EVIDENCIAS)}`);
    process.exit(fallos.length ? 1 : 0);
  }
);
