import type { Request, Response, NextFunction } from "express";
import { UserApplication } from "../../application/UserApplication";
import { UserAdapter } from "../adapter/UserAdapter";
import { firebaseAuth } from "../config/firebase";
import envs from "../config/environment-vars";
import { isAllowedInstitutionalEmail, isEmailVerifiedForLogin } from "../util/email-validation";
import { sendError } from "../util/http-utils";

const userApp = new UserApplication(new UserAdapter());

/**
 * Middleware para validar el token de Firebase de la petición y cargar al usuario.
 * El usuario se crea en su primer ingreso: ADMIN si su correo está en ADMIN_EMAILS, STUDENT si no.
 * El rol siempre sale de la base de datos.
 */
export async function authenticateToken(req: Request, res: Response, next: NextFunction): Promise<void> {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : undefined;

    if (!token) {
        res.status(401).json({ error: "Acceso no autorizado: Se requiere token de autenticación" });
        return;
    }

    let identity: {
        uid: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
        firebase?: { sign_in_provider?: string };
    };
    try {
        identity = await firebaseAuth.verifyIdToken(token, envs.FIREBASE_CHECK_REVOKED);
    } catch (error) {
        res.status(401).json({ error: "Token inválido o expirado" });
        return;
    }

    if (envs.ALLOWED_EMAIL_DOMAIN && !isAllowedInstitutionalEmail(identity.email, envs.ALLOWED_EMAIL_DOMAIN)) {
        res.status(403).json({
            error: `Solo se permiten correos institucionales (@${envs.ALLOWED_EMAIL_DOMAIN})`,
        });
        return;
    }

    if (envs.REQUIRE_EMAIL_VERIFIED && !isEmailVerifiedForLogin(identity)) {
        res.status(403).json({
            error: "Debes verificar tu correo institucional antes de ingresar. Revisa tu bandeja de entrada.",
        });
        return;
    }

    try {
        const user = await userApp.getOrCreateSessionUser(identity, envs.ADMIN_EMAILS);
        if (Number(user.status) === 0) {
            res.status(403).json({ error: "El usuario se encuentra inactivo" });
            return;
        }

        (req as any).user = { userId: user.id, email: user.email, roleId: user.roleId };
        next();
    } catch (error) {
        sendError(res, error);
    }
}
