"""Upgrade from the previous release: version, silent startup and explicit notes."""
import json
import re
from playwright.sync_api import sync_playwright
from local_app import ROOT, OUT, URL, seed, serve

previous=json.loads(json.dumps(seed))
previous['profile']['seenVersion']='11.0.0.1'
cache=re.search(r"const CACHE='gym-v(\d+)-11\.0\.0\.2'",(ROOT/'sw.js').read_text(encoding='utf-8')).group(1)
build='11.0.0.2-motion-cache'+cache
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    context=browser.new_context(service_workers='block',viewport={'width':390,'height':844},reduced_motion='reduce')
    context.route('**/*',serve)
    context.add_init_script('localStorage.setItem("gym-v1",'+json.dumps(json.dumps(previous,ensure_ascii=False))+');localStorage.setItem("motion.social.rules.v1.guest","yes");localStorage.setItem("motion.coach.prevention.v3.guest","1")')
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL,wait_until='domcontentloaded')
    page.locator('html[data-gym-ready=true][data-motion-boot=ready]').wait_for(state='attached')
    page.wait_for_timeout(600)
    assert page.evaluate("releaseNotes()[0].v==='11.0.0.2' && window.GYM_VERSION==='11.0.0.2'")
    assert page.locator('meta[name=gym-build]').get_attribute('content')==build
    assert page.locator('#v8UpdateOverlay,#motion-release-video').count()==0
    assert page.evaluate("state.profile.seenVersion==='11.0.0.1'"),'startup must not silently acknowledge notes'
    page.evaluate("go('settings');discoverUpdate()")
    assert page.locator('#v8UpdateOverlay .ie-release-hero small').inner_text().endswith('11.0.0.2')
    assert 'Gym Express' in page.locator('#v8UpdateOverlay').inner_text()
    page.locator('#v8UpdateOverlay .ie-release-actions button').click()
    assert page.evaluate("state.profile.seenVersion==='11.0.0.2' && !document.getElementById('v8UpdateOverlay')")
    assert not errors,errors
    context.close();browser.close()

(OUT/'release-11.0.0.2.json').write_text(json.dumps({'version':'11.0.0.2','previous':'11.0.0.1','build':build,'startup':'no automatic notes or film','explicitNotes':'verified','errors':[]},ensure_ascii=False,indent=2),encoding='utf-8')
print('PASS version 11.0.0.2, cache'+cache+', upgrade, silent startup and explicit release notes',flush=True)
