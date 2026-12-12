create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users(id) on delete cascade,created_at timestamptz default clock_timestamp());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('session_id',current_setting('request.jwt.claim.session_id',true)) $$;
insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
insert into auth.sessions(id,user_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222');

create table public.gym_profiles(id uuid primary key,showcase boolean not null);
create table public.gym_rank_archive(user_id uuid not null,xp integer not null);
alter table public.gym_profiles enable row level security;
alter table public.gym_rank_archive enable row level security;
grant select on public.gym_profiles,public.gym_rank_archive to authenticated;
grant usage on schema auth to authenticated;
create policy profile_read on public.gym_profiles for select to authenticated using(id=(select auth.uid()) or showcase);
create policy archive_read on public.gym_rank_archive for select to authenticated using(user_id=auth.uid() or exists(select 1 from public.gym_profiles p where p.id=gym_rank_archive.user_id and p.showcase));
