-- Read-only inventory of the owner's existing Supabase project before any
-- promotion. This returns schema and grant definitions, never user rows.
BEGIN READ ONLY;
SELECT jsonb_build_object(
 'server_version',current_setting('server_version'),
 'schemas',coalesce((SELECT jsonb_agg(nspname ORDER BY nspname) FROM pg_namespace WHERE nspname IN ('public','hyfe_private','supabase_migrations','auth','storage','extensions')),'[]'),
 'tables',coalesce((SELECT jsonb_agg(jsonb_build_object('name',c.relname,'schema',n.nspname,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity) ORDER BY n.nspname,c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('public','hyfe_private') AND c.relkind IN ('r','p','v','m')),'[]'),
 'columns',coalesce((SELECT jsonb_agg(jsonb_build_object('table',table_name,'column',column_name,'type',data_type,'nullable',is_nullable) ORDER BY table_schema,table_name,ordinal_position) FROM information_schema.columns WHERE table_schema='public'),'[]'),
 'constraints',coalesce((SELECT jsonb_agg(jsonb_build_object('table',c.relname,'name',co.conname,'definition',pg_get_constraintdef(co.oid)) ORDER BY c.relname,co.conname) FROM pg_constraint co JOIN pg_class c ON c.oid=co.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public'),'[]'),
 'functions',coalesce((SELECT jsonb_agg(jsonb_build_object('schema',n.nspname,'name',p.proname,'args',pg_get_function_identity_arguments(p.oid),'definer',p.prosecdef,'sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')) ORDER BY n.nspname,p.proname,pg_get_function_identity_arguments(p.oid)) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','hyfe_private') AND p.prokind IN ('f','p')),'[]'),
 'policies',coalesce((SELECT jsonb_agg(to_jsonb(p) ORDER BY schemaname,tablename,policyname) FROM pg_policies p WHERE schemaname IN ('public','hyfe_private')),'[]'),
 'migration_history_table_exists',to_regclass('supabase_migrations.schema_migrations') IS NOT NULL
) AS hyfe_hosted_inventory;
COMMIT;
