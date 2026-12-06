-- =============================================================================
-- MIGRACIÓN IDEMPOTENTE: PERFIL EXTENDIDO DE USUARIO (DESCRIPCIÓN, CARRERA, SEMESTRE, CÓDIGO, TELÉFONO)
-- =============================================================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio VARCHAR(300);
ALTER TABLE users ADD COLUMN IF NOT EXISTS career VARCHAR(120);
ALTER TABLE users ADD COLUMN IF NOT EXISTS semester SMALLINT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS student_code VARCHAR(30);
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS academic_group VARCHAR(60);
ALTER TABLE users ADD COLUMN IF NOT EXISTS classroom VARCHAR(60);

CREATE INDEX IF NOT EXISTS idx_users_academic_group ON users (academic_group) WHERE academic_group IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_classroom ON users (classroom) WHERE classroom IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_career ON users (career) WHERE career IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_semester ON users (semester) WHERE semester IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_semester_user'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT chk_semester_user
      CHECK (semester IS NULL OR (semester >= 1 AND semester <= 12));
  END IF;
END $$;
