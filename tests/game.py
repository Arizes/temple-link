from pathlib import Path
from playwright.sync_api import sync_playwright
import os
url = os.getenv('TEMPLE_URL','https://arizes.github.io/temple-link/')
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chromium',headless=True,args=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
    errors=[]
    def player():
        page=browser.new_page(viewport={'width':1320,'height':850})
        if 'TEMPLE_URL' not in os.environ:
            page.route(url+'**',lambda r:r.fulfill(path=Path('docs')/(r.request.url[len(url):].split('?')[0] or 'index.html')))
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m: print(m.text[:120]) if m.type=='error' else None)
        page.set_default_timeout(16000)
        page.goto(url)
        return page
    a=player()
    a.wait_for_timeout(600)
    print('start',a.locator('#mode').inner_text(),errors)
    assert a.locator('canvas').first.get_attribute('width')=='1370'
    a.click('#options')
    a.click('#still')
    a.click('#save')
    a.reload()
    a.click('#options')
    assert a.locator('#still').is_checked()
    a.click('#save')
    a.click('#play')
    a.keyboard.down('d');a.keyboard.down('ArrowRight')
    a.wait_for_timeout(350)
    a.keyboard.up('d');a.keyboard.up('ArrowRight')
    a.keyboard.press('Escape')
    a.wait_for_selector('#paused:visible')
    a.click('#customize')
    a.click('#save')
    a.click('#restart')
    a.keyboard.press('r')
    a.locator('#levels').click()
    a.locator('#list button').last.click()
    a.wait_for_function("document.querySelector('#levels').innerText.includes('Crown')")
    a.locator('#online').click()
    a.click('#find')
    a.wait_for_timeout(2200)
    print('queue',a.locator('#status').text_content())
    a.click('#stay')
    b=player()
    b.click('#network')
    b.click('#find')
    for i in range(50):
        if 'Online' in b.locator('#mode').text_content():break
        b.wait_for_timeout(250)
    print('match',a.locator('#mode').text_content(),b.locator('#mode').text_content(),b.locator('#status').text_content(),errors)
    assert 'Online' in b.locator('#mode').text_content()
    b.wait_for_timeout(1000)
    assert 'Crown' in b.locator('#levels').inner_text()
    b.click('#back')
    a.wait_for_timeout(1200)
    print('disconnect',a.locator('#mode').text_content())
    a.click('#online')
    a.click('#invite')
    a.wait_for_selector('output:visible')
    code=a.locator('output').text_content()
    a.evaluate("""() => {
        window.realFrame=window.requestAnimationFrame
        window.requestAnimationFrame=fn=>{window.suspendedFrame=fn;return 0}
        Object.defineProperty(document,'hidden',{configurable:true,value:true})
        document.dispatchEvent(new Event('visibilitychange'))
    }""")
    b.evaluate("code=>location.hash='room='+code",code)
    b.wait_for_selector('#code:visible')
    assert b.input_value('#code')==code
    b.click('#enter button')
    b.wait_for_function("document.querySelector('#mode').textContent.includes('Online')")
    b.wait_for_selector('#remotePause:visible')
    b.wait_for_timeout(16000)
    assert 'Online' in b.locator('#mode').inner_text()
    a.evaluate("""() => {
        window.requestAnimationFrame=window.realFrame
        if(window.suspendedFrame)requestAnimationFrame(window.suspendedFrame)
        delete document.hidden
        document.dispatchEvent(new Event('visibilitychange'))
    }""")
    a.click('#continue')
    b.wait_for_selector('#remotePause:visible',state='hidden')
    print('Private invite and hidden host survived the disconnect timeout')
    a.click('#levels');a.locator('#list button').first.click()
    b.wait_for_function("document.querySelector('#levels').innerText.includes('Forest')")
    print('Private room synced',errors)
    a.click('#pause')
    b.wait_for_selector('#remotePause:visible')
    a.click('#continue')
    b.wait_for_selector('#remotePause:visible',state='hidden')
    a.evaluate("""() => {
        Object.defineProperty(document,'hidden',{configurable:true,value:true})
        document.dispatchEvent(new Event('visibilitychange'))
    }""")
    b.wait_for_selector('#remotePause:visible')
    a.evaluate("""() => {
        delete document.hidden
        document.dispatchEvent(new Event('visibilitychange'))
    }""")
    a.click('#continue')
    b.wait_for_selector('#remotePause:visible',state='hidden')
    b.keyboard.down('d')
    b.wait_for_timeout(650)
    b.keyboard.up('d')
    a.click('#quickRestart')
    b.wait_for_timeout(300)
    a.click('#pause')
    a.click('#homeBtn')
    a.wait_for_selector('#home:visible')
    b.wait_for_function("document.querySelector('#mode').textContent.includes('Local')")
    assert not errors,errors
    browser.close()
