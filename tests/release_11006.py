"""Verify automatic release notes for guest and authenticated users."""
import json
from playwright.sync_api import sync_playwright
from local_app import URL, seed, serve

previous = json.loads(json.dumps(seed))
previous['profile']['seenVersion'] = '11.0.0.5'

def startup_script(connected):
    stored = json.dumps(json.dumps(previous, ensure_ascii=False))
    script = f'localStorage.setItem("gym-v1",{stored});'
    if connected:
        session = {
            'user': {'id': 'fixture-member', 'email': 'fixture@example.com'},
            'access_token': 'fixture-access',
            'refresh_token': 'fixture-refresh',
            'expires_at': 9999999999,
        }
        script += f'localStorage.setItem("gym-auth-v1",{json.dumps(json.dumps(session))});'
    return script

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    for connected in (False, True):
        context = browser.new_context(service_workers='block', viewport={'width': 390, 'height': 844})
        context.route('**/*', serve)
        context.add_init_script(startup_script(connected))
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(URL, wait_until='domcontentloaded')
        page.locator('html[data-gym-ready=true][data-motion-boot=ready]').wait_for(state='attached')
        page.locator('#v8UpdateOverlay').wait_for(state='visible')
        release_text = page.locator('#v8UpdateOverlay').inner_text()
        assert '11.0.0.6' in release_text
        assert 'Cache PWA et ressources versionnées mis à jour.' in release_text
        assert page.evaluate("state.profile.seenVersion==='11.0.0.5'")
        assert page.evaluate("Boolean(gymSession)")==connected
        assert page.locator('#motion-release-video').count() == 0
        page.get_by_role('button', name='Entrer sur le site', exact=True).click()
        assert page.evaluate("state.profile.seenVersion==='11.0.0.6'")
        assert page.locator('#v8UpdateOverlay').count() == 0
        assert not errors, errors
        print('PASS automatic 11.0.0.6 release notes: '+('connected user' if connected else 'guest'))
        context.close()
    browser.close()
