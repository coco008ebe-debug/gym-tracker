"""Guest countdown, automatic expiry and desktop login labels, without a real account."""
from playwright.sync_api import sync_playwright, expect
from local_app import URL, OUT, serve, initial_storage

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    context = browser.new_context(service_workers='block', viewport={'width':1440,'height':1000}, reduced_motion='reduce')
    context.route('**/*', serve)
    context.add_init_script(initial_storage()+";localStorage.setItem('gym-desktop-v3-collapsed','false');if(!localStorage.getItem('motion.coach.guestTrial.v1'))localStorage.setItem('motion.coach.guestTrial.v1',String(Date.now()-530000));")
    page=context.new_page()
    page.clock.install()
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(URL,wait_until='domcontentloaded')
    page.locator('html[data-gym-ready=true]').wait_for(state='attached')
    page.evaluate("go('library')")
    clock=page.locator('#mtCoachTrialClock [data-mt-coach-time]')
    expect(clock).to_be_visible()
    before=clock.inner_text()
    start=page.evaluate("localStorage.getItem('motion.coach.guestTrial.v1')")
    page.locator('#gtspSearch').fill('rowing')
    page.clock.fast_forward(3000)
    expect(clock).not_to_have_text(before)
    assert page.locator('#gtspSearch').input_value()=='rowing'
    assert page.evaluate("document.activeElement.id==='gtspSearch'"),'timer must not rerender the screen'
    expect(page.locator('#d3Sidebar [data-mt-coach-time]')).to_have_text(clock.inner_text())
    page.evaluate("go('settings')")
    assert page.evaluate("localStorage.getItem('motion.coach.guestTrial.v1')")==start
    page.screenshot(path=str(OUT/'coach-trial-active-desktop.png'))
    page.set_viewport_size({'width':390,'height':844})
    expect(clock).to_be_visible()
    bar=page.locator('#mtCoachTrialClock')
    assert bar.evaluate('e=>e.scrollWidth<=e.clientWidth')
    page.screenshot(path=str(OUT/'coach-trial-active-mobile.png'))
    page.reload(wait_until='domcontentloaded')
    page.locator('html[data-gym-ready=true]').wait_for(state='attached')
    assert page.evaluate("localStorage.getItem('motion.coach.guestTrial.v1')")==start
    page.set_viewport_size({'width':1440,'height':1000})
    page.evaluate("go('home')")
    page.clock.fast_forward(71000)
    expect(page.locator('#d3Sidebar [data-d3-coach-lock]')).to_contain_text('Connectez-vous pour continuer gratuitement')
    expect(clock).to_have_text('00:00')
    expect(page.locator('#d3Coach .m55-coach-lock-note')).to_have_text('Créer un compte / Se connecter')
    page.screenshot(path=str(OUT/'coach-trial-expired-desktop.png'))
    page.locator('#d3Sidebar [data-d3-coach-lock]').click()
    assert page.evaluate("g99SettingTab==='account'")
    assert page.locator('dialog.mtCoachPrevention[open]').count()==0
    page.evaluate("localStorage.removeItem('motion.coach.prevention.v3.guest');go('home')")
    expect(page.locator('#d3Sidebar [data-d3-coach-lock]')).to_contain_text('Accepte les conditions')
    expect(bar).to_have_count(0)
    page.evaluate("gymSession={user:{id:'fixture-account'}};localStorage.setItem('motion.coach.prevention.v3.fixture-account','1');render()")
    expect(bar).to_have_count(0)
    assert page.evaluate('window.mtCoachAllowed()===true && window.mtCoachTrialRemaining()===null')
    assert not errors,errors
    print('PASS countdown updates without rerender, survives navigation/reload, expires automatically, routes to account, respects consent and connected accounts')
    browser.close()
