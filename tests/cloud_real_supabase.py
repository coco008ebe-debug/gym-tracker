"""Only localhost, real Supabase services. No remote project, production data or secrets."""
import os, json, subprocess, threading, time, uuid, re, copy
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
API=os.environ["API_URL"].rstrip("/")
DB=os.environ["DB_URL"]
KEY=os.getenv("ANON_KEY") or os.getenv("PUBLISHABLE_KEY")
ADMIN=os.getenv("SERVICE_ROLE_KEY") or os.getenv("SECRET_KEY")
assert urlparse(API).hostname in ("127.0.0.1","localhost") and urlparse(DB).hostname in ("127.0.0.1","localhost") and KEY and ADMIN, "local-only guard"
def expect(ok,label):
    assert ok,label
    print("PASS "+label,flush=True)
def sql(q):
    return subprocess.check_output(["psql",DB,"-X","-A","-t","-v","ON_ERROR_STOP=1","-c",q],text=True).strip()
def request(path,body=None,token=None,admin=False,method="POST"):
    assert path.startswith(("/auth/v1/","/rest/v1/"))
    key=ADMIN if admin else KEY
    headers={"apikey":key,"Content-Type":"application/json"}
    if token: headers["Authorization"]="Bearer "+token
    elif admin and key.startswith("ey"): headers["Authorization"]="Bearer "+key
    req=Request(API+path, data=None if body is None else json.dumps(body).encode(),headers=headers,method=method)
    try:
        with urlopen(req,timeout=20) as r:
            raw=r.read()
            return r.status,json.loads(raw) if raw else None
    except HTTPError as e:
        raw=e.read()
        return e.code,json.loads(raw) if raw else None
def rpc(name,token,body):
    return request("/rest/v1/rpc/"+name,body,token)
def user(label):
    email=label+"-"+uuid.uuid4().hex[:12]+"@example.com"
    pw="Gym-Test!"+uuid.uuid4().hex
    code,d=request("/auth/v1/admin/users",{"email":email,"password":pw,"email_confirm":True},admin=True)
    assert code in (200,201),("admin create",code)
    return email,pw,d["id"]
def login(u):
    code,d=request("/auth/v1/token?grant_type=password",{"email":u[0],"password":u[1]})
    assert code==200 and d["user"]["id"]==u[2],("login",code)
    return d["access_token"]
def read(token,known=None,meta=False):
    return rpc("gym_cloud_read",token,{"p_known":known,"p_metadata_only":meta})
def write(token,rev,patch):
    return rpc("gym_cloud_write",token,{"p_expected":rev,"p_patch":patch})
# Existing account and application data before the actual migration.
a,b=user("alpha"),user("beta")
at,bt=login(a),login(b)
sql("create table public.gym_audit_sentinel(id int primary key, value text); alter table public.gym_audit_sentinel enable row level security; insert into public.gym_audit_sentinel values(1,'existing');")
expect(sql("select to_regnamespace('gym_cloud_private') is null")=="t","no cloud schema before local migration")
subprocess.run(["supabase","migration","new","gym_cloud_sync_candidate"],cwd=ROOT,check=True)
paths=list((ROOT/"supabase"/"migrations").glob("*_gym_cloud_sync_candidate.sql"))
assert len(paths)==1
# Exact SQL candidate, generated migration filename, never a remote target.
paths[0].write_text((ROOT/"database/cloud-sync-candidate.sql").read_text())
subprocess.run(["supabase","migration","up","--local"],cwd=ROOT,check=True)
sql("notify pgrst, 'reload schema';")
for _ in range(25):
    c,d=read(at)
    if c==200: break
    time.sleep(1)
