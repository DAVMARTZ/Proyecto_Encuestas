import type { Request, Response, NextFunction } from "express";

const VENTANA_MS = 60 * 1000;
const peticiones = new Map<string, { total: number; reinicio: number }>();

// Libera la memoria de las IP que ya no están haciendo peticiones
setInterval(() => {
    const ahora = Date.now();
    for (const [clave, registro] of peticiones) {
        if (registro.reinicio <= ahora) peticiones.delete(clave);
    }
}, VENTANA_MS).unref();

/**
 * Cabeceras de seguridad para las respuestas de la API.
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.setHeader("Cache-Control", "no-store");
    next();
}

/**
 * Limita la cantidad de peticiones por IP (y ámbito) en cada minuto.
 */
export function rateLimit(maximo: number, scope: string = "global") {
    return (req: Request, res: Response, next: NextFunction): void => {
        const ahora = Date.now();
        const ip = req.ip ?? "desconocida";
        const clave = `${scope}:${ip}`;
        let registro = peticiones.get(clave);

        if (!registro || registro.reinicio <= ahora) {
            registro = { total: 0, reinicio: ahora + VENTANA_MS };
            peticiones.set(clave, registro);
        }

        registro.total++;
        const restantes = Math.max(0, maximo - registro.total);
        res.setHeader("X-RateLimit-Limit", String(maximo));
        res.setHeader("X-RateLimit-Remaining", String(restantes));

        if (registro.total > maximo) {
            res.setHeader("Retry-After", String(Math.ceil((registro.reinicio - ahora) / 1000)));
            res.status(429).json({ error: "Demasiadas peticiones. Intenta de nuevo en un momento." });
            return;
        }

        next();
    };
}

/**
 * Comprueba recursivamente si un valor de query/params contiene bytes nulos.
 */
export function hasNullByteValue(value: unknown, depth: number = 0): boolean {
    if (depth > 6 || value === null || value === undefined) {
        return false;
    }
    if (typeof value === "string") {
        return value.includes("\u0000") || value.includes("\\u0000");
    }
    if (Array.isArray(value)) {
        return value.some((item) => hasNullByteValue(item, depth + 1));
    }
    if (typeof value === "object") {
        return Object.values(value as Record<string, unknown>).some((item) =>
            hasNullByteValue(item, depth + 1),
        );
    }
    return false;
}

/**
 * Rechaza bytes nulos en URL (params y query) antes de llegar a los controladores.
 */
export function rejectNullBytesInRequest(req: Request, res: Response, next: NextFunction): void {
    if (hasNullByteValue(req.params) || hasNullByteValue(req.query) || hasNullByteValue(req.originalUrl)) {
        res.status(400).json({ error: "Los parámetros enviados no son válidos" });
        return;
    }
    next();
}

/**
 * Rechaza cuerpos con bytes nulos (crudos 0x00 o escapados \u0000), que PostgreSQL no puede almacenar.
 * Revisa el buffer recibido antes de interpretarlo, por lo que sirve con cualquier estructura.
 */
export function rejectNullBytes(_req: Request, _res: Response, cuerpo: Buffer): void {
    if (cuerpo.includes(0) || cuerpo.includes("\\u0000")) {
        throw new Error("Cuerpo con bytes nulos");
    }
}
