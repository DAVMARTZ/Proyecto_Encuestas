import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import envs from "../config/environment-vars";
import { AppDataSource } from "../config/data-base";
import {
    rateLimit,
    rejectNullBytes,
    rejectNullBytesInRequest,
    securityHeaders,
} from "./securityMiddleware";
import userRoutes from "../routes/UserRoutes";
import { SurveyRoutes } from "../routes/SurveyRoutes";
import { SurveyResponseRoutes } from "../routes/surveyResponseRoutes";
import roleRoutes from "../routes/RoleRoutes";
import { QuestionRoutes } from "../routes/QuestionRoutes";
import { ResponseOptionRoutes } from "../routes/ResponseOptionRoutes";
import { ChatRoutes } from "../routes/ChatRoutes";

class App {
    private app: express.Application;

    constructor() {
        this.app = express();
        this.middlewares();
        this.routes();
        this.errorHandlers();
    }

    private middlewares(): void {
        this.app.disable("x-powered-by");
        // Confía en el proxy inverso (Nginx) para leer la IP real del cliente en X-Forwarded-For
        this.app.set("trust proxy", envs.TRUST_PROXY);
        this.app.use(securityHeaders);
        this.app.use(cors({ origin: envs.FRONTEND_URL.split(",").map((url) => url.trim()) }));
        this.app.use(rejectNullBytesInRequest);
        this.app.use(rateLimit(envs.RATE_LIMIT_MAX, "global"));

        // Límite de 4mb únicamente para actualización de perfil (avatarBase64); el resto de la API se acota a 256kb
        const avatarJsonParser = express.json({ limit: "4mb", verify: rejectNullBytes });
        const standardJsonParser = express.json({ limit: "256kb", verify: rejectNullBytes });
        this.app.use("/api/users/:id", (req, res, next) => {
            if (req.method === "PUT" || req.method === "PATCH") {
                avatarJsonParser(req, res, next);
                return;
            }
            next();
        });
        this.app.use(standardJsonParser);

        // Rate limit adicional en envíos sensibles
        this.app.use("/api/surveys/:surveyId/responses", (req, res, next) => {
            if (req.method === "POST") {
                rateLimit(30, "survey_submit")(req, res, next);
                return;
            }
            next();
        });
        this.app.use("/api/chat", rateLimit(30, "chat"));
    }

    private routes(): void {
        this.app.use("/api", roleRoutes);
        this.app.use("/api", userRoutes);
        this.app.use("/api", SurveyRoutes);
        this.app.use("/api", QuestionRoutes);
        this.app.use("/api", ResponseOptionRoutes);
        this.app.use("/api", SurveyResponseRoutes);
        this.app.use("/api", ChatRoutes);

        // Ruta de salud: verifica conectividad real con PostgreSQL
        this.app.get("/api/health", async (_req, res) => {
            try {
                if (!AppDataSource.isInitialized) {
                    res.status(503).json({ status: "DOWN", database: "disconnected" });
                    return;
                }
                await AppDataSource.query("SELECT 1");
                res.status(200).json({ status: "UP", database: "connected" });
            } catch {
                res.status(503).json({ status: "DOWN", database: "error" });
            }
        });
    }

    private errorHandlers(): void {
        // Ruta inexistente
        this.app.use((_req: Request, res: Response) => {
            res.status(404).json({ error: "Ruta no encontrada" });
        });

        // Express reconoce este manejador de errores porque recibe 4 parámetros
        this.app.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
            if (error.type === "entity.parse.failed") {
                res.status(400).json({ error: "El cuerpo de la petición no es un JSON válido" });
                return;
            }
            if (error.type === "entity.verify.failed") {
                res.status(400).json({ error: "Los datos enviados no son válidos" });
                return;
            }
            if (error.type === "entity.too.large") {
                res.status(413).json({ error: "El cuerpo de la petición es demasiado grande" });
                return;
            }

            console.error("Error interno:", error?.message);
            res.status(500).json({ error: "Error interno del servidor" });
        });
    }

    getApp() {
        return this.app;
    }
}

export default new App().getApp();
