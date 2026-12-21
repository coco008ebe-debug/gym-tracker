"""Premium simulation, logout and home preferences with fictitious accounts."""
import json
import re
from playwright.sync_api import sync_playwright
from local_app import OUT, URL, initial_storage, serve

passed=[]
def check(ok,label):
    assert ok,label
    passed.append(label)
    print('PASS '+label,flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    context=browser.new_context(service_workers='block',viewport={'width':390,'height':844},reduced_motion='reduce')
    context.route('**/*',serve)
    context.add_init_script(initial_storage())
    page=context.new_page();errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL,wait_until='domcontentloaded');page.locator('html[data-gym-ready=true]').wait_for(state='attached')
    page.evaluate("go('customhome')")
    page.get_by_label('Mes performances',exact=True).uncheck()
    page.evaluate("go('home')")
    check(page.locator('.hp3-metric-block').get_attribute('hidden') is not None,'widget masqué par le réglage existant')
    page.reload(wait_until='domcontentloaded');page.locator('html[data-gym-ready=true]').wait_for(state='attached')
    check(page.locator('.hp3-metric-block').get_attribute('hidden') is not None,'masquage du widget persistant')
    page.evaluate("go('customhome')")
    page.get_by_label('Mes performances',exact=True).check()
    page.evaluate("go('home')")
    check(page.locator('.hp3-metric-block').get_attribute('hidden') is None,'widget réactivable')
    page.evaluate("persistGymSession({user:{id:'00000000-0000-4000-8000-000000000001'},access_token:'fixture-only',refresh_token:'fixture-only',expires_at:9999999999});go('settings');mtOpenPremium()")
    check(page.locator('#gtm-dialog[open]').count()==1,'offre Premium accessible avec le compte fictif connecté')
    page.get_by_role('button',name='Simuler l’abonnement Premium',exact=True).click()
    page.locator('.mtTrialForm input[type=password]').fill('0408')
    page.locator('.mtTrialForm button[type=submit]').click()
    check(page.evaluate('window.mtAvatarPremium()===true'),'simulation Premium active pour le compte connecté')
    check(page.locator('#mtPremiumWelcome[open]').count()==1,'activation ouvre la présentation Premium existante')
    page.get_by_role('button',name='Bienvenue dans Premium',exact=True).click()
    check(page.evaluate("document.documentElement.style.overflow!=='hidden'"),'fermeture des deux fenêtres Premium restaure le fond')
    page.evaluate("go('home')")
    check(page.locator('.gtm-ad').count()==0,'Premium masque les emplacements et leurs espaces')
    page.evaluate("go('settings')")
    page.get_by_label('Afficher mon emblème',exact=True).uncheck()
    check(page.get_by_label('Afficher le cercle de progression',exact=True).is_disabled(),'emblème masqué désactive son cercle')
    page.evaluate('mtOpenPremium()')
    page.get_by_role('button',name='Retirer le statut Premium',exact=True).click()
    page.locator('.mtTrialForm input[type=password]').fill('0408')
    page.locator('.mtTrialForm button[type=submit]').click()
    page.get_by_role('button',name='Terminer',exact=True).click()
    page.evaluate("go('home')")
    check(page.evaluate('window.mtAvatarPremium()===false') and page.locator('.gtm-ad').count()>0,'désactivation rétablit la version gratuite')
    page.evaluate("g99Go('account')")
    page.get_by_role('button',name=re.compile('Se déconnecter')).click()
    with page.expect_navigation(wait_until='domcontentloaded'):
        page.locator('[data-gx-confirm]').click()
    page.locator('html[data-gym-ready=true]').wait_for(state='attached')
    check(page.evaluate("gymSession===null && localStorage.getItem('gym-auth-v1')===null && !window.mtAvatarPremium()"),'déconnexion relance réellement l’application sans statut Premium')
    check(not errors,'aucune erreur JavaScript: '+' | '.join(errors))
    context.close();browser.close()

(OUT/'product-regressions.json').write_text(json.dumps({'passed':len(passed),'checks':passed},ensure_ascii=False,indent=2),encoding='utf-8')
