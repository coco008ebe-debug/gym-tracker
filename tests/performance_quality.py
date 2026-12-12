"""Deterministic performance regression tests; synthetic data, no remote services."""
import os, threading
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
try:
    with sync_playwright() as pw:
        browser=getattr(pw,os.getenv("GYM_BROWSER","chromium")).launch(headless=True)
        ctx=browser.new_context(service_workers="block",viewport={"width":390,"height":844},reduced_motion="reduce")
        ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
        p=ctx.new_page()
        p.on("dialog",lambda d:d.accept())
        p.goto(url,wait_until="domcontentloaded")
        p.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        p.evaluate("state.profile.setupComplete=true;state.profile.seenVersion=releaseNotes()[0].v;state.profile.motion=false;save();go('home')")
        expect(p.evaluate("perfClockTimer===null&&perfSocialTimer===null"),"idle workout and social timers stopped")
        expect(p.evaluate("""()=>{let n=$('nav').firstElementChild;render();return n===$('nav').firstElementChild}"""),"unchanged navigation DOM preserved")
        expect(p.evaluate("""()=>{let e=library.find(e=>e.id==='smith');state.draft={date:date(),day:(new Date().getDay()+6)%7,name:'Perf',ex:[{...e,s:2}],sets:{'0-0':{kg:'40',reps:'10',done:true}},started:Date.now()-10000,focusStarted:Date.now()-10000,restEnd:Date.now()+1000,restDuration:1,flowPreview:false};go('work');return perfClockTimer!==null}"""),"workout scheduler active during session")
        p.wait_for_timeout(1750)
        expect(p.evaluate("state.draft.flowRestReady===true&&state.draft.restEnd===0"),"rest expiry preserved with consolidated scheduler")
        p.evaluate("state.draft=null;go('home')")
        expect(p.evaluate("perfClockTimer===null"),"workout scheduler stops after session")
        expect(p.evaluate("""()=>{let old=state.history,e={id:'smith',n:'Test',s:2,r:'10',t:60},h={date:'2020-01-01',day:0,name:'Test',ex:[e],sets:{'0-0':{done:true,kg:'30',reps:'10'}}};state.history=Array.from({length:5000},()=>h);let original=completed,calls=0;completed=function(x){calls++;return original(x)};try{let out=previous(e);return out.length===10&&calls===10&&out.every(x=>x.kg==='30')}finally{completed=original;state.history=old}}"""),"recent performances stop after ten matching sets")
        expect(p.evaluate("""()=>{let old=state.history,e={id:'smith',n:'Test',s:1,r:'10',t:60},h={date:'2020-01-01',day:0,name:'Test',ex:[e],sets:{'0-0':{done:true,kg:'30',reps:'10'}}};state.history=Array.from({length:5000},()=>h);let original=completed,calls=0;completed=function(x){calls++;return original(x)};try{let parent=perfRenderCache;perfRenderCache={state,history:state.history,food:state.food,day:date(),valid:null,foodDays:null};try{let a=progressValid(),b=progressValid();return a===b&&a.length===5000&&calls===5000}finally{perfRenderCache=parent}}finally{completed=original;state.history=old}}"""),"history validation reused within a render")
        expect(p.evaluate("""()=>{let old=state.food;state.food=Array.from({length:10000},(_,i)=>({date:i%2?'2020-01-01':'2020-01-02',name:'Test',cal:100}));let parent=perfRenderCache;perfRenderCache={state,history:state.history,food:state.food,day:date(),valid:null,foodDays:null};try{let a=gnRows('2020-01-01'),b=gnRows('2020-01-01');return a===b&&a.length===5000&&a[0].i===1&&gnRows('2020-01-02').length===5000}finally{perfRenderCache=parent;state.food=old}}"""),"nutrition index retains original entry positions")
        expect(p.evaluate("""()=>{let old=state.food;state.food=[{date:date(),cal:100}];let a=gnRows();state.food.push({date:date(),cal:200});let b=gnRows();state.food=old;return a.length===1&&b.length===2}"""),"nutrition changes visible outside render cache")
        expect(p.evaluate("""()=>{let original=gymSession;gymSession={user:{id:'perf-fixture'},access_token:'fake',refresh_token:'fake',expires_at:9999999999};page='messages';perfScheduleSocial();let on=perfSocialTimer!==null;page='home';perfScheduleSocial();gymSession=original;return on&&perfSocialTimer===null}"""),"social poll scoped to relevant pages")
        ctx.close()
        browser.close()
finally:
    server.shutdown()
