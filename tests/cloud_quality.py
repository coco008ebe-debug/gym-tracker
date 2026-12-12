"""Browser tests for private section-delta synchronization; mock API, no production requests."""
import os, threading, json
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
def expect(ok,label):
    assert ok,label
    print("PASS "+label,flush=True)
rows={}
writes=[]
reads=[]
last_patches={}
controls={'drop_write':False,'rate':False,'quota':False}
owner="11111111-1111-4111-8111-111111111111"
other="22222222-2222-4222-8222-222222222222"
def route(r):
    if r.request.url.startswith(url): return r.continue_()
    if "/rpc/gym_cloud_" not in r.request.url: return r.abort()
    cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,apikey,content-type","Access-Control-Allow-Methods":"POST, OPTIONS"}
    if r.request.method=="OPTIONS": return r.fulfill(status=204,headers=cors)
    token=r.request.headers.get("authorization","").replace("Bearer ","")
    if token not in (owner,other): return r.fulfill(status=401,body='{}')
    body=r.request.post_data_json
    existing=rows.get(token)
    if r.request.url.endswith("gym_cloud_status"):
        out={"status":"active" if existing else "empty","revision":existing["revision"] if existing else 0,"bytes":len(json.dumps(existing["payload"]).encode()) if existing else 0,"limit_bytes":524288,"saved_at":"2026-12-12T13:40:00Z" if existing else None,"storage_band":0,"egress_band":0}
    elif r.request.url.endswith("gym_cloud_read"):
        reads.append(body)
        out={"status":"empty","revision":0} if not existing else ({"status":"unchanged","revision":existing["revision"]} if body["p_known"]==existing["revision"] else ({"status":"changed","revision":existing["revision"]} if body.get("p_metadata_only") else ({"status":"quota","revision":existing["revision"]} if controls["quota"] else {"status":"ok",**existing})))
    else:
        writes.append((token,body))
        rev=existing["revision"] if existing else 0
        if rev>0 and body["p_expected"]==rev-1 and last_patches.get(token)==body["p_patch"]: out={"status":"ok","revision":rev,"quota":1}
        elif body["p_expected"]!=rev: out={"status":"conflict","revision":rev}
        elif controls["rate"]: out={"status":"rate","retry_after":30}
        else:
            merged={**(existing["payload"] if existing else {}),**body["p_patch"]}
            rows[token]={"revision":rev+1,"payload":merged}
            last_patches[token]=body["p_patch"]
            out={"status":"ok","revision":rev+1,"quota":1}
            if controls["drop_write"]:
                controls["drop_write"]=False
                return r.abort()
    if r.request.url.endswith("gym_cloud_write") and out["status"]=="ok": out.update(saved_at="2026-12-12T13:40:00Z",bytes=len(json.dumps(rows[token]["payload"]).encode()))
    r.fulfill(status=200,headers=cors,content_type="application/json",body=json.dumps(out))
def open_page(browser):
    ctx=browser.new_context(service_workers="block",viewport={"width":390,"height":844},reduced_motion="reduce")
    ctx.route("**/*",route)
    p=ctx.new_page()
    p.on("dialog",lambda d:d.accept())
    p.on("console",lambda m: print("BROWSER",m.text,flush=True) if m.type=="warning" and "Gym Cloud" in m.text else None)
    p.goto(url,wait_until="domcontentloaded")
    p.locator('html[data-gym-ready="true"]').wait_for(state="attached")
    return ctx,p
def login(p,id):
    p.evaluate("(id)=>persistGymSession({user:{id},access_token:id,refresh_token:'fake-refresh',expires_at:9999999999})",id)
