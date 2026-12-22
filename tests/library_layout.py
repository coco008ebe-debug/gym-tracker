"""Responsive library navigation and real muscle-filter interactions, offline."""
from playwright.sync_api import sync_playwright
from local_app import URL, OUT, serve, initial_storage

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    context = browser.new_context(service_workers='block', reduced_motion='reduce')
    context.route('**/*', serve)
    context.add_init_script(initial_storage())
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(URL, wait_until='domcontentloaded')
    page.locator('html[data-gym-ready=true]').wait_for(state='attached')
    for theme in ['light', 'dark']:
        for width, height in [(320, 740), (390, 844), (600, 960), (820, 1180), (1024, 900), (1440, 1000)]:
            page.set_viewport_size({'width': width, 'height': height})
            page.evaluate("theme => { state.profile.appearance=theme; gtSport.groups=[]; go('library'); }", theme)
            nav = page.locator('.m-library-nav')
            muscles = page.locator('.m-library-muscles')
            toolbar = page.locator('.m55-library-actions')
            assert not muscles.evaluate('e => e.open')
            assert muscles.locator('summary').bounding_box()['height'] >= 44
            assert page.locator('.g92-library-controls').bounding_box()['height'] < 260
            muscles.locator('summary').click()
            assert nav.locator('button').count() == 5
            assert muscles.locator('button').count() == 17
            for container in [nav, muscles, toolbar]:
                assert container.evaluate('e => e.scrollWidth <= e.clientWidth + 1'), (theme, width, 'horizontal overflow')
                assert container.locator('button').evaluate_all('''buttons => buttons.every(b => {
                    const r=b.getBoundingClientRect();
                    return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth+1 && b.scrollWidth<=b.clientWidth+1;
                })'''), (theme, width, 'clipped or small buttons')
            assert nav.locator('[aria-current=page]').inner_text() == 'Exercices'
            all_count = page.locator('#gtspCount').inner_text()
            muscle = muscles.locator('[data-muscle-index="1"]')
            muscle.click()
            assert muscle.get_attribute('aria-pressed') == 'true'
            assert page.evaluate("gtSport.groups.length===1 && gtSport.groups[0]==='Pectoraux'")
            assert page.locator('#gtspCount').inner_text() != all_count
            assert not muscles.evaluate('e => e.open')
            assert 'Pectoraux' in muscles.locator('summary').inner_text()
            muscles.locator('summary').click()
            muscle.focus()
            page.keyboard.press('Enter')
            assert page.evaluate("gtSport.groups.length===0 && document.activeElement.matches('.m-library-muscles summary')")
            assert page.locator('#gtspCount').inner_text() == all_count
            toolbar.locator('#gtspSort').select_option('za')
            assert page.evaluate("gtSport.sort==='za'")
            toolbar.locator('#gtspSort').select_option('name')
            toolbar.get_by_role('button', name='Favoris', exact=True).click()
            assert page.evaluate('gtSport.fav===true')
            toolbar.get_by_role('button', name='Favoris', exact=True).click()
            toolbar.locator('#el41Filter').click()
            assert page.locator('.el41-dialog[open]').count() == 1
            page.locator('.el41-dialog [data-close]').click()
            toolbar.locator('.m55-compare-button').click()
            assert page.locator('dialog[open]').count() == 1
            page.keyboard.press('Escape')
            nav.get_by_role('button', name='Mes programmes', exact=True).click()
            assert page.evaluate("page==='sharedPrograms'")
            page.locator('.m-library-nav').get_by_role('button', name='Exercices', exact=True).click()
            assert page.evaluate("page==='library'")
            page.evaluate('window.scrollTo(0,0)')
            if width in [390, 820, 1440]:
                page.screenshot(path=str(OUT / f'library-{theme}-{width}.png'))
            print(f'PASS library {theme} {width}px: layout, filters, keyboard, navigation', flush=True)
    page.evaluate("localStorage.removeItem('motion.coach.prevention.v3.guest'); go('library')")
    page.locator('.m-library-nav .m55-coach-tab-locked').click()
    assert page.locator('dialog.mtCoachPrevention[open]').count() == 1
    assert not errors, errors
    print('PASS locked coach opens its conditions; no JavaScript errors')
    browser.close()
