"""Offline PWA smoke test with isolated storage, no real accounts or remote API calls."""
import re
import json
import struct
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
cache_name = re.search(r"\bCACHE='([^']+)'", (root / "sw.js").read_text(encoding="utf-8")).group(1)
release_version = re.search(r"function releaseNotes\(\)\{return \[\{v:'([^']+)'", (root / "app.js").read_text(encoding="utf-8")).group(1)
# Use the URLs requested by the page, independently of the worker's cache list.
entry = (root / "index.html").read_text() + (root / "boot.js").read_text()
required_assets = sorted(set(re.findall(r"[\w.-]+\.(?:js|css|webmanifest)\?v=\d+",entry)))
assert f'content="{release_version}-motion-cache{cache_name.split("-")[1][1:]}"' in entry, "build and service worker disagree"
assert {"app.js","boot.js","style.css","gym-915.js","motion.css","manifest.webmanifest"} <= {x.split("?")[0] for x in required_assets}
required_assets += ["motion-icon.svg", "motion-icon-180.png", "motion-icon-192.png", "motion-icon-512.png", "images/nutrition/foods.svg"]
manifest = json.loads((root / "manifest.webmanifest").read_text())
assert [(icon["src"], icon["sizes"]) for icon in manifest["icons"]] == [(f"motion-icon-{size}.png", f"{size}x{size}") for size in (192, 512)]
for size in (180, 192, 512):
    raw = (root / f"motion-icon-{size}.png").read_bytes()
    assert raw[:8] == b"\x89PNG\r\n\x1a\n"
    assert struct.unpack(">II", raw[16:24]) == (size, size)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
    def translate_path(self, path):
        mapped = Path(super().translate_path(path))
        html_path = Path(str(mapped) + ".html")
        return str(html_path if not mapped.suffix and html_path.is_file() else mapped)

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        context = browser.new_context(service_workers="allow", viewport={"width":390,"height":844})
        context.add_init_script("localStorage.setItem('gym-motion-film-v10-hide:guest','yes')")
        page = context.new_page()
        page.route("https://**/*", lambda route: route.abort())
        page.goto(url+"manifest.webmanifest")
        page.evaluate("caches.open('gym-v100')")
        page.goto(url, wait_until="domcontentloaded")
        assert page.locator('link[rel="apple-touch-icon"]').get_attribute("href") == "motion-icon-180.png"
        assert page.locator('link[rel="icon"][type="image/svg+xml"]').get_attribute("href") == "motion-icon.svg"
        for size in (180, 192, 512):
            assert page.evaluate("""async size => { const img = new Image(); img.src = `motion-icon-${size}.png`; await img.decode(); return img.naturalWidth === size && img.naturalHeight === size; }""", size)
        print("PASS current brand icons and browser image decoding")
        page.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        page.evaluate("navigator.serviceWorker.ready")
        page.evaluate("""()=>new Promise((resolve,reject)=>{if(navigator.serviceWorker.controller)return resolve();let timer=setTimeout(()=>reject(Error('controller timeout')),5000);navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(timer);resolve()},{once:true})})""")
        assert page.evaluate("name => caches.keys().then(keys => keys.includes(name) && !keys.includes('gym-v100'))", cache_name), "old cache not removed"
        assert page.evaluate("""async ([name, assets]) => {
            const cache = await caches.open(name);
            const matches = await Promise.all(assets.map(path => cache.match(new URL(path, location.href))));
            return matches.every(Boolean);
        }""", [cache_name, required_assets]), "required PWA files missing"
        restore_button = page.get_by_role("button", name="Importer une sauvegarde", exact=True)
        restore_button.wait_for()
        backup_json = page.evaluate("""() => {
            const restored = JSON.parse(JSON.stringify(state));
            restored.profile.name = 'Athlète restauré';
            restored.profile.setupComplete = true;
            restored.profile.motionTermsV1 = true;
            const exercise = library.find(item => item.id === 'smith');
            restored.history = [{
                date: date(), day: (new Date().getDay()+6)%7, name: 'Séance restaurée',
                ex: [exercise], sets: {'0-0': {kg: 40, reps: 10, done: true}}
            }];
            return JSON.stringify(restored);
        }""")
        backup_file = {"name": "gym-backup.json", "mimeType": "application/json", "buffer": backup_json.encode()}
        with page.expect_file_chooser() as picker:
            restore_button.click()
        picker.value.set_files(backup_file)
        confirmation = page.get_by_role("dialog", name="Restaurer cette sauvegarde ?")
        confirmation.get_by_role("button", name="Annuler").click()
        assert page.evaluate("!state.profile.setupComplete && state.history.length === 0")
        with page.expect_file_chooser() as picker:
            restore_button.click()
        picker.value.set_files(backup_file)
        confirmation.get_by_role("button", name="Restaurer", exact=True).click()
        page.get_by_role("heading", name=re.compile(r"Athlète restauré")).wait_for()
        assert page.evaluate("state.history[0].name === 'Séance restaurée'")
        assert page.evaluate("!JSON.parse(localStorage.getItem('gym-restore-recovery')).profile.setupComplete")
        print("PASS welcome backup restore with cancellation and recovery copy")
        page.evaluate("state.profile.name='Athlète hors ligne';save();go('sportHistory');progressCalendarMonth='2026-10';render();navPersist()")
        context.set_offline(True)
        page.reload(wait_until="domcontentloaded")
        page.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        assert page.evaluate("v => releaseNotes()[0].v===v", release_version), "offline release version mismatch"
        assert page.evaluate("state.profile.name==='Athlète hors ligne'"), "offline data reload failed"
        assert page.evaluate("page==='sportHistory'&&progressCalendarMonth==='2026-10'"), "last screen and calendar not restored offline"
        page.evaluate("go('settings');openSettingsSection9('appearance');navPersist()")
        page.reload(wait_until="domcontentloaded")
        page.locator('html[data-gym-ready="true"]').wait_for(state="attached")
        assert page.evaluate("page==='settings'&&settingsSection9==='appearance'"), "settings subsection not restored"
        page.evaluate("navBack();navBack()")
        assert page.evaluate("page==='sportHistory'"), "navigation stack not restored after reload"
        print("PASS navigation memory: last screen, subsection and origin after offline reload")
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
