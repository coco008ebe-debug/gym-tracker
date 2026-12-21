"""Responsive Premium and advertising checks using fictional local data."""
import json
import re
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
from local_http import LocalHTTP

root = Path(__file__).resolve().parents[1]
server=LocalHTTP()
seed = {
    'program': [{'day': d, 'name': 'À configurer', 'ex': []} for d in
                ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche']],
    'history': [], 'weights': [], 'food': [], 'draft': None,
    'profile': {'name':'Test', 'setupComplete': True, 'motionTermsV1': True, 'motion': False,
                'seenVersion': re.search(r"function releaseNotes\(\)\{return \[\{v:'([^']+)'",(root/'app.js').read_text(encoding='utf-8')).group(1)}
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
            context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{server.server_port}/') else r.abort())
            session={'user':{'id':'00000000-0000-4000-8000-000000000001'},'access_token':'fixture-only','refresh_token':'fixture-only','expires_at':9999999999}
            context.add_init_script('localStorage.setItem("gym-auth-v1",'+json.dumps(json.dumps(session))+');localStorage.setItem("motion.social.rules.v1.00000000-0000-4000-8000-000000000001","yes");localStorage.setItem("motion.coach.prevention.v3.00000000-0000-4000-8000-000000000001","1");localStorage.setItem("gym-v1", '+json.dumps(json.dumps(seed,ensure_ascii=False))+')')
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
