ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS estado text NOT NULL DEFAULT 'en_progreso',
  DROP CONSTRAINT IF EXISTS projects_estado_check,
  ADD CONSTRAINT projects_estado_check
    CHECK (estado IN ('en_progreso', 'completado', 'cancelado', 'detenido', 'no_iniciado'));
