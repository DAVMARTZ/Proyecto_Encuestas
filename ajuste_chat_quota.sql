-- Crea la tabla de contadores de cuota para bases ya existentes.
-- Es seguro ejecutarlo más de una vez; almacena un ID interno y contadores, no mensajes ni respuestas.
BEGIN;

CREATE TABLE IF NOT EXISTS chat_quota_usage (
    scope_key VARCHAR(64) NOT NULL,
    window_start TIMESTAMPTZ NOT NULL,
    request_count INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT pk_chat_quota_usage PRIMARY KEY (scope_key, window_start),
    CONSTRAINT chk_chat_quota_usage_count CHECK (request_count >= 0)
);

COMMIT;
