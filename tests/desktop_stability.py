
"""Desktop Experience: real UI, isolated local server, no remote requests."""
import json, os, re, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
from local_http import LocalHTTP
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"test-results"; OUT.mkdir(exist_ok=True)
VERSION=re.search(r"function releaseNotes\(\)\{return \[\{v:'([^']+)'",(ROOT/"app.js").read_text(encoding="utf-8")).group(1)
server=LocalHTTP()
url=f"http://127.0.0.1:{server.server_port}/"
exercise={"id":"smith","n":"Développé incliné Smith","s":2,"r":"10","t":60,"c":""}
seed={"program":[{"day":d,"name":"Séance test","ex":[exercise]} for d in ["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"]],"history":[],"food":[],"weights":[],"draft":None,"profile":{"name":"Athlète Desktop","setupComplete":True,"motionTermsV1":True,"seenVersion":VERSION,"motion":False,"sound":False,"goal":"Force","level":"Intermédiaire"}}
passed=[]; failed=[]
def check(value, msg):
    if not value: problems.append(msg)
with sync_playwright() as pw:
    browser=getattr(pw,os.getenv("GYM_BROWSER","chromium")).launch()
    for w,h in [(1024,600),(1280,720),(1366,768),(1920,1080),(2560,1440),(3440,1440)]:
      for theme in ["dark","light"]:
        label=f"{w}x{h}-{theme}"
        ctx=browser.new_context(viewport={"width":w,"height":h},reduced_motion="reduce",service_workers="block")
        ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
        data=json.loads(json.dumps(seed));data["profile"]["appearance"]=theme
        ctx.add_init_script("localStorage.setItem('gym-motion-film-v10-hide:guest','yes');localStorage.setItem('motion.social.rules.v1.guest','yes');localStorage.setItem('motion.coach.prevention.v3.guest','1');localStorage.setItem('gym-v1',"+json.dumps(json.dumps(data)) + ");")
        p=ctx.new_page();p.set_default_timeout(5000); errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
        problems=[]
        try:
          p.goto(url,wait_until="domcontentloaded");p.locator("#nav button").first.wait_for(state="attached")
          p.locator('html[data-gym-ready="true"][data-motion-boot="ready"]').wait_for(state="attached",timeout=12000)
          p.locator('#d3Sidebar').wait_for()
          for screen in ["home","program","stats","messages","profile","settings","updates","library","sportCoach","sportHistory","nutrition","performance","history","missions","coach","body","avatar","personal","audio","profileBackup","profileShare","customhome","sharedPrograms","friends","ranks","search"]:
            p.evaluate("(s)=>go(s)",screen)
            p.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")
            check(p.locator("#d3Sidebar").is_visible(),"desktop sidebar missing "+screen)
            check(p.locator("#nav button").count()==5 and not p.locator("#nav").is_visible(),"mobile tabs hidden on desktop")
            check(p.locator("#d3Sidebar .d3-brand b").text_content()=="MOTION.","sidebar brand "+screen)
            check(p.locator("#d3Sidebar .d3-brand").evaluate("e=>e.getBoundingClientRect().right<=e.closest('aside').getBoundingClientRect().right+1"),"brand fits "+screen)
            check(p.locator("#app>.gym-unified .de-crumb>small").text_content()=="Gym Tracker /","breadcrumb root "+screen)
            check(p.locator("#app>.gym-unified .de-crumb>b").text_content()==p.evaluate("dePageLabel(page)"),"breadcrumb page "+screen)
            check(p.locator("#app>.gym-unified").evaluate("""e=>{let b=e.getBoundingClientRect(),a=Array.from(e.querySelectorAll('.m1083-header-actions button'),x=>x.getBoundingClientRect());return b.height<=76&&a.length===3&&a.every((r,i)=>r.width>=40&&r.left>=b.left&&r.right<=b.right+1&&(!i||r.left>=a[i-1].right-1))&&a[2].right-a[0].left<=180}"""),"compact grouped header "+screen)
            check(p.evaluate("""()=>{let a=$('app').getBoundingClientRect(),n=$('d3Sidebar').getBoundingClientRect();return a.left>=n.right-1&&a.right<=innerWidth+1&&n.left>=0&&n.bottom<=innerHeight+1&&a.width>500}"""),"main/sidebar geometry "+screen)
            # The desktop script's final presentation layer caps content at 1880px.
            if w>=1920 and screen!="work":check(p.locator("#app").evaluate("e=>e.getBoundingClientRect().width<=1882"),"large-screen content remains bounded")
            bad=p.evaluate("""()=>Array.from(document.querySelectorAll('#app button,#app input,#app select')).filter(e=>e.getClientRects().length).map(e=>{let r=e.getBoundingClientRect();return {left:r.left,right:r.right,text:(e.getAttribute('aria-label')||e.textContent||e.id).slice(0,60)}}).filter(r=>r.left< -1.5||r.right>innerWidth+1.5)""")
            check(not bad,"control outside viewport "+screen+" "+str(bad[:4]))
            if screen=="library":check(p.locator(".g92-library-controls").evaluate("e=>e.scrollWidth<=e.clientWidth+2 && !!e.querySelector('.m55-muscle-filter .motion-pills') && !!e.querySelector('#gtspSearch')"),"design library controls")
            if screen=="library":check(p.locator(".g92-library .el3-grid").evaluate("e=>{let cards=Array.from(e.querySelectorAll('.el3-card')).filter(x=>x.getClientRects().length),cols=getComputedStyle(e).gridTemplateColumns.split(' ').length,gap=parseFloat(getComputedStyle(e).columnGap),max=Math.max(0,...cards.map(x=>x.getBoundingClientRect().width));return cols>=2&&gap<=16&&max<=330}"),"compact exercise card density")
            if screen=="nutrition":check(p.locator(".g92-nutrition").count()==1,"nutrition visual module")
            if screen=="profile":check(p.locator(".g92-profile").count()==1,"profile visual module")
            if screen=="home":check(p.locator(".hp3").evaluate("e=>getComputedStyle(e).display==='grid'"),"dashboard grid")
            if screen=="program":check(p.locator(".gt91-daycard").count()==7 and p.locator(".motion-week-compact").is_visible() and p.locator(".gt91-week").is_visible(),"training columns")
            if screen=="settings":
              check(p.locator(".g99-settings-sidebar").is_visible() and p.locator(".g99-settings-sidebar-item").count()==11 and p.locator(".g99-settings-detail").is_visible() and not p.locator(".g99-settings-mobile-index").is_visible() and p.locator("#g99SettingsSearchSidebar").is_visible(),"desktop settings navigation")
              contrast=p.locator('.g99-settings-sidebar-item[aria-current="page"] .g99-settings-item-copy b').evaluate("""e=>{let cv=(s,k)=>{let c=getComputedStyle(s)[k].match(/[\\d.]+/g).slice(0,3).map(Number);return Math.max(...c)<=1?c.map(v=>v*255):c},l=c=>{c=c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},a=l(cv(e,'color')),b=l(cv(e.closest('button'),'backgroundColor'));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}""")
              check(contrast>=4.5,"desktop selected settings contrast")
              p.locator('.g99-settings-sidebar-item[data-setting-key="account"]').click()
              check(p.locator(".g99-profile-area-shell.g99-account .g99-settings-detail").is_visible(),"desktop account detail")
              p.locator('.g99-profile-area-shell .g99-settings-sidebar-item[data-setting-key="personal"]').click()
              check(p.evaluate("page==='personal'&&!!$('personalName')") and p.locator(".g99-profile-area-shell.g99-personal .g99-settings-sidebar").is_visible(),"desktop personal detail and navigation")
              p.locator('.g99-profile-area-shell .g99-settings-sidebar-item[data-setting-key="profile"]').click()
              check(p.evaluate("page==='profile'"),"desktop profile navigation")
              p.evaluate("go('settings')")
            if screen in ["settings","personal"] and (w,h) in [(1024,600),(1366,768)]:
              frame=p.evaluate("""()=>{let app=$('app'),detail=app.querySelector('.g99-settings-detail'),side=app.querySelector('.g99-settings-sidebar'),header=app.querySelector('.gym-unified'),banner=app.querySelector('.gtm-premium'),before={side:side.getBoundingClientRect().top,header:header.getBoundingClientRect().top,banner:banner?.getBoundingClientRect().top};detail.scrollTop=detail.scrollHeight;return{viewport:innerHeight,document:document.documentElement.scrollHeight,app:app.getBoundingClientRect().height,scrolled:detail.scrollTop>0,sideTop:side.getBoundingClientRect().top,headerTop:header.getBoundingClientRect().top,bannerTop:banner?.getBoundingClientRect().top,before}}""")
              check(frame["app"]<=frame["viewport"]+1 and frame["document"]<=frame["viewport"]+1 and frame["scrolled"] and frame["sideTop"]==frame["before"]["side"] and frame["headerTop"]==frame["before"]["header"] and frame["bannerTop"]==frame["before"]["banner"],"only profile detail scrolls while navigation and header stay fixed")
            if screen=="personal":
              check(p.locator(".g99-profile-area-shell.g99-personal .g99-settings-detail").is_visible() and p.locator("#personalName").is_visible(),"personal information uses profile detail layout")
            if screen=="avatar" and p.locator(".av2-strip").count():check(p.locator(".av2-strip").evaluate("e=>getComputedStyle(e).display==='grid'&&e.scrollWidth<=e.clientWidth+2"),"avatar grid constrained")
            if screen=="messages":check(p.locator("#gymEmail").evaluate("e=>e.getBoundingClientRect().width<500"),"login width")
            if screen in ["home","program","stats","messages","profile","settings"] and w in [1366,1920]:
              p.screenshot(path=str(OUT/f"desktop-{label}-{screen}.png"),full_page=True,timeout=5000)
          p.locator('#d3Sidebar [data-d3-go="program"]').click();check(p.evaluate("page==='program'"),"sidebar Sport")
          p.locator(".m55-sport-express .m55-date").nth(2).click();check(p.evaluate("selected===2"),"calendar selection")
          p.locator('#d3Sidebar [data-d3-go="stats"]').click();p.locator('#progressPeriods button[data-period="7"]').click();check(p.evaluate("progressPeriod===7"),"period selection")
          p.locator('#d3Sidebar [data-d3-go="home"]').click();p.evaluate("discoverUpdate()")
          release_enter=p.locator("#v8UpdateOverlay #motion-enter, #v8UpdateOverlay .ie-release-actions button")
          check(release_enter.count()==1,"release final button")
          check(p.locator("#d3Sidebar").evaluate("e=>e.inert"),"modal sidebar inert")
          release_enter.click();check(p.evaluate("page==='home'&&!$('d3Sidebar').inert"),"release returns")
          p.locator("#app>.gym-unified .gym-bell").click()
          check(p.locator("dialog.m1083-glass[open]").is_visible(),"notifications open")
          p.locator("dialog.m1083-glass [data-m101-close]").click()
          check(not p.locator("dialog.m1083-glass[open]").is_visible(),"notifications close")
          p.locator('#app>.gym-unified button[aria-label="Recherche"]').click()
          check(p.evaluate("page==='search'"),"header search")
          p.locator("#app>.gym-unified .gym-avatar").click()
          check(p.evaluate("page==='profile'"),"header profile")
          p.evaluate("go('messages')");p.locator("#gymEmail").fill("resize-test@example.invalid")
          p.set_viewport_size({"width":390,"height":844})
          p.locator("#d3Sidebar").wait_for(state="hidden")
          p.locator("#nav button").first.wait_for(state="visible")
          check(p.locator("#gymEmail").input_value()=="resize-test@example.invalid","resize preserves typed field")
          check(not p.locator("#d3Sidebar").count() or not p.locator("#d3Sidebar").is_visible(),"sidebar hidden on narrow")
          check(p.locator("#nav").evaluate("e=>e.getBoundingClientRect().bottom>innerHeight-60"),"mobile dock returns")
          check(not errors,str(errors))
          if problems: raise AssertionError(" | ".join(problems))
          passed.append(label);print("PASS desktop",label,flush=True)
        except Exception as e:
          print("CONTEXT",label,p.evaluate("()=>[page,document.body.className,deMedia()]"),errors[:2],flush=True)
          failed.append({"case":label,"error":str(e),"checks":problems});print("FAIL desktop",label,str(e),problems if not isinstance(e,AssertionError) else "",flush=True)
          try:p.screenshot(path=str(OUT/f"desktop-failure-{label}.png"),full_page=True,timeout=5000)
          except Exception:pass
        finally:ctx.close()
    browser.close()
server.shutdown()
report={"passed":len(passed),"failed":len(failed),"successes":passed,"failures":failed}
(OUT/"desktop-stability.json").write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps(report),flush=True)
if failed:raise SystemExit(1)
