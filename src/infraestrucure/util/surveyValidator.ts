import joi from "joi";

export type ReturnSurveyData = {
  title: string;
  description?: string;
  closeDate?: Date;
  userId: number;
  questions?: Array<{
    questionText: string;
    questionType: string;
    isRequired?: boolean;
    displayOrder?: number;
    status?: number;
    options?: Array<{
      optionText: string;
      displayOrder?: number;
      status?: number;
    }>;
  }>;
};

type ValidationSurveyData = {
  error: joi.ValidationError | undefined;
  value: ReturnSurveyData;
};

const CONTROL_CHARS_SINGLE_LINE = /[\u0000-\u001F\u007F]/g;
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function normalizeSingleLine(value: string): string {
  return value.replace(CONTROL_CHARS_SINGLE_LINE, " ").trim().replace(/\s+/g, " ");
}

export function normalizeMultiline(value: string): string {
  return value
    .replace(/\r\n/g, "\n")
    .replace(CONTROL_CHARS_MULTILINE, "")
    .split("\n")
    .map((line) => line.trim().replace(/[ \t]+/g, " "))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function validateUniqueOptions(
  options: Array<{ optionText: string }> | undefined,
  helpers: joi.CustomHelpers
) {
  if (!options) return options;
  const seen = new Set<string>();
  for (const opt of options) {
    const key = normalizeSingleLine(opt.optionText).toLowerCase();
    if (seen.has(key)) {
      return helpers.message({
        custom: "No puede haber opciones de respuesta duplicadas en la misma pregunta.",
      });
    }
    seen.add(key);
  }
  return options;
}

function validateSurveyData(data: any): ValidationSurveyData {
  const normalizedInput =
    data && typeof data === "object"
      ? {
          ...data,
          title: typeof data.title === "string" ? normalizeSingleLine(data.title) : data.title,
          description:
            typeof data.description === "string"
              ? normalizeMultiline(data.description)
              : data.description,
          questions: Array.isArray(data.questions)
            ? data.questions.map((q: any) =>
                q && typeof q === "object"
                  ? {
                      ...q,
                      questionText:
                        typeof q.questionText === "string"
                          ? normalizeSingleLine(q.questionText)
                          : q.questionText,
                      options: Array.isArray(q.options)
                        ? q.options.map((o: any) =>
                            o && typeof o === "object"
                              ? {
                                  ...o,
                                  optionText:
                                    typeof o.optionText === "string"
                                      ? normalizeSingleLine(o.optionText)
                                      : o.optionText,
                                }
                              : o
                          )
                        : q.options,
                    }
                  : q
              )
            : data.questions,
        }
      : data;

  const schema = joi
    .object({
      title: joi.string().trim().min(5).max(200).required().messages({
        "string.base": "El título debe ser un texto.",
        "string.empty": "El título no puede estar vacío.",
        "string.min": "El título debe tener al menos 5 caracteres.",
        "string.max": "El título no puede superar los 200 caracteres.",
        "any.required": "El título es obligatorio.",
      }),
      description: joi.string().trim().max(1000).allow("", null).optional().messages({
        "string.max": "La descripción no puede superar los 1000 caracteres.",
      }),
      closeDate: joi.date().iso().greater("now").allow(null).optional().messages({
        "date.base": "La fecha de cierre no es válida.",
        "date.format": "La fecha de cierre debe tener un formato ISO válido.",
        "date.greater": "La fecha de cierre no puede ser anterior a hoy.",
      }),
      userId: joi.number().integer().positive().required().messages({
        "number.base": "El ID del usuario debe ser un número entero.",
        "any.required": "El ID del usuario es obligatorio.",
      }),
      questions: joi
        .array()
        .items(
          joi
            .object({
              questionText: joi.string().trim().min(5).max(500).required().messages({
                "string.empty": "El enunciado de la pregunta no puede estar vacío.",
                "string.min": "Cada pregunta debe tener al menos 5 caracteres.",
                "string.max": "Cada pregunta no puede superar los 500 caracteres.",
                "any.required": "El enunciado de la pregunta es obligatorio.",
              }),
              questionType: joi
                .string()
                .valid("Escala", "Abierta", "Seleccion Multiple")
                .required()
                .messages({
                  "any.only":
                    "El tipo de pregunta debe ser 'Escala', 'Abierta' o 'Seleccion Multiple'.",
                }),
              isRequired: joi.boolean().optional().default(true),
              displayOrder: joi.number().integer().min(1).optional(),
              status: joi.number().valid(0, 1).optional().default(1),
              options: joi.when("questionType", {
                is: "Seleccion Multiple",
                then: joi
                  .array()
                  .items(
                    joi
                      .object({
                        optionText: joi.string().trim().min(1).max(300).required().messages({
                          "string.empty": "El texto de cada opción no puede estar vacío.",
                          "string.max":
                            "El texto de una opción no puede superar los 300 caracteres.",
                          "any.required": "El texto de cada opción es obligatorio.",
                        }),
                        displayOrder: joi.number().integer().min(1).optional(),
                        status: joi.number().valid(0, 1).optional().default(1),
                      })
                  )
                  .min(2)
                  .max(50)
                  .unique("displayOrder", { ignoreUndefined: true })
                  .custom(validateUniqueOptions)
                  .required()
                  .messages({
                    "array.min":
                      "Las preguntas de selección múltiple deben tener al menos 2 opciones.",
                    "array.max": "No se permiten más de 50 opciones por pregunta.",
                    "array.unique": "No puede haber dos opciones con el mismo orden.",
                    "any.required":
                      "Las preguntas de selección múltiple deben incluir opciones de respuesta.",
                  }),
                otherwise: joi.when("questionType", {
                  is: "Abierta",
                  then: joi
                    .array()
                    .max(0)
                    .optional()
                    .messages({
                      "array.max": "Las preguntas abiertas no admiten opciones de respuesta.",
                    }),
                  otherwise: joi
                    .array()
                    .items(
                      joi.object({
                        optionText: joi.string().trim().min(1).max(300).required(),
                        displayOrder: joi.number().integer().min(1).optional(),
                        status: joi.number().valid(0, 1).optional().default(1),
                      })
                    )
                    .max(50)
                    .unique("displayOrder", { ignoreUndefined: true })
                    .custom(validateUniqueOptions)
                    .optional(),
                }),
              }),
            })
        )
        .max(100)
        .optional()
        .messages({
          "array.max": "Una encuesta no puede superar las 100 preguntas.",
        }),
    });

  // stripUnknown descarta cualquier campo protegido o inesperado (status, surveyId, createdAt, etc.)
  const { error, value } = schema.validate(normalizedInput, {
    abortEarly: false,
    stripUnknown: true,
  });
  return { error, value };
}

export const loadSurveyData = (data: any): ReturnSurveyData => {
  const result = validateSurveyData(data);
  if (result.error) {
    const message = result.error.details.map((d) => d.message).join(", ");
    throw new Error(message);
  }
  return result.value;
};
