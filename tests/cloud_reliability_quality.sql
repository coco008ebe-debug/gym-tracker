-- Runs after the 8.10.3 regression suite, only on disposable Postgres.
insert into auth.users values ('11111111-1111-4111-8111-111111111111');
insert into auth.sessions(id,user_id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111');
update auth.sessions set created_at=clock_timestamp();
insert into public.gym_profiles values ('11111111-1111-4111-8111-111111111111',false),('22222222-2222-4222-8222-222222222222',true);
insert into public.gym_rank_archive values ('11111111-1111-4111-8111-111111111111',100),('22222222-2222-4222-8222-222222222222',200);
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
select set_config('request.jwt.claim.session_id','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false);
do $$
declare p jsonb:='{"program":{"program":[{"day":"D0","name":"Force","ex":[{"id":"smith","n":"Smith","s":2,"r":"10","t":60}]},{"day":"D1","name":"Repos","ex":[]},{"day":"D2","name":"Repos","ex":[]},{"day":"D3","name":"Repos","ex":[]},{"day":"D4","name":"Repos","ex":[]},{"day":"D5","name":"Repos","ex":[]},{"day":"D6","name":"Repos","ex":[]}]},"profile":{"setupComplete":true},"history":{"history":[]},"nutrition":{"food":[]},"metrics":{"weights":[]},"custom":{}}'; r jsonb;
begin
 if (select count(*) from public.gym_rank_archive)<>2 then raise exception 'rank owner/public visibility changed'; end if;
 raise notice 'PASS owner and public rank visibility retained';
 if public.gym_cloud_status()->>'status'<>'empty' then raise exception 'initial status'; end if;
 if public.gym_cloud_write(0,p)->>'status'<>'ok' then raise exception 'initial write'; end if;
 r:=public.gym_cloud_status(); if r->>'status'<>'active' or r->>'revision'<>'1' or r->>'saved_at' is null or (r->>'bytes')::int<=0 or r ? 'payload' then raise exception 'status invalid %',r; end if;
 raise notice 'PASS server status metadata and timestamp';
 if public.gym_cloud_delete(0)->>'status'<>'conflict' then raise exception 'stale delete'; end if;
 raise notice 'PASS stale deletion blocked';
 if public.gym_cloud_delete(1)->>'status'<>'deleted' then raise exception 'delete'; end if;
 if public.gym_cloud_status()->>'revision'<>'2' or public.gym_cloud_read(null)->>'status'<>'empty' then raise exception 'deleted state'; end if;
 if public.gym_cloud_delete(1)->>'revision'<>'2' then raise exception 'idempotent delete'; end if;
 raise notice 'PASS delete removes payload, keeps revision marker';
 if public.gym_cloud_write(0,p)->>'status'<>'conflict' or public.gym_cloud_write(1,p)->>'status'<>'conflict' or public.gym_cloud_write(2,p)->>'status'<>'conflict' then raise exception 'resurrection'; end if;
 raise notice 'PASS all stale and ordinary writes blocked after deletion';
 begin perform gym_cloud_private.write_backup_8103_impl(0,p); raise exception 'internal bypass'; exception when insufficient_privilege then null; end;
 raise notice 'PASS internal legacy implementation inaccessible';
 if public.gym_cloud_reenable(1,p)->>'status'<>'conflict' then raise exception 'stale reenable'; end if;
 if public.gym_cloud_reenable(2,'{"profile":{"setupComplete":true}}')->>'status'<>'invalid' then raise exception 'partial reenable'; end if;
 if public.gym_cloud_status()->>'status'<>'deleted' then raise exception 'invalid reenable lost marker'; end if;
 raise notice 'PASS failed reactivation preserves deletion marker';
 r:=public.gym_cloud_reenable(2,p); if r->>'status'<>'ok' or r->>'revision'<>'3' then raise exception 'reenable %',r; end if;
 if public.gym_cloud_write(1,p)->>'status'<>'conflict' then raise exception 'old revision accepted'; end if;
 raise notice 'PASS explicit reactivation uses monotonic revision';
end $$;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
select set_config('request.jwt.claim.session_id','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',false);
do $$ begin
 if (select count(*) from public.gym_rank_archive)<>1 then raise exception 'private rank exposed'; end if;
 if public.gym_cloud_status()->>'status'<>'empty' or public.gym_cloud_delete(3)->>'status'<>'conflict' then raise exception 'foreign status/delete'; end if;
 raise notice 'PASS other account cannot access private rank or backup';
end $$;
reset role;
update auth.sessions set created_at=clock_timestamp()-interval '6 minutes' where user_id='11111111-1111-4111-8111-111111111111';
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
select set_config('request.jwt.claim.session_id','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false);
do $$ begin
 begin perform public.gym_cloud_delete(3); raise exception 'stale session deleted'; exception when invalid_authorization_specification then null; end;
 if public.gym_cloud_status()->>'status'<>'active' then raise exception 'backup lost'; end if;
 raise notice 'PASS stale session cannot delete backup';
end $$;
reset role;
set role anon;
do $$ begin
 begin perform public.gym_cloud_status(); raise exception 'anon status'; exception when insufficient_privilege then null; end;
 begin perform public.gym_cloud_delete(0); raise exception 'anon delete'; exception when insufficient_privilege then null; end;
 begin perform public.gym_cloud_reenable(0,'{}'); raise exception 'anon reenable'; exception when insufficient_privilege then null; end;
 raise notice 'PASS anonymous new RPCs denied';
end $$;
reset role;
update auth.sessions set created_at=clock_timestamp() where user_id='11111111-1111-4111-8111-111111111111';
set role authenticated;
do $$ begin if public.gym_cloud_delete(3)->>'status'<>'deleted' then raise exception 'second delete'; end if; end $$;
reset role;
delete from auth.users where id='11111111-1111-4111-8111-111111111111';
do $$ begin if exists(select 1 from gym_cloud_private.deleted_backups where user_id='11111111-1111-4111-8111-111111111111') then raise exception 'marker not cascaded'; end if; raise notice 'PASS account deletion removes marker'; end $$;