expect(c==200 and d["status"]=="empty","existing authenticated account can access new RPC")
expect(sql("select value from public.gym_audit_sentinel where id=1")=="existing","migration preserves existing table and data")
expect(sql("select count(*) from auth.users where id in ('"+a[2]+"','"+b[2]+"')")=="2","migration preserves existing auth accounts")
subprocess.run(["supabase","migration","up","--local"],cwd=ROOT,check=True)
expect(sql("select count(*) from supabase_migrations.schema_migrations where name='gym_cloud_sync_candidate'")=="1","migration tracked once and re-run safe")
expect(read(None)[0] in (401,403,404),"anonymous read refused by real gateway")
expect(write(None,0,{})[0] in (401,403,404),"anonymous write refused by real gateway")
expect(request("/rest/v1/backups",token=at,method="GET")[0] in (400,401,403,404),"private table not exposed through Data API")
# Actual browser app uses its original fetch/auth functions, redirected only to localhost.
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
def route(r):
    if r.request.url.startswith(url): return r.continue_()
    parsed=urlparse(r.request.url)
    if parsed.path.startswith("/auth/v1/") or parsed.path.startswith("/rest/v1/rpc/gym_cloud_"):
        headers={k:v for k,v in r.request.headers.items() if k.lower() not in ("host","apikey","origin","referer")}
        headers["apikey"]=KEY
        response=r.fetch(url=API+parsed.path+("?"+parsed.query if parsed.query else ""),headers=headers,timeout=20000)
        return r.fulfill(response=response,headers={**response.headers,"access-control-allow-origin":"*","access-control-allow-headers":"authorization,apikey,content-type","access-control-allow-methods":"POST, OPTIONS"})
    return r.abort()
def open_page(browser):
    ctx=browser.new_context(service_workers="block",viewport={"width":390,"height":844},reduced_motion="reduce")
    ctx.route("**/*",route)
    p=ctx.new_page()
    p.on("dialog",lambda d:d.accept())
    p.on("console",lambda m: print("BROWSER",m.text,flush=True) if m.type=="warning" and "Gym Cloud" in m.text else None)
    p.goto(url,wait_until="domcontentloaded")
    p.locator('html[data-gym-ready="true"]').wait_for(state="attached")
    return ctx,p
