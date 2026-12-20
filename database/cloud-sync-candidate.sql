-- Candidate only; test on disposable PostgreSQL before production approval.
begin;
create schema gym_cloud_private;
revoke all on schema gym_cloud_private from public,anon,authenticated;
grant usage on schema gym_cloud_private to authenticated;
create table gym_cloud_private.backups(
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null check(revision>0), payload jsonb not null,
 last_patch_sha bytea not null check(octet_length(last_patch_sha)=32),
 bytes integer not null check(bytes between 1 and 524288), updated_at timestamptz not null default now()
);
alter table gym_cloud_private.backups enable row level security;
create policy cloud_owner_read on gym_cloud_private.backups for select to authenticated using ((select auth.uid())=user_id);
revoke all on gym_cloud_private.backups from public,anon,authenticated;
-- One rolling monthly counter, no per-request log or growing history.
create table gym_cloud_private.egress_budget(id boolean primary key check(id), month date not null, bytes bigint not null check(bytes>=0));
alter table gym_cloud_private.egress_budget enable row level security;
revoke all on gym_cloud_private.egress_budget from public,anon,authenticated;
insert into gym_cloud_private.egress_budget values(true,date_trunc('month',now() at time zone 'UTC')::date,0);
create function gym_cloud_private.owner_id() returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from auth.sessions s where s.user_id=u and s.id::text=auth.jwt()->>'session_id') then raise exception 'Session invalide' using errcode='28000'; end if;
 return u;
