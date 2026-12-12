set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
select set_config('request.jwt.claim.session_id','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false);
do $$
declare p jsonb:='{"program":{"program":[{"day":"D0","name":"Force","ex":[{"id":"smith","n":"Smith","s":2,"r":"10","t":60}]},{"day":"D1","name":"Repos","ex":[]},{"day":"D2","name":"Repos","ex":[]},{"day":"D3","name":"Repos","ex":[]},{"day":"D4","name":"Repos","ex":[]},{"day":"D5","name":"Repos","ex":[]},{"day":"D6","name":"Repos","ex":[]}]},"profile":{"setupComplete":true},"history":{"history":[]},"nutrition":{"food":[]},"metrics":{"weights":[]},"custom":{}}'; r jsonb;
begin
 if public.gym_cloud_read(null)->>'status'<>'empty' then raise exception 'not empty'; end if;
 r:=public.gym_cloud_write(0,p); if r->>'status'<>'ok' or r->>'revision'<>'1' then raise exception 'create failed %',r; end if;
 raise notice 'PASS private initial write';
 r:=public.gym_cloud_write(0,p); if r->>'status'<>'ok' or r->>'revision'<>'1' then raise exception 'retry not idempotent'; end if;
 raise notice 'PASS lost acknowledgement replay is idempotent';
 r:=public.gym_cloud_write(1,'{"nutrition":{"food":[{"name":"test","date":"2026-12-12","cal":10}]}}'); if r->>'status'<>'rate' then raise exception 'rate limit absent %',r; end if;
 raise notice 'PASS server write rate limit';
end $$;
reset role;
update gym_cloud_private.backups set updated_at=clock_timestamp()-interval '31 seconds';
set role authenticated;
do $$
declare r jsonb;
begin
 r:=public.gym_cloud_write(1,'{"nutrition":{"food":[{"name":"test","date":"2026-12-12","cal":10}]}}'); if r->>'status'<>'ok' or r->>'revision'<>'2' then raise exception 'delta failed %',r; end if;
 r:=public.gym_cloud_read(null); if r->'payload'->'profile'->>'setupComplete'<>'true' or r->'payload'->'nutrition'->'food'->0->>'name'<>'test' then raise exception 'delta discarded previous sections'; end if;
 raise notice 'PASS section delta preserves other sections';
 if public.gym_cloud_read(2)->>'status'<>'unchanged' then raise exception 'conditional read'; end if;
 raise notice 'PASS conditional read';
 if public.gym_cloud_write(1,'{"profile":{"setupComplete":true}}')->>'status'<>'conflict' then raise exception 'stale write'; end if;
 raise notice 'PASS stale revision rejected';
 if public.gym_cloud_write(2,'{"profile":{"setupComplete":true,"photos":[]}}')->>'status'<>'invalid' then raise exception 'photo key allowed'; end if;
 if public.gym_cloud_write(2,'{"profile":{"setupComplete":true,"name":"data:image/jpeg;base64,AAAA"}}')->>'status'<>'invalid' then raise exception 'photo data allowed'; end if;
 if public.gym_cloud_write(2,'{"profile":{"setupComplete":true,"access_token":"fake"}}')->>'status'<>'invalid' then raise exception 'token allowed'; end if;
 if public.gym_cloud_write(2,'{"profile":{"setupComplete":true,"unknown":true}}')->>'status'<>'invalid' then raise exception 'unknown field allowed'; end if;
 raise notice 'PASS photos, credentials and unknown fields rejected';
 if public.gym_cloud_write(2,jsonb_build_object('profile',jsonb_build_object('setupComplete',true,'name',repeat('x',530000))))->>'status'<>'invalid' then raise exception 'large write'; end if;
 raise notice 'PASS size cap';
 begin perform count(*) from gym_cloud_private.backups; raise exception 'direct table read allowed'; exception when insufficient_privilege then null; end;
 if public.gym_cloud_write(2,'{"program":{"program":[{},{},{},{},{},{},{}]}}')->>'status'<>'invalid' then raise exception 'invalid program accepted'; end if;
 if public.gym_cloud_write(2,'{"custom":{"coach2":{"__proto__":{}}}}')->>'status'<>'invalid' then raise exception 'unsafe keys accepted'; end if;
 raise notice 'PASS invalid program and unsafe nested keys rejected';
 raise notice 'PASS direct table access denied';
end $$;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
select set_config('request.jwt.claim.session_id','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',false);
do $$ begin
 if public.gym_cloud_read(null)->>'status'<>'empty' then raise exception 'cross-account read'; end if;
 if public.gym_cloud_write(2,'{"profile":{"setupComplete":true}}')->>'status'<>'conflict' then raise exception 'cross-account revision'; end if;
 raise notice 'PASS second account isolated';
end $$;
select set_config('request.jwt.claim.session_id','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false);
do $$ begin
 begin perform public.gym_cloud_read(null); raise exception 'invalid session allowed'; exception when invalid_authorization_specification then null; end;
 raise notice 'PASS invalid session denied';
end $$;
reset role;
set role anon;
do $$ begin
 begin perform public.gym_cloud_read(null); raise exception 'anonymous read allowed'; exception when insufficient_privilege then null; end;
 begin perform public.gym_cloud_write(0,'{}'); raise exception 'anonymous write allowed'; exception when insufficient_privilege then null; end;
 raise notice 'PASS anonymous API denied';
end $$;
reset role;
update gym_cloud_private.egress_budget set bytes=2000000000;
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
select set_config('request.jwt.claim.session_id','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false);
do $$ begin
 if public.gym_cloud_read(null)->>'status'<>'quota' then raise exception 'full read exceeded egress budget'; end if;
 if public.gym_cloud_read(2)->>'status'<>'unchanged' then raise exception 'conditional read blocked by full-read budget'; end if;
 if public.gym_cloud_read(1,true)->>'status'<>'changed' or public.gym_cloud_read(1,true) ? 'payload' then raise exception 'metadata read leaked payload'; end if;
 raise notice 'PASS metadata-only lookup without payload under egress cap';
 raise notice 'PASS full read quota and lightweight conditional read';
end $$;
reset role;
update gym_cloud_private.egress_budget set month=(month-interval '1 month')::date;
set role authenticated;
do $$ begin
 if public.gym_cloud_read(null)->>'status'<>'ok' then raise exception 'monthly quota did not reset'; end if;
 raise notice 'PASS monthly egress budget resets';
end $$;
reset role;
delete from auth.users where id='11111111-1111-4111-8111-111111111111';
do $$ begin if exists(select 1 from gym_cloud_private.backups) then raise exception 'cascade failed'; end if; raise notice 'PASS account deletion cascades backup'; end $$;
