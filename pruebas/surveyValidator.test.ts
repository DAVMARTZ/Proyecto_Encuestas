import test from "node:test";
import assert from "node:assert/strict";
import { loadSurveyData } from "../src/infraestrucure/util/surveyValidator";
import { loadUpdateSurveyData } from "../src/infraestrucure/util/survey-update-validation";

test("normaliza espacios multiples en titulo, descripcion, preguntas y opciones", () => {
  const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const data = loadSurveyData({
    title: "   Evaluacion    Docente   2026  ",
    description: "  Linea 1   con espacios  \r\n\r\n\r\n  Linea 2  ",
    closeDate: futureDate,
    userId: 1,
    questions: [
      {
        questionText: "  ¿Como   calificas   el curso? ",
        questionType: "Seleccion Multiple",
        options: [
          { optionText: "  Muy   bueno  ", displayOrder: 1 },
          { optionText: "  Regular  ", displayOrder: 2 },
        ],
      },
    ],
  });

  assert.equal(data.title, "Evaluacion Docente 2026");
  assert.equal(data.description, "Linea 1 con espacios\n\nLinea 2");
  assert.equal(data.questions?.[0].questionText, "¿Como calificas el curso?");
  assert.equal(data.questions?.[0].options?.[0].optionText, "Muy bueno");
});

test("rechaza fecha de cierre menor a hoy en creacion y actualizacion", () => {
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  assert.throws(
    () =>
      loadSurveyData({
        title: "Encuesta valida",
        closeDate: pastDate,
        userId: 1,
      }),
    /anterior a hoy/i
  );

  assert.throws(
    () =>
      loadUpdateSurveyData({
        title: "Encuesta actualizada",
        closeDate: pastDate,
      }),
    /anterior a hoy/i
  );
});

test("rechaza titulos de solo espacios, menos de 2 opciones y opciones duplicadas", () => {
  assert.throws(
    () => loadSurveyData({ title: "       ", userId: 1 }),
    /vacío|al menos 5/i
  );

  assert.throws(
    () =>
      loadSurveyData({
        title: "Encuesta de prueba",
        userId: 1,
        questions: [
          {
            questionText: "¿Pregunta de opcion multiple?",
            questionType: "Seleccion Multiple",
            options: [{ optionText: "Unica opcion" }],
          },
        ],
      }),
    /al menos 2 opciones/i
  );

  assert.throws(
    () =>
      loadSurveyData({
        title: "Encuesta de prueba",
        userId: 1,
        questions: [
          {
            questionText: "¿Pregunta con duplicadas?",
            questionType: "Seleccion Multiple",
            options: [
              { optionText: "Excelente" },
              { optionText: "  excelente  " },
            ],
          },
        ],
      }),
    /duplicadas/i
  );
});
