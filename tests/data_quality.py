"""Isolated recovery, concurrency, privacy and history tests; no live account or API."""
import os, json, threading, time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
def expect(value, name):
    assert value, name
    print("PASS "+name,flush=True)
try:
    with sync_playwright() as pw:
        browser=getattr(pw,os.getenv("GYM_BROWSER","chromium")).launch(headless=True)
        ctx=browser.new_context(service_workers="block",accept_downloads=True)
        ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
        p=ctx.new_page()
        p.on("dialog",lambda d:d.accept())
        p.goto(url,wait_until="domcontentloaded")
        p.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        seed=p.evaluate("JSON.stringify(state)")
        p.evaluate("(s)=>localStorage.setItem('gym-v1',s)",'{corrupt')
        p.reload(wait_until="domcontentloaded")
        p.locator("#qsRecoveryMessage").wait_for()
        expect(p.evaluate("localStorage.getItem('gym-v1')==='{corrupt'&&typeof releaseNotes==='undefined'"),"corrupt original preserved and application blocked")
        p.evaluate("(s)=>localStorage.setItem('gym-restore-recovery',s)",seed)
        p.reload(wait_until="domcontentloaded")
        with p.expect_download() as info:
            p.locator("#qsExport").click()
        expect(info.value.suggested_filename=="gym-donnees-brutes.json","raw recovery download")
        with p.expect_navigation(wait_until="domcontentloaded"):
            p.locator("#qsRestore").click()
        p.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        expect(p.evaluate("JSON.parse(localStorage.getItem('gym-v1')).program.length===7"),"explicit backup recovery")
        p.evaluate("state.profile.setupComplete=true;state.profile.motionTermsV1=true;state.profile.seenVersion=releaseNotes()[0].v;save();go('home')")
        q=ctx.new_page()
        q.on("dialog",lambda d:d.accept())
        q.goto(url,wait_until="domcontentloaded")
        q.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        p.evaluate("state.profile.name='Onglet A';save()")
        q.wait_for_selector("#qsConflict")
        expect(q.evaluate("state.profile.name='Onglet B';!save()&&JSON.parse(localStorage.getItem('gym-v1')).profile.name==='Onglet A'"),"stale tab cannot overwrite newer data")
        expect(q.evaluate("!gnPersist('food',[{name:'test'}])&&JSON.parse(localStorage.getItem('gym-v1')).food.length===0"),"nutrition respects conflict guard")
        q.close()
        expect(p.evaluate("""()=>{let x=JSON.parse(JSON.stringify(state));x.profile=JSON.parse('{"__proto__":{"bad":true}}');return !validateGymBackup(x)&&!({}).bad}"""),"unsafe backup keys rejected")
        expect(p.evaluate("""()=>{let x={},cur=x;for(let i=0;i<100;i++){cur.a={};cur=cur.a}return !window.qsSafeTree(x)}"""),"excessive backup nesting rejected")
        expect(p.evaluate("""()=>{let old=state.history,e={id:'smith',n:'Test',s:2,r:'10',t:60},h={date:'2020-01-01',day:0,name:'Test',ex:[e,e],sets:{'1-0':{done:true,kg:'30',reps:'10'},'0-1':{done:true,kg:'40',reps:'10'},'0-0':{done:true,warm:true,kg:'10',reps:'10'}}};state.history=Array.from({length:5000},()=>h);let start=performance.now(),rows=progressValid(),total=rows.reduce((n,r)=>n+volume(r),0),elapsed=performance.now()-start;state.history=old;console.log('history benchmark ms',elapsed);return rows.length===5000&&total===3500000&&elapsed<5000}"""),"5000-session history calculations")
        expect(p.evaluate("""()=>{let v=JSON.parse(JSON.stringify(state));return !JSON.stringify(v).includes('access_token')&&!JSON.stringify(v).includes('refresh_token')}"""),"sport backup excludes auth tokens")
        auth={"user":{"id":"fixture-owner"},"access_token":"fake-access","refresh_token":"fake-refresh","expires_at":9999999999}
        p.evaluate("(a)=>persistGymSession(a)",auth)
        q=ctx.new_page()
        q.goto(url,wait_until="domcontentloaded")
        q.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        q.evaluate("persistGymSession(null)")
        deadline=time.monotonic()+5
        while time.monotonic()<deadline and not p.evaluate("gymSession===null"):
            p.wait_for_timeout(50)
        expect(p.evaluate("gymSession===null"),"remote logout observed")
        expect(p.evaluate("onlineRows.length===0&&onlineFriends.length===0&&chatFriendId===''"),"cross-tab logout clears private cached state")
        ctx.close()
        browser.close()
finally:
    server.shutdown()
