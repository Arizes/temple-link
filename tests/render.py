"""Measure canvas work per frame in Chromium without changing the shipped game."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = 'https://arizes.github.io/temple-link/'
probe = """
const stats = {images:0, clips:0, gradients:0, writes:0, times:[], intervals:[]}
for(const [method,field] of Object.entries({
  drawImage:'images',clip:'clips',createRadialGradient:'gradients'
})){
  const fn=CanvasRenderingContext2D.prototype[method]
  CanvasRenderingContext2D.prototype[method]=function(...args){
    stats[field]++
    return fn.apply(this,args)
  }
}
new MutationObserver(records=>stats.writes+=records.length)
  .observe(document,{subtree:true,attributeFilter:['hidden']})
window.measure=()=>new Promise(resolve=>{
  const raf=window.requestAnimationFrame.bind(window)
  let last=0, frames=-15
  window.requestAnimationFrame=fn=>raf(now=>{
    if(frames===0){
      stats.images=stats.clips=stats.gradients=stats.writes=0
      stats.times=[];stats.intervals=[]
    }
    const start=performance.now()
    fn(now)
    stats.times.push(performance.now()-start)
    stats.intervals.push(now-last)
    last=now
    if(++frames===90){
      window.requestAnimationFrame=raf
      const mean=k=>+(stats[k]/frames).toFixed(1)
      const p95=a=>+a.sort((a,b)=>a-b)[Math.floor(a.length*.95)].toFixed(2)
      resolve({images:mean('images'),clips:mean('clips'),gradients:mean('gradients'),
        hiddenWrites:mean('writes'),p95CallbackMs:p95(stats.times),p95FrameMs:p95(stats.intervals)})
    }
  })
})
"""

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, channel='chromium')
    page = browser.new_page(viewport={'width':1280, 'height':800})
    def serve(route):
        name = route.request.url[len(url):].split('?')[0] or 'index.html'
        path = Path(os.getenv('TEMPLE_BUNDLE', 'docs/temple.js')) if name == 'temple.js' else Path('docs') / name
        route.fulfill(path=path)
    page.route(url+'**', serve)
    page.goto(url)
    page.evaluate(probe)
    def measure(scene):
        result = page.evaluate('measure()')
        print(scene, result, flush=True)
        return result
    measure('Home')
    page.click('#play')
    page.keyboard.press('ArrowUp')
    forest = measure('Forest')
    page.keyboard.press('Escape')
    paused = measure('Pause')
    page.click('#pick')
    page.locator('#list button').nth(1).click()
    page.keyboard.press('w')
    bonus = measure('Second room')
    if 'TEMPLE_BUNDLE' not in os.environ:
        # Two headroom masks, eight gems, three basins and the lever.
        assert forest['clips'] <= 14 and forest['images'] < 50 and forest['hiddenWrites'] == 0
        assert paused['images'] == paused['gradients'] == paused['clips'] == 0
        assert bonus['images'] < 80 and bonus['gradients'] == 0
    browser.close()
