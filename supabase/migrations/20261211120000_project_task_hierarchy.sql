-- Existing root rows are activities and their children are tasks.
-- A task can now have subtasks using the same parent reference.
ALTER TABLE public.project_tasks
  DROP CONSTRAINT IF EXISTS project_tasks_progress_percent_check,
  ADD CONSTRAINT project_tasks_progress_percent_check CHECK (progress_percent BETWEEN 0 AND 100);

CREATE OR REPLACE FUNCTION public.validate_project_task_parent()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_ancestor_id uuid := NEW.parent_task_id;
  v_ancestor record;
  v_depth integer := 0;
BEGIN
  WHILE v_ancestor_id IS NOT NULL LOOP
    v_depth := v_depth + 1;
    IF v_depth > 2 THEN
      RAISE EXCEPTION 'Solo se permiten tres niveles: actividad, tarea y subtarea.';
    END IF;
    IF v_ancestor_id = NEW.id THEN
      RAISE EXCEPTION 'La jerarquía no puede contener ciclos.';
    END IF;

    SELECT parent_task_id, project_id, phase_id INTO v_ancestor
      FROM public.project_tasks
     WHERE id = v_ancestor_id
       FOR NO KEY UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'El elemento superior no existe.';
    END IF;
    IF v_ancestor.project_id <> NEW.project_id OR v_ancestor.phase_id IS DISTINCT FROM NEW.phase_id THEN
      RAISE EXCEPTION 'El elemento superior debe pertenecer al mismo proyecto y fase.';
    END IF;
    v_ancestor_id := v_ancestor.parent_task_id;
  END LOOP;

  IF TG_OP = 'UPDATE' THEN
    IF EXISTS (
      SELECT 1 FROM public.project_tasks child
       WHERE child.parent_task_id = NEW.id
         AND (v_depth = 2 OR child.project_id <> NEW.project_id OR child.phase_id IS DISTINCT FROM NEW.phase_id)
    ) THEN
      RAISE EXCEPTION 'El cambio dejaría descendientes fuera de la jerarquía del proyecto y fase.';
    END IF;
    IF v_depth = 1 AND EXISTS (
      SELECT 1 FROM public.project_tasks child
      JOIN public.project_tasks grandchild ON grandchild.parent_task_id = child.id
       WHERE child.parent_task_id = NEW.id
    ) THEN
      RAISE EXCEPTION 'El cambio excedería los tres niveles de la jerarquía.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_parent_task_progress()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_parent_ids uuid[];
  v_parent_id uuid;
  v_progress integer;
  v_status text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_parent_ids := ARRAY[NEW.parent_task_id];
  ELSIF TG_OP = 'DELETE' THEN
    v_parent_ids := ARRAY[OLD.parent_task_id];
  ELSE
    v_parent_ids := ARRAY[OLD.parent_task_id, NEW.parent_task_id];
  END IF;

  FOR v_parent_id IN
    SELECT DISTINCT parent_id FROM unnest(v_parent_ids) AS parents(parent_id)
     WHERE parent_id IS NOT NULL ORDER BY parent_id
  LOOP
    -- Serialize sibling updates before reading the latest progress.
    PERFORM 1 FROM public.project_tasks WHERE id = v_parent_id FOR NO KEY UPDATE;
    IF NOT FOUND THEN CONTINUE; END IF;

    SELECT CASE
             WHEN bool_and(child.progress = 100) THEN 100
             ELSE LEAST(99, ROUND(AVG(child.progress))::integer)
           END
      INTO v_progress
      FROM (
        SELECT CASE WHEN status = 'Completada' THEN 100 ELSE progress_percent END AS progress
          FROM public.project_tasks
         WHERE parent_task_id = v_parent_id
      ) child
    HAVING COUNT(*) > 0;

    IF NOT FOUND THEN CONTINUE; END IF;
    v_status := CASE v_progress
      WHEN 0 THEN 'Pendiente'
      WHEN 100 THEN 'Completada'
      ELSE 'En Progreso'
    END;

    UPDATE public.project_tasks
       SET progress_percent = v_progress,
           status = v_status
     WHERE id = v_parent_id
       AND (progress_percent IS DISTINCT FROM v_progress OR status IS DISTINCT FROM v_status);
  END LOOP;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_parent_task_progress ON public.project_tasks;
CREATE TRIGGER trg_sync_parent_task_progress
  AFTER INSERT OR UPDATE OF progress_percent, status, parent_task_id OR DELETE ON public.project_tasks
  FOR EACH ROW EXECUTE FUNCTION public.sync_parent_task_progress();
