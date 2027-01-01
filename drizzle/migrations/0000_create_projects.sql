CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  client_request text NOT NULL CHECK (char_length(client_request) BETWEEN 1 AND 20000),
  requirements jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(requirements) = 'array'),
  brief jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(brief) = 'object'),
  deliverables jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(deliverables) = 'array'),
  questions jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(questions) = 'array'),
  discarded_count integer NOT NULL DEFAULT 0,
  confirmed_count integer GENERATED ALWAYS AS (jsonb_array_length(jsonb_path_query_array(requirements, '$[*] ? (@.status == "confirmed")'))) STORED,
  unclear_count integer GENERATED ALWAYS AS (jsonb_array_length(jsonb_path_query_array(requirements, '$[*] ? (@.status == "unclear")'))) STORED,
  missing_count integer GENERATED ALWAYS AS (jsonb_array_length(jsonb_path_query_array(requirements, '$[*] ? (@.status == "missing")'))) STORED,
  pending_question_count integer GENERATED ALWAYS AS (jsonb_array_length(jsonb_path_query_array(questions, '$[*] ? (@.answered == false)'))) STORED,
  deliverable_count integer GENERATED ALWAYS AS (jsonb_array_length(jsonb_path_query_array(deliverables, '$[*]'))) STORED,
  deliverable_done_count integer GENERATED ALWAYS AS (jsonb_array_length(jsonb_path_query_array(deliverables, '$[*] ? (@.done == true)'))) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX projects_user_id_updated_at_idx ON public.projects (user_id, updated_at DESC, id DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can view their projects" ON public.projects
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can create their projects" ON public.projects
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can update their projects" ON public.projects
  FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners can delete their projects" ON public.projects
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE FUNCTION public.set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM public, anon, authenticated;

CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE FUNCTION public.project_stats()
RETURNS TABLE (total_briefs bigint, confirmed_requirements bigint, pending_questions bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT count(*), coalesce(sum(confirmed_count), 0)::bigint, coalesce(sum(pending_question_count), 0)::bigint
  FROM public.projects
  WHERE user_id = (SELECT auth.uid());
$$;
REVOKE EXECUTE ON FUNCTION public.project_stats() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.project_stats() TO authenticated, service_role;