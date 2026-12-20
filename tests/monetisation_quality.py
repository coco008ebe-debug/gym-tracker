"""Responsive Premium and advertising checks using fictional local data."""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
seed = {
    'program': [{'day': d, 'name': 'À configurer', 'ex': []} for d in
                ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche']],
    'history': [], 'weights': [], 'food': [], 'draft': None,
    'profile': {'name':'Test', 'setupComplete': True, 'motionTermsV1': True, 'motion': False}
}
pages = ['home','program','planning','library','sportCoach','sportHistory','history',
         'stats','performance','records','monthly','muscles','body','coach','missions',
         'nutrition','friends','ranks','messages','profile','settings','updates',
         'profileBackup','profileShare','audio','customhome']
ad_pages = {'home','program','library','sportCoach','stats','performance','records',
            'monthly','coach','nutrition'}
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
        for width, height in [(320,568),(375,667),(390,844),(768,1024),(1280,800)]:
            context = browser.new_context(viewport={'width':width,'height':height})
            context.add_init_script('localStorage.setItem("motion.social.rules.v1.guest","yes");localStorage.setItem("motion.coach.prevention.v3.guest","1");localStorage.setItem("gym-v1", '+json.dumps(json.dumps(seed,ensure_ascii=False))+')')
            p=context.new_page()
            errors=[]
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.goto(f'http://127.0.0.1:{server.server_port}/')
            p.wait_for_function("document.documentElement.dataset.gymReady === 'true'")
            for page in pages:
                p.evaluate("(name) => { go(name); }", page)
                p.wait_for_timeout(60)
                assert p.locator('#app .gtm-featured').count()==1, (width,page,'premium')
                if page in ad_pages:
                    assert p.locator('#app .gtm-ad').count()>=1, (width,page,'ads')
                for box in p.locator('#app .gtm-featured, #app .gtm-ad').all():
                    rect=box.bounding_box()
                    assert rect and rect['x']>=-1 and rect['x']+rect['width']<=width+1, (width,page,rect)
                if page=='library':
                    p.wait_for_selector('#gtspResults .el3-card')
                    sequence=p.locator('#gtspResults .el3-results').evaluate(
                        "(g)=>Array.from(g.children, n=>n.classList.contains('gtm-ad')?'ad':'exercise')")
                    count=0
                    for kind in sequence:
                        if kind=='ad':
                            assert count==8, (width,sequence)
                            count=0
                        else: count+=1
                p.locator('#app .gtm-featured button').click()
                assert p.locator('#gtm-dialog').evaluate('(d)=>d.open'), (width,page,'dialog')
                p.locator('#gtm-dialog .m55-premium-close').click()
            assert not errors, errors
            context.close()
            print(f'{width}x{height}: {len(pages)} écrans OK')
        browser.close()
finally:
    server.shutdown()
