"""Offline PWA smoke test with isolated storage, no real accounts or remote API calls."""
import re
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
cache_version = re.search(r"\bCACHE='gym-v(\d+)'", (root / "sw.js").read_text()).group(1)
cache_name = f"gym-v{cache_version}"
required_assets = [f"{name}?v={cache_version}" for name in ("app.js", "boot.js", "style.css")]
required_assets += ["icon-192.png", "images/nutrition/foods.svg"]

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        context = browser.new_context(service_workers="allow", viewport={"width":390,"height":844})
        page = context.new_page()
        page.route("https://**/*", lambda route: route.abort())
        page.goto(url+"manifest.webmanifest")
        page.evaluate("caches.open('gym-v100')")
        page.goto(url, wait_until="domcontentloaded")
        page.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        page.evaluate("navigator.serviceWorker.ready")
        page.evaluate("""()=>new Promise((resolve,reject)=>{if(navigator.serviceWorker.controller)return resolve();let timer=setTimeout(()=>reject(Error('controller timeout')),5000);navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(timer);resolve()},{once:true})})""")
        assert page.evaluate("name => caches.keys().then(keys => keys.includes(name) && !keys.includes('gym-v100'))", cache_name), "old cache not removed"
        assert page.evaluate("""async ([name, assets]) => {
            const cache = await caches.open(name);
            const matches = await Promise.all(assets.map(path => cache.match(new URL(path, location.href))));
            return matches.every(Boolean);
        }""", [cache_name, required_assets]), "required PWA files missing"
        page.evaluate("state.profile.name='Athlète hors ligne';save()")
        context.set_offline(True)
        page.reload(wait_until="domcontentloaded")
        page.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        assert page.evaluate("releaseNotes()[0].v==='8.10.5.1'&&state.profile.name==='Athlète hors ligne'"), "offline reload failed"
        page.evaluate("""()=>{let e=library.find(e=>e.id==='smith');state.draft={date:date(),day:(new Date().getDay()+6)%7,name:'Séance hors ligne',ex:[e],sets:{'0-0':{kg:'40',reps:'10',done:true}},started:Date.now()-120000,focusStarted:Date.now()-120000,restEnd:Date.now()+60000,flowPreview:false};save()}""")
        page.reload(wait_until="domcontentloaded")
        page.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        assert page.evaluate("state.draft?.name==='Séance hors ligne'&&state.draft.sets['0-0'].done&&state.draft.restEnd>Date.now()"), "offline draft restoration failed"
        print("PASS offline reload, persisted state, core cache and obsolete cache cleanup")
        print("PASS offline active workout restoration")
        context.close()
        browser.close()
finally:
    server.shutdown()
