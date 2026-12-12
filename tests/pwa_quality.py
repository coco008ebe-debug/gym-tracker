"""Offline PWA smoke test with isolated storage, no real accounts or remote API calls."""
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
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
        page.evaluate("navigator.serviceWorker.ready")
        page.wait_for_function("!!navigator.serviceWorker.controller")
        assert page.evaluate("caches.keys().then(k=>k.includes('gym-v102')&&!k.includes('gym-v100'))"), "old cache not removed"
        assert page.evaluate("""async()=>{let c=await caches.open('gym-v102');return (await Promise.all(['app.js?v=102','style.css?v=102','icon-192.png','images/nutrition/foods.svg'].map(p=>c.match(new URL(p,location.href))))).every(Boolean)}"""), "required PWA files missing"
        page.evaluate("state.profile.name='Athlète hors ligne';save()")
        context.set_offline(True)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_function("typeof releaseNotes==='function'")
        assert page.evaluate("releaseNotes()[0].v==='8.10.2'&&state.profile.name==='Athlète hors ligne'"), "offline reload failed"
        print("PASS offline reload, persisted state, core cache and obsolete cache cleanup")
        context.close()
        browser.close()
finally:
    server.shutdown()
