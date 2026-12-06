import joi from "joi";
import { normalizeSingleLine } from "./surveyValidator";

export type ReturnQuestionOptionData = {
  optionText: string;
  displayOrder?: number;
  status?: number;
  questionId?: number;
};

export type ReturnQuestionData = {
  surveyId: number;
  questionText: string;
  questionType: string;
  isRequired: boolean;
  displayOrder?: number;
  status?: number;
  options?: ReturnQuestionOptionData[];
};

export type ReturnUpdateQuestionData = Partial<{
  questionText: string;
  questionType: string;
  isRequired: boolean;
  displayOrder: number;
  status: number;
}>;

export type ReturnOptionData = {
  questionId: number;
  optionText: string;
  displayOrder?: number;
  status?: number;
};

export type ReturnUpdateOptionData = Partial<{
  optionText: string;
  displayOrder: number;
  status: number;
}>;

function validateUniqueOptionTexts(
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

// Esquemas Joi estrictos (stripUnknown elimina cualquier propiedad no declarada)
const optionSchema = joi.object({
  optionText: joi.string().trim().min(1).max(300).required().messages({
    "string.empty": "El texto de la opción no puede estar vacío.",
    "string.min": "El texto de la opción no puede estar vacío.",
    "string.max": "El texto de la opción supera los 300 caracteres permitidos.",
    "any.required": "El texto de la opción es obligatorio.",
  }),
  displayOrder: joi.number().integer().min(1).optional(),
  status: joi.number().valid(0, 1).optional().default(1),
  questionId: joi.number().integer().positive().optional(),
});

const questionSchema = joi.object({
  surveyId: joi.number().integer().positive().required().messages({
    "number.base": "El ID de la encuesta debe ser un número entero.",
    "any.required": "El ID de la encuesta es obligatorio.",
  }),
  questionText: joi.string().trim().min(5).max(500).required().messages({
    "string.empty": "El enunciado de la pregunta es obligatorio.",
    "string.min": "El enunciado de la pregunta debe tener al menos 5 caracteres.",
    "string.max": "El enunciado de la pregunta no puede superar los 500 caracteres.",
    "any.required": "El enunciado de la pregunta es obligatorio.",
  }),
  questionType: joi.string().valid("Escala", "Abierta", "Seleccion Multiple").required().messages({
    "any.only": "El tipo de pregunta debe ser 'Escala', 'Abierta' o 'Seleccion Multiple'.",
    "any.required": "El tipo de pregunta es obligatorio.",
  }),
  isRequired: joi.boolean().default(true),
  displayOrder: joi.number().integer().min(1).optional(),
  status: joi.number().valid(0, 1).optional().default(1),
  options: joi.when("questionType", {
    is: "Abierta",
    then: joi.array().max(0).optional().messages({
      "array.max": "Las preguntas abiertas no admiten opciones de respuesta.",
    }),
    otherwise: joi
      .array()
      .items(optionSchema)
      .max(50)
      .unique("displayOrder", { ignoreUndefined: true })
      .custom(validateUniqueOptionTexts)
      .optional()
      .messages({
        "array.max": "No se permiten más de 50 opciones por pregunta.",
        "array.unique": "No puede haber dos opciones con el mismo orden.",
      }),
  }),
});

const updateQuestionSchema = joi.object({
  questionText: joi.string().trim().min(5).max(500).optional().messages({
    "string.min": "El enunciado de la pregunta debe tener al menos 5 caracteres.",
    "string.max": "El enunciado de la pregunta no puede superar los 500 caracteres.",
  }),
  questionType: joi.string().valid("Escala", "Abierta", "Seleccion Multiple").optional(),
  isRequired: joi.boolean().optional(),
  displayOrder: joi.number().integer().min(1).optional(),
  status: joi.number().valid(0, 1).optional(),
});

const updateOptionSchema = joi.object({
  optionText: joi.string().trim().min(1).max(300).optional().messages({
    "string.empty": "El texto de la opción no puede estar vacío.",
    "string.max": "El texto de la opción supera los 300 caracteres permitidos.",
  }),
  displayOrder: joi.number().integer().min(1).optional(),
  status: joi.number().valid(0, 1).optional(),
});

function normalizeQuestionPayload(data: any): any {
  if (!data || typeof data !== "object") return data;
  return {
    ...data,
    questionText:
      typeof data.questionText === "string" ? normalizeSingleLine(data.questionText) : data.questionText,
    options: Array.isArray(data.options)
      ? data.options.map((opt: any) =>
          opt && typeof opt === "object"
            ? {
                ...opt,
                optionText:
                  typeof opt.optionText === "string"
                    ? normalizeSingleLine(opt.optionText)
                    : opt.optionText,
              }
            : opt
        )
      : data.options,
  };
}

function normalizeOptionPayload(data: any): any {
  if (!data || typeof data !== "object") return data;
  return {
    ...data,
    optionText:
      typeof data.optionText === "string" ? normalizeSingleLine(data.optionText) : data.optionText,
  };
}

export const loadQuestionData = (data: any): ReturnQuestionData => {
  const { error, value } = questionSchema.validate(normalizeQuestionPayload(data), {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    const message = error.details.map((d) => d.message).join(", ");
    throw new Error(message);
  }
  return value;
};

export const loadUpdateQuestionData = (data: any): ReturnUpdateQuestionData => {
  const { error, value } = updateQuestionSchema.validate(normalizeQuestionPayload(data), {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    const message = error.details.map((d) => d.message).join(", ");
    throw new Error(message);
  }
  return value;
};

export const loadOptionData = (data: any): ReturnOptionData => {
  const { error, value } = optionSchema.validate(normalizeOptionPayload(data), {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    const message = error.details.map((d) => d.message).join(", ");
    throw new Error(message);
  }
  return value;
};

export const loadUpdateOptionData = (data: any): ReturnUpdateOptionData => {
  const { error, value } = updateOptionSchema.validate(normalizeOptionPayload(data), {
    abortEarly: false,
    stripUnknown: true,
  });
  if (error) {
    const message = error.details.map((d) => d.message).join(", ");
    throw new Error(message);
  }
  return value;
};
