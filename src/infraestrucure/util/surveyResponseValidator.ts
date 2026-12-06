import joi from "joi";
import { normalizeMultiline } from "./surveyValidator";

export type ReturnDetailData = {
  questionId: number;
  optionId?: number;
  responseText?: string;
};

export type ReturnSurveyResponseData = {
  surveyId: number;
  userId: number;
  details: ReturnDetailData[];
};

type ValidationSurveyResponseData = {
  error: joi.ValidationError | undefined;
  value: ReturnSurveyResponseData;
};

// Cada detalle rechaza explícitamente campos desconocidos (unknown(false))
const responseDetailSchema = joi
  .object({
    questionId: joi.number().integer().positive().max(2147483647).required().messages({
      "number.base": "El ID de la pregunta debe ser un número entero.",
      "number.max": "El ID de la pregunta no es válido.",
      "any.required": "El ID de la pregunta es obligatorio.",
    }),
    optionId: joi.number().integer().positive().max(2147483647).allow(null).optional(),
    responseText: joi.string().max(2000).allow(null, "").optional().messages({
      "string.max": "La respuesta no puede superar los 2000 caracteres.",
    }),
  })
  .unknown(false)
  .or("optionId", "responseText");

// En la raíz se descartan campos protegidos (status, surveyResponseId, etc.) sin propagarlos
const surveyResponsePayloadSchema = joi.object({
  surveyId: joi.number().integer().positive().max(2147483647).required().messages({
    "number.base": "El ID de la encuesta debe ser un número entero.",
    "any.required": "El ID de la encuesta es obligatorio.",
  }),
  userId: joi.number().integer().positive().max(2147483647).required(),
  details: joi.array().items(responseDetailSchema).min(1).max(500).required().messages({
    "array.min": "El envío debe contener al menos una respuesta.",
    "any.required": "Debe enviar las respuestas de la encuesta.",
  }),
});

function validateSurveyResponseData(data: any): ValidationSurveyResponseData {
  const sanitized =
    data && typeof data === "object"
      ? {
          surveyId: data.surveyId,
          userId: data.userId,
          details: Array.isArray(data.details)
            ? data.details.map((d: any) =>
                d && typeof d === "object"
                  ? {
                      ...d,
                      responseText:
                        typeof d.responseText === "string"
                          ? normalizeMultiline(d.responseText)
                          : d.responseText,
                    }
                  : d
              )
            : data.details,
        }
      : data;

  const { error, value } = surveyResponsePayloadSchema.validate(sanitized, {
    abortEarly: false,
  });
  return { error, value };
}

export const loadSurveyResponseData = (data: any): ReturnSurveyResponseData => {
  const result = validateSurveyResponseData(data);
  if (result.error) {
    const message = result.error.details.map((d) => d.message).join(", ");
    throw new Error(message);
  }
  return result.value;
};

export type StatisticsFiltersData = {
  from?: Date;
  to?: Date;
};

export const loadStatisticsFilters = (query: any): StatisticsFiltersData => {
  const schema = joi.object({
    from: joi.date().iso().optional().messages({ "date.format": "La fecha inicial debe tener un formato ISO válido." }),
    to: joi.date().iso().optional().messages({ "date.format": "La fecha final debe tener un formato ISO válido." }),
  });

  const { error, value } = schema.validate(query, { abortEarly: false, stripUnknown: true });
  if (error) {
    throw new Error(error.details.map((d) => d.message).join(", "));
  }
  if (value.from && value.to && value.from.getTime() > value.to.getTime()) {
    throw new Error("La fecha inicial no puede ser posterior a la fecha final.");
  }
  return value;
};

export type GroupAnalyticsFiltersData = {
  groupBy?: "academicGroup" | "classroom" | "career" | "semester";
  surveyId?: number;
  academicGroup?: string;
  classroom?: string;
  career?: string;
  semester?: number;
};

export const loadGroupAnalyticsFilters = (query: any): GroupAnalyticsFiltersData => {
  const schema = joi.object({
    groupBy: joi.string().valid("academicGroup", "classroom", "career", "semester").optional(),
    surveyId: joi.number().integer().positive().max(2147483647).optional().empty(""),
    academicGroup: joi.string().trim().max(60).optional().empty(""),
    classroom: joi.string().trim().max(60).optional().empty(""),
    career: joi.string().trim().max(120).optional().empty(""),
    semester: joi.number().integer().min(1).max(12).optional().empty(""),
  });

  const { error, value } = schema.validate(query, {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });
  if (error) {
    throw new Error(error.details.map((d) => d.message).join(", "));
  }
  return value;
};
