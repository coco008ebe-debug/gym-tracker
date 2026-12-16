"""Fresh-profile test, isolated browser and local data; no real account or cloud calls."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "test-results"
OUT.mkdir(exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
def check(name, value):
    if not value:
        raise AssertionError(name)
    print("PASS",name,flush=True)

with sync_playwright() as pw:
    engine=os.environ.get("GYM_BROWSER","chromium")
    browser=getattr(pw,engine).launch(headless=True)
    context=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,has_touch=True,is_mobile=engine!="firefox",reduced_motion="reduce",service_workers="block")
    context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
    p=context.new_page()
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("dialog",lambda d:d.accept())
    def advance(stage):
        p.locator(".gt81-footer .gt81-primary").first.click()
        p.wait_for_function("(n)=>gt81?.stage===n",arg=stage)
    try:
        p.goto(url,wait_until="domcontentloaded")
        p.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        p.locator("#gt81Scroll").wait_for()
        check("fresh profile has no selected training days",p.evaluate("gt81.active.every(x=>!x)"))
        check("welcome has six feature rows",p.locator(".gt81-feature").count()==6)
        p.locator(".gt81-footer .gt81-primary").first.click()
        if p.evaluate("gt81.stage===1"):
            p.get_by_role("button",name="Continuer sans compte",exact=True).click()
        p.wait_for_function("gt81.stage===2")
        check("compact identity fits 390 x 844",p.locator("#gt81Scroll").evaluate("e=>e.scrollHeight<=e.clientHeight+3"))
        p.locator('input[oninput="gt81.profile.name=this.value"]').fill("Test")
        p.locator('input[oninput="gt81.profile.age=this.value"]').fill("25")
        p.locator('[data-choice-key="exerciseModel"][data-choice-value="female"]').click()
        advance(3)
        p.locator(".m109-choice-head button").click()
        check("all six goals selected",p.evaluate("gt81.goals.length===6"))
        advance(4)
        check("six experience levels",p.locator(".m109-level").count()==6)
        p.locator(".m109-level").nth(3).click()
        advance(5)
        advance(6)
        check("four equipment choices",p.locator('[data-choice-key="equipmentChoices"]').count()==4)
        advance(7)
        p.locator(".gt81-footer .gt81-primary").first.click()
        p.locator("#motionSetupDialog").wait_for()
        check("empty week rejected",p.evaluate("gt81.stage===7"))
        p.locator("#motionSetupDialog [data-accept]").click()
        for i in [0,2,4]:
            p.locator("#gt81Scroll .gt81-choices>button").nth(i).click()
        advance(8)
        p.evaluate("for(let i of [0,2,4])gt81TimeSet(i,60)")
        advance(9)
        p.locator(".m109-choice-head button").click()
        check("seven combined approaches",p.evaluate("gt81.approaches.length===7 && gt81PlanType()==='hybrid'"))
        advance(10)
        advance(11)
        p.locator('.motion-priority-visual [data-map="1"] path').first.click()
        check("front muscle selected",p.evaluate("gt81.priorities.includes('Pectoraux')"))
        for k in ["Dos","Épaules","Biceps","Triceps","Abdominaux"]:
            p.locator('[data-priority="'+k+'"]').click()
        check("six priorities accepted",p.evaluate("gt81.priorities.length===6"))
        p.locator(".motion-priority-count button").click()
        check("balanced clears selection",p.evaluate("gt81.priorities.length===0") and p.locator(".motion-priority-count button").get_attribute("aria-pressed")=="true")
        for k in ["Pectoraux","Dos","Épaules","Biceps","Triceps"]:
            p.locator('[data-priority="'+k+'"]').click()
        p.locator(".gt81-footer .gt81-primary").first.click()
        check("recommendation preview",p.locator(".motion-priority-preview").count()==1)
        advance(12)
        check("compatible generated active days",p.evaluate("gt81.days.every((d,i)=>gt81.active[i]?d.ex.length>0&&d.ex.every(e=>gt81EquipmentMatch(e,gt81.equipmentChoices)):d.ex.length===0)"))
        check("multiple rep schemes",p.evaluate("new Set(gt81.days.flatMap(d=>d.ex.map(e=>e.r))).size>=2"))
        check("reorder cards installed",p.locator(".m109-reorder [data-m101-card]").count()>1)
        p.evaluate("window.beforeOrder=gt81.days[0].ex.map(e=>e.id);motion101ProgramMove(0,1)")
        check("exercise order changes",p.evaluate("gt81.days[0].ex[1].id===window.beforeOrder[0]"))
        p.evaluate("gt81.stage=13;gt81Render()")
        check("seven foldable review cards",p.locator(".m109-summary-day").count()==7)
        p.locator(".gt81-footer .gt81-primary").first.click()
        p.locator("#motionSetupDialog [data-accept]").click()
        p.wait_for_function("gt81?.stage===14")
        check("goals and approach saved",p.evaluate("state.profile.setupComplete && state.profile.motionGoals.length===6 && state.profile.motionApproaches.length===7"))
        p.get_by_role("button",name="Entrer et découvrir le tutoriel",exact=True).click()
        p.locator("#motion109Tour").wait_for(timeout=10000)
        p.locator("#motion109Tour [data-step]").filter(has_text="2 / 8").wait_for(timeout=9000)
        check("tour auto-navigates without clicking next",p.locator("#motion109Tour [data-step]").inner_text()=="2 / 8" and p.evaluate("page==='program'"))
        p.locator("#motion109Tour [data-pause]").click()
        check("tour can pause",p.locator("#motion109Tour [data-pause]").inner_text()=="Reprendre")
        p.locator("#motion109Tour [data-stop]").click()
        check("tour returns home",p.evaluate("page==='home'&&!document.getElementById('motion109Tour')&&!qsModal"))
        check("no browser errors",not errors)
    except Exception:
        p.screenshot(path=str(OUT/("onboarding109-"+engine+".png")),full_page=True)
        print("Browser errors:",errors,flush=True)
        raise
    finally:
        context.close()
        browser.close()
        server.shutdown()
