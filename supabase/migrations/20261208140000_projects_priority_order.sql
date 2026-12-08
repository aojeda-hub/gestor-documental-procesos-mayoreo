-- Normalize projects.priority to smallint (0..3, where 0 = Crítica / highest)
-- and add order_index for manual ordering within each priority group.

UPDATE public.projects
SET priority = CASE
  WHEN LOWER(TRIM(COALESCE(priority, ''))) IN ('0', 'critica', 'crítica') THEN '0'
  WHEN LOWER(TRIM(COALESCE(priority, ''))) IN ('1', 'alta') THEN '1'
  WHEN LOWER(TRIM(COALESCE(priority, ''))) IN ('3', 'baja') THEN '3'
  ELSE '2'
END;

ALTER TABLE public.projects
  ALTER COLUMN priority DROP DEFAULT;

ALTER TABLE public.projects
  ALTER COLUMN priority TYPE smallint USING priority::smallint;

ALTER TABLE public.projects
  ALTER COLUMN priority SET DEFAULT 2,
  ALTER COLUMN priority SET NOT NULL;

ALTER TABLE public.projects
  DROP CONSTRAINT IF EXISTS projects_priority_range;

ALTER TABLE public.projects
  ADD CONSTRAINT projects_priority_range CHECK (priority >= 0 AND priority <= 3);

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS order_index integer NOT NULL DEFAULT 0;

WITH numbered AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY priority
           ORDER BY created_at DESC, id ASC
         ) - 1 AS rn
  FROM public.projects
)
UPDATE public.projects p
   SET order_index = numbered.rn
  FROM numbered
 WHERE p.id = numbered.id;

CREATE INDEX IF NOT EXISTS idx_projects_priority_order
  ON public.projects (priority, order_index);
