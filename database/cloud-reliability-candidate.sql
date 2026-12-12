-- 8.10.4 candidate. Additive migration; no production execution without approval.
begin;
-- Preserve a small non-content deletion marker so old clients cannot resurrect a backup.
create table gym_cloud_private.deleted_backups(
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null check(revision>0),
 deleted_at timestamptz not null default clock_timestamp()
);
alter table gym_cloud_private.deleted_backups enable row level security;
revoke all on gym_cloud_private.deleted_backups from public,anon,authenticated;
-- Preserve the audited 8.10.3 validation implementation, but make it internal only.
alter function gym_cloud_private.write_backup(bigint,jsonb) rename to write_backup_8103_impl;
revoke all on function gym_cloud_private.write_backup_8103_impl(bigint,jsonb) from public,anon,authenticated;
create function gym_cloud_private.write_backup(p_expected bigint,p_patch jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=gym_cloud_private.owner_id(); v bigint; result jsonb;
begin
 perform pg_advisory_xact_lock(8103,1);
 select revision into v from gym_cloud_private.deleted_backups where user_id=u;
 if found then return jsonb_build_object('status','conflict','revision',v); end if;
 result:=gym_cloud_private.write_backup_8103_impl(p_expected,p_patch);
 if result->>'status'='ok' then return result||(select jsonb_build_object('saved_at',updated_at,'bytes',bytes) from gym_cloud_private.backups where user_id=u); end if;
 return result;
end $$;
create or replace function public.gym_cloud_write(p_expected bigint,p_patch jsonb) returns jsonb language sql security invoker set search_path='' as $$ select gym_cloud_private.write_backup(p_expected,p_patch) $$;
create function gym_cloud_private.require_recent_session() returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=gym_cloud_private.owner_id();
begin
 if not exists(select 1 from auth.sessions s where s.user_id=u and s.id::text=auth.jwt()->>'session_id' and s.created_at between clock_timestamp()-interval '5 minutes' and clock_timestamp()) then
   raise exception 'Connexion récente requise' using errcode='28000';
 end if;
 return u;
end $$;
create function gym_cloud_private.backup_status() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=gym_cloud_private.owner_id(); r gym_cloud_private.backups%rowtype; d gym_cloud_private.deleted_backups%rowtype; total bigint; physical bigint; spent bigint; pct numeric; transfer numeric;
begin
 select * into r from gym_cloud_private.backups where user_id=u;
 select * into d from gym_cloud_private.deleted_backups where user_id=u;
 select coalesce(sum(bytes),0) into total from gym_cloud_private.backups;
 physical:=pg_database_size(current_database());
 select case when month=date_trunc('month',now() at time zone 'UTC')::date then bytes else 0 end into spent from gym_cloud_private.egress_budget where id=true;
 pct:=100*greatest(total::numeric/350000000,physical::numeric/425000000);
 transfer:=100*coalesce(spent,0)::numeric/2000000000;
 return jsonb_build_object('status',case when d.user_id is not null then 'deleted' when r.user_id is not null then 'active' else 'empty' end,
 'revision',coalesce(d.revision,r.revision,0),'bytes',coalesce(r.bytes,0),'limit_bytes',524288,
 'saved_at',r.updated_at,'deleted_at',d.deleted_at,
 'storage_band',case when pct>=100 then 100 when pct>=95 then 95 when pct>=85 then 85 when pct>=70 then 70 else 0 end,
 'egress_band',case when transfer>=100 then 100 when transfer>=95 then 95 when transfer>=85 then 85 when transfer>=70 then 70 else 0 end);
end $$;
create function gym_cloud_private.delete_backup(p_expected bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=gym_cloud_private.require_recent_session(); v bigint; d bigint;
begin
 if p_expected is null or p_expected<0 then return jsonb_build_object('status','invalid'); end if;
 perform pg_advisory_xact_lock(8103,1);
 select revision into d from gym_cloud_private.deleted_backups where user_id=u;
 if found then return jsonb_build_object('status','deleted','revision',d); end if;
 select revision into v from gym_cloud_private.backups where user_id=u;
 v:=coalesce(v,0);
 if v<>p_expected then return jsonb_build_object('status','conflict','revision',v); end if;
 insert into gym_cloud_private.deleted_backups(user_id,revision) values(u,v+1);
 delete from gym_cloud_private.backups where user_id=u;
 return jsonb_build_object('status','deleted','revision',v+1);
end $$;
create function gym_cloud_private.reenable_backup(p_expected bigint,p_payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=gym_cloud_private.require_recent_session(); v bigint; result jsonb;
begin
 perform pg_advisory_xact_lock(8103,1);
 select revision into v from gym_cloud_private.deleted_backups where user_id=u;
 if not found or p_expected is distinct from v then return jsonb_build_object('status','conflict','revision',coalesce(v,(select revision from gym_cloud_private.backups where user_id=u),0)); end if;
 -- Existing validation and limits are reused; the marker remains until a full write succeeds.
 result:=gym_cloud_private.write_backup_8103_impl(0,p_payload);
 if result->>'status' is distinct from 'ok' then return result; end if;
 update gym_cloud_private.backups set revision=v+1 where user_id=u;
 delete from gym_cloud_private.deleted_backups where user_id=u;
 return result||jsonb_build_object('revision',v+1)||(select jsonb_build_object('saved_at',updated_at,'bytes',bytes) from gym_cloud_private.backups where user_id=u);
end $$;
create function public.gym_cloud_status() returns jsonb language sql security invoker set search_path='' as $$ select gym_cloud_private.backup_status() $$;
create function public.gym_cloud_delete(p_expected bigint) returns jsonb language sql security invoker set search_path='' as $$ select gym_cloud_private.delete_backup(p_expected) $$;
create function public.gym_cloud_reenable(p_expected bigint,p_payload jsonb) returns jsonb language sql security invoker set search_path='' as $$ select gym_cloud_private.reenable_backup(p_expected,p_payload) $$;
revoke all on function gym_cloud_private.require_recent_session() from public,anon,authenticated;
revoke all on function gym_cloud_private.write_backup(bigint,jsonb),gym_cloud_private.backup_status(),gym_cloud_private.delete_backup(bigint),gym_cloud_private.reenable_backup(bigint,jsonb),public.gym_cloud_write(bigint,jsonb),public.gym_cloud_status(),public.gym_cloud_delete(bigint),public.gym_cloud_reenable(bigint,jsonb) from public,anon,authenticated;
grant execute on function gym_cloud_private.write_backup(bigint,jsonb),gym_cloud_private.backup_status(),gym_cloud_private.delete_backup(bigint),gym_cloud_private.reenable_backup(bigint,jsonb),public.gym_cloud_write(bigint,jsonb),public.gym_cloud_status(),public.gym_cloud_delete(bigint),public.gym_cloud_reenable(bigint,jsonb) to authenticated;
-- Preserve exactly the existing archive policy semantics, evaluating identity once per query.
alter policy archive_read on public.gym_rank_archive using ((user_id=(select auth.uid())) or exists(select 1 from public.gym_profiles p where p.id=gym_rank_archive.user_id and p.showcase));
commit;
