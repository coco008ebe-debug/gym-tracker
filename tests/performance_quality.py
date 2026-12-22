"""Deterministic performance regression tests; synthetic data, no remote services."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from local_http import LocalHTTP
ROOT=Path(__file__).resolve().parents[1]
server=LocalHTTP()
url=f"http://127.0.0.1:{server.server_port}/"
def expect(ok,label):
    assert ok,label
    print("PASS "+label,flush=True)
try:
    with sync_playwright() as pw:
        browser=getattr(pw,os.getenv("GYM_BROWSER","chromium")).launch(headless=True)
        ctx=browser.new_context(service_workers="block",viewport={"width":390,"height":844},reduced_motion="reduce")
        ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
        ctx.add_init_script("localStorage.setItem('motion.social.rules.v1.guest','yes');localStorage.setItem('motion.coach.prevention.v3.guest','1')")
        p=ctx.new_page()
        p.on("dialog",lambda d:d.accept())
        p.goto(url,wait_until="domcontentloaded")
        p.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        p.locator('html[data-motion-boot="ready"]').wait_for(state="attached")
        p.evaluate("state.profile.setupComplete=true;state.profile.motionTermsV1=true;state.profile.seenVersion=releaseNotes()[0].v;state.profile.motion=false;save();go('home')")
        expect(p.evaluate("perfClockTimer===null&&perfSocialTimer===null"),"idle workout and social timers stopped")
        help_page=ctx.new_page()
        help_page.goto(url+"help.html",wait_until="domcontentloaded")
        for question,action in [("question-10","login"),("question-11","recover"),("question-18","delete"),("question-24","rest"),("question-25","rest")]:
            help_page.locator("#mh-"+question+" > summary").click()
            expect(help_page.locator("#mh-"+question+" .mh-action-link").get_attribute("href")=="/?helpAction="+action,question+" opens its matching app action")
        help_page.goto(url+"?helpAction=recover",wait_until="domcontentloaded")
        help_page.locator(".m101-dialog").wait_for()
        expect(help_page.locator(".m101-dialog input[name=email]").count()==1,"password recovery opens directly from the help shortcut")
        expect(help_page.locator(".motion-help-return").count()==1,"app destination provides a return-to-help button")
        help_page.locator(".m101-dialog [data-m101-close]").click()
        help_page.locator(".motion-help-return").click()
        expect(help_page.url.endswith("/help.html"),"return button goes back to the help center")
        help_page.goto(url+"?helpAction=login",wait_until="domcontentloaded")
        help_page.locator("#gymEmail").wait_for()
        expect(help_page.locator(".motion-help-return").count()==1,"login shortcut opens the sign-in form")
        help_page.goto(url+"?helpAction=delete",wait_until="domcontentloaded")
        help_page.locator(".g99-account").wait_for()
        expect(help_page.locator(".g99-danger").count()==1,"account deletion shortcut opens the account controls")
        help_page.goto(url+"?helpAction=rest",wait_until="domcontentloaded")
        help_page.locator(".motion-help-rest").wait_for()
        help_page.locator(".motion-help-rest button.primary").click()
        expect(help_page.locator("#gt81Scroll").count()==1 and help_page.locator(".motion-help-return").count()==1,"rest shortcut opens the selected-day editor with a help return")
        help_page.close()
        # Explicitly enable motion: reduced-motion tests cannot detect replayed entrance animations.
        p.emulate_media(reduced_motion="no-preference")
        p.evaluate("""()=>{state.profile.motion=true;state.profile.performanceMode=false;
            gymSession={user:{id:'social-motion-fixture'},access_token:'fake',refresh_token:'fake',expires_at:9999999999};
            localStorage.setItem('motion.social.rules.v1.social-motion-fixture','yes');
            onlineFriends=[{id:'motion-friend',name:'Ami test',accepted:true,xp:5,xp_month:rankMonth()}];
            onlineMe={id:gymSession.user.id,name:'Test',xp:0,xp_month:rankMonth(),code:'ABCDEF123456'};
            onlineLoaded=true;onlineError='';window.motionOriginal=refreshOnline;refreshOnline=async()=>{};
            go('messages')}""")
        expect(p.evaluate("!!document.querySelector('.gc-entry')"),"first Social visit enables entrance")
        expect(p.evaluate("getComputedStyle(document.querySelector('.gc-card')).animationName==='gcIn'"),"Social CSS entrance enabled")
        expect(p.evaluate("""()=>{let card=document.querySelector('.gc-card');return !card.getAnimations().some(a=>!(a instanceof CSSAnimation))}"""),"no duplicate JavaScript card animation")
        p.evaluate("render();render()")
        expect(p.evaluate("!!document.querySelector('.gc-stable')&&getComputedStyle(document.querySelector('.gc-card')).animationName==='none'"),"same-screen renders never replay entrance")
        expect(p.evaluate("""()=>{let row=document.querySelector('.gc-conversation');return !!row&&!gcPaintList()&&row===document.querySelector('.gc-conversation')}"""),"unchanged conversations preserve DOM")
        p.evaluate("go('ranks')")
        expect(p.evaluate("!!document.querySelector('.gc-entry')&&getComputedStyle(document.querySelector('.gc-podium-column')).animationName==='gcGrow'"),"podium animates on genuine entry")
        p.evaluate("render();render()")
        expect(p.evaluate("getComputedStyle(document.querySelector('.gc-podium-column')).animationName==='none'&&getComputedStyle(document.querySelector('.gc-metal'),'::after').animationName==='none'"),"podium and shine do not restart on refresh")
        p.evaluate("go('friends')")
        expect(p.evaluate("!!document.querySelector('.gc-entry')"),"friends has independent entrance")
        p.evaluate("render()")
        expect(p.evaluate("!!document.querySelector('.gc-stable')"),"friends refresh remains static")
        p.evaluate("go('home');go('messages')")
        expect(p.evaluate("!!document.querySelector('.gc-entry')"),"returning to Social plays once again")
        p.evaluate("state.profile.motion=false;go('friends')")
        expect(p.evaluate("getComputedStyle(document.querySelector('.gc-card')).animationName==='none'"),"motion preference respected")
        p.evaluate("refreshOnline=window.motionOriginal;gymSession=null;onlineFriends=[];onlineMe=null;onlineLoaded=false;chatFriendId='';go('home')")
        p.emulate_media(reduced_motion="reduce")

        expect(p.evaluate("""()=>{let n=$('nav').firstElementChild;render();return n===$('nav').firstElementChild}"""),"unchanged navigation DOM preserved")
        expect(p.evaluate("""()=>{let e=library.find(e=>e.id==='smith');state.draft={date:date(),day:(new Date().getDay()+6)%7,name:'Perf',ex:[{...e,s:2}],sets:{'0-0':{kg:'40',reps:'10',done:true}},started:Date.now()-10000,focusStarted:Date.now()-10000,restEnd:Date.now()+60000,restDuration:60,flowPreview:false};go('work');return perfClockTimer!==null}"""),"workout scheduler active during session")
        expect(p.evaluate("['01:00','00:59'].includes(document.querySelector('#motionSessionTime')?.textContent)&&document.querySelector('#motionPhaseHint')?.textContent.includes('Temps restant')"),"configured recovery is shown as a countdown")
        p.evaluate("state.draft.restEnd=Date.now()+1000")
        p.wait_for_timeout(1750)
        expect(p.evaluate("state.draft.flowRestReady===true&&state.draft.restEnd===0"),"rest expiry preserved with consolidated scheduler")
        p.evaluate("state.draft=null;go('home')")
        expect(p.evaluate("perfClockTimer===null"),"workout scheduler stops after session")
        expect(p.evaluate("""()=>{let old=state.history,e={id:'smith',n:'Test',s:2,r:'10',t:60},h={date:'2020-01-01',day:0,name:'Test',ex:[e],sets:{'0-0':{done:true,kg:'30',reps:'10'}}};state.history=Array.from({length:5000},()=>h);let original=completed,calls=0;completed=function(x){calls++;return original(x)};try{let out=previous(e);return out.length===10&&calls===10&&out.every(x=>x.kg==='30')}finally{completed=original;state.history=old}}"""),"recent performances stop after ten matching sets")
        expect(p.evaluate("""()=>{let old=state.history,e={id:'smith',n:'Test',s:1,r:'10',t:60},h={date:'2020-01-01',day:0,name:'Test',ex:[e],sets:{'0-0':{done:true,kg:'30',reps:'10'}}};state.history=Array.from({length:5000},()=>h);let original=completed,calls=0;completed=function(x){calls++;return original(x)};try{let parent=perfRenderCache;perfRenderCache={state,history:state.history,food:state.food,day:date(),valid:null,foodDays:null};try{let a=progressValid(),b=progressValid();return a===b&&a.length===5000&&calls===5000}finally{perfRenderCache=parent}}finally{completed=original;state.history=old}}"""),"history validation reused within a render")
        expect(p.evaluate("""()=>{let old=state.food;state.food=Array.from({length:10000},(_,i)=>({date:i%2?'2020-01-01':'2020-01-02',name:'Test',cal:100}));let parent=perfRenderCache;perfRenderCache={state,history:state.history,food:state.food,day:date(),valid:null,foodDays:null};try{let a=gnRows('2020-01-01'),b=gnRows('2020-01-01');return a===b&&a.length===5000&&a[0].i===1&&gnRows('2020-01-02').length===5000}finally{perfRenderCache=parent;state.food=old}}"""),"nutrition index retains original entry positions")
        expect(p.evaluate("""()=>{let old=state.food;state.food=[{date:date(),cal:100}];let a=gnRows();state.food.push({date:date(),cal:200});let b=gnRows();state.food=old;return a.length===1&&b.length===2}"""),"nutrition changes visible outside render cache")
        expect(p.evaluate("""()=>{let original=gymSession;gymSession={user:{id:'perf-fixture'},access_token:'fake',refresh_token:'fake',expires_at:9999999999};localStorage.setItem('motion.social.rules.v1.perf-fixture','yes');page='messages';perfScheduleSocial();let on=perfSocialTimer!==null;page='home';perfScheduleSocial();gymSession=original;return on&&perfSocialTimer===null}"""),"social poll scoped to relevant pages")
        p.evaluate("gxAsk('Se déconnecter ?','La synchronisation cloud sera suspendue. Tes données resteront sur cet appareil.',()=>{},false,'Se déconnecter')")
        expect(p.locator(".gx-dialog.ms-confirm-dialog").evaluate("e=>e.getBoundingClientRect().height<320"),"short confirmation sheet fits its content on mobile")
        p.locator("[data-gx-cancel]").click()
        for width,height in [(320,480),(768,1024),(1280,800)]:
            p.set_viewport_size({"width":width,"height":height})
            p.evaluate("gxAsk('Confirmation de test','Texte court',()=>{},false,'Confirmer')")
            p.locator(".ms-dialog-actions button").first.wait_for()
            expect(p.locator(".ms-dialog-actions button").evaluate_all("els=>els.every(e=>e.getBoundingClientRect().height<=56)"),"compact confirmation buttons at "+str(width)+"px")
            expect(p.locator(".gx-dialog.ms-confirm-dialog").evaluate("e=>e.getBoundingClientRect().height<320"),"short confirmation sheet fits its content at "+str(width)+"px")
            p.locator("[data-gx-cancel]").click()
        p.set_viewport_size({"width":390,"height":844})
        session_recovery=p.evaluate("""async()=>{let oldSession=gymSession,oldPage=page,oldError=onlineError,oldAuth=localStorage.getItem('gym-auth-v1'),oldCloud=cloudReady,oldFetch=window.fetch,localData=localStorage.getItem('gym-v1'),invalid={user:{id:'refresh-expired'},access_token:'old-access',refresh_token:'missing-refresh',expires_at:0},transient={user:{id:'refresh-temporary'},access_token:'old-access',refresh_token:'temporary-refresh',expires_at:0},expiredCleared=false,notice='',localPreserved=false,temporaryKept=false;try{cloudReady=false;page='messages';localStorage.setItem('motion.social.rules.v1.refresh-expired','yes');gymSession=invalid;localStorage.setItem('gym-auth-v1',JSON.stringify(invalid));window.fetch=async()=>new Response(JSON.stringify({code:'refresh_token_not_found',message:'Invalid Refresh Token: Refresh Token Not Found'}),{status:400,headers:{'Content-Type':'application/json'}});try{await ensureGymSession()}catch(e){expiredCleared=e.sessionExpired===true}notice=onlineError;localPreserved=localStorage.getItem('gym-v1')===localData&&gymSession===null&&!localStorage.getItem('gym-auth-v1');gymSession=transient;localStorage.setItem('gym-auth-v1',JSON.stringify(transient));window.fetch=async()=>new Response(JSON.stringify({message:'Service unavailable'}),{status:503,headers:{'Content-Type':'application/json'}});try{await ensureGymSession()}catch{}temporaryKept=gymSession===transient&&JSON.parse(localStorage.getItem('gym-auth-v1')||'null')?.user?.id===transient.user.id;return expiredCleared&&notice.includes('Reconnecte-toi')&&document.querySelector('#gxToast .gx-toast small')?.textContent===notice&&localPreserved&&temporaryKept}finally{window.fetch=oldFetch;cloudReady=oldCloud;gymSession=oldSession;onlineError=oldError;if(oldAuth===null)localStorage.removeItem('gym-auth-v1');else localStorage.setItem('gym-auth-v1',oldAuth);localStorage.removeItem('motion.social.rules.v1.refresh-expired');page=oldPage;perfScheduleSocial();if(oldPage==='home')render();gxCloseToast()}}""")
        expect(session_recovery,"invalid refresh token clears only the expired session and preserves local workouts")
        ctx.close()
        browser.close()
finally:
    server.shutdown()
