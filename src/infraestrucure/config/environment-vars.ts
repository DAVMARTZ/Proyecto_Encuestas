import joi from "joi"; //validación
import "dotenv/config"; //maneh¿jar las variables de entorno desde el process

export type ReturnEnvironmentVars = {
    PORT: number;
    DB_HOST:string;
    DB_PORT:number;
    DB_USER:string;
    DB_PASSWORD:string;
    DB_NAME:string;
    FIREBASE_PROJECT_ID:string;
    FIREBASE_CHECK_REVOKED:boolean;
    TRUST_PROXY:number;
    ALLOWED_EMAIL_DOMAIN:string;
    REQUIRE_EMAIL_VERIFIED:boolean;
    ADMIN_EMAILS:string[];
    FRONTEND_URL:string;
    RATE_LIMIT_MAX:number;
    LLM_API_KEY: string;
    LLM_MODEL: string;
    LLM_TIMEOUT_MS: number;
    LLM_MAX_OUTPUT_TOKENS: number;
    SUPPORT_WHATSAPP_URL: string;
    CHAT_RATE_LIMIT_PER_MIN: number;
    CHAT_DAILY_LIMIT: number;
    CHAT_GLOBAL_DAILY_LIMIT: number;
}
export type ValidationEnvironmentVars = {
    error: joi.ValidationError | undefined; //si joi no me da ninguno doy undefined
    value: ReturnEnvironmentVars
}

function validateEnVars(vars: NodeJS.ProcessEnv): ValidationEnvironmentVars {
    const envSchema = joi.object({
        PORT: joi.number().required(),
        DB_HOST: joi.string().required(),
        DB_PORT: joi.number().default(5432),
        DB_USER: joi.string().required(),
        DB_PASSWORD: joi.string().allow("").optional(),
        DB_NAME: joi.string().required(),
        FIREBASE_PROJECT_ID: joi.string().required(),
        FIREBASE_CHECK_REVOKED: joi.boolean().truthy("true", "1").falsy("false", "0").default(false),
        TRUST_PROXY: joi.number().integer().min(0).max(5).default(1),
        ALLOWED_EMAIL_DOMAIN: joi.string().trim().lowercase().empty("").default("uniempresarial.edu.co"),
        REQUIRE_EMAIL_VERIFIED: joi.boolean().truthy("true", "1").falsy("false", "0").default(true),
        ADMIN_EMAILS: joi.string().trim().allow("").default(""), // Correos de administradores, separados por coma
        FRONTEND_URL: joi.string().default("http://localhost:4200"), // Si hay varias, separadas por coma
        RATE_LIMIT_MAX: joi.number().integer().positive().default(600), // Peticiones por minuto y por IP
        LLM_API_KEY: joi.string().trim().allow("").default(""),
        LLM_MODEL: joi.string().trim().empty("").default("gemini-3.5-flash-lite"),
        LLM_TIMEOUT_MS: joi.number().integer().positive().empty("").default(20000),
        LLM_MAX_OUTPUT_TOKENS: joi.number().integer().positive().empty("").default(512),
        SUPPORT_WHATSAPP_URL: joi.string().trim().empty("").uri({ scheme: ["https", "http"] }).default(""),
        CHAT_RATE_LIMIT_PER_MIN: joi.number().integer().positive().empty("").default(10),
        CHAT_DAILY_LIMIT: joi.number().integer().positive().empty("").default(50),
        CHAT_GLOBAL_DAILY_LIMIT: joi.number().integer().positive().empty("").default(200),
    }).unknown(true);

    const {error, value} = envSchema.validate(vars);
    return {error, value}
}

// Convierte "a@x.co, B@x.co" en ["a@x.co", "b@x.co"]
const parseEmailList = (lista: string): string[] =>
    lista.split(",").map((correo) => correo.trim().toLowerCase()).filter((correo) => correo.length > 0);

const loadEnvVars =() : ReturnEnvironmentVars => {
    //Validar los datos
    const result = validateEnVars(process.env);
    if(result.error){
        throw new Error (result.error.message);
    }
    const value = result.value;
    
    return {
        PORT: value.PORT,
        DB_HOST: value.DB_HOST,
        DB_PORT: value.DB_PORT,
        DB_USER: value.DB_USER,
        DB_PASSWORD: value.DB_PASSWORD,
        DB_NAME: value.DB_NAME,
        FIREBASE_PROJECT_ID: value.FIREBASE_PROJECT_ID,
        FIREBASE_CHECK_REVOKED: Boolean(value.FIREBASE_CHECK_REVOKED),
        TRUST_PROXY: Number(value.TRUST_PROXY),
        ALLOWED_EMAIL_DOMAIN: value.ALLOWED_EMAIL_DOMAIN.replace(/^@+/, ""),
        REQUIRE_EMAIL_VERIFIED: Boolean(value.REQUIRE_EMAIL_VERIFIED),
        ADMIN_EMAILS: parseEmailList(String(value.ADMIN_EMAILS ?? "")),
        FRONTEND_URL: value.FRONTEND_URL,
        RATE_LIMIT_MAX: value.RATE_LIMIT_MAX,
        LLM_API_KEY: value.LLM_API_KEY,
        LLM_MODEL: value.LLM_MODEL,
        LLM_TIMEOUT_MS: value.LLM_TIMEOUT_MS,
        LLM_MAX_OUTPUT_TOKENS: value.LLM_MAX_OUTPUT_TOKENS,
        SUPPORT_WHATSAPP_URL: value.SUPPORT_WHATSAPP_URL,
        CHAT_RATE_LIMIT_PER_MIN: value.CHAT_RATE_LIMIT_PER_MIN,
        CHAT_DAILY_LIMIT: value.CHAT_DAILY_LIMIT,
        CHAT_GLOBAL_DAILY_LIMIT: value.CHAT_GLOBAL_DAILY_LIMIT
    }

}

const envs = loadEnvVars();
export default envs;