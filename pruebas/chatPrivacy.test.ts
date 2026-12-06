import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeFreeText, sanitizeOpenAnswers } from "../src/application/chat/chatPrivacy";

test("enmascara correos y teléfonos en texto libre", () => {
  const sanitized = sanitizeFreeText("Escribe a persona@example.com o llama al +57 300 123 4567.");

  assert.equal(sanitized, "Escribe a [CORREO] o llama al [TELÉFONO].");
});

test("limita las respuestas abiertas a 30 por pregunta", () => {
  const answers = Array.from({ length: 31 }, (_, index) => `Respuesta ${index + 1}`);

  const sanitized = sanitizeOpenAnswers(answers);

  assert.equal(sanitized.length, 30);
  assert.equal(sanitized[29], "Respuesta 30");
});

test("limita cada respuesta abierta a 300 caracteres Unicode", () => {
  const sanitized = sanitizeOpenAnswers(["😀".repeat(301)]);

  assert.equal(Array.from(sanitized[0]).length, 300);
  assert.equal(sanitized[0].endsWith("..."), true);
});
