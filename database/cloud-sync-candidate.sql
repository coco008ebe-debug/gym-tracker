-- Candidate only; test on disposable PostgreSQL before production approval.
begin;
create schema gym_cloud_private;
revoke all on schema gym_cloud_private from public,anon,authenticated;
grant usage on schema gym_cloud_private to authenticated;
create table gym_cloud_private.backups(
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null check(revision>0), payload jsonb not null,
 bytes integer not null check(bytes between 1 and 524288), updated_at timestamptz not null default now()
);
alter table gym_cloud_private.backups enable row level security;
create policy cloud_owner_read on gym_cloud_private.backups for select to authenticated using ((select auth.uid())=user_id);
revoke all on gym_cloud_private.backups from public,anon,authenticated;
create function gym_cloud_private.owner_id() returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from auth.sessions s where s.user_id=u and s.id::text=auth.jwt()->>'session_id') then raise exception 'Session invalide' using errcode='28000'; end if;
 return u;
end $$;
create function gym_cloud_private.read_backup(p_known bigint default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=gym_cloud_private.owner_id(); r gym_cloud_private.backups%rowtype;
begin
 select * into r from gym_cloud_private.backups where user_id=u;
 if not found then return jsonb_build_object('status','empty','revision',0); end if;
 if p_known=r.revision then return jsonb_build_object('status','unchanged','revision',r.revision); end if;
 return jsonb_build_object('status','ok','revision',r.revision,'payload',r.payload);
end $$;
create function gym_cloud_private.write_backup(p_expected bigint,p_patch jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=gym_cloud_private.owner_id(); r gym_cloud_private.backups%rowtype; merged jsonb; n integer; old_n integer; rev bigint; total bigint; db_bytes bigint; quota integer;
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
 if p_expected<>rev then return jsonb_build_object('status','conflict','revision',rev); end if;
 merged:=coalesce(r.payload,'{}'::jsonb)||p_patch;
 if not (merged ?& array['program','profile','history','nutrition','metrics','custom']) or
 jsonb_typeof(merged->'program'->'program') is distinct from 'array' or
 jsonb_typeof(merged->'history'->'history') is distinct from 'array' or
 jsonb_typeof(merged->'nutrition'->'food') is distinct from 'array' or
 jsonb_typeof(merged->'metrics'->'weights') is distinct from 'array' or
 merged->'profile'->'setupComplete' is distinct from 'true'::jsonb then return jsonb_build_object('status','invalid'); end if;
 if jsonb_array_length(merged->'program'->'program')<>7 then return jsonb_build_object('status','invalid'); end if;
 n:=octet_length(merged::text);
 select coalesce(sum(bytes),0) into total from gym_cloud_private.backups;
 db_bytes:=pg_database_size(current_database());
 quota:=least(100,ceil(100*greatest(n::numeric/524288,(total-old_n+n)::numeric/350000000,db_bytes::numeric/425000000))::integer);
 if n>524288 or total-old_n+n>350000000 or db_bytes>=425000000 then return jsonb_build_object('status','quota','quota',100); end if;
 insert into gym_cloud_private.backups(user_id,revision,payload,bytes) values(u,rev+1,merged,n)
 on conflict(user_id) do update set revision=excluded.revision,payload=excluded.payload,bytes=excluded.bytes,updated_at=now();
 return jsonb_build_object('status','ok','revision',rev+1,'quota',quota);
end $$;
create function public.gym_cloud_read(p_known bigint default null) returns jsonb language sql security invoker set search_path='' as $$ select gym_cloud_private.read_backup(p_known) $$;
create function public.gym_cloud_write(p_expected bigint,p_patch jsonb) returns jsonb language sql security invoker set search_path='' as $$ select gym_cloud_private.write_backup(p_expected,p_patch) $$;
revoke all on function gym_cloud_private.owner_id() from public,anon,authenticated;
revoke all on function gym_cloud_private.read_backup(bigint),gym_cloud_private.write_backup(bigint,jsonb),public.gym_cloud_read(bigint),public.gym_cloud_write(bigint,jsonb) from public,anon,authenticated;
grant execute on function gym_cloud_private.read_backup(bigint),gym_cloud_private.write_backup(bigint,jsonb),public.gym_cloud_read(bigint),public.gym_cloud_write(bigint,jsonb) to authenticated;
commit;
