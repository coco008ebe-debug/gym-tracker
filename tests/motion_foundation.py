"""Real application in Chromium, fixture data and local static assets only.

Static files are fulfilled from this checkout to avoid Windows loopback stalls.
No application API is mocked as successful; all remote requests are aborted.
"""
import json
from playwright.sync_api import sync_playwright
from local_app import OUT, URL, initial_storage, serve
passed = []

def check(ok, label):
    assert ok, label
    passed.append(label)
    print('PASS ' + label, flush=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    context = browser.new_context(service_workers='block', viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    context.route('**/*', serve)
    context.add_init_script(initial_storage())
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL, wait_until='domcontentloaded')
    page.locator('html[data-gym-ready=true]').wait_for(state='attached')
    check('user-scalable=no' not in page.locator('meta[name=viewport]').get_attribute('content'), 'zoom utilisateur disponible')
    for theme in ['light', 'dark']:
        page.evaluate('(theme)=>{state.profile.appearance=theme;applyTheme()}', theme)
        for width in [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]:
            page.set_viewport_size({'width': width, 'height': 900 if width >= 768 else 844})
            for screen in ['home', 'program', 'library', 'stats', 'nutrition', 'sportCoach', 'settings', 'sportHistory', 'records', 'performance', 'missions', 'profile', 'avatar', 'messages', 'friends', 'ranks']:
                page.evaluate('(p)=>go(p)', screen)
                check(page.locator('#app').inner_text().strip() != '', f'{theme}/{width}/{screen}: contenu accessible')
                check(page.evaluate('()=>document.documentElement.scrollWidth <= innerWidth+2'), f'{theme}/{width}/{screen}: largeur maîtrisée')
    page.set_viewport_size({'width': 390, 'height': 844})
    page.evaluate("go('settings');g99OpenSections.appearance=true;render()")
    levels = {}
    for mode in ['ultra', 'balanced', 'performance']:
        page.locator(f'[data-motion-quality={mode}]').click()
        check(page.locator('html').get_attribute('data-performance') == mode, f'mode {mode} appliqué depuis les réglages')
        levels[mode] = page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--m107-glass-blur')")
    check(len(set(levels.values())) == 3, 'trois intensités de verre distinctes')
    page.reload(wait_until='domcontentloaded')
    page.locator('html[data-gym-ready=true]').wait_for(state='attached')
    check(page.locator('html').get_attribute('data-performance') == 'performance', 'mode conservé après rechargement')
    page.evaluate("go('settings');g99OpenSections.appearance=true;render();motionSetPerformance('ultra')")
    check(page.locator('html').get_attribute('data-motion') == 'off', 'préférence motion réduite prioritaire sur Ultra')
    page.evaluate("go('program');window.scrollTo(0,200);window.beforeDialogY=scrollY;gxAsk('Test de confirmation','Données fictives uniquement',()=>{window.confirmedFixture=true})")
    check(page.evaluate("document.documentElement.style.overflow==='hidden'"), 'confirmation bloque le fond')
    page.locator('[data-gx-cancel]').click()
    check(page.evaluate("document.documentElement.style.overflow!== 'hidden' && Math.abs(scrollY-window.beforeDialogY)<2"), 'annulation restaure le défilement')
    page.evaluate("gxAsk('Première fenêtre','Test',()=>gxAsk('Deuxième fenêtre','Test',()=>{}))")
    page.locator('[data-gx-confirm]').click()
    check(page.evaluate("document.querySelectorAll('dialog[open]').length===1 && document.documentElement.style.overflow==='hidden'"), 'enchaînement sans chevauchement ni déverrouillage prématuré')
    page.locator('[data-gx-cancel]').click()
    page.evaluate("localStorage.setItem('motion.coach.prevention.v3.guest','refused');go('sportCoach')")
    check(page.locator('dialog.mtCoachPrevention[open]').count() == 0, 'refus Coach respecté')
    page.locator('#mxLaunch').click()
    check(page.locator('dialog.mtCoachPrevention[open]').count() == 1, 'bouton Coach rouvre les conditions après refus')
    page.locator('.mtCoachReject54').click()
    page.locator('#mxLaunch').click()
    page.locator('.mtCoachPrevention input[type=checkbox]').check()
    page.locator('.mtCoachAccept54').click(timeout=6000)
    check(page.evaluate('window.mtCoachAllowed()'), 'acceptation Coach rétablit l’accès invité')
    page.evaluate("localStorage.setItem('motion.coach.guestTrial.v1',String(Date.now()-600001));render()")
    check(not page.evaluate('window.mtCoachAllowed()'), 'essai Coach expiré verrouille les analyses')
    page.locator('#mxLaunch').click()
    check(page.locator('#gymEmail').is_visible(), 'essai expiré ouvre réellement la connexion')
    page.evaluate("window.mtOpenPremium()")
    check(page.locator('#gymEmail').is_visible() and page.locator('#gtm-dialog').count() == 0, 'Premium exige une connexion')
    page.screenshot(path=str(OUT / 'motion-foundation-mobile.png'), full_page=True)
    check(not errors, 'aucune erreur JavaScript: ' + ' | '.join(errors))
    context.close()
    browser.close()

(OUT / 'motion-foundation.json').write_text(json.dumps({'passed': len(passed), 'checks': passed}, ensure_ascii=False, indent=2), encoding='utf-8')
