"""Local responsive checks for shared card editing and Sport ad placement."""
import os
from playwright.sync_api import sync_playwright
from local_app import URL, initial_storage, serve

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (390, 820, 1280):
        ctx=browser.new_context(viewport={'width':width,'height':850}, reduced_motion='reduce', service_workers='block')
        ctx.route('**/*',serve)
        ctx.add_init_script(initial_storage())
        p=ctx.new_page()
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(URL,wait_until='domcontentloaded')
        p.wait_for_function("document.documentElement.dataset.gymReady==='true'")
        for page in ('home','nutrition','stats'):
            p.evaluate('(x)=>go(x)',page)
            p.wait_for_selector('.m12-unified-tools')
            assert p.locator('.m12-unified-tools').count()==1,(width,page,'duplicate toolbar')
            if page=='stats':
                p.wait_for_selector('.m12-progress-grid > .m1097-progress')
                metrics=p.evaluate("""()=>{
                    const grid=document.querySelector('.m12-progress-grid'),outer=document.querySelector('#progressContent');
                    return {grid:grid.getBoundingClientRect().width,outer:outer.getBoundingClientRect().width,
                        spans:[...grid.children].filter(n=>!n.hidden&&n.dataset.m12Span).map(n=>n.dataset.m12Span)}
                }""")
                assert abs(metrics['grid']-metrics['outer'])<3,(width,'half-width overview',metrics)
                if width>=760:
                    spans=metrics['spans'];i=0
                    while i<len(spans):
                        if spans[i]=='half':
                            assert i+1<len(spans) and spans[i+1]=='half',(width,'orphan half row',spans)
                            i+=2
                        else:i+=1
                    assert 'half' in spans,(width,'no two-column widgets',spans)

            p.locator('.m12-unified-tools button').first.click()
            p.wait_for_selector('.m12-handle')
            assert p.locator('.m12-unified-tools').count()==1
            assert p.locator('.m12-resize').count()==p.locator('.m12-handle').count()
            assert p.locator('.m12-widget-menu').count()==p.locator('.m12-handle').count()
            assert p.locator('.m12-handle').count()>=3,(width,page,'nested widgets')
            p.get_by_role('button',name='Dispositions',exact=True).click()
            p.locator('[data-m12-apply]').click()
            p.locator('.m12-widget-menu').first.click()
            p.locator('[data-m12-visible]').click()
            assert p.locator('[data-m12-hidden=true]').count()>=1
            p.locator('.m12-resize').first.click()
            assert p.locator('[data-m12-custom-size=true]').count()>=1
            h=p.locator('.m12-handle').first
            h.focus()
            h.press('ArrowDown')
            assert p.evaluate("Object.keys(localStorage).some(k=>k.startsWith('motion-card-order-v2:'))")
            p.locator('.m12-unified-tools button').first.click()
            assert p.locator('.m12-handle').count()==0
            assert p.locator('[data-m12-hidden=true][hidden]').count()>=1
            p.locator('.m12-unified-tools button').first.click()
            p.get_by_role('button',name='Réinitialiser',exact=True).click()
            assert p.locator('[data-m12-hidden=true]').count()==0
            p.locator('.m12-unified-tools button').first.click()
        p.evaluate("go('program')")
        p.wait_for_selector('.gt91-week')
        p.wait_for_timeout(150)
        assert p.locator('#app .gtm-ad').count()==1,(width,'ad count',p.locator('#app .gtm-ad').count())
        assert p.evaluate("""()=>{let ad=document.querySelector('#app .gtm-ad'),week=document.querySelector('#app .gt91-week');return !!(ad.compareDocumentPosition(week)&Node.DOCUMENT_POSITION_FOLLOWING)}""")
        assert p.locator('.m12-unified-tools').count()==0
        assert not errors,errors
        ctx.close()
        print(f'{width}px OK')
    browser.close()
