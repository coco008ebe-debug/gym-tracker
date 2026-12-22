"""Comparison overflow and shared navigation at phone, tablet and desktop sizes."""
from playwright.sync_api import sync_playwright
from local_app import URL, OUT, serve, initial_storage

def fits(locator):
    return locator.evaluate('''e => {
        const r=e.getBoundingClientRect();
        return r.left>=-1 && r.right<=innerWidth+1 && e.scrollWidth<=e.clientWidth+1;
    }''')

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
        for width, height in [(320,740),(390,844),(820,1180),(1440,1000),(844,390)]:
            page.set_viewport_size({'width':width,'height':height})
            page.evaluate("t=>{state.profile.appearance=t;go('stats')}", theme)
            for dest in ['stats','nutrition']:
                page.evaluate('(p)=>go(p)', dest)
                navs = page.locator('.gph-primary,.gph-secondary,.gn-tabs')
                for nav in navs.all():
                    assert nav.is_visible(), (width, dest, 'hidden navigation')
                    assert fits(nav), (width, dest, 'overflowing navigation')
                    assert nav.locator('button').evaluate_all('''buttons=>buttons.every(b=>{
                        const r=b.getBoundingClientRect();return r.width>=44 && r.height>=44 && b.scrollWidth<=b.clientWidth+1;
                    })'''), (width,dest,'button size')
                assert page.locator('.gph-primary>button').first.bounding_box()['height'] > page.locator('.gph-secondary>button').first.bounding_box()['height']
                if width in [390,1440]:
                    page.screenshot(path=str(OUT/f'navigation-{dest}-{theme}-{width}.png'))
            page.locator('.gn-tabs button').nth(1).click()
            assert page.evaluate('gn.tab===1')
            page.locator('.gph-secondary button').first.click()
            assert page.evaluate("page==='performance'")
            page.locator('#performanceTabs button').nth(2).click()
            assert page.evaluate("performanceTab==='monthly'")
            page.evaluate("go('library')")
            page.locator('[data-m1097-compare]').click()
            dialog = page.locator('dialog.m-library-compare[open]')
            assert fits(dialog)
            assert dialog.evaluate('e=>{const r=e.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight+1}')
            assert page.locator('[data-m55-show]').is_disabled()
            rows = dialog.locator('.m55-compare-results>button')
            assert rows.evaluate_all('''buttons=>buttons.every(b=>{
                const r=b.getBoundingClientRect(),copy=b.querySelector('.m-compare-row-copy').getBoundingClientRect(),s=b.querySelector('strong').getBoundingClientRect(),m=b.querySelector('small').getBoundingClientRect();
                return copy.bottom<=r.bottom && copy.top>=r.top && s.bottom<=m.top && b.scrollWidth<=b.clientWidth+1;
            })'''), (width,theme,'overlapping list labels')
            if width in [390,1440]:
                page.screenshot(path=str(OUT/f'comparison-picker-{theme}-{width}.png'))
            rows.nth(0).click()
            rows.nth(1).click()
            assert page.locator('[data-m55-show]').is_enabled()
            page.locator('[data-m55-show]').click()
            assert dialog.locator('.m1097-compare-grid article').count()==2
            assert fits(dialog)
            assert dialog.evaluate('e=>{const r=e.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight+1}')
            assert dialog.locator('[data-m55-reselect]').evaluate('e=>{const r=e.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight}')
            for card in dialog.locator('article').all():
                assert fits(card)
            if width in [390,1440]:
                page.screenshot(path=str(OUT/f'comparison-result-{theme}-{width}.png'))
            dialog.locator('[data-m55-reselect]').click()
            # Selection survives the return to the picker; remove both for the next run.
            for _ in range(2):
                page.locator('[data-m55-selected] button').first.click()
            assert page.locator('[data-m55-show]').is_disabled()
            page.get_by_role('button',name='Fermer',exact=True).click()
            assert page.locator('dialog[open]').count()==0
            print(f'PASS {theme} {width}x{height}: navigation, comparison layout and selection',flush=True)
    assert not errors, errors
    browser.close()
