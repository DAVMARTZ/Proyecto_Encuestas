import joi from "joi";
import { normalizeMultiline, normalizeSingleLine } from "./surveyValidator";

// El correo y la contraseña se administran en Firebase
export type ReturnUpdateUserData = Partial<{
    name: string;
    avatarBase64: string | null;
    bio: string | null;
    career: string | null;
    semester: number | null;
    studentCode: string | null;
    phone: string | null;
    academicGroup: string | null;
    classroom: string | null;
    status: number;
    roleId: number;
}>;

type validationUpdateUserData = {
    error: joi.ValidationError | undefined;
    value: ReturnUpdateUserData;
}

function validateUpdateUserData(data: any): validationUpdateUserData {
    const normalized =
        data && typeof data === "object"
            ? {
                  ...data,
                  name: typeof data.name === "string" ? normalizeSingleLine(data.name) : data.name,
                  bio: typeof data.bio === "string" ? normalizeMultiline(data.bio) : data.bio,
                  career: typeof data.career === "string" ? normalizeSingleLine(data.career) : data.career,
                  studentCode:
                      typeof data.studentCode === "string"
                          ? normalizeSingleLine(data.studentCode)
                          : data.studentCode,
                  phone: typeof data.phone === "string" ? normalizeSingleLine(data.phone) : data.phone,
                  academicGroup:
                      typeof data.academicGroup === "string"
                          ? normalizeSingleLine(data.academicGroup)
                          : data.academicGroup,
                  classroom:
                      typeof data.classroom === "string"
                          ? normalizeSingleLine(data.classroom)
                          : data.classroom,
                  semester: data.semester === "" ? null : data.semester,
              }
            : data;

    const schema = joi
        .object({
            name: joi.string().trim().min(3).max(150).optional().messages({
                'string.min': 'El nombre debe tener al menos 3 caracteres',
                'string.max': 'El nombre no puede superar los 150 caracteres',
            }),
            // Solo imágenes en Data URI, de hasta ~2.5 MB binarios (~3.5 MB Base64)
            avatarBase64: joi.string().max(3800000).pattern(/^data:image\/(png|jpeg|webp);base64,/).optional().allow(null, '').messages({
                'string.max': 'La foto de perfil es demasiado grande',
                'string.pattern.base': 'La foto debe ser una imagen PNG, JPEG o WEBP',
            }),
            bio: joi.string().trim().max(300).optional().allow(null, '').messages({
                'string.max': 'La descripción no puede superar los 300 caracteres',
            }),
            career: joi.string().trim().max(120).optional().allow(null, '').messages({
                'string.max': 'La carrera o programa no puede superar los 120 caracteres',
            }),
            semester: joi.number().integer().min(1).max(12).optional().allow(null).messages({
                'number.base': 'El semestre debe ser un número entero',
                'number.min': 'El semestre debe estar entre 1 y 12',
                'number.max': 'El semestre debe estar entre 1 y 12',
            }),
            studentCode: joi.string().trim().max(30).pattern(/^[A-Za-z0-9\-_.\s]+$/).optional().allow(null, '').messages({
                'string.max': 'El código estudiantil no puede superar los 30 caracteres',
                'string.pattern.base': 'El código estudiantil solo admite letras, números y guiones',
            }),
            phone: joi.string().trim().max(20).pattern(/^[0-9+\-()\s]+$/).optional().allow(null, '').messages({
                'string.max': 'El teléfono no puede superar los 20 caracteres',
                'string.pattern.base': 'El teléfono contiene caracteres no válidos',
            }),
            academicGroup: joi.string().trim().max(60).optional().allow(null, '').messages({
                'string.max': 'El grupo no puede superar los 60 caracteres',
            }),
            classroom: joi.string().trim().max(60).optional().allow(null, '').messages({
                'string.max': 'El salón no puede superar los 60 caracteres',
            }),
            status: joi.number().valid(0, 1).optional(),
            roleId: joi.number().integer().positive().optional(),
        });

    // stripUnknown descarta cualquier otro campo
    const { error, value } = schema.validate(normalized, {
        abortEarly: false,
        stripUnknown: true,
        convert: true,
    });
    return { error, value };
}

export const loadUpdateUserData = (data: any): ReturnUpdateUserData => {
    const result = validateUpdateUserData(data);
    if (result.error) {
        const message = result.error.details.map((d) => d.message).join(", ");
        throw new Error(message);
    }
    return result.value;
};
