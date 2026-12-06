import joi from "joi";
import { LlmMessage } from "../../domain/LlmPort";
import { SummaryRequest } from "../../application/chat/SummaryApplication";

const MAX_MESSAGES = 5;
const MAX_MESSAGE_CHARACTERS = 400;
const MAX_FOCUS_CHARACTERS = 300;

const helpChatSchema = joi.object({
  messages: joi
    .array()
    .items(
      joi
        .object({
          role: joi.string().required(),
          content: joi.string().max(MAX_MESSAGE_CHARACTERS).required().messages({
            "string.max": "Cada mensaje no puede superar los 400 caracteres.",
            "any.required": "El contenido de cada mensaje es obligatorio.",
          }),
        })
        .unknown(false),
    )
    .min(1)
    .max(MAX_MESSAGES)
    .required()
    .messages({
      "array.max": "La conversación no puede superar los cinco mensajes.",
      "array.min": "Debe enviar al menos un mensaje.",
      "any.required": "Debe enviar los mensajes de la conversación.",
    }),
});

const dateOnlySchema = joi
  .string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom((value: string, helpers) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      return helpers.error("any.invalid");
    }
    return value;
  })
  .messages({
    "string.pattern.base": "La fecha debe tener el formato YYYY-MM-DD.",
    "any.invalid": "La fecha indicada no es válida.",
  });

const summarySchema = joi.object({
  from: dateOnlySchema.required().messages({
    "any.required": "La fecha inicial es obligatoria.",
  }),
  to: dateOnlySchema.optional(),
  focus: joi.string().max(MAX_FOCUS_CHARACTERS).optional().messages({
    "string.max": "El enfoque no puede superar los 300 caracteres.",
  }),
});

function validationMessage(error: joi.ValidationError): string {
  return error.details.map((detail) => detail.message).join(", ");
}

export function loadHelpChatData(data: unknown): { messages: LlmMessage[] } {
  const { error, value } = helpChatSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    throw new Error(validationMessage(error));
  }

  const messages = (value.messages as { role: string; content: string }[]).filter(
    (message): message is LlmMessage => message.role === "user" || message.role === "assistant",
  );
  if (messages.length === 0) {
    throw new Error("Debe incluir al menos un mensaje de la persona usuaria o del asistente.");
  }
  if (messages[messages.length - 1].role !== "user") {
    throw new Error("El último mensaje válido debe ser de la persona usuaria.");
  }

  return { messages };
}

export function loadSummaryData(data: unknown): SummaryRequest {
  const { error, value } = summarySchema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    throw new Error(validationMessage(error));
  }

  const parsed = value as SummaryRequest;
  const fromMs = new Date(`${parsed.from}T00:00:00.000Z`).getTime();
  const toMs = new Date(`${parsed.to ?? parsed.from}T00:00:00.000Z`).getTime();
  const dayCount = Math.floor((toMs - fromMs) / (24 * 60 * 60 * 1000)) + 1;
  if (dayCount < 1) {
    throw new Error("La fecha final no puede ser anterior a la fecha inicial.");
  }
  if (dayCount > 31) {
    throw new Error("El período del resumen no puede superar 31 días.");
  }

  return parsed;
}
