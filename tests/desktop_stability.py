
"""Desktop Experience: real UI, isolated local server, no remote requests."""
import json, os, re, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"test-results"; OUT.mkdir(exist_ok=True)
VERSION=re.search(r"function releaseNotes\(\)\{return \[\{v:'([^']+)'",(ROOT/"app.js").read_text()).group(1)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
exercise={"id":"smith","n":"Développé incliné Smith","s":2,"r":"10","t":60,"c":""}
seed={"program":[{"day":d,"name":"Séance test","ex":[exercise]} for d in ["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"]],"history":[],"food":[],"weights":[],"draft":None,"profile":{"name":"Athlète Desktop","setupComplete":True,"seenVersion":VERSION,"motion":False,"sound":False,"goal":"Force","level":"Intermédiaire"}}
passed=[]; failed=[]
def check(value, msg):
    if not value: raise AssertionError(msg)
with sync_playwright() as pw:
    browser=getattr(pw,os.getenv("GYM_BROWSER","chromium")).launch()
    for w,h in [(1024,600),(1280,720),(1366,768),(1920,1080),(2560,1440),(3440,1440)]:
      for theme in ["dark","light"]:
        label=f"{w}x{h}-{theme}"
        ctx=browser.new_context(viewport={"width":w,"height":h},reduced_motion="reduce",service_workers="block")
        ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
        data=json.loads(json.dumps(seed));data["profile"]["appearance"]=theme
        ctx.add_init_script("localStorage.setItem('gym-v1',"+json.dumps(json.dumps(data)) + ");")
        p=ctx.new_page(); errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
        try:
          p.goto(url,wait_until="domcontentloaded");p.locator("#nav button").first.wait_for()
          for screen in ["home","program","stats","messages","profile","settings","updates","library","sportCoach","sportHistory","nutrition","performance","history","missions","coach","body","avatar","personal","audio","profileBackup","profileShare","customhome","sharedPrograms","friends","ranks","search"]:
            p.evaluate("(s)=>go(s)",screen)
            check(p.locator("#deSidebar").is_visible(),"desktop sidebar missing "+screen)
            check(p.locator("#nav button").count()==5,"five tabs")
            expected={"home":"TRACKER","program":"TRAINING","stats":"PROGRESSION","messages":"CONNECT","profile":"PROFIL","settings":"TRACKER","updates":"TRACKER","library":"TRAINING","sportCoach":"TRAINING","sportHistory":"TRAINING","nutrition":"NUTRITION","performance":"PROGRESSION","history":"PROGRESSION","missions":"PROGRESSION","coach":"PROGRESSION","body":"PROFIL","avatar":"PROFIL","personal":"PROFIL","audio":"TRACKER","profileBackup":"CLOUD","profileShare":"TRACKER","customhome":"TRACKER","sharedPrograms":"TRAINING","friends":"CONNECT","ranks":"CONNECT","search":"TRACKER"}[screen]
            check(p.locator("#deSidebar .de-brand b").inner_text()=="GYM"+expected,"sidebar brand "+screen)
            check(p.locator("#deSidebar .de-brand b").evaluate("e=>e.getBoundingClientRect().right<=e.closest('#deSidebar').getBoundingClientRect().right"),"brand fits "+screen)
            check(p.locator("#app>.gym-unified .de-crumb>small").inner_text()=="Gym Tracker /","breadcrumb root "+screen)
            check(p.locator("#app>.gym-unified .de-crumb>b").inner_text()==p.evaluate("dePageLabel(page)"),"breadcrumb page "+screen)
            check(p.locator("#app>.gym-unified").evaluate("""e=>{let b=e.getBoundingClientRect(),a=e.querySelector('.gym-avatar').getBoundingClientRect(),s=e.querySelector('button[aria-label="Recherche"]').getBoundingClientRect();let c=e.querySelector(".de-crumb").getBoundingClientRect();return b.height<=60&&s.left>=c.right&&s.left-c.right<=32&&a.right-s.left<=180&&a.right<=b.right}"""),"compact grouped header "+screen)

            check(p.evaluate("""()=>{let a=$('app').getBoundingClientRect(),n=$('nav').getBoundingClientRect();return a.left>=n.right&&a.right<=innerWidth+1&&n.left>=0&&n.bottom<=innerHeight+1&&a.width>500}"""),"main/sidebar geometry "+screen)
            bad=p.evaluate("""()=>Array.from(document.querySelectorAll('#app button,#app input,#app select')).filter(e=>e.getClientRects().length).map(e=>{let r=e.getBoundingClientRect();return {left:r.left,right:r.right,text:(e.getAttribute('aria-label')||e.textContent||e.id).slice(0,60)}}).filter(r=>r.left< -1.5||r.right>innerWidth+1.5)""")
            check(not bad,"control outside viewport "+screen+" "+str(bad[:4]))
            if screen=="library":check(p.locator(".g92-library-controls").evaluate("e=>getComputedStyle(e).display==='grid'"),"design library controls")
            if screen=="nutrition":check(p.locator(".g92-nutrition").count()==1,"nutrition visual module")
            if screen=="profile":check(p.locator(".g92-profile").count()==1,"profile visual module")
            if screen=="home":check(p.locator(".hp3").evaluate("e=>getComputedStyle(e).display==='grid'"),"dashboard grid")
            if screen=="program":check(p.locator(".de-program-detail").count()==1 and p.locator(".de-program-side").count()==1,"training columns")
            if screen=="settings":check(p.locator(".de-settings-group").count()==3,"settings groups")
            if screen=="avatar" and p.locator(".av2-strip").count():check(p.locator(".av2-strip").evaluate("e=>getComputedStyle(e).display==='grid'&&e.scrollWidth<=e.clientWidth+2"),"avatar grid constrained")
            if screen=="messages":check(p.locator("#gymEmail").evaluate("e=>e.getBoundingClientRect().width<500"),"login width")
            if screen in ["home","program","stats","messages","profile","settings"] and w in [1366,1920]:
              p.screenshot(path=str(OUT/f"desktop-{label}-{screen}.png"),full_page=True,timeout=5000)
          p.locator("#nav button").nth(1).click();check(p.evaluate("page==='program'"),"sidebar Sport")
          p.locator(".gtsp-days button").nth(2).click();check(p.evaluate("selected===2"),"calendar selection")
          p.locator("#nav button").nth(2).click();p.locator('#progressPeriods button[data-period="7"]').click();check(p.evaluate("progressPeriod===7"),"period selection")
          p.locator("#nav button").nth(0).click();p.evaluate("discoverUpdate()");p.locator("#v8UpdateOverlay .primary").click()
          check(p.locator("#v8UpdateOverlay .ie-release-actions button").count()==1,"release final button")
          check(p.locator("#deSidebar").evaluate("e=>e.inert"),"modal sidebar inert")
          p.locator("#v8UpdateOverlay .primary").click();check(p.evaluate("page==='home'&&!$('deSidebar').inert"),"release returns")
          p.locator("#app>.gym-unified .gym-bell").click()
          check(p.locator("#hp3Notice").is_visible(),"notifications open")
          p.locator("#app>.gym-unified .gym-bell").click()
          check(not p.locator("#hp3Notice").is_visible(),"notifications close")
          p.locator('#app>.gym-unified button[aria-label="Recherche"]').click()
          check(p.evaluate("page==='search'"),"header search")
          p.locator("#app>.gym-unified .gym-avatar").click()
          check(p.evaluate("page==='profile'"),"header profile")
          p.evaluate("go('messages')");p.locator("#gymEmail").fill("resize-test@example.invalid")
          p.set_viewport_size({"width":390,"height":844});p.wait_for_timeout(100)
          check(p.locator("#gymEmail").input_value()=="resize-test@example.invalid","resize preserves typed field")
          check(not p.locator("#deSidebar").count() or not p.locator("#deSidebar").is_visible(),"sidebar hidden on narrow")
          check(p.locator("#nav").evaluate("e=>e.getBoundingClientRect().bottom>innerHeight-60"),"mobile dock returns")
          check(not errors,str(errors));passed.append(label);print("PASS desktop",label,flush=True)
        except Exception as e:
          failed.append({"case":label,"error":str(e)});print("FAIL desktop",label,str(e),flush=True)
          try:p.screenshot(path=str(OUT/f"desktop-failure-{label}.png"),full_page=True,timeout=5000)
          except Exception:pass
        finally:ctx.close()
    browser.close()
server.shutdown()
report={"passed":len(passed),"failed":len(failed),"successes":passed,"failures":failed}
(OUT/"desktop-stability.json").write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps(report),flush=True)
if failed:raise SystemExit(1)
