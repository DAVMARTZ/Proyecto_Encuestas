import joi from "joi";

export type ReturnEmail = {
    email: string;
};
type ValidationEmail = {
    error: joi.ValidationError | undefined;
    value: ReturnEmail;
}
function validateEmail(data:any): ValidationEmail {
    const emailSchema = joi.object({
        email: joi
        .string()
        .email({tlds: {allow: false} })
        .required()
        .messages({
            "string.email": "Correo electronico no válido",
            "string.empty": "El correo es requerido",
        }),
    }).unknown(false);

    const { error, value } = emailSchema.validate(data, {abortEarly: false });
    return { error, value };
}

export const isAllowedInstitutionalEmail = (
    email: string | undefined | null,
    allowedDomain: string
): boolean => {
    const normalizedDomain = allowedDomain.trim().toLowerCase().replace(/^@+/, "");
    if (!normalizedDomain) {
        return true;
    }
    if (!email || typeof email !== "string") {
        return false;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const parts = normalizedEmail.split("@");
    if (parts.length !== 2 || !parts[0]) {
        return false;
    }
    return parts[1] === normalizedDomain;
};

export const loadEmail = (data: any): ReturnEmail => {
    const result = validateEmail(data);
    if (result.error) {
        const message = result.error.details.map((d) => d.message).join(", ");
        throw new Error(message);
    }
    return result.value;
};