try:
    with sync_playwright() as pw:
        browser=getattr(pw,os.getenv("GYM_BROWSER","chromium")).launch(headless=True)
        a,p=open_page(browser)
        login(p,owner)
        p.evaluate("""()=>{let e=library.find(e=>e.id==='smith');state.program[0].ex=[e];state.program[0].name='Cloud force';state.profile.setupComplete=true;state.profile.name='Athlète';state.profile.seenVersion=releaseNotes()[0].v;state.profile.rankHistoryOwner=gymSession.user.id;state.photos=[{date:date(),src:'data:image/jpeg;base64,AAAA'}];state.nutritionPhotos={'x':'data:image/png;base64,AAAA'};save();go('home')}""")
        expect(p.evaluate("cloudOnLogin()")=="continue","cloud opt-in with local programme")
        print("DEBUG opt-in",p.evaluate("JSON.stringify({meta:state.cloudSync,status:cloudStatus,hidden:document.hidden,busy:cloudBusy})"),flush=True)
        result=p.evaluate("cloudSyncNow()")
        print("DEBUG initial",p.evaluate("JSON.stringify({meta:state.cloudSync,status:cloudStatus,hidden:document.hidden,busy:cloudBusy})"),"writes",len(writes),flush=True)
        expect(result,"initial upload confirmed")
        expect(len(writes)==1 and len(writes[0][1]["p_patch"])==6 and "data:image" not in json.dumps(rows),"all approved sections uploaded without photos")
        expect(p.evaluate("cloudSyncNow()") and len(writes)==1,"unchanged data causes no write")
        nread=len(reads)
        expect(p.evaluate("cloudSyncNow(false,false)") and len(reads)==nread,"unchanged local-only save makes no API request")
        expect(p.evaluate("state.food.push({date:date(),name:'Test',cal:100,pro:2,carbs:5,fat:1});save()"),"nutrition fixture persisted")
        print("DEBUG before delta",p.evaluate("""async()=>{let x=cloudDisk(),h=await cloudHashes(cloudPayload(x));return {dirty:CLOUD_KEYS.filter(k=>h[k]!==x.cloudSync?.hashes?.[k]),food:x.food.length,meta:x.cloudSync,status:cloudStatus,hidden:document.hidden,busy:cloudBusy,online:navigator.onLine,draft:!!state.draft,setup:state.profile.setupComplete}}"""),flush=True)
        result=p.evaluate("cloudSyncNow()")
        print("DEBUG delta",result,p.evaluate("JSON.stringify({meta:state.cloudSync,status:cloudStatus,hidden:document.hidden,busy:cloudBusy})"),"writes",[(w[1]["p_expected"],list(w[1]["p_patch"])) for w in writes],flush=True)
        expect(result and list(writes[-1][1]["p_patch"])==["nutrition"],"only changed nutrition section transmitted")
        b,q=open_page(browser)
        login(q,owner)
        expect(q.evaluate("cloudOnLogin()")=="restored" and q.evaluate("state.profile.setupComplete&&state.program[0].name==='Cloud force'&&page==='home'&&state.food.length===1"),"existing account restores program and skips setup")
        expect(q.evaluate("!state.photos?.length&&!state.nutritionPhotos"),"photos never restored from cloud")
        p.bring_to_front()
        p.evaluate("state.profile.goal='Force';save()")
        expect(p.evaluate("cloudSyncNow()"),"first device update")
        q.bring_to_front()
        q.evaluate("state.profile.goal='Endurance';save()")
        expect(not q.evaluate("cloudSyncNow()") and q.evaluate("state.cloudSync.conflict&&state.profile.goal==='Endurance'") and rows[owner]["payload"]["profile"]["goal"]=="Force","stale revision blocks destructive overwrite")
        q.evaluate("cloudResolve('remote')")
        expect(q.evaluate("state.profile.goal==='Force'&&!!localStorage.getItem('gym-cloud-recovery')"),"explicit conflict resolution preserves local recovery")
        expect(q.evaluate("""(id)=>{try{persistGymSession({user:{id},access_token:id,refresh_token:'fake',expires_at:9999999999});return false}catch{return gymSession.user.id!==id}}""",other),"different account cannot claim bound local data")
        c,z=open_page(browser)
        login(z,other)
        expect(z.evaluate("cloudRead(gymSession.user.id,cloudGeneration,null)")["status"]=="empty","different account receives no other data")
        p.bring_to_front()
        p.evaluate("state.profile.goal='Force';save()")
        expect(p.evaluate("cloudSyncNow()"),"unchanged or confirmed state before offline test")
        a.set_offline(True)
        p.evaluate("state.food.push({date:date(),name:'Offline',cal:10});save()")
        n=len(writes)
        expect(not p.evaluate("cloudSyncNow()") and len(writes)==n,"offline change stays local")
        a.set_offline(False)
        expect(p.evaluate("cloudSyncNow()") and len(writes)==n+1,"offline change uploaded after reconnection")
        p.evaluate("state.draft={date:date(),day:0,name:'Active',ex:state.program[0].ex,sets:{}};save()")
        n=len(writes)
        expect(not p.evaluate("cloudSyncNow()") and len(writes)==n,"active workout never uploaded or overwritten")
        p.evaluate("state.draft=null;state.food.push({date:date(),name:'x'.repeat(530000),cal:1});save()")
        expect(not p.evaluate("cloudSyncNow()") and len(writes)==n,"oversized payload stays local")
        p.evaluate("state.food.pop();save()")
        expect(p.evaluate("cloudSyncNow()"),"oversized entry removal resumes sync")
        p.evaluate("state.profile.goal='Hypertrophie';save()")
        controls["drop_write"]=True
        expect(not p.evaluate("cloudSyncNow()"),"lost acknowledgement preserves local data")
        revision=rows[owner]["revision"]
        expect(p.evaluate("cloudSyncNow()") and rows[owner]["revision"]==revision,"exact retry acknowledges same revision without new write")
        p.evaluate("state.profile.goal='Force';save()")
        controls["rate"]=True
        expect(not p.evaluate("cloudSyncNow()") and p.evaluate("cloudRetryAt>Date.now()&&state.profile.goal==='Force'"),"server rate limit preserves pending local update")
        count=len(writes)
        expect(not p.evaluate("cloudSyncNow()") and len(writes)==count,"client respects retry window")
        controls["rate"]=False
        p.evaluate("cloudRetryAt=0")
        expect(p.evaluate("cloudSyncNow()"),"pending data syncs after rate limit")
        controls["quota"]=True
        d,v=open_page(browser)
        login(v,owner)
        expect(v.evaluate("cloudOnLogin()")=="blocked" and v.evaluate("!state.profile.setupComplete"),"read budget never creates replacement programme")
        controls["quota"]=False
        p.bring_to_front()
        expect(p.evaluate("""async()=>{let raw=qsDiskRaw,stamp=JSON.stringify(state),remote=await cloudRead(gymSession.user.id,cloudGeneration,null),screen=page;page='nutrition';try{await cloudApply(remote,gymSession.user.id,cloudGeneration,raw,stamp,screen);return false}catch{return state.profile.goal==='Force'}finally{page=screen}}"""),"screen change prevents stale restore")
        expect(p.evaluate("""()=>{let x=cloudPayload(state);x.program.program[0].ex=[{}];return !cloudProjectValid(x,gymSession.user.id)}"""),"malformed cloud programme rejected")
        expect(p.evaluate("""()=>{let html=chart(Array.from({length:200000},(_,i)=>i===100000?300000:i%100));return html.includes('300000 kg')&&html.includes('200000 mesures')&&(html.match(/<circle /g)||[]).length<=300}"""),"large history chart preserves extrema and bounds DOM nodes")
        q.bring_to_front()
        expect(not q.evaluate("cloudSyncNow(false,true)") and q.evaluate("state.cloudSync.conflict&&state.profile.goal==='Force'") and reads[-1].get("p_metadata_only") is True,"remote change notice uses metadata-only lookup")
        a.close();b.close();c.close();d.close();browser.close()
finally:
    server.shutdown()
