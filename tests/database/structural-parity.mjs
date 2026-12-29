// Compare meaningful constraints, indexes and RLS policies across PostgreSQL
// versions. PG18 named NOT NULL catalog rows are already covered by columns.
export const catalogQuery=`select jsonb_build_object(
'constraints',(select jsonb_agg(jsonb_build_object('name',c.conname,'table',r.relname,'type',c.contype,'definition',pg_get_constraintdef(c.oid))) from pg_constraint c join pg_class r on r.oid=c.conrelid join pg_namespace n on n.oid=r.relnamespace where n.nspname='public' and c.contype<>'n'),
'indexes',(select jsonb_agg(jsonb_build_object('table',tablename,'name',indexname,'definition',indexdef)) from pg_indexes where schemaname='public'),
'policies',(select jsonb_agg(jsonb_build_object('table',tablename,'name',policyname,'cmd',cmd,'roles',roles,'permissive',permissive,'qual',qual,'check',with_check)) from pg_policies where schemaname='public')) as catalog`;
const norm=s=>String(s??"").replace(/\s+/g," ").replaceAll("public.","").trim();
function keys(kind,rows){
 if(kind==="constraints")return rows.filter(x=>x.type!=="n"&&!/^NOT NULL/.test(x.definition)).map(x=>[norm(x.table),norm(x.definition)].join(" "));
 if(kind==="indexes")return rows.map(x=>[norm(x.table??x.tablename),norm(x.definition??x.indexdef).replace(/^CREATE (UNIQUE )?INDEX \S+ ON /,(_,u)=>"CREATE "+(u??"")+"INDEX ON ")].join(" "));
 return rows.map(x=>[x.table??x.tablename,x.name??x.policyname,x.cmd,JSON.stringify([...x.roles].sort()),x.permissive??"PERMISSIVE",norm(x.qual),norm(x.check??x.with_check)].join(" "));
}
export function compareStructures(reference,candidate){
 const issues=[];
 for(const kind of ["constraints","indexes","policies"]){
  const expected=keys(kind,reference[kind]).sort(),actual=keys(kind,candidate[kind]).sort();
  const a=new Set(expected),b=new Set(actual);
  const missing=expected.filter(x=>!b.has(x)),extra=actual.filter(x=>!a.has(x));
  if(missing.length||extra.length||actual.length!==expected.length)issues.push({kind,missing,extra,referenceCount:expected.length,candidateCount:actual.length});
 }
 return issues;
}
export function legacyLifecycleFixture(sql){
 // Explicit known legacy schema only. Never execute DDL copied from a backup.
 return sql(`DROP INDEX IF EXISTS public.uq_registrations_active;
 ALTER TABLE public.registrations ADD CONSTRAINT registrations_event_id_user_id_key UNIQUE(event_id,user_id);
 ALTER TABLE public.conversation_participants ADD CONSTRAINT conversation_participants_conversation_id_user_id_key UNIQUE(conversation_id,user_id);
 CREATE POLICY sponsor_roi_owner_insert ON public.sponsor_roi FOR INSERT TO authenticated WITH CHECK(EXISTS(SELECT 1 FROM public.events e WHERE e.id=sponsor_roi.event_id AND e.owner_id=auth.uid()));
 CREATE POLICY sponsor_roi_owner_update ON public.sponsor_roi FOR UPDATE TO authenticated USING(EXISTS(SELECT 1 FROM public.events e WHERE e.id=sponsor_roi.event_id AND e.owner_id=auth.uid())) WITH CHECK(EXISTS(SELECT 1 FROM public.events e WHERE e.id=sponsor_roi.event_id AND e.owner_id=auth.uid()));`);
}
