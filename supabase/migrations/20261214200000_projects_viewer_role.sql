-- Los permisos de los roles existentes se acumulan. Visor se limita a Proyectos
-- cuando es el único rol asignado al usuario.
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_no_viewer;

CREATE OR REPLACE FUNCTION public.is_projects_viewer()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT public.has_role(auth.uid(), 'viewer') AND NOT public.has_any_role(auth.uid());
$$;

REVOKE EXECUTE ON FUNCTION public.is_projects_viewer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_projects_viewer() TO authenticated;

DO $$
DECLARE
  target record;
  read_scope text;
BEGIN
  FOR target IN
    SELECT schemaname, tablename
    FROM pg_tables
    WHERE rowsecurity AND (schemaname = 'public' OR (schemaname = 'storage' AND tablename = 'objects'))
  LOOP
    read_scope := CASE
      WHEN target.schemaname = 'storage' THEN 'bucket_id = ''project-documents'''
      WHEN target.tablename IN ('user_roles', 'user_silos') THEN 'user_id = (SELECT auth.uid())'
      WHEN target.tablename = 'profiles' THEN
        'user_id = (SELECT auth.uid())
         OR user_id IN (SELECT assignee_id FROM public.project_tasks)
         OR user_id IN (SELECT user_id FROM public.project_task_assignees)'
      WHEN target.tablename IN (
        'projects', 'project_phases', 'project_tasks', 'project_task_assignees',
        'project_documents', 'project_ishikawa', 'project_ishikawa_causas',
        'phase_gate_checklist', 'riesgos', 'hitos', 'dependencias', 'objetivos_estrategicos'
      ) THEN 'true'
      ELSE NULL
    END;

    IF read_scope IS NULL THEN
      EXECUTE format('CREATE POLICY projects_viewer_module ON %I.%I AS RESTRICTIVE
        TO authenticated USING (NOT (SELECT public.is_projects_viewer()))', target.schemaname, target.tablename);
    ELSE
      IF read_scope <> 'true' THEN
        EXECUTE format('CREATE POLICY projects_viewer_read ON %I.%I AS RESTRICTIVE
          FOR SELECT TO authenticated USING (NOT (SELECT public.is_projects_viewer()) OR (%s))',
          target.schemaname, target.tablename, read_scope);
      END IF;
      EXECUTE format('CREATE POLICY projects_viewer_insert ON %I.%I AS RESTRICTIVE
        FOR INSERT TO authenticated WITH CHECK (NOT (SELECT public.is_projects_viewer()))', target.schemaname, target.tablename);
      EXECUTE format('CREATE POLICY projects_viewer_update ON %I.%I AS RESTRICTIVE
        FOR UPDATE TO authenticated USING (NOT (SELECT public.is_projects_viewer()))', target.schemaname, target.tablename);
      EXECUTE format('CREATE POLICY projects_viewer_delete ON %I.%I AS RESTRICTIVE
        FOR DELETE TO authenticated USING (NOT (SELECT public.is_projects_viewer()))', target.schemaname, target.tablename);
    END IF;
  END LOOP;
END $$;

-- Estas funciones consultan perfiles con los permisos de su propietario.
CREATE OR REPLACE FUNCTION public.list_user_directory()
RETURNS TABLE(user_id uuid, full_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT p.user_id, p.full_name
  FROM public.profiles p
  WHERE NOT (SELECT public.is_projects_viewer())
  ORDER BY p.full_name;
$$;

CREATE OR REPLACE FUNCTION public.get_user_silo(_user_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT p.silo::text
  FROM public.profiles p
  WHERE p.user_id = _user_id
    AND (_user_id = (SELECT auth.uid()) OR NOT (SELECT public.is_projects_viewer()))
  LIMIT 1;
$$;
