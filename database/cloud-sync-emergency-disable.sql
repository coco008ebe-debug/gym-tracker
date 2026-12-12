-- Emergency only: disable Cloud Sync without dropping any table, row or existing service.
-- Execute manually on production only with separate explicit authorization.
begin;
revoke execute on function public.gym_cloud_read(bigint,boolean),public.gym_cloud_write(bigint,jsonb),gym_cloud_private.read_backup(bigint,boolean),gym_cloud_private.write_backup(bigint,jsonb) from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
-- For reactivation after verification, grant EXECUTE to authenticated on the four exact functions above.
