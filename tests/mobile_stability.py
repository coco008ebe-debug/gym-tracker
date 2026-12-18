"""Read-only browser regression tests. All accounts and data are fictional.
Run from the repository root: python -m pip install playwright; playwright install chromium; python tests/mobile_stability.py
"""
import json
import os
import re
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
VERSION = re.search(r"function releaseNotes\(\)\{return \[\{v:'([^']+)'", (ROOT/"app.js").read_text()).group(1)
OUT = ROOT / "test-results"
OUT.mkdir(exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
exercise = {"id":"smith","n":"Développé incliné Smith — exercice de test au nom particulièrement long","s":2,"r":"10","t":60,"c":""}
hold = {"id":"lib-kettlebell-rack-hold","n":"Maintien kettlebell aux épaules","s":1,"r":"30 s","t":60,"c":""}
program = [{"day":d,"name":"Pectoraux et triceps — séance de test","ex":[exercise,hold]} for d in ["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"]]
seed = {"program":program,"history":[],"weights":[],"food":[],"profile":{"name":"Athlète Test Au Nom Très Long","setupComplete":True,"seenVersion":VERSION,"motion":False,"avatar":10,"avatarColor":"#5340a0","goal":"Force","level":"Intermédiaire","sound":False,"calories":2500},"draft":None,"nutritionFoods":[{"id":"gn-custom-test","name":"Aliment personnalisé "+ "long "*12,"cat":"Personnalisés","cal":120,"pro":10,"carbs":15,"fat":2,"icon":"🍽"}]}
sizes = [(320,568),(375,667),(390,844),(430,932),(768,1024),(844,390),(320,480)]
results=[]
failures=[]
def check(name, value):
    if not value: raise AssertionError(name)
def bounds(p, selector):
    # Filter chips are horizontally scrollable. Verify each chip is reachable.
    data=p.locator(selector).evaluate_all("""els=>els.filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{
        const strip=e.closest('.motion-pills,.nv8-filters');
        let old=0,reachable=true;
        if(strip&&strip!==e){
            old=strip.scrollLeft;
            const a=e.getBoundingClientRect(),b=strip.getBoundingClientRect();
            if(a.right>b.right||a.left<b.left)strip.scrollTo({left:old+a.left-b.left,behavior:'instant'});
            const x=e.getBoundingClientRect(),y=strip.getBoundingClientRect();
            reachable=x.left>=y.left-1.5&&x.right<=y.right+1.5;
        }
        let r=e.getBoundingClientRect(),out={left:r.left,right:r.right,width:r.width,height:r.height,text:e.getAttribute('aria-label')||e.textContent.slice(0,60),reachable};
        if(strip&&strip!==e)strip.scrollTo({left:old,behavior:'instant'});
        return out
    })""")
    width=p.evaluate("document.documentElement.clientWidth")
    check(selector+" has visible elements",bool(data))
    for r in data:
        check(f"{selector} outside viewport {r}",r["reachable"] and r["left"]>=-1.5 and r["right"]<=width+1.5)
def wait_condition(p, expression, timeout=3000):
    # Avoid Playwright eval-based waits, without relaxing the production CSP.
    deadline=time.monotonic()+timeout/1000
    while time.monotonic()<deadline:
        if p.evaluate(expression): return
        p.wait_for_timeout(50)
    raise AssertionError("Condition not reached: "+expression)
def click(p, selector):
    l=p.locator(selector).first
    l.evaluate("(e)=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
    l.click(timeout=3500)
def layout(p, selector, action):
    check(selector+" has no horizontal clipping",p.locator(selector).evaluate("(e)=>e.scrollWidth<=e.clientWidth+2"))
    if action: bounds(p,action)
def run_case(p, name, fn):
    try:
        fn()
        results.append(name)
        print("PASS",name,flush=True)
    except Exception as e:
        failures.append({"case":name,"error":str(e)})
        print("FAIL",name,str(e),flush=True)
        try: p.screenshot(path=str(OUT/(name.replace("/","_").replace(" ","_")+".png")),full_page=True,timeout=3000)
        except Exception: pass
        # A failed assertion must not leave a native modal or dirty draft blocking
        # later cases. The original failure remains in the report.
        try:
            p.reload(wait_until="domcontentloaded")
            p.locator('html[data-gym-ready="true"][data-motion-boot="ready"]').wait_for(state="attached",timeout=12000)
            check("isolated test recovery",p.locator("dialog[open],#v8UpdateOverlay,#udTour").count()==0)
        except Exception as recovery_error:
            failures.append({"case":name+"/isolation","error":str(recovery_error)})
            print("FAIL",name+"/isolation",str(recovery_error),flush=True)

with sync_playwright() as pw:
    engine=os.environ.get('GYM_BROWSER','chromium')
    browser=getattr(pw,engine).launch(headless=True)
    for width,height in sizes:
      for theme in ["dark","light"]:
        label=f"{width}x{height}-{theme}"
        context=browser.new_context(viewport={"width":width,"height":height},device_scale_factor=1,has_touch=True,is_mobile=engine!='firefox',reduced_motion="reduce",service_workers="block")
        context.route("**/*",lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())
        data=json.loads(json.dumps(seed))
        data["profile"]["appearance"]=theme
        # Simulate a returning athlete who explicitly chose not to see the V10 film.
        # The release overlay is tested separately; it must not intercept every other test.
        context.add_init_script("localStorage.setItem('gym-motion-film-v10-hide:guest','yes');localStorage.setItem('gym-v1',"+json.dumps(json.dumps(data,ensure_ascii=False))+");")
        p=context.new_page()
        errors=[]
        p.on("pageerror",lambda e: (errors.append(str(e)), print("BROWSER ERROR",label,str(e),flush=True)))
        p.on("dialog",lambda d:d.accept())
        try:
            p.goto(url,wait_until="domcontentloaded")
            p.locator("#nav button").first.wait_for()
            p.locator('html[data-gym-ready="true"]').wait_for(state="attached")
            check("9.1.4 modules loaded",p.evaluate("!!window.gym913Ready && !!window.gym914Ready && !!window.gym915Ready"))
            p.locator('html[data-motion-boot="ready"]').wait_for(state="attached")
            check("returning athlete has no blocking film", p.locator("#v8UpdateOverlay").count()==0)
            def design920():
                prior=p.evaluate("JSON.stringify(state)")
                check("design system CSS loaded",p.evaluate("""()=>getComputedStyle(document.documentElement).getPropertyValue('--g92-r-lg').trim()==='12px'"""))
                for screen, selector in [('library','.g92-library'),('nutrition','.g92-nutrition'),('profile','.g92-profile')]:
                    p.evaluate("(s)=>go(s)",screen)
                    check("design module "+screen,p.locator(selector).count()==1)
                    bounds(p,selector+" button")
                    check("design module fits "+screen,p.locator(selector).evaluate("e=>e.getBoundingClientRect().right<=innerWidth+1"))
                p.evaluate("go('library')")
                check("library controls grouped",p.locator(".g92-library-controls #gtspSearch").count()==1 and p.locator(".g92-library-controls #el41Filter").count()==1)
                check("library card image retained",p.locator(".el3-card .el3-media img").count()>0)
                p.evaluate("go('home')")
                check("home dashboard retained",p.locator(".hp3").count()==1)
                check("visual navigation does not change workout, program or history",p.evaluate("""raw=>{let old=JSON.parse(raw);return JSON.stringify([old.program,old.history,old.draft,old.food])===JSON.stringify([state.program,state.history,state.draft,state.food])}""",prior))
            run_case(p,label+"/design-9.2.0",design920)
            def navigation():
                for screen in ["home","program","stats","profile","settings","updates","missions","coach","body","nutrition","library","messages"]:
                    p.evaluate("(screen)=>go(screen)",screen)
                    p.wait_for_timeout(35)
                    bounds(p,"#nav button")
                    bounds(p,"#nav .ms-nav-label")
                    check("nav label text fits",p.locator("#nav .ms-nav-label").evaluate_all("els=>els.every(e=>e.scrollWidth<=e.clientWidth+1)"))
                    bounds(p,"#app>.gym-unified")
                    bounds(p,"#app>.gym-unified .m1083-header-actions button")
                    check("five tabs",p.locator("#nav button").count()==5)
                p.evaluate("go('profile')")
                rect=p.locator(".gp3-avatarwrap").bounding_box()
                check("avatar ring square",abs(rect["width"]-rect["height"])<=1)
            run_case(p,label+"/navigation-profile",navigation)
            def food():
                p.evaluate("go('nutrition');gnChooseMeal(1)")
                p.wait_for_timeout(50)
                total=p.evaluate("gnAll().length")
                check("expanded catalogue",total>=62 and 0<p.locator(".nv8-food").count()<=total)
                initial=p.locator(".nv8-food").count()
                if initial<total:
                    click(p,".nv8-more")
                    check("load more increases visible catalogue",p.locator(".nv8-food").count()>initial)
                bounds(p,".nv8-filters button")
                bounds(p,".nv8-food .nv8-plus")
                bounds(p,".nv8-foodmedia")
                b=p.locator(".nv8-filters").bounding_box(); r=p.locator(".nv8-foodgrid").bounding_box()
                check("filter above results",b["y"]+b["height"]<=r["y"]+1)
                check("media stays inside each card",p.locator(".nv8-food").evaluate_all("els=>els.every(e=>{let a=e.getBoundingClientRect(),b=e.querySelector('.nv8-foodmedia').getBoundingClientRect();return b.left>=a.left-1&&b.right<=a.right+1&&b.top>=a.top-1&&b.bottom<=a.bottom+1})"))
                p.locator(".nv8-search").fill("Banane")
                click(p,'.nv8-food [aria-label="Ajouter Banane"]')
                check("selected Banana",p.evaluate("gnFood().name")== "Banane")
                click(p,'button[onclick="gnAdd(true)"]')
                check("saved meal",p.evaluate("state.food.length===1 && state.food[0].meal===1 && gn.tab===2"))
                p.locator(".nv8-search").fill("poulet")
                check("search",p.locator(".nv8-food").count()>0 and p.locator(".nv8-food h3").evaluate_all("els=>els.every(e=>smartNorm(e.textContent).includes('poulet')||smartNorm(e.closest('.nv8-foodbody').querySelector('small').textContent).includes('poulet'))"))
                click(p,'.nv8-food [aria-label="Ajouter Blanc de poulet cuit"]')
                click(p,'button[onclick="gnAdd()"]')
                check("second entry",p.evaluate("state.food.length===2 && state.food[1].meal===1"))
            run_case(p,label+"/nutrition",food)

            def gym913():
                check("nutrition module loaded",p.evaluate("window.gym913Ready && window.gym913Ready.foods === 74"))
                check("candidate counts",p.evaluate("gym913Ready.recipes===8 && gym913Ready.machines===15 && new Set(gnAll().map(x=>x.id)).size===gnAll().length"))
                p.evaluate("window.gt913Prior={food:state.food.slice(),fav:gnFavs().slice()};go('nutrition');gnTab(4)")
                try:
                    check("all recipes",p.locator(".gn6-recipe").count()==8)
                    bounds(p,".gn6-filters button")
                    bounds(p,".gn6-favline button")
                    check("filters do not overlap",p.locator(".gn6-filters button").evaluate_all("els=>els.every((a,i)=>els.slice(i+1).every(b=>{let x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return x.right<=y.left+1||y.right<=x.left+1||x.bottom<=y.top+1||y.bottom<=x.top+1}))"))
                    p.evaluate("gn6SetFilter(0)")
                    check("breakfast recipes",p.locator(".gn6-recipe").count()==2)
                    p.evaluate("gn6ToggleFav('gn6-recipe-porridge');gn6OnlyFav()")
                    check("recipe favorites",p.locator(".gn6-recipe").count()==1)
                    p.evaluate("gn6OnlyFav();gn6SetFilter(-1);gn6OpenRecipe('gn6-recipe-porridge')")
                    check("recipe detail",p.locator(".gn6-recipe-detail").count()==1)
                    p.locator("#gnQty").fill("0.5")
                    click(p,'button[onclick="gnAdd()"]')
                    check("half portion saved",p.evaluate("state.food.at(-1).foodId==='gn6-recipe-porridge'&&state.food.at(-1).meal===0&&Math.abs(state.food.at(-1).cal-239)<2"))
                    p.evaluate("gnChooseMeal(1);gnOpen(gnAll().findIndex(f=>f.id==='gn6-cola'))")
                    check("drink volume",p.evaluate("gn.unit==='ml'&&Math.abs(gnDisplayQty()-330)<.01"))
                    click(p,'button[onclick="gnAdd()"]')
                    check("drink calories",p.evaluate("state.food.at(-1).foodId==='gn6-cola'&&Math.abs(state.food.at(-1).cal-138.6)<.2"))
                    p.evaluate("gnTab(3)")
                    check("coach context",p.locator(".nv8-advice").filter(has_text="occasionnellement").count()==1 and p.locator(".nv8-advice").filter(has_text="occasionnellement").inner_text().lower().find("cola")>=0)
                    check("machine type",p.evaluate("smartMatch(library.find(x=>x.id==='lib-belt-squat'),'machine')&&exerciseWeighted(library.find(x=>x.id==='lib-belt-squat'))"))
                finally:
                    p.evaluate("gnPersist('food',window.gt913Prior.food);gnPersist('nutritionFavorites',window.gt913Prior.fav);go('home')")
            run_case(p,label+"/gym913-recipes",gym913)

            def library():
                p.evaluate("go('library');gtSport.layout='grid';render()")
                check("muscle icons hidden in catalogue",p.locator(".el3-groups button").count()==0)
                check("catalogue mobile header stays in normal flow",p.evaluate("""()=>innerWidth>=900||getComputedStyle(document.querySelector('#app>.gym-unified')).position==='relative'"""))
                check("exercise grid cards and controls do not overlap",p.evaluate("""()=>{let cards=[...document.querySelectorAll('.el3-card')],inside=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;return cards.length>0&&cards.every((c,i)=>{let r=c.getBoundingClientRect(),m=c.querySelector('.el3-media').getBoundingClientRect(),b=c.querySelector('.el3-body').getBoundingClientRect(),buttons=[...c.querySelectorAll('.el3-actions button')].map(e=>e.getBoundingClientRect());return inside(m,r)&&inside(b,r)&&m.bottom<=b.top+1&&buttons.every(x=>inside(x,r))&&buttons[0].right<=buttons[1].left+1&&cards.slice(i+1).every(o=>{let s=o.getBoundingClientRect();return Math.min(r.right,s.right)-Math.max(r.left,s.left)<=1||Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)<=1})})}"""))
                check("no header overlay when scrolling catalogue",p.evaluate("""()=>{if(innerWidth>=900)return true;let h=document.querySelector('#app>.gym-unified'),c=document.querySelectorAll('.el3-card')[4];if(!c)return false;let y=window.scrollY;window.scrollTo(0,c.getBoundingClientRect().top+y-8);let hr=h.getBoundingClientRect(),cr=c.getBoundingClientRect(),ok=hr.bottom<=cr.top+1;window.scrollTo(0,y);return ok}"""))
                before=p.evaluate("JSON.stringify(state)")
                click(p,"#el41Filter")
                bounds(p,".el41-muscles button")
                check("distinct muscle icons",p.locator(".el41-muscles button svg").evaluate_all("els=>new Set(els.map(e=>e.innerHTML)).size===els.length"))
                click(p,"[data-group='1']")
                click(p,"[data-group='2']")
                click(p,"[data-equip='11']")
                check("draft filters are not applied",p.evaluate("gtSport.groups.length===0 && gtSport.equipments.length===0"))
                click(p,"[data-apply]")
                check("multi filter applied",p.evaluate("gtSport.groups.length===2 && gtSport.equipments.length===1 && el41Rows().every(e=>(smartMatch(e,'Pectoraux')||smartMatch(e,'Dos'))&&smartMatch(e,'machine'))"))
                check("filtering does not write state",p.evaluate("JSON.stringify(state)")==before)
                click(p,"#el41Filter")
                click(p,"[data-reset]")
                click(p,"[data-close]")
                check("cancel preserves filters",p.evaluate("gtSport.groups.length===2"))
                p.evaluate("el41Clear()")
                bounds(p,".el3-actions .el3-add")
                p.evaluate("gtSport.layout='list';render()")
                bounds(p,".el3-actions .el3-add")
                check("list actions remain within cards",p.evaluate("""()=>[...document.querySelectorAll('.el3-card')].every(c=>{let r=c.getBoundingClientRect();return [...c.querySelectorAll('.el3-actions button')].every(b=>{let x=b.getBoundingClientRect();return x.left>=r.left-1&&x.right<=r.right+1&&x.bottom<=r.bottom+1})})"""))
                p.evaluate("gtSport.q='kettlebell';gtSportFilter()")
                click(p,".el3-actions .el3-add")
                check("exercise add workflow",p.evaluate("page==='sportDetail' && gtSport.stage===1"))
                p.evaluate("gtSportCancel();go('program')")
            run_case(p,label+"/exercise-library",library)
            def training_machines():
                before=p.evaluate("JSON.stringify(state)")
                check("120 new unique exercises",p.evaluate("""()=>{let a=library.filter(e=>anatomy[e.id]?.equipment&&!Object.values(anatomy[e.id].poses||{}).some(p=>p.startsWith('cc0/')));return a.length===120&&new Set(library.map(e=>e.id)).size===library.length&&a.every(e=>exerciseWeighted(e)&&!exerciseTimed(e)&&Object.keys(anatomy[e.id].poses).length===2)}"""))
                check("equipment counts and exclusive filters",p.evaluate("""()=>{let a=library.filter(e=>anatomy[e.id]?.equipment&&!Object.values(anatomy[e.id].poses||{}).some(p=>p.startsWith('cc0/'))),k=['machine','poulie','halteres','barre'];return k.every((x,i)=>a.filter(e=>smartMatch(e,x)).length===[30,10,35,45][i])&&a.every(e=>k.filter(x=>smartMatch(e,x)).length===1)}"""))
                check("existing assisted machines included",p.evaluate("['lib-assisted-pull-ups','lib-assisted-dips','lib-hip-abduction','lib-seated-calf-raise'].every(id=>smartMatch(library.find(e=>e.id===id),'machine'))"))
                calendar_before=p.evaluate("({week:frWeek,day:selected})")
                try:
                    p.evaluate("go('program');frWeekMove(1);gt91SelectDay(0)")
                    check("hero renders",p.locator(".gt91-planhero").count()==1)
                    check("session title has usable width",p.locator(".gt91-planhero>div").first.evaluate("e=>e.getBoundingClientRect().width>=120"))
                    check("title is horizontal",p.locator(".gt91-planhero h2").evaluate("e=>getComputedStyle(e).writingMode==='horizontal-tb'&&e.getBoundingClientRect().height<150"))
                    check("anatomical map and text do not overlap",p.locator(".gt91-planhero").evaluate("e=>{let a=e.firstElementChild.getBoundingClientRect(),b=e.lastElementChild.getBoundingClientRect();return a.right<=b.left+1&&b.width<=136.5}"))
                    check("no state mutation",p.evaluate("JSON.stringify(state)")==before)
                finally:
                    p.evaluate("(v)=>{frWeek=v.week;selected=v.day;render();go('home')}",calendar_before)
            run_case(p,label+"/training-machines",training_machines)
            def glutes_no_equipment():
                check("87 unique new glute exercises",p.evaluate("""()=>{let a=library.filter(e=>anatomy[e.id]?.gt92New);return a.length===87&&new Set(library.map(e=>e.id)).size===library.length&&a.every(e=>smartMatch(e,'Fessiers'))}"""))
                check("40 new glute exercises strictly no equipment",p.evaluate("""()=>{let a=library.filter(e=>anatomy[e.id]?.gt92New&&smartMatch(e,'sans matériel'));return a.length===40&&a.every(e=>!exerciseWeighted(e)&&smartMatch(e,'Fessiers')&&gt81Compatible(e,{equipment:'bodyweight'}))}"""))
                check("22 repetition and 18 timed movements",p.evaluate("""()=>{let a=library.filter(e=>anatomy[e.id]?.gt92New&&smartMatch(e,'sans matériel'));return a.filter(e=>exerciseTimed(e)).length===18&&a.filter(e=>!exerciseTimed(e)).length===22}"""))
                check("exclude bench ball TRX and machine",p.evaluate("""()=>['lib-single-leg-hip-thrust','lib-box-squat','lib-balance-dome-glute-bridge','lib-stability-ball-hip-bridge','lib-trx-squat','lib-cable-kickback','lib-smith-machine-hip-thrust'].every(id=>{let e=library.find(e=>e.id===id);return e&&!smartMatch(e,'sans matériel')})"""))
                check("two combined filters include all 40",p.evaluate("""()=>{let old={q:gtSport.q,fav:gtSport.fav};try{gtSport.q='';gtSport.fav=false;let a=el41Rows({g:['Fessiers'],e:['sans matériel'],sort:'name'});return a.filter(e=>anatomy[e.id]?.gt92New).length===40&&a.every(e=>smartMatch(e,'Fessiers')&&smartMatch(e,'sans matériel'))}finally{Object.assign(gtSport,old)}}"""))
                check("demonstration preference does not change workouts",p.evaluate("""()=>{let old=state.profile.exerciseModel,program=JSON.stringify(state.program);try{state.profile.exerciseModel='female';let a=gt92Image('images/flat/single-leg-glute-bridge-start.webp'),b=gt92Image('images/flat/bench-press-start.webp');state.profile.exerciseModel='male';let c=gt92Image('images/flat/bench-press-start.webp');return a.startsWith('data:image/svg+xml')&&b==='about:blank'&&c.includes('exercise-dataset.com')&&JSON.stringify(state.program)===program}finally{if(old===undefined)delete state.profile.exerciseModel;else state.profile.exerciseModel=old}}"""))
            run_case(p,label+"/glutes-no-equipment",glutes_no_equipment)
            def female_visual_studio():
                check("31 matching original female exercise models",p.evaluate("""()=>{let ids=new Set(library.flatMap(e=>Object.values(anatomy[e.id]?.poses||{}).map(gt92Slug)));return Object.keys(gt93Definitions).length===31&&Object.keys(gt93Definitions).every(k=>ids.has(k))}"""))
                check("all generated frames parse as SVG",p.evaluate("""()=>Object.values(gt93Definitions).every(d=>d.slice(0,2).every(name=>{let svg=gt93Svg(name),doc=new DOMParser().parseFromString(svg,'image/svg+xml');return svg.length>1000&&doc.documentElement.localName==='svg'&&!doc.querySelector('parsererror')}))"""))
                check("dynamic positions differ and holds have one position",p.evaluate("""()=>Object.values(gt93Definitions).filter(d=>d[0]!==d[1]).length===15&&gt93Definitions['glute-bridge-hold'][0]===gt93Definitions['glute-bridge-hold'][1]"""))
                check("female fallback never uses male image",p.evaluate("""()=>{let old=state.profile.exerciseModel;try{state.profile.exerciseModel='female';return gt92Image('images/flat/glute-bridge-start.webp').startsWith('data:image/svg+xml')&&gt92Image('images/flat/glute-bridge-start.webp')!==gt92Image('images/flat/glute-bridge-peak.webp')&&gt92Image('images/flat/bench-press-start.webp')==='about:blank'}finally{if(old===undefined)delete state.profile.exerciseModel;else state.profile.exerciseModel=old}}"""))
                check("embedded example renders",p.evaluate("""async()=>{let img=new Image();img.src=gt93Image('images/flat/glute-bridge-start.webp');try{await img.decode();return img.naturalWidth===300&&img.naturalHeight===280}catch{return false}}"""))
            run_case(p,label+"/female-visual-studio",female_visual_studio)
            def navigation_memory():
                p.evaluate("navClearMemory();go('home',{skip:true});go('settings')")
                p.evaluate("navBack()")
                check("settings returns to actual home origin",p.evaluate("page==='home'"))
                p.evaluate("go('history');go('settings');openSettingsSection9('appearance');go('audio')")
                click(p,'.settings-head button[aria-label="Retour"]')
                check("settings subsection restored",p.evaluate("page==='settings'&&settingsSection9==='appearance'"))
                p.evaluate("navBack()")
                check("settings root restored",p.evaluate("page==='settings'&&!settingsSection9"))
                p.evaluate("navBack()")
                check("history origin restored",p.evaluate("page==='history'"))
                p.evaluate("go('library');gtSport.q='curl';gtSport.groups=['Biceps'];gtSport.layout='list';render()")
                p.evaluate("gtSportOpen(gtSportKey(el41Rows()[0]))")
                click(p,'.gtsp-between button')
                check("catalogue filters restored",p.evaluate("page==='library'&&gtSport.q==='curl'&&gtSport.groups[0]==='Biceps'&&gtSport.layout==='list'"))
                p.evaluate("el41Clear();go('program');frWeekMove(-1);selected=2;render();go('settings');navBack()")
                check("calendar state restored",p.evaluate("page==='program'&&frWeek===-1&&selected===2"))
                p.evaluate("go('nutrition');gnTab(2);gn.q='';gnFilter();gnOpen(0)")
                check("nutrition detail available",p.evaluate("gn.view==='detail'"))
                p.evaluate("go('settings');navBack()")
                check("nutrition detail origin restored",p.evaluate("page==='nutrition'&&gn.view==='detail'"))
                p.evaluate("gnBack()")
                check("nutrition catalogue tab restored",p.evaluate("gn.view==='main'&&gn.tab===2"))
                p.evaluate("navClearMemory();go('home',{skip:true})")
            run_case(p,label+"/navigation-memory",navigation_memory)
            def calendar():
                p.evaluate("go('program');frWeekMove(1)")
                bounds(p,".fr-week-navigation button")
                bounds(p,".gtsp-days button")
                check("seven planning rows",p.locator(".gt91-daycard").count()==7)
                check("alternating backgrounds",p.locator(".gt91-daycard.even").count()==4 and p.locator(".gt91-daycard.odd").count()==3)
                bounds(p,".gt91-daycard")
                p.evaluate("frToday();go('stats')")
                if p.locator(".gu-empty").count():
                    check("empty-state background exists",p.locator(".gu-empty .gu-kpis .panel").count()==4)
                    check("empty-state background not interactive",p.locator(".gu-empty .gu-blur").get_attribute("inert") is not None)
                    bounds(p,".gu-empty .gu-orb")
                    bounds(p,".gu-empty .gu-empty-content button")
                else:
                    bounds(p,".progress-kpi")
                p.evaluate("go('body')")
            run_case(p,label+"/calendar-stats",calendar)
            def workout():
                p.evaluate("state.draft={date:date(),day:(new Date().getDay()+6)%7,name:'Séance longue de test',ex:[library.find(e=>e.id==='smith')||state.program[0].ex[0],library.find(e=>e.id==='lib-kettlebell-rack-hold')],sets:{'0-0':{kg:'40',reps:'10'}},started:Date.now(),focusStarted:0,flowPreview:false};go('work')")
                p.wait_for_timeout(100)
                bounds(p,".g99w-step button")
                check("44px targets",p.locator(".g99w-step button").evaluate_all("els=>els.every(e=>e.getBoundingClientRect().width>=43&&e.getBoundingClientRect().height>=43)"))
                click(p,".focus-footer .primary")
                check("series started",p.evaluate("!!state.draft.seriesStarted"))
                check("effort screen displayed",p.locator('.g915-work[data-g92-phase="active"] .motion-chrono[data-motion-phase="effort"]').count()==1)
                bounds(p,".motion-chrono")
                click(p,".focus-footer .primary")
                check("series saved",p.evaluate("state.draft.sets['0-0'].done===true"))
                p.evaluate("state.draft=null;go('home')")
            run_case(p,label+"/workout",workout)

            def workout914():
                prior=p.evaluate("JSON.stringify(state)")
                prior_end=p.evaluate("end")
                try:
                    p.evaluate("""()=>{state.draft={date:date(),day:0,name:'Séance 9.1.4',ex:[{...library.find(e=>e.id==='smith'),s:3},{...library.find(e=>e.id==='lib-belt-squat'),s:2}],sets:{'0-0':{done:true,kg:'42.5',reps:'10'},'1-0':{kg:'20',reps:'9'}},started:Date.now()-60000,focusStarted:Date.now()-60000,flowPreview:false,flowLast:'0-0',restOverride:{0:45},focusNotes:{1:'note'}};end=0;go('work')}""")
                    bounds(p,".g915-float button")
                    p.evaluate("window.__gw914Clock=document.getElementById('sessionClock');window.__gw914Start=state.draft.focusStarted;focusPrevious()")
                    check("correction dialog",p.locator(".gw914-dialog[open]").count()==1)
                    check("Smart Series prototype",p.locator(".gw914-smart-series[open] .gw914-smart-head h2").inner_text()=="Modifier la série 1")
                    bounds(p,".gw914-smart-step button")
                    p.evaluate("window.__smartDialog=document.querySelector('.gw914-smart-series');window.__smartKg=document.getElementById('correctionKg');window.__smartRect=JSON.stringify(window.__smartDialog.getBoundingClientRect().toJSON())")
                    click(p,'[data-field="correctionKg"][data-delta="0.5"]')
                    check("charge plus half kg",p.locator("#correctionKg").input_value()=="43")
                    click(p,'[data-field="correctionReps"][data-delta="-1"]')
                    check("reps and live volume",p.locator("#correctionReps").input_value()=="9" and p.locator("#gw914SmartVolume").inner_text()=="387 kg")
                    check("fluid input stays mounted and fixed",p.evaluate("window.__smartDialog===document.querySelector('.gw914-smart-series')&&window.__smartKg===document.getElementById('correctionKg')&&window.__smartRect===JSON.stringify(window.__smartDialog.getBoundingClientRect().toJSON())&&state.draft.sets['0-0'].kg==='42.5'"))
                    p.locator("#correctionKg").fill("42.75")
                    p.locator("#correctionReps").fill("9.5")
                    click(p,'.gw914-dialog [data-save]')
                    check("fractional correction, no full render",p.evaluate("state.draft.sets['0-0'].reps==='9.5'&&state.draft.sets['0-0'].kg==='42.75'&&document.getElementById('sessionClock')===window.__gw914Clock"))
                    check("add set",p.evaluate("gw914.addSet(0)&&state.draft.ex[0].s===4&&state.draft.sets['0-0'].done"))
                    check("move to next exercise without skipping",p.evaluate("gw914.next()&&state.draft.ex[0].id==='lib-belt-squat'&&state.draft.sets['1-0'].done&&state.draft.sets['0-0'].kg==='20'&&state.draft.restOverride[1]===45&&state.draft.focusNotes[0]==='note'"))
                    p.evaluate("gw914.undo()")
                    check("undo reorder",p.evaluate("state.draft.ex[0].id==='smith'&&state.draft.ex[0].s===4&&state.draft.sets['0-0'].done"))
                    p.evaluate("gw914.pick(false)")
                    check("exercise picker",p.locator(".gw914-dialog[open] #gw914Search").count()==1)
                    p.locator("#gw914Search").fill("Belt squat")
                    check("search results",p.locator(".gw914-result").count()>=1)
                    click(p,".gw914-result")
                    check("exercise appended",p.evaluate("state.draft.ex.length===3&&state.draft.sets['0-0'].done&&state.draft.focusStarted===window.__gw914Start"))
                    p.evaluate("gw914.undo()")
                    check("undo addition",p.evaluate("state.draft.ex.length===2&&state.draft.focusStarted===window.__gw914Start"))
                    p.evaluate("gw914.history(0)")
                    check("individual history",p.locator(".gw914-dialog[open] .gw914-history").count()>=1)
                    click(p,'.gw914-dialog [data-close]')
                finally:
                    p.evaluate("([raw,oldEnd])=>{if(gxDialog?.classList.contains('gw914-dialog'))gxDialog.querySelector('[data-close]').click();state=JSON.parse(raw);end=oldEnd;save();go('home')}",[prior,prior_end])
            run_case(p,label+"/workout-9.1.4",workout914)

            def workout_preview_layout():
                prior=p.evaluate("JSON.stringify(state)")
                old_end=p.evaluate("end")
                try:
                    p.evaluate("""()=>{let e=library.find(e=>e.id==='smith');state.draft={date:date(),day:0,name:'Pectoraux et triceps',ex:Array.from({length:8},(_,i)=>({...e,n:i===3?'Extension triceps à la poulie barre en V — intitulé long':e.n,s:3})),sets:{},started:Date.now(),focusStarted:0,flowPreview:true};workoutDetails=false;end=0;go('work')}""")
                    p.wait_for_timeout(100)
                    bounds(p,".g915-preview-footer button")
                    check("preview actions on one row",p.evaluate("""()=>{let a=document.querySelector('.g915-preview-cancel').getBoundingClientRect(),b=document.querySelector('.g915-preview-start').getBoundingClientRect();return a.right<=b.left+1&&Math.abs(a.top-b.top)<=1&&Math.abs(a.bottom-b.bottom)<=1}"""))
                    check("preview list content fits",p.evaluate("""()=>[...document.querySelectorAll('.g915-preview .focus-plan')].every(e=>{let r=e.getBoundingClientRect(),a=e.children[0].getBoundingClientRect(),b=e.children[1].getBoundingClientRect(),c=e.children[2].getBoundingClientRect();return a.right<=b.left+1&&b.right<=c.left+1&&c.right<=r.right+1&&b.bottom<=r.bottom+1})"""))
                    p.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
                    p.wait_for_timeout(100)
                    check("last exercise not hidden by footer",p.evaluate("""()=>{let a=document.querySelector('.g915-preview .focus-plan:last-child').getBoundingClientRect(),b=document.querySelector('.g915-preview-footer').getBoundingClientRect();return a.bottom<=b.top+1}"""))
                    click(p,".g915-preview-start")
                    check("prepare does not start clock",p.evaluate("!state.draft.flowPreview&&!state.draft.seriesStarted&&state.draft.focusStarted===0&&document.querySelector('.g915-work')!==null"))
                finally:
                    p.evaluate("([raw,oldEnd])=>{state=JSON.parse(raw);end=oldEnd;save();go('home')}",[prior,old_end])
            run_case(p,label+"/workout-preview-layout",workout_preview_layout)

            def workout915():
                prior=p.evaluate("JSON.stringify(state)")
                old_end=p.evaluate("end")
                try:
                    p.evaluate("""()=>{state.draft={date:date(),day:0,name:'Gym Workout V4.6',ex:[{...library.find(e=>e.id==='smith'),s:1},{...library.find(e=>e.id==='press'),s:2}],sets:{'0-0':{kg:'40',reps:'10'}},started:Date.now()-60000,focusStarted:Date.now()-60000,flowPreview:false};end=0;go('work')}""")
                    bounds(p,".g915-float button")
                    bounds(p,".g915-head button[aria-label='Options']")
                    check("options accessible",p.locator(".g915-head button[aria-label='Options']").count()==1)
                    check("floating bar labels",p.locator("#g915MainLabel").inner_text()=="Je suis en place")
                    check("workout preparation phase",p.locator('.g915-work[data-g92-phase="ready"] .motion-chrono').count()==1)
                    p.evaluate("window.__g92Input=document.getElementById('g915kg')")
                    p.locator("#g915kg").fill("41")
                    check("fluid input stays mounted",p.evaluate("window.__g92Input===document.getElementById('g915kg')&&state.draft.sets['0-0'].kg==='41'"))
                    p.locator("#g915kg").fill("40")
                    check("exact exercise image sources",p.evaluate("g915.imageSources(state.draft.ex[0]).some(x=>x.url.includes('raw.githubusercontent.com/RepDB/exercise-dataset/')&&x.url.endsWith('smith-machine-incline-bench-press-start.webp'))"))
                    check("current and session list illustrations present",p.locator(".g915-thumb img").count()>=3)
                    p.evaluate("g915.options()")
                    check("short grouped options",p.locator(".g915-opt-group").count()==3 and p.locator(".g915-compact-options .g915-option svg").count()>=12)
                    check("remove and home in options",p.locator("[data-opt=remove]").count()==1 and p.locator("[data-opt=home]").count()==1)
                    check("abandon action in options",p.locator("[data-opt=abandon]").count()==1)
                    bounds(p,".g915-compact-options .g915-option")
                    click(p,'.g915-compact-options [data-close]')
                    # Filling fields can scroll the page on short viewports. Establish a real downward gesture.
                    p.evaluate("window.__g915Start=state.draft.focusStarted;document.activeElement?.blur();window.scrollTo({top:0,behavior:'instant'})")
                    p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))")
                    wait_condition(p,"() => (window.scrollY<8 && !document.querySelector('#g915Float.compact'))")
                    p.evaluate("window.scrollTo({top:180,behavior:'instant'})")
                    wait_condition(p,"() => (window.scrollY>=12)")
                    wait_condition(p,"() => (!!document.querySelector('#g915Float.compact'))")
                    check("floating bar shrinks down",p.locator("#g915Float.compact").count()==1)
                    p.evaluate("window.scrollTo(0,0)")
                    wait_condition(p,"() => (!document.querySelector('#g915Float.compact'))")
                    check("floating bar expands up",p.locator("#g915Float.compact").count()==0)
                    p.evaluate("beginSeries()")
                    check("single MOTION effort dial",p.locator(".g915-work .motion-dial").count()==1 and p.locator(".g915-work .g99w-dial").count()==0)
                    check("effort phase label",p.locator('.g915-work[data-g92-phase="active"] .motion-chrono[data-motion-phase="effort"] #motionChronoLabel').count()==1)
                    p.evaluate("completeWorkoutV86('0-0',0)")
                    check("single MOTION rest dial",p.locator('.g915-work .motion-chrono[data-motion-phase="rest"] .motion-dial').count()==1 and p.locator(".g915-work .g99w-dial").count()==0 and p.locator("#sessionClock").count()==1)
                    check("rest phase label",p.locator('.g915-work[data-g92-phase="rest"] #motionChronoLabel').count()==1 and p.locator('.motion-phase-tools button').count()==3)
                    p.evaluate("g915.endRest()")
                    check("explicit exercise completion",p.locator(".g915-choice").count()==1 and p.evaluate("state.draft.g915Choice===0&&!state.draft.completedAt&&state.draft.focusStarted===window.__g915Start"))
                    p.evaluate("g915.addDialog()")
                    click(p,'[data-preset="3"]')
                    click(p,'.g915-dialog [data-save]')
                    check("three extra sets and old series",p.evaluate("state.draft.ex[0].s===4&&state.draft.sets['0-0'].done&&workoutCurrent(state.draft).i===0"))
                    p.evaluate("g915.undo()")
                    check("undo restores choice",p.evaluate("state.draft.ex[0].s===1&&g915.phase(state.draft)==='choice'"))
                    p.evaluate("g915.next()")
                    check("manual next",p.evaluate("workoutCurrent(state.draft).i===1&&state.draft.sets['0-0'].done"))
                    p.evaluate("g915.select(0);g915.addSets(0,1);state.draft.sets['0-1']={kg:'40',reps:'10'};render();g915.prepareDrop()")
                    check("drop enabled before editing",p.evaluate("state.draft.sets['0-1'].drop===true"))
                    p.evaluate("g915.prepareDrop()")
                    p.locator('.qs-drop-dialog [data-i="0"][data-f="kg"]').fill("30")
                    p.locator('.qs-drop-dialog [data-i="0"][data-f="reps"]').fill("8")
                    click(p,'.g915-dialog [data-add]')
                    p.locator('[data-i="1"][data-f="kg"]').fill("20")
                    p.locator('[data-i="1"][data-f="reps"]').fill("6")
                    click(p,'.g915-dialog [data-save]')
                    p.evaluate("beginSeries();completeWorkoutV86('0-1',0)")
                    check("multi drop stored",p.evaluate("state.draft.sets['0-1'].done&&state.draft.sets['0-1'].dropSets.length===2"))
                    check("clock intact",p.evaluate("state.draft.focusStarted===window.__g915Start"))
                finally:
                    p.evaluate("([raw,oldEnd])=>{if(gxDialog?.classList.contains('g915-dialog'))gxDialog.querySelector('[data-cancel]')?.click();state=JSON.parse(raw);end=oldEnd;save();go('home')}",[prior,old_end])
            run_case(p,label+"/workout-9.1.5",workout915)


            def avatar():
                p.evaluate("go('avatar')")
                bounds(p,".av2-footer button")
                p.evaluate("av2Color('#239b6a');av2Set(2)")
                click(p,".av2-footer button")
                check("avatar persisted",p.evaluate("state.profile.avatar===2&&state.profile.avatarColor==='#239b6a'"))
            run_case(p,label+"/avatar",avatar)
            def overlays():
                p.evaluate("state.draft=null;go('updates');discoverUpdate('8.10.2')")
                p.wait_for_timeout(100)
                bounds(p,".ud-actions button")
                check("tour buttons visible without scrolling",p.locator(".ud-actions button").evaluate_all("els=>els.every(e=>{let r=e.getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1})"))
                click(p,".ud-actions .primary")
                check("tour advances",p.evaluate("udStep===1"))
                click(p,".ud-top button")
                p.evaluate("window.msTestConfirm=0;gxAsk('Confirmation de test','Texte long '.repeat(120),()=>window.msTestConfirm++,false,'Confirmer')")
                p.wait_for_timeout(100)
                bounds(p,".ms-dialog-actions button")
                check("confirmation buttons visible without scrolling",p.locator(".ms-dialog-actions button").evaluate_all("els=>els.every(e=>{let r=e.getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1})"))
                click(p,"[data-gx-confirm]")
                check("confirmation works",p.evaluate("window.msTestConfirm===1"))
                p.evaluate("gxToast('success','Test','Notification de test')")
                check("toast pass-through",p.locator("#gxToast .gx-toast").evaluate("e=>getComputedStyle(e).pointerEvents")=="none")
                p.evaluate("gxCloseToast()")
            run_case(p,label+"/overlays",overlays)
            def release_history_regression():
                p.evaluate("state.draft=null;go('updates');phUpdateSelect('history')")
                cards = p.locator(".ud-history-card")
                check("all release notes rendered", cards.count() == p.evaluate("releaseNotes().length"))
                p.locator("#m1098ReleaseQuery").fill("10.9.4")
                check("release search filters without render", cards.filter(visible=True).count() == 1)
                p.locator("#m1098ReleaseQuery").fill("qzx-no-release")
                check("release empty state", cards.filter(visible=True).count() == 0)
                p.locator("#m1098ReleaseQuery").fill("")
                p.locator("#m1098ReleaseKind").select_option("fix")
                check("release category filter", cards.filter(visible=True).count() > 0)
                p.locator("#m1098ReleaseKind").select_option("all")
                check("release filter reset", cards.filter(visible=True).count() == cards.count())
                older = cards.filter(has_text="Version 10.9.4 ·")
                check("version missing a category still rendered", older.count() == 1)
                older.locator("summary").click()
                check("older correction visible", older.get_by_text("Icônes de pause adaptées", exact=False).is_visible())
                p.evaluate("phUpdateSelect('modules')")
                check("module versions visible", p.locator(".ph-module").count() > 0)
                p.evaluate("phUpdateSelect('history')")
                check("history restored from modules", p.locator(".ud-history-card").count() == p.evaluate("releaseNotes().length"))
            run_case(p,label+"/release-history",release_history_regression)

            def release_v2():
                p.evaluate("state.draft=null;go('settings');discoverUpdate(releaseNotes()[0].v)")
                check("same app visible and inert",p.evaluate("page==='settings'&&$('app').inert&&!!$('app').getClientRects().length"))
                check("current MOTION details",p.locator("#v8UpdateOverlay.motion-release[data-step='details']").count()==1)
                check("current version in release",p.locator("#v8UpdateOverlay .release-top .version").inner_text()==VERSION)
                check("release notes visible",p.locator("#v8UpdateOverlay ul li").count()>0)
                bounds(p,"#v8UpdateOverlay #motion-enter")
                click(p,"#v8UpdateOverlay #motion-enter")
                check("returns to same screen",p.evaluate("page==='settings'&&!$('app').inert&&!$('v8UpdateOverlay')"))
                check("settings groups and icons",p.locator(".g99-settings .g99-grid > *").count()>=7 and p.locator("#nav button strong svg").count()==5)
                bounds(p,".g99-tabs button")
                check("current version in settings",p.locator(".g99-version").inner_text().endswith(VERSION))
                p.evaluate("motionReplayRelease()")
                check("film replay summary",p.locator("#v8UpdateOverlay[data-step='summary']").count()==1)
                click(p,"#motion-film-direct")
                check("film can be dismissed",p.locator("#v8UpdateOverlay").count()==0 and not p.locator("#app").evaluate("e=>e.inert"))
            run_case(p,label+"/release-v2",release_v2)

            def chat():
                # Fake friend; never contact Supabase. Call existing renderer with fixture only.
                p.evaluate("""()=>{gymSession={user:{id:'test-self'},access_token:'test',expires_at:9999999999};onlineFriends=[{id:'test-friend',name:'Partenaire '+ 'nom très long '.repeat(4),accepted:true,xp:300,avatar:2,avatar_color:'#5340a0'}];chatFriendId='test-friend';onlineRows=[{sender:'test-friend',body:'Message '+ 'long '.repeat(40),created_at:new Date().toISOString()}];page='messages';render()}""")
                p.wait_for_timeout(100)
                bounds(p,".gc-chat-head")
                bounds(p,".gc-compose #onlineSend")
                p.locator("#chatText").fill("Message de test")
                p.evaluate("msMeasure()")
                bounds(p,".gc-compose #onlineSend")
                check("draft text preserved",p.locator("#chatText").input_value()=="Message de test")
                p.evaluate("gymSession=null;onlineFriends=[];chatFriendId='';onlineRows=[];go('home')")
            run_case(p,label+"/chat",chat)
            if width==390 and theme=="dark":
                def historical_quantity():
                    p.evaluate("go('nutrition');state.food.push({date:gnDate(),name:'Ancienne entrée',cal:143,pro:12,carbs:15,fat:4,meal:1});gnEdit(state.food.length-1)")
                    check("unknown is blank",p.locator("#gnQty").input_value()=="")
                    click(p,'button[onclick="gnAdd()"]')
                    check("unknown stays unknown",p.evaluate("state.food.at(-1).grams==null&&state.food.at(-1).cal===143"))
                    p.evaluate("gnEdit(state.food.length-1)")
                    p.locator("#gnQty").fill("100")
                    click(p,'button[onclick="gnAdd()"]')
                    check("explicit 100 g",p.evaluate("state.food.at(-1).grams===100&&state.food.at(-1).cal===143"))
                run_case(p,label+"/legacy-nutrition",historical_quantity)
                def failed_workout_save():
                    p.evaluate("""()=>{state.draft={date:date(),day:(new Date().getDay()+6)%7,name:'Séance test stockage',ex:[library.find(e=>e.id==='smith')],sets:{'0-0':{kg:'40',reps:'10',done:true}},started:Date.now()-60000,focusStarted:Date.now()-60000,completedAt:Date.now(),focusFinished:true};go('work')}""")
                    result=p.evaluate("""()=>{let old=Storage.prototype.setItem,count=state.history.length;Storage.prototype.setItem=function(k,v){if(k==='gym-v1')throw new Error('test quota');return old.call(this,k,v)};try{finish(state.draft);return !!state.draft&&state.history.length===count&&state.draft.sets['0-0'].done}finally{Storage.prototype.setItem=old}}""")
                    check("session retained on quota failure",result)
                    p.evaluate("state.draft=null;go('home')")
                run_case(p,label+"/failed-workout-save",failed_workout_save)
                def chat_race():
                    p.evaluate("""()=>{window.qsOriginal=[gymFetch,ensureGymSession,refreshOnline];gymSession={user:{id:'test-self'},access_token:'test',expires_at:9999999999};onlineFriends=[{id:'test-friend',name:'Ami test',accepted:true,xp:300,avatar:2,avatar_color:'#5340a0'}];chatFriendId='test-friend';onlineRows=[];chatAttachment=null;page='messages';render();ensureGymSession=async()=>true;refreshOnline=async()=>{};gymFetch=()=>new Promise(resolve=>{window.qsResolve=resolve})}""")
                    try:
                        p.locator("#chatText").fill("Premier message")
                        p.evaluate("window.qsSendTask=sendOnlineChat();undefined")
                        wait_condition(p,"() => (typeof window.qsResolve==='function')")
                        p.locator("#chatText").fill("Deuxième message")
                        p.evaluate("render()")
                        check("draft survives re-render",p.locator("#chatText").input_value()=="Deuxième message")
                        p.evaluate("window.qsResolve(null);window.qsSendTask")
                        check("next draft retained",p.locator("#chatText").input_value()=="Deuxième message")
                        check("send unlocked",p.locator("#onlineSend").is_enabled())
                    finally:
                        p.evaluate("[gymFetch,ensureGymSession,refreshOnline]=window.qsOriginal;gymSession=null;onlineFriends=[];chatFriendId='';onlineRows=[];go('home')")
                run_case(p,label+"/chat-send-race",chat_race)
                def exercise_types():
                    result=p.evaluate("""()=>{let ids=library.map(e=>e.id);return new Set(ids).size===ids.length&&library.every(e=>typeof exerciseTimed(e)==='boolean'&&typeof exerciseWeighted(e)==='boolean')&&[['plank',true,false],['smith',false,true],['lib-push-up',false,false],['lib-band-assisted-pull-ups',false,false],['lib-assisted-pull-ups',false,true],['lib-kettlebell-rack-hold',true,true]].every(([id,t,w])=>{let e=library.find(x=>x.id===id);return e&&exerciseTimed(e)===t&&exerciseWeighted(e)===w})}""")
                    check("catalogue type fixtures",result)
                run_case(p,label+"/exercise-types",exercise_types)
                def calendar_math():
                    check("year and leap transitions",p.evaluate("hp3DateShift('2026-12-31',1)==='2027-01-01'&&hp3DateShift('2028-02-28',1)==='2028-02-29'&&hp3DateShift('2028-03-01',-1)==='2028-02-29'"))
                    check("invalid chart safe",p.evaluate("!chart([NaN,Infinity,null]).includes('NaN')&&chart([NaN,Infinity,null]).includes('Pas encore')"))
                run_case(p,label+"/calendar-math",calendar_math)
                def avatar_quota():
                    p.evaluate("go('avatar');av2Set(2);av2Color('#239b6a')")
                    result=p.evaluate("""async()=>{let old=Storage.prototype.setItem,before=JSON.stringify(state.profile);Storage.prototype.setItem=function(k,v){if(k==='gym-v1')throw new Error('test quota');return old.call(this,k,v)};try{await av2Save();return JSON.stringify(state.profile)===before&&!!av2Draft&&!av2Busy}finally{Storage.prototype.setItem=old}}""")
                    check("avatar draft retained on failure",result)
                    p.evaluate("av2Draft=null;go('home')")
                run_case(p,label+"/avatar-quota",avatar_quota)
                def coach_recovery():
                    result=p.evaluate("""()=>{let i=(new Date().getDay()+6)%7;state.draft=null;let original=state.program[i].ex[0].s;c2Data().checkins[date()]={score:65,pain:false};let plan=c2RecoveryPlan();if(!plan.r)return false;c2ReviewShow(plan.r);c2Apply('once');let applied=frDay(i,date()).ex[0].s===Math.max(1,Number(original)-1)&&state.program[i].ex[0].s===original;let index=c2Data().actions.length-1;c2Undo(index);return applied&&frDay(i,date()).ex[0].s===original}""")
                    check("coach adaptation and undo",result)
                run_case(p,label+"/coach-recovery",coach_recovery)
                def coach_v3():
                    p.evaluate("""()=>{state.draft=null;go('coach');c2Tab='home';c3Draft=null;render();window.c3Prior=JSON.stringify({program:state.program,history:state.history,actions:c2Data().actions.filter(a=>a.status!=='analysis')})}""")
                    bounds(p,'.c3-options button')
                    click(p,'details:not([open]):has(.c3-check) > summary')
                    click(p,'[data-c3-field="energy"][data-c3-value="2"]')
                    click(p,'[data-c3-field="recovery"][data-c3-value="4"]')
                    click(p,'[data-c3-field="goal"][data-c3-value="Force"]')
                    click(p,'[data-c3-field="pain"][data-c3-value="no"]')
                    click(p,'#c3-analyze')
                    check("low subjective energy stored",p.evaluate("c2Check().quick.energy===2&&c2Check().score<55"))
                    check("program and past actions unchanged",p.evaluate("window.c3Prior===JSON.stringify({program:state.program,history:state.history,actions:c2Data().actions.filter(a=>a.status!=='analysis')})"))
                    check("backup accepts V3 checkin",p.evaluate("validateGymBackup(JSON.parse(JSON.stringify(state)))"))
                    check("coach checkins excluded from cloud payload",p.evaluate("Object.keys(cloudPayload(state).custom.coach2.checkins).length===0&&cloudPayload(state).custom.coach2.actions.every(a=>a.status!=='analysis')&&!!c2Check()"))
                    click(p,'.c3-advice .primary')
                    check("low recovery preview without mutation",p.evaluate("c2Tab==='recoveryPreview'&&c2RecoveryPlan().reason==='low'"))
                    p.evaluate("c2Tab='home';render()")
                    click(p,'details:not([open]):has(.c3-check) > summary')
                    click(p,'[data-c3-field="energy"][data-c3-value="5"]')
                    click(p,'[data-c3-field="recovery"][data-c3-value="5"]')
                    click(p,'[data-c3-field="pain"][data-c3-value="yes"]')
                    click(p,'#c3-analyze')
                    check("pain takes precedence",p.evaluate("c2Check().pain&&c2Check().score<=35&&c2RecoveryPlan().reason==='pain'"))
                    check("comparison excludes different repetition patterns",p.evaluate("""()=>{let e={...state.program[0].ex[0],s:2};let make=(d,kg,r)=>({date:d,ex:[e],sets:{'0-0':{done:true,kg,reps:r[0]},'0-1':{done:true,kg,reps:r[1]}}});let a=make('2026-01-01',40,[8,10]),b=make('2026-01-02',45,[9,9]),c=make('2026-01-03',50,[8,10]);let x=c3Comparable(e,[a,b,c]);return x.prior.date===a.date&&x.metric==='load'&&x.delta===10}"""))
                    check("rest day has only rest objective",p.evaluate("""()=>{let i=(new Date().getDay()+6)%7,key=date(),old=state.program[i],flex=state.flexSessions,history=state.history,draft=c3Draft;try{state.program[i]={...old,ex:[]};state.flexSessions={};state.history=history.filter(h=>h.date!==key);c3Draft=null;let box=document.createElement('div');box.innerHTML=c3CheckCard(null);let choices=[...box.querySelectorAll('[data-c3-field=goal]')];return c3IsRest()&&c3GetDraft().goal==='Repos'&&choices.length===1&&choices[0].dataset.c3Value==='Repos'&&choices[0].textContent==='Repos & récupération'}finally{state.program[i]=old;state.flexSessions=flex;state.history=history;c3Draft=draft}}"""))
                    p.evaluate("go('settings');openSettingsSection9('appearance')")
                    bounds(p,'.c3-appearance button')
                    click(p,'.c3-appearance button[onclick="c3SetAppearance(\'light\')"]')
                    check("light selection persisted",p.evaluate("state.profile.appearance==='light'&&document.documentElement.dataset.appearance==='light'&&JSON.parse(localStorage.getItem('gym-v1')).profile.appearance==='light'"))
                    click(p,'.c3-appearance button[onclick="c3SetAppearance(\'dark\')"]')
                    check("dark selection persisted",p.evaluate("state.profile.appearance==='dark'&&document.documentElement.dataset.appearance==='dark'"))
                    p.evaluate("go('home')")
                run_case(p,label+"/coach-v3-appearance",coach_v3)
                def image_fallback():
                    p.evaluate("go('library');gtSport.layout='grid';render()")
                    img=p.locator(".el3-media img").first
                    img.wait_for(state="attached")
                    img.evaluate("e=>e.dispatchEvent(new Event('error'))")
                    check("fallback shown",img.evaluate("e=>e.hidden&&!e.nextElementSibling.hidden"))
                run_case(p,label+"/image-fallback",image_fallback)
                def timed_workout():
                    p.evaluate("""()=>{state.draft={date:date(),day:(new Date().getDay()+6)%7,name:'Gainage de test',ex:[{...library.find(e=>e.id==='plank'),s:2}],sets:{},started:Date.now(),focusStarted:0,flowPreview:false};go('work');beginSeries()}""")
                    result=p.evaluate("""()=>{let d=state.draft;d.seriesStarted=Date.now()-10500;flowPauseHold();let a=flowHeld(d,d.flowHoldPausedAt+5000);flowPauseHold();flowStopHold();let held=d.flowHoldActual;completeWorkoutV86('0-0',0);let saved=d.sets['0-0'];completeWorkoutV86('0-0',0);return a>=10&&a<=11&&held>=10&&held<=11&&saved.done&&Number(saved.kg)===0&&Number(saved.reps)===held&&completed(d).length===1}""")
                    check("hold pause, measured duration, no charge, no duplicate",result)
                    p.evaluate("state.draft=null;go('home')")
                run_case(p,label+"/timed-workout",timed_workout)
                def nutrition_math():
                    p.evaluate("go('nutrition');gnChooseMeal(1);gnOpen(gnAll().findIndex(f=>f.name==='Banane'))")
                    p.locator("#gnQty").fill("0.5")
                    p.evaluate("gnSetUnit('g')")
                    check("portion conversion",p.evaluate("gn.qty===gnPortion(gnFood())/2"))
                    check("macro calculation",p.evaluate("Object.entries(gnValues(gnFood())).every(([k,v])=>v===Math.round(gnFood()[k]*gn.qty/100*10)/10)"))
                    count=p.evaluate("state.food.length")
                    click(p,'button[onclick="gnAdd()"]')
                    check("single entry",p.evaluate("state.food.length")==count+1)
                run_case(p,label+"/nutrition-math",nutrition_math)
                def legacy_totals():
                    p.evaluate("go('nutrition');state.food.push({date:gnDate(),name:'Historique',cal:143,pro:12,carbs:15,fat:4,meal:1});gnEdit(state.food.length-1)")
                    p.locator("#gnQty").fill("250")
                    check("historic macros not scaled",p.evaluate("gnValues(gnFood()).cal===143"))
                    click(p,'button[onclick="gnAdd()"]')
                    check("actual grams with historic totals",p.evaluate("state.food.at(-1).grams===250&&state.food.at(-1).cal===143&&state.food.at(-1).pro===12"))
                run_case(p,label+"/legacy-totals",legacy_totals)
                def update_keyboard():
                    p.evaluate("go('updates');document.querySelector('#nav button').focus();discoverUpdate('8.10.2')")
                    check("app inert",p.locator("#app").evaluate("e=>e.inert"))
                    p.locator("#udTour .ud-actions button").last.focus()
                    p.keyboard.press("Tab")
                    check("focus wraps inside update",p.evaluate("document.activeElement===$('udTour').querySelector('button')"))
                    p.keyboard.press("Escape")
                    check("inert restored",p.locator("#app").evaluate("e=>!e.inert"))
                    check("prior focus restored",p.evaluate("document.activeElement===document.querySelector('#nav button')"))
                run_case(p,label+"/update-keyboard",update_keyboard)
                def drop_dialog():
                    p.evaluate("""()=>{let e=library.find(e=>e.id==='smith');state.draft={date:date(),day:(new Date().getDay()+6)%7,name:'Dégressive',ex:[e],sets:{'0-0':{kg:'40',reps:'10',drop:true}},started:Date.now()-60000,focusStarted:Date.now()-60000,seriesStarted:Date.now()-10000,flowPreview:false};go('work');completeWorkoutV86('0-0',0)}""")
                    bounds(p,".qs-drop-actions button")
                    check("drop accessible label",p.locator(".qs-drop-dialog").get_attribute("aria-label")=="Série dégressive")
                    p.locator('.qs-drop-dialog [data-i="0"][data-f="kg"]').fill("30")
                    p.locator('.qs-drop-dialog [data-i="0"][data-f="reps"]').fill("8")
                    click(p,".qs-drop-actions [data-save]")
                    check("drop stored",p.evaluate("state.draft.sets['0-0'].done&&state.draft.sets['0-0'].dropSets[0].kg===30"))
                    p.evaluate("state.draft=null;go('home')")
                run_case(p,label+"/drop-dialog",drop_dialog)



            if width==390:
                def visual_snapshot():
                    p.evaluate("state.draft=null;av2Draft=null")
                    for screen in ["home","program","stats","profile","nutrition","library","messages","coach","settings","updates","body"]:
                        p.evaluate("(screen)=>go(screen)",screen)
                        p.wait_for_timeout(60)
                        check("main within viewport "+screen,p.locator("#app").evaluate("e=>{let r=e.getBoundingClientRect();return r.left>=-1.5&&r.right<=document.documentElement.clientWidth+1.5}"))
                        p.screenshot(path=str(OUT/(label+"-"+screen+".png")),full_page=True,timeout=5000)
                run_case(p,label+"/visual-snapshots",visual_snapshot)
            if width==390:
                def progression_ultimate():
                    before=p.evaluate("JSON.stringify(state)")
                    try:
                        p.evaluate("state.draft=null;state.history=[];state.food=[];state.weights=[];go('stats')")
                        check("empty sport overlay",p.locator(".gu-empty .gu-orb").count()==1)
                        p.evaluate("go('performance')")
                        check("empty performance overlay",p.locator(".gu-empty .gu-orb").count()==1)
                        p.evaluate("go('nutrition');gnTab(0)")
                        check("empty meal journal",p.locator('.nv8-mealitems > p:visible').all_text_contents()==["Aucun aliment ajouté"]*4)
                        click(p,'.nv8-meal button[onclick="gnChooseMeal(0)"]')
                        check("food deep link",p.evaluate("gn.tab===2 && gn.meal===0 && gn.view==='main'") and p.locator('.nv8-search').is_visible())
                        p.evaluate("go('body');state.weights=[{date:shiftProgressDate(date(),-2),kg:68}];render()")
                        for weight, time in [("68.4","08:15"),("68.8","21:30")]:
                            if not p.locator("#guKg").is_visible():
                                click(p,"#m1086Weigh > summary")
                            p.locator("#guKg").fill(weight)
                            p.locator("#guWhen").fill(p.evaluate("shiftProgressDate(date(),-1)")+"T"+time)
                            click(p,'button[onclick="guAddWeight()"]')
                        check("same-day measurements retained",p.evaluate("state.weights.length===3&&currentWeight()===68.8"))
                        check("timestamp metadata retained",p.evaluate("state.weights[2].localTime==='21:30'&&!!state.weights[2].measuredAt"))
                        check("old measure kept",p.evaluate("state.weights[0].kg===68&&!state.weights[0].measuredAt"))
                        check("backup accepts timed measurements",p.evaluate("validateGymBackup(state)"))
                        check("graph visible",p.locator(".m1086-weight-graph svg").count()==1)
                        p.evaluate("state.history=[{date:date(),day:(new Date().getDay()+6)%7,name:'Ultimate test',ex:[base[0].ex[0]],sets:{'0-0':{done:true,kg:30,reps:10}},duration:600}];go('stats')")
                        check("first workout removes blur",p.locator(".gu-empty").count()==0)
                        click(p,".m1085-fold:has(.gu-session-graph) > summary")
                        check("session graph rendered",p.locator(".gu-session-graph button:visible").count()==1)
                        click(p,".motion-studio-links button:has-text('Muscles')")
                        check("muscle map rendered",p.locator(".m1085-muscles figure:visible svg.motion-anatomy").count()==2)
                        check("one set recorded",p.locator(".m1085-muscle-rows small").all_text_contents().count("1 série")==1)
                    finally:
                        p.evaluate("(raw)=>{state=JSON.parse(raw);save();go('home')}",before)
                run_case(p,label+"/progression-ultimate",progression_ultimate)
                if theme=="dark":
                    def next_planning():
                        before=p.evaluate("JSON.stringify(state)")
                        try:
                            p.evaluate("state.draft=null;state.program=JSON.parse(JSON.stringify(base));state.flexSessions={};state.coach2={actions:[],checkins:{}};go('program');frWeekMove(1);gt91SelectDay(0)")
                            original=p.evaluate("JSON.stringify(state.program)")
                            key=p.evaluate("frDate(0)")
                            click(p,'button[onclick="gt91OpenPlanEdit(\'hour\')"]')
                            p.locator("#gt91PlanHour").fill("18:25")
                            click(p,'button[onclick="gt91ConfirmPlan()"]')
                            check("one-time hour preserved",p.evaluate("(k)=>state.program[0].calendarOverrides[k].hour==='18:25'",key))
                            check("regular hour unchanged",p.evaluate("!state.profile.hours||state.profile.hours[0]!=='18:25'"))
                            click(p,'button[onclick="gt91OpenPlanEdit(\'move\')"]')
                            p.locator("#gt91PlanTarget").select_option("3")
                            click(p,'button[onclick="gt91ConfirmPlan()"]')
                            check("moved date now rests",p.evaluate("!frDay(0,frDate(0)).ex.length"))
                            check("target has session",p.evaluate("frDay(3,frDate(3)).ex.length>0"))
                            check("regular exercise list unchanged",p.evaluate("(raw)=>state.program.every((d,i)=>JSON.stringify(d.ex)===JSON.stringify(JSON.parse(raw)[i].ex))",original))
                            check("backup accepts schedule",p.evaluate("validateGymBackup(state)"))
                            check("cloud payload retains date-specific schedule",p.evaluate("(k)=>cloudPayload(state).program.program[0].calendarOverrides[k].hour!=null",key))
                        finally:
                            p.evaluate("(raw)=>{state=JSON.parse(raw);save();go('home')}",before)
                    run_case(p,label+"/next-planning",next_planning)
                    def detached_images():
                        p.evaluate("go('library')")
                        check("late image error safe",p.evaluate("""()=>{let holder=document.createElement('div');holder.innerHTML=smartThumb(library.find(e=>e.id==='smith'));let img=holder.querySelector('img');if(!img)return false;img.remove();img.dispatchEvent(new Event('error'));return img.hidden}"""))
                    run_case(p,label+"/detached-image-fallback",detached_images)
                    def next_workout():
                        before=p.evaluate("JSON.stringify(state)")
                        try:
                            p.evaluate("""()=>{state.draft={date:date(),day:0,name:'Pause de test',ex:[{...library.find(e=>e.id==='smith'),s:2}],sets:{'0-0':{kg:'30',reps:'12'}},started:Date.now()-60000,focusStarted:Date.now()-60000,seriesStarted:Date.now()-10000,flowPreview:false};go('work')}""")
                            click(p,'button[onclick="gt91PauseWorkout()"]')
                            check("paused screen",p.locator(".gt91-paused").count()==1)
                            check("session clock frozen",p.evaluate("sessionElapsed(state.draft,state.draft.gt91PauseAt+5000)===sessionElapsed(state.draft,state.draft.gt91PauseAt)"))
                            check("pause persisted",p.evaluate("JSON.parse(localStorage.getItem('gym-v1')).draft.gt91PauseAt>0"))
                            p.evaluate("state.draft.gt91PauseAt=Date.now()-5000")
                            click(p,'button[onclick="gt91ResumeWorkout()"]')
                            check("effort resumes",p.locator('.g915-work[data-g92-phase="active"] .motion-chrono[data-motion-phase="effort"] .motion-dial').count()==1)
                            check("paused duration excluded",p.evaluate("!state.draft.gt91PauseAt&&state.draft.gt91PauseMs>=5000"))
                            check("series input retained",p.evaluate("state.draft.sets['0-0'].kg==='30'&&state.draft.sets['0-0'].reps==='12'"))
                        finally:
                            p.evaluate("(raw)=>{state=JSON.parse(raw);save();go('home')}",before)
                    run_case(p,label+"/next-workout",next_workout)
            if width==390 and height==844 and theme=="dark":
                def audio_regression():
                    before=p.evaluate("JSON.stringify(state)")
                    p.evaluate("""()=>{window.__audioTest={notes:0,original:window.AudioContext,originalWebkit:window.webkitAudioContext,oldContext:audioCtx};class MockContext{constructor(){this.state='suspended';this.currentTime=1;this.destination={}}resume(){this.state='running';return Promise.resolve()}createOscillator(){return {frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){},start(){window.__audioTest.notes++},stop(){}}}createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}}}window.AudioContext=MockContext;audioCtx=undefined;v8AudioUnlocked=false;v8AudioLast=0;state.profile.sound=true;state.profile.audio={volume:63,style:'premium',categories:{},vibration:false};state.profile.setupComplete=false;gt81Init('new');gt81Render()}""")
                    try:
                        check("onboarding music removed",p.locator("#onboardingMusicToggle").count()==0 and p.evaluate("typeof onboardingMusicStart==='undefined'"))
                        check("no spontaneous music",p.evaluate("window.__audioTest.notes===0"))
                        p.evaluate("""()=>{const b=document.createElement('button');b.id='audio-test-tap';b.textContent='Audio test';b.style.cssText='position:fixed;top:80px;left:8px;z-index:2147483647;width:120px;height:44px';document.body.appendChild(b)}""")
                        p.locator("#audio-test-tap").click()
                        wait_condition(p,"() => (window.__audioTest.notes===1)",timeout=3000)
                        check("touch sound once",p.evaluate("window.__audioTest.notes===1"))
                        p.evaluate("audioCtx.state='suspended';v8AudioLast=0")
                        p.locator("#audio-test-tap").click()
                        wait_condition(p,"() => (window.__audioTest.notes===2)",timeout=3000)
                        check("resumes suspended audio",p.evaluate("audioCtx.state==='running'"))
                        p.evaluate("state.profile.sound=false")
                        p.locator("#audio-test-tap").click()
                        p.wait_for_timeout(120)
                        check("mute respected",p.evaluate("window.__audioTest.notes===2"))
                        p.evaluate("state.profile.sound=true;state.profile.audio.categories.navigation=false;v8AudioLast=0")
                        p.locator("#audio-test-tap").click()
                        p.wait_for_timeout(120)
                        check("navigation category respected",p.evaluate("window.__audioTest.notes===2"))
                        p.evaluate("playGymSound('restEnd')")
                        wait_condition(p,"() => (window.__audioTest.notes===4)",timeout=3000)
                        check("rest alert retained",p.evaluate("window.__audioTest.notes===4"))
                    finally:
                        p.evaluate("""raw=>{document.getElementById('audio-test-tap')?.remove();window.AudioContext=window.__audioTest.original;audioCtx=window.__audioTest.oldContext;delete window.__audioTest;gt81=null;state=JSON.parse(raw);save();go('home')}""",before)
                run_case(p,label+"/audio-regression",audio_regression)
            run_case(p,label+"/runtime",lambda: check("no browser errors: "+" | ".join(errors),not errors))
        except Exception as e: failures.append({"case":label+"/boot","error":str(e)})
        finally: context.close()
    browser.close()
server.shutdown()
report={"passed":len(results),"failed":len(failures),"successes":results,"failures":failures}
(OUT/"mobile-stability.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False),flush=True)
if failures: raise SystemExit(1)
