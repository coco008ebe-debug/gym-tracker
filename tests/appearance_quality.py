"""Current palettes and quality presets, with real rendered computed colours."""
import json
import re
from playwright.sync_api import sync_playwright
from local_app import OUT, URL, initial_storage, serve

def luminance(value):
    values=[float(v)/255 for v in re.findall(r'[\d.]+',value)[:3]]
    assert len(values)==3,value
    linear=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in values]
    return sum(v*w for v,w in zip(linear,[.2126,.7152,.0722]))

checks=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    context=browser.new_context(service_workers='block',viewport={'width':390,'height':844},reduced_motion='reduce')
    context.route('**/*',serve);context.add_init_script(initial_storage())
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL,wait_until='domcontentloaded');page.locator('html[data-gym-ready=true]').wait_for(state='attached')
    for width in [390,1280]:
        page.set_viewport_size({'width':width,'height':844 if width==390 else 900})
        for palette in ['inherit','oled','dark','light','graphite']:
            for quality in ['ultra','balanced','performance']:
                page.evaluate("([palette,quality])=>{g98Set('mode',palette);motionSetPerformance(quality);go('settings');g99OpenSections.appearance=true;render()}",[palette,quality])
                colours=page.evaluate("()=>({foreground:getComputedStyle(document.body).color,background:getComputedStyle(document.documentElement).backgroundColor})")
                a,b=luminance(colours['foreground']),luminance(colours['background'])
                contrast=(max(a,b)+.05)/(min(a,b)+.05)
                assert contrast>=4.5,(palette,quality,colours,contrast)
                assert page.evaluate('()=>document.documentElement.scrollWidth<=innerWidth+2'),(width,palette,quality)
                checks.append({'width':width,'palette':palette,'quality':quality,'bodyContrast':round(contrast,2)})
        page.locator('.motion-quality-options').scroll_into_view_if_needed()
        page.screenshot(path=str(OUT/f'motion-quality-{width}.png'))
    page.evaluate("state.profile.appearance='auto';g98Set('mode','inherit');applyTheme()")
    for scheme in ['dark','light']:
        page.emulate_media(color_scheme=scheme)
        page.evaluate('applyTheme()')
        assert page.locator('html').get_attribute('data-appearance')==scheme
    assert not errors,errors
    context.close();browser.close()

(OUT/'appearance-quality.json').write_text(json.dumps({'passed':len(checks)+2,'checks':checks,'autoAppearance':['dark','light']},ensure_ascii=False,indent=2),encoding='utf-8')
print(f'PASS {len(checks)} palette/quality/viewport combinations and automatic light/dark appearance',flush=True)
