"""Exercise the browser build with real key events and sample the rendered players."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url=os.environ.get('TEMPLE_URL','https://arizes.github.io/temple-link/')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,channel='chromium')
    page=browser.new_page(viewport={'width':1280,'height':800})
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    if not os.environ.get('TEMPLE_URL'):
        page.route(url+'**',lambda r:r.fulfill(path=Path('docs')/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    page.goto(url)
    page.click('#play')
    page.evaluate("""() => {
      const c=document.querySelector('#stage canvas'),g=c.getContext('2d')
      window.samples=[]
      function sample(now){
        const data=g.getImageData(39,690,476,330).data
        const out=[[0,0,0],[0,0,0]]
        for(let j=0;j<data.length;j+=4){
          const [r,b]=[data[j],data[j+2]]
          const i=r>190&&data[j+1]<65&&b<40?0:b>190&&data[j+1]>124&&r<40?1:-1
          if(i<0)continue
          const x=(j/4)%476+314,y=Math.floor(j/1904)+690
          if(i===0&&y<910||i===1&&y>889)continue
          out[i][0]+=x;out[i][1]+=y;out[i][2]++
        }
        window.samples.push(out.map(([x,y,n])=>n>80?[x/n,y/n]:null))
        requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    }""")
    page.wait_for_function('samples.filter(row=>row.every(Boolean)).length>=10')
    page.keyboard.down('ArrowUp')
    page.keyboard.down('w')
    page.wait_for_timeout(1150)
    page.keyboard.up('w')
    page.keyboard.up('ArrowUp')
    values=page.evaluate("samples")
    for i in range(2):
        rows=[row[i] for row in values if row[i]]
        assert len(rows)>7, len(rows)
        rise=rows[0][1]-min(row[1] for row in rows)
        assert 22<rise<65, rise
        assert abs(rows[0][1]-rows[-1][1])<5
        print('Spawn jump, player',i,round(rise,1),'rendered pixels, back on the same floor')
    page.keyboard.down('ArrowRight')
    page.keyboard.down('d')
    page.wait_for_timeout(820)
    page.keyboard.up('ArrowRight')
    page.keyboard.up('d')
    page.wait_for_timeout(380)
    end=page.evaluate("samples.at(-1)")
    assert all(pt and pt[0]>450 for pt in end),end
    assert abs(end[0][0]-end[1][0])<40,end
    page.keyboard.press('Escape')
    page.wait_for_selector('#paused:visible')
    page.click('#pick')
    assert page.locator('#list canvas').count()==6
    page.keyboard.press('Escape')
    page.wait_for_selector('#paused:visible')
    page.click('#restart')
    page.wait_for_timeout(250)
    assert all(pt and abs(pt[0]-360)<10 for pt in page.evaluate('samples.at(-1)'))
    page.click('#pause')
    page.click('#homeBtn')
    page.wait_for_selector('#home:visible')
    for n in range(6):
        page.click('#map')
        page.locator('#list button').nth(n).click()
        page.wait_for_function('number=>document.querySelector("#levels").innerText.startsWith(number)',arg=f'{n+1:02}')
        page.keyboard.press('r')
        page.click('#pause')
        page.click('#homeBtn')
    page.set_viewport_size({'width':390,'height':844})
    page.click('#options')
    page.locator('#buttons').check()
    page.click('#save')
    page.click('#play')
    assert page.locator('#touch button:visible').count()==8
    page.locator('#pad1 button').nth(2).click()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    print('Movement, pause navigation, restart, level selection and mobile controls passed')
    browser.close()
