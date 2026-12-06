import joi from "joi";
import { normalizeMultiline, normalizeSingleLine } from "./surveyValidator";

// El estado solo cambia con publish, activate y deactivate
export type ReturnUpdateSurveyData = Partial<{
  title: string;
  description: string;
  closeDate: Date;
}>;

type ValidationUpdateSurveyData = {
  error: joi.ValidationError | undefined;
  value: ReturnUpdateSurveyData;
};

function validateUpdateSurveyData(data: any): ValidationUpdateSurveyData {
  const normalizedInput =
    data && typeof data === "object"
      ? {
          ...data,
          title: typeof data.title === "string" ? normalizeSingleLine(data.title) : data.title,
          description:
            typeof data.description === "string"
              ? normalizeMultiline(data.description)
              : data.description,
        }
      : data;

  const schema = joi.object({
    title: joi.string().trim().min(5).max(200).optional().messages({
      "string.empty": "El título no puede estar vacío.",
      "string.min": "El título debe tener al menos 5 caracteres.",
      "string.max": "El título no puede superar los 200 caracteres.",
    }),
    description: joi.string().trim().max(1000).allow("", null).optional().messages({
      "string.max": "La descripción no puede superar los 1000 caracteres.",
    }),
    closeDate: joi.date().iso().greater("now").allow(null).optional().messages({
      "date.base": "La fecha de cierre no es válida.",
      "date.format": "La fecha de cierre debe tener un formato ISO válido.",
      "date.greater": "La fecha de cierre no puede ser anterior a hoy.",
    }),
  });

  // stripUnknown descarta cualquier otro campo, incluido status
  const { error, value } = schema.validate(normalizedInput, {
    abortEarly: false,
    stripUnknown: true,
  });
  return { error, value };
}

export const loadUpdateSurveyData = (data: any): ReturnUpdateSurveyData => {
  const result = validateUpdateSurveyData(data);
  if (result.error) {
    const message = result.error.details.map((d) => d.message).join(", ");
    throw new Error(message);
  }
  return result.value;
};
