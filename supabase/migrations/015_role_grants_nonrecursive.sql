-- Break the role_grants RLS self-reference without changing who is authorized.
-- Apply only through the project's database owner. No user rows are modified.
BEGIN;

CREATE SCHEMA IF NOT EXISTS hyfe_private;

CREATE OR REPLACE FUNCTION hyfe_private.current_user_is_operator()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
SET row_security = off
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.role_grants AS rg
    WHERE rg.user_id = (SELECT auth.uid())
      AND rg.role = 'operator'
      AND rg.revoked_at IS NULL
  );
$$;

REVOKE ALL ON FUNCTION hyfe_private.current_user_is_operator() FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA hyfe_private TO authenticated;
GRANT EXECUTE ON FUNCTION hyfe_private.current_user_is_operator() TO authenticated;

ALTER POLICY role_grants_operator_all ON public.role_grants
  TO authenticated
  USING ((SELECT hyfe_private.current_user_is_operator()))
  WITH CHECK ((SELECT hyfe_private.current_user_is_operator()));

COMMIT;