def browser_login(p,u):
    p.evaluate("""async ([email,password])=>{let d=await gymFetch('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})},false);d.expires_at=Math.floor(Date.now()/1000)+(d.expires_in||3600);persistGymSession(d)}""",list(u[:2]))
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        ca,p=open_page(browser)
        browser_login(p,a)
        p.evaluate("""()=>{let e=library.find(e=>e.id==='smith');state.program[0].ex=[e];state.program[0].name='Programme test';state.profile.setupComplete=true;state.profile.name='Athlète fictif';state.profile.rankHistoryOwner=gymSession.user.id;state.profile.seenVersion=releaseNotes()[0].v;state.photos=[{date:date(),src:'data:image/jpeg;base64,AAAA'}];state.nutritionPhotos={'x':'data:image/png;base64,AAAA'};save();go('home')}""")
        expect(p.evaluate("cloudOnLogin()")=="continue" and p.evaluate("cloudSyncNow()"),"real browser opt-in and initial private backup")
        c,remote=read(at)
        expect(c==200 and remote["status"]=="ok" and remote["revision"]==1 and remote["payload"]["program"]["program"][0]["name"]=="Programme test","real API stored programme")
        expect("data:image" not in json.dumps(remote) and "access_token" not in json.dumps(remote),"photos and credentials excluded from real database")
        expect(read(bt)[1]["status"]=="empty","different real authenticated account isolated")
        expect(write(bt,1,{"profile":{"setupComplete":True}})[1]["status"]=="conflict","foreign revision does not access another account")
        cb,q=open_page(browser)
        browser_login(q,a)
        expect(q.evaluate("cloudOnLogin()")=="restored" and q.evaluate("state.profile.setupComplete&&state.program[0].name==='Programme test'&&page==='home'"),"second device recovers programme and skips onboarding against real API")
        expect(q.evaluate("!state.photos?.length&&!state.nutritionPhotos"),"photos not transferred")
        p.bring_to_front()
        p.evaluate("state.food.push({date:date(),name:'Repas test',cal:100,pro:2,carbs:5,fat:1});save()")
        expect(not p.evaluate("cloudSyncNow()") and p.evaluate("cloudRetryAt>Date.now()&&state.food.length===1"),"real rate limit retains local pending changes")
        sql("update gym_cloud_private.backups set updated_at=clock_timestamp()-interval '31 seconds' where user_id='"+a[2]+"'")
        p.evaluate("cloudRetryAt=0")
        expect(p.evaluate("cloudSyncNow()"),"pending delta succeeds after rate window")
        c,remote=read(at)
        expect(c==200 and remote["revision"]==2 and len(remote["payload"]["nutrition"]["food"])==1,"real delta preserves programme")
        q.bring_to_front()
        q.evaluate("state.profile.goal='Endurance';save()")
        expect(not q.evaluate("cloudSyncNow()") and q.evaluate("state.cloudSync.conflict&&state.profile.goal==='Endurance'"),"real revision conflict preserves local edits")
        q.evaluate("cloudResolve('remote')")
        expect(q.evaluate("state.food.length===1&&!!localStorage.getItem('gym-cloud-recovery')"),"explicit recovery preserves prior local snapshot")
        expect(read(at,1,True)[1]=={"status":"changed","revision":2},"metadata-only RPC has no payload")
        expect(write(at,2,{"profile":{"setupComplete":True,"photos":[]}})[1]["status"]=="invalid","server rejects forbidden photo field")
        expect(write(at,2,{"profile":{"setupComplete":True,"name":"x"*530000}})[1]["status"]=="invalid","server rejects oversized request")
        # Exact replay of the most recent delta, using the server's canonical JSON.
        expect(write(at,1,{"nutrition":remote["payload"]["nutrition"]})[1]["revision"]==2,"idempotent replay through real RPC")
        sql("update gym_cloud_private.egress_budget set bytes=2000000000")
        expect(read(at)[1]["status"]=="quota" and read(at,1,True)[1]["status"]=="changed","real full-read budget refuses payload but permits metadata")
        sql("update gym_cloud_private.egress_budget set month=(month-interval '1 month')::date")
        expect(read(at)[1]["status"]=="ok","monthly quota resets through real API")
        # Upgrade an already populated 8.10.3 Supabase database, not a fresh 8.10.4 install.
        prior=read(at)[1]
        sql("create table public.gym_profiles(id uuid primary key,showcase boolean not null); create table public.gym_rank_archive(user_id uuid not null,xp integer not null); alter table public.gym_profiles enable row level security; alter table public.gym_rank_archive enable row level security; grant select on public.gym_profiles,public.gym_rank_archive to authenticated; create policy profile_read on public.gym_profiles for select to authenticated using(id=(select auth.uid()) or showcase); create policy archive_read on public.gym_rank_archive for select to authenticated using(user_id=auth.uid() or exists(select 1 from public.gym_profiles p where p.id=gym_rank_archive.user_id and p.showcase));")
        sql("insert into public.gym_profiles values('"+a[2]+"',false),('"+b[2]+"',true); insert into public.gym_rank_archive values('"+a[2]+"',100),('"+b[2]+"',200)")
        sql("notify pgrst,'reload schema';")
        for _ in range(25):
            rc,rank=request("/rest/v1/gym_rank_archive?select=user_id,xp",token=at,method="GET")
            if rc==200: break
            time.sleep(1)
        expect(rc==200 and len(rank)==2,"pre-upgrade rank visibility fixture")
        subprocess.run(["supabase","migration","new","gym_cloud_reliability_candidate"],cwd=ROOT,check=True)
        path=list((ROOT/"supabase"/"migrations").glob("*_gym_cloud_reliability_candidate.sql"))
        assert len(path)==1
        path[0].write_text((ROOT/"database/cloud-reliability-candidate.sql").read_text())
        subprocess.run(["supabase","migration","up","--local"],cwd=ROOT,check=True)
        sql("notify pgrst,'reload schema';")
        for _ in range(25):
            sc,st=rpc("gym_cloud_status",at,{})
            if sc==200: break
            time.sleep(1)
        expect(sc==200 and st["status"]=="active" and st["revision"]==2 and st["saved_at"] and st["bytes"]>0 and "payload" not in st,"real upgrade status with timestamp, no payload")
        expect(read(at)[1]==prior,"8.10.4 migration preserves populated 8.10.3 backup")
        expect(rpc("gym_cloud_status",bt,{})[1]["status"]=="empty","real status isolated by account")
        expect(len(request("/rest/v1/gym_rank_archive?select=user_id,xp",token=at,method="GET")[1])==2 and len(request("/rest/v1/gym_rank_archive?select=user_id,xp",token=bt,method="GET")[1])==1,"rank policy preserves visibility after optimization")
        expect(rpc("gym_cloud_delete",None,{"p_expected":2})[0] in (401,403,404),"real anonymous deletion denied")
        sql("update auth.sessions set created_at=clock_timestamp()-interval '6 minutes' where user_id='"+a[2]+"'")
        expect(rpc("gym_cloud_delete",at,{"p_expected":2})[0] in (400,401,403),"real stale session cannot delete backup")
        fresh=login(a)
        expect(rpc("gym_cloud_delete",fresh,{"p_expected":1})[1]["status"]=="conflict","real deletion requires exact revision")
        expect(rpc("gym_cloud_delete",fresh,{"p_expected":2})[1]=={"status":"deleted","revision":3},"real independent cloud deletion")
        expect(rpc("gym_cloud_status",fresh,{})[1]["status"]=="deleted" and read(fresh)[1]["status"]=="empty" and sql("select count(*) from auth.users where id='"+a[2]+"'")=="1","backup deleted, account retained")
        expect(write(at,0,prior["payload"])[1]["status"]=="conflict" and write(at,2,prior["payload"])[1]["status"]=="conflict","old 8.10.3 client cannot resurrect deleted backup")
        expect(rpc("gym_cloud_reenable",fresh,{"p_expected":3,"p_payload":{"profile":{"setupComplete":True}}})[1]["status"]=="invalid" and rpc("gym_cloud_status",fresh,{})[1]["status"]=="deleted","failed reactivation preserves deletion marker")
        expect(rpc("gym_cloud_reenable",fresh,{"p_expected":3,"p_payload":prior["payload"]})[1]["revision"]==4 and read(fresh)[1]["payload"]==prior["payload"],"real explicit reactivation restores full backup with monotonic revision")
        expect(write(at,2,prior["payload"])[1]["status"]=="conflict","stale old revision blocked after reactivation")
        # Exercise the actual 8.10.4 interface, not just SQL/RPC calls.
        p.bring_to_front()
        p.evaluate("go('profileBackup')")
        p.wait_for_timeout(500)
        p.evaluate("cloudUiRefresh(true)")
        expect(p.locator("#cloudSavedAt").inner_text()!="Non confirmée","real Cloud Center renders confirmed timestamp")
        p.locator("#cloudDelete").click()
        p.locator("#cloudPassword").fill(a[1])
        p.locator("#cloudAuthConfirm").check()
        p.locator("#cloudAuthSubmit").click()
        p.locator("#cloudReenable").wait_for(timeout=20000)
        expect(p.evaluate("state.cloudSync.deleted&&!state.cloudSync.enabled&&state.photos.length===1&&state.food.length===1&&!!gymSession"),"real UI deletion retains device data and account")
        p.locator("#cloudReenable").click()
        p.locator("#cloudPassword").fill(a[1])
        p.locator("#cloudAuthConfirm").check()
        p.locator("#cloudAuthSubmit").click()
        p.locator("#cloudSyncButton").wait_for(timeout=20000)
        expect(p.evaluate("state.cloudSync.enabled&&!state.cloudSync.deleted&&!!state.cloudSync.savedAt"),"real UI reactivation confirmed by server")
        expect("data:image" not in json.dumps(read(at)[1]),"real reactivated backup contains no photos")
        # Verify actual revoked session, without modifying production.
        sql("delete from auth.sessions where user_id='"+b[2]+"'")
        expect(read(bt)[0] in (400,401,403),"revoked real session denied even with existing JWT")
        ca.close();cb.close();browser.close()
finally:
    server.shutdown()
sql("delete from auth.users where id='"+a[2]+"'")
expect(sql("select count(*) from gym_cloud_private.backups where user_id='"+a[2]+"'")=="0","account deletion cascades cloud backup on real Supabase")
print("REAL SUPABASE LOCAL AUDIT COMPLETE",flush=True)
