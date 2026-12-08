-- Add subtasks (parent_task_id), priority (0..3, 0 = highest), and manual ordering (order_index) to project_tasks

ALTER TABLE public.project_tasks
  ADD COLUMN IF NOT EXISTS parent_task_id uuid NULL REFERENCES public.project_tasks(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS priority smallint NOT NULL DEFAULT 2,
  ADD COLUMN IF NOT EXISTS order_index integer NOT NULL DEFAULT 0;

ALTER TABLE public.project_tasks
  DROP CONSTRAINT IF EXISTS project_tasks_priority_range;
ALTER TABLE public.project_tasks
  ADD CONSTRAINT project_tasks_priority_range CHECK (priority >= 0 AND priority <= 3);

ALTER TABLE public.project_tasks
  DROP CONSTRAINT IF EXISTS project_tasks_no_self_parent;
ALTER TABLE public.project_tasks
  ADD CONSTRAINT project_tasks_no_self_parent CHECK (parent_task_id IS NULL OR parent_task_id <> id);

CREATE INDEX IF NOT EXISTS idx_project_tasks_parent_task_id
  ON public.project_tasks (parent_task_id);

CREATE INDEX IF NOT EXISTS idx_project_tasks_phase_sort
  ON public.project_tasks (project_id, phase_id, parent_task_id, priority, order_index);

-- Backfill sequential order_index for existing tasks within each (project, phase, parent)
WITH numbered AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY project_id, phase_id, parent_task_id
           ORDER BY created_at ASC, id ASC
         ) - 1 AS rn
  FROM public.project_tasks
)
UPDATE public.project_tasks pt
   SET order_index = numbered.rn
  FROM numbered
 WHERE pt.id = numbered.id;

-- Ensure subtasks can only be attached to top-level tasks within the same project and phase
CREATE OR REPLACE FUNCTION public.validate_project_task_parent()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_parent record;
BEGIN
  IF NEW.parent_task_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT id, project_id, phase_id, parent_task_id
    INTO v_parent
    FROM public.project_tasks
   WHERE id = NEW.parent_task_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'La tarea principal no existe.';
  END IF;

  IF v_parent.parent_task_id IS NOT NULL THEN
    RAISE EXCEPTION 'Solo se permiten subtareas en tareas principales.';
  END IF;

  IF v_parent.project_id <> NEW.project_id OR v_parent.phase_id IS DISTINCT FROM NEW.phase_id THEN
    RAISE EXCEPTION 'La subtarea debe pertenecer al mismo proyecto y fase que la tarea principal.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_project_task_parent ON public.project_tasks;
CREATE TRIGGER trg_validate_project_task_parent
  BEFORE INSERT OR UPDATE OF parent_task_id, project_id, phase_id ON public.project_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_project_task_parent();

-- Keep parent task progress_percent and status synchronized with the average of its subtasks
CREATE OR REPLACE FUNCTION public.sync_parent_task_progress()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_parent_id uuid;
  v_avg integer;
  v_count integer;
  v_status text;
BEGIN
  v_parent_id := COALESCE(NEW.parent_task_id, OLD.parent_task_id);
  IF v_parent_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COUNT(*), COALESCE(ROUND(AVG(progress_percent))::integer, 0)
    INTO v_count, v_avg
    FROM public.project_tasks
   WHERE parent_task_id = v_parent_id;

  IF v_count = 0 THEN
    RETURN NULL;
  END IF;

  IF v_avg >= 100 THEN
    v_avg := 100;
    v_status := 'Completada';
  ELSIF v_avg <= 0 THEN
    v_avg := 0;
    v_status := 'Pendiente';
  ELSE
    v_status := 'En Progreso';
  END IF;

  UPDATE public.project_tasks
     SET progress_percent = v_avg,
         status = v_status
   WHERE id = v_parent_id
     AND (progress_percent IS DISTINCT FROM v_avg OR status IS DISTINCT FROM v_status);

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_parent_task_progress ON public.project_tasks;
CREATE TRIGGER trg_sync_parent_task_progress
  AFTER INSERT OR UPDATE OF progress_percent OR DELETE ON public.project_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_parent_task_progress();