end $$;
create function gym_cloud_private.read_backup(p_known bigint default null,p_metadata_only boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=gym_cloud_private.owner_id(); r gym_cloud_private.backups%rowtype; m date:=date_trunc('month',now() at time zone 'UTC')::date; spent bigint; charge bigint;
begin
 select * into r from gym_cloud_private.backups where user_id=u;
 if not found then return jsonb_build_object('status','empty','revision',0); end if;
 if p_known=r.revision then return jsonb_build_object('status','unchanged','revision',r.revision); end if;
 if p_metadata_only is true then return jsonb_build_object('status','changed','revision',r.revision); end if;
 charge:=r.bytes+2048;
 select case when month=m then bytes else 0 end into spent from gym_cloud_private.egress_budget where id=true for update;
 if spent+charge>2000000000 then return jsonb_build_object('status','quota','revision',r.revision,'quota',100); end if;
 update gym_cloud_private.egress_budget set month=m,bytes=spent+charge where id=true;
 return jsonb_build_object('status','ok','revision',r.revision,'payload',r.payload);
end $$;
create function gym_cloud_private.write_backup(p_expected bigint,p_patch jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=gym_cloud_private.owner_id(); r gym_cloud_private.backups%rowtype; merged jsonb; n integer; old_n integer; rev bigint; total bigint; db_bytes bigint; quota integer; patch_sha bytea; retry_seconds integer;
begin
 if p_expected is null or p_expected<0 or p_patch is null or jsonb_typeof(p_patch)<>'object' or p_patch='{}'::jsonb or octet_length(p_patch::text)>524288 then return jsonb_build_object('status','invalid'); end if;
 if exists(select 1 from jsonb_each(p_patch) e(k,v) where k not in ('program','profile','history','nutrition','metrics','custom') or jsonb_typeof(v)<>'object')
 or p_patch::text ~* '"(photos|nutritionPhotos|access_token|refresh_token|password|token|email|chatRead|messages|rankFriends|avatarSyncPending|cloudSync)"[[:space:]]*:'
 or p_patch::text ~* 'data:[[:space:]]*(image|video|audio|application)/' then return jsonb_build_object('status','invalid'); end if;
 if exists(select 1 from jsonb_each(p_patch) e(k,v), lateral jsonb_object_keys(v) f(name) where not (name=any(case k
 when 'program' then array['program','flexSessions']
 when 'profile' then array['name','age','height','weight','targetWeight','goal','level','equipment','equipmentChoices','sessionLength','smartFrequency','frequency','hours','restDays','smartOnboarding','setupComplete','calories','protein','waterGoal','avatar','avatarColor','theme','appearance','sound','motion','haptics','skeleton','keepAwake','notifications','celebrations','homeHidden','audio','performanceMode','progressSameLoad']
 when 'history' then array['history']
 when 'nutrition' then array['food','water','nutritionFoods','nutritionMeals','nutritionPortions','nutritionFavorites']
 when 'metrics' then array['weights','measures']
 when 'custom' then array['favorites','sharedPrograms','coach2'] end))) then return jsonb_build_object('status','invalid'); end if;
 perform pg_advisory_xact_lock(8103,1);
 select * into r from gym_cloud_private.backups where user_id=u;
 rev:=coalesce(r.revision,0); old_n:=coalesce(r.bytes,0);
 patch_sha:=sha256(convert_to(p_patch::text,'UTF8'));
 -- A lost response can be replayed only for the identical patch and exact predecessor.
 if rev>0 and p_expected=rev-1 and r.last_patch_sha=patch_sha then return jsonb_build_object('status','ok','revision',rev); end if;
 if p_expected<>rev then return jsonb_build_object('status','conflict','revision',rev); end if;
 merged:=coalesce(r.payload,'{}'::jsonb)||p_patch;
 if not (merged ?& array['program','profile','history','nutrition','metrics','custom']) or
 jsonb_typeof(merged->'program'->'program') is distinct from 'array' or
 jsonb_typeof(merged->'history'->'history') is distinct from 'array' or
 jsonb_typeof(merged->'nutrition'->'food') is distinct from 'array' or
 jsonb_typeof(merged->'metrics'->'weights') is distinct from 'array' or
 merged->'profile'->'setupComplete' is distinct from 'true'::jsonb then return jsonb_build_object('status','invalid'); end if;
 if jsonb_array_length(merged->'program'->'program')<>7 then return jsonb_build_object('status','invalid'); end if;
 if exists(select 1 from jsonb_array_elements(merged->'program'->'program') d where jsonb_typeof(d) is distinct from 'object' or jsonb_typeof(d->'day') is distinct from 'string' or jsonb_typeof(d->'name') is distinct from 'string' or jsonb_typeof(d->'ex') is distinct from 'array') then return jsonb_build_object('status','invalid'); end if;
 if not exists(select 1 from jsonb_array_elements(merged->'program'->'program') d where jsonb_array_length(d->'ex')>0) then return jsonb_build_object('status','invalid'); end if;
 if exists(select 1 from jsonb_array_elements(merged->'program'->'program') d, lateral jsonb_array_elements(d->'ex') e where jsonb_typeof(e) is distinct from 'object' or jsonb_typeof(e->'id') is distinct from 'string' or jsonb_typeof(e->'n') is distinct from 'string' or coalesce(e->>'s','') !~ '^[0-9]{1,3}$') then return jsonb_build_object('status','invalid'); end if;
 if exists(select 1 from jsonb_array_elements(merged->'history'->'history') h where jsonb_typeof(h) is distinct from 'object' or jsonb_typeof(h->'ex') is distinct from 'array' or jsonb_typeof(h->'sets') is distinct from 'object' or coalesce(h->>'date','') !~ '^\d{4}-\d{2}-\d{2}$' or (h ? 'rankOwner' and h->>'rankOwner' is distinct from u::text)) then return jsonb_build_object('status','invalid'); end if;
 if exists(select 1 from jsonb_array_elements(merged->'nutrition'->'food') f where jsonb_typeof(f) is distinct from 'object' or jsonb_typeof(f->'name') is distinct from 'string' or coalesce(f->>'date','') !~ '^\d{4}-\d{2}-\d{2}$') then return jsonb_build_object('status','invalid'); end if;
 if merged::text ~* '"(__proto__|prototype|constructor)"[[:space:]]*:' then return jsonb_build_object('status','invalid'); end if;
 n:=octet_length(merged::text);
 select coalesce(sum(bytes),0) into total from gym_cloud_private.backups;
 db_bytes:=pg_database_size(current_database());
 quota:=least(100,ceil(100*greatest(n::numeric/524288,(total-old_n+n)::numeric/350000000,db_bytes::numeric/425000000))::integer);
 if n>524288 or total-old_n+n>350000000 or db_bytes>=425000000 then return jsonb_build_object('status','quota','quota',100); end if;
 if rev>0 then retry_seconds:=ceil(extract(epoch from (r.updated_at+interval '30 seconds'-clock_timestamp())))::integer; if retry_seconds>0 then return jsonb_build_object('status','rate','retry_after',retry_seconds); end if; end if;
 insert into gym_cloud_private.backups(user_id,revision,payload,bytes,last_patch_sha,updated_at) values(u,rev+1,merged,n,patch_sha,clock_timestamp())
 on conflict(user_id) do update set revision=excluded.revision,payload=excluded.payload,bytes=excluded.bytes,last_patch_sha=excluded.last_patch_sha,updated_at=excluded.updated_at;
 return jsonb_build_object('status','ok','revision',rev+1,'quota',quota);
end $$;
create function public.gym_cloud_read(p_known bigint default null,p_metadata_only boolean default false) returns jsonb language sql security invoker set search_path='' as $$ select gym_cloud_private.read_backup(p_known,p_metadata_only) $$;
create function public.gym_cloud_write(p_expected bigint,p_patch jsonb) returns jsonb language sql security invoker set search_path='' as $$ select gym_cloud_private.write_backup(p_expected,p_patch) $$;
revoke all on function gym_cloud_private.owner_id() from public,anon,authenticated;
revoke all on function gym_cloud_private.read_backup(bigint,boolean),gym_cloud_private.write_backup(bigint,jsonb),public.gym_cloud_read(bigint,boolean),public.gym_cloud_write(bigint,jsonb) from public,anon,authenticated;
grant execute on function gym_cloud_private.read_backup(bigint,boolean),gym_cloud_private.write_backup(bigint,jsonb),public.gym_cloud_read(bigint,boolean),public.gym_cloud_write(bigint,jsonb) to authenticated;
commit;
