"""Check the in-game dialogs, fullscreen bounds and mobile controls."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.environ.get('TEMPLE_URL', 'https://arizes.github.io/temple-link/')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,channel='chromium')
    page=browser.new_page(viewport={'width':1280,'height':800})
    if not os.getenv('TEMPLE_URL'):
        page.route(url+'**',lambda r:r.fulfill(path=Path('docs')/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    page.set_default_timeout(15000)
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.goto(url)
    page.click('#network')
    page.fill('#code','ABC-1234')
    page.click('#enter button')
    page.click('#close')
    page.wait_for_selector('#toast:visible')
    page.wait_for_selector('#toast',state='hidden')
    page.click('#options')
    page.locator('#buttons').check()
    page.click('#save')
    page.click('#play')
    page.keyboard.press('w')
    page.click('#pause')
    start=page.inner_text('#pauseInfo')
    page.click('#match')
    page.wait_for_timeout(1350)
    page.click('#close')
    assert start==page.inner_text('#pauseInfo')
    page.click('#continue')
    def fullscreen():
        page.click('#full')
        page.wait_for_function("!!document.fullscreenElement")
        page.wait_for_timeout(300)
        assert page.evaluate("""() => [...document.querySelectorAll('#stage canvas,#spells button,#touch button')].every(el=>{
            const b=el.getBoundingClientRect()
            return b.width===0||(b.top>=-1&&b.bottom<=innerHeight+1&&b.left>=-1&&b.right<=innerWidth+1)
        })""")
        page.evaluate('document.exitFullscreen()')
    fullscreen()
    page.click('#pause')
    page.click('#homeBtn')
    page.click('#single')
    page.locator('#soloRooms button').nth(2).click()
    for w,h in [(844,390),(667,375),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(180)
        assert page.evaluate('document.querySelector(".bar").getBoundingClientRect().bottom<=innerHeight+1'),(w,h)
        fullscreen()
    assert not errors,errors
    print('Home messages expire, lobby stays paused, and solo and co-op controls fit fullscreen')
    browser.close()
