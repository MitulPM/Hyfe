-- Read-only, bounded operator queue. Existing review procedures remain the only
-- authorization for grants; the original projection stays for older clients.
BEGIN;
CREATE INDEX workspace_role_requests_queue_order_idx ON public.workspace_role_requests
 ((CASE WHEN state='pending' THEN 0 ELSE 1 END),requested_at,user_id,requested_role);
CREATE INDEX workspace_role_reviews_latest_idx ON public.workspace_role_reviews
 (user_id,requested_role,created_at DESC,id DESC);
CREATE FUNCTION public.list_workspace_access_page(
 p_state text DEFAULT 'all',p_role text DEFAULT 'all',p_after_rank integer DEFAULT NULL,
 p_after_at timestamptz DEFAULT NULL,p_after_user uuid DEFAULT NULL,p_after_role text DEFAULT NULL,
 p_limit integer DEFAULT 26)
RETURNS TABLE(user_id uuid,requested_role text,requested_at timestamptz,state text,reviewed_at timestamptz,display_name text,identity_kind text,queue_rank integer,last_decision text,last_reason text,last_decided_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT coalesce(hyfe_private.adult_attested(),false) OR NOT coalesce(hyfe_private.current_user_is_operator(),false) THEN
  RAISE EXCEPTION 'Independent authorized operator required' USING ERRCODE='42501';
 END IF;
 IF p_state IS NULL OR p_state NOT IN('all','pending','approved','denied','revoked') OR p_role IS NULL OR p_role NOT IN('all','organizer','recruiter','sponsor') OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 51 THEN
  RAISE EXCEPTION 'Invalid queue filter or page size' USING ERRCODE='22023';
 END IF;
 IF num_nonnulls(p_after_rank,p_after_at,p_after_user,p_after_role) NOT IN(0,4) OR (p_after_rank IS NOT NULL AND (p_after_rank NOT IN(0,1) OR p_after_role NOT IN('organizer','recruiter','sponsor'))) THEN
  RAISE EXCEPTION 'Invalid queue cursor' USING ERRCODE='22023';
 END IF;
 RETURN QUERY
 SELECT r.user_id,r.requested_role,r.requested_at,r.state,r.reviewed_at,p.display_name,p.identity_kind,
  CASE WHEN r.state='pending' THEN 0 ELSE 1 END,a.decision,a.reason,a.created_at
 FROM public.workspace_role_requests r
 JOIN public.profiles p ON p.id=r.user_id
 LEFT JOIN LATERAL (
  SELECT v.decision,v.reason,v.created_at FROM public.workspace_role_reviews v
  WHERE v.user_id=r.user_id AND v.requested_role=r.requested_role
  ORDER BY v.created_at DESC,v.id DESC LIMIT 1
 ) a ON true
 WHERE (p_state='all' OR r.state=p_state) AND (p_role='all' OR r.requested_role=p_role)
 AND (p_after_rank IS NULL OR (CASE WHEN r.state='pending' THEN 0 ELSE 1 END,r.requested_at,r.user_id,r.requested_role)>(p_after_rank,p_after_at,p_after_user,p_after_role))
 ORDER BY CASE WHEN r.state='pending' THEN 0 ELSE 1 END,r.requested_at,r.user_id,r.requested_role
 LIMIT p_limit;
END; $$;
REVOKE ALL ON FUNCTION public.list_workspace_access_page(text,text,integer,timestamptz,uuid,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_workspace_access_page(text,text,integer,timestamptz,uuid,text,integer) TO authenticated;
COMMIT;
