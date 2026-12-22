from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import os

extension = Path('dist/extension').resolve()
url = 'https://www.coolmathgames.com/0-fireboy-and-water-girl-in-the-forest-temple'
fixture = """<body><canvas id="stage0" width="716" height="537"></canvas><script>
let keys=new Set(), c=document.querySelector('canvas').getContext('2d')
document.addEventListener('keydown',e=>keys.add(e.code))
document.addEventListener('keyup',e=>keys.delete(e.code))
setInterval(()=>{
 c.fillStyle=keys.has('KeyD')?'red':'blue'
 c.fillRect(0,0,716,537)
 c.fillStyle='white';c.fillText(String(performance.now()),5,20)
},33)
</script></body>"""
with TemporaryDirectory(ignore_cleanup_errors=True) as tmp, sync_playwright() as p:
    browser=p.chromium.launch_persistent_context(tmp,channel='chromium',headless=True,args=[
        f'--disable-extensions-except={extension}',f'--load-extension={extension}',
        '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
    a,b=browser.new_page(),browser.new_page()
    site="https://arizes.github.io/temple-link/"
    def route(r):
        if r.request.url.startswith(site):
            r.fulfill(path=Path("docs")/(r.request.url[len(site):].split("?")[0] or "index.html"))
        elif r.request.url.startswith(url):
            r.fulfill(content_type="text/html",body=fixture if r.request.url.endswith("/play") else '<body><iframe src="'+url+'/play"></iframe></body>')
        elif "peerjs.com/" in r.request.url:r.continue_()
        else:r.fulfill(content_type="text/html",body="Test")
    browser.route("**/*",route)
    for page in (a,b):
        page.on('console',lambda msg:print(msg.text[:180]) if msg.type=='error' else None)
        page.on('pageerror',lambda err:print(str(err)[:200]))
        page.set_default_timeout(15000)
        page.goto(url,wait_until="domcontentloaded")
        page.wait_for_selector('#temple-link')
    def internal(page,selector,action='get'):
        session=browser.new_cdp_session(page)
        doc=session.send('DOM.getDocument',{'depth':-1,'pierce':True})['root']
        def find(node):
            if selector in node.get('attributes',[]):
                return node
            for n in node.get('children',[])+node.get('shadowRoots',[]):
                result=find(n)
                if result:return result
        node=find(doc)
        assert node,selector
        obj=session.send('DOM.resolveNode',{'nodeId':node['nodeId']})['object']['objectId']
        result=session.send('Runtime.callFunctionOn',{'objectId':obj,'functionDeclaration':'function(){return '+action+'}','returnByValue':True})
        session.detach()
        return result['result'].get('value')
    def click(page,id):internal(page,id,'this.click()')
    def status(page):return internal(page,'status','this.textContent')
    b.goto(site)
    for private in [True,False]:
        if not private:
            b.click('#online')
            b.click('#search')
            b.wait_for_timeout(3800)
        click(a,'invite' if private else 'webhost')
        for i in range(35):
            if 'Connecting' not in status(a):break
            a.wait_for_timeout(400)
        print('Host',status(a),flush=True)
        if private:
            b.click('#online')
            code=internal(a,'room','this.textContent')
            assert len(code)==8
            b.fill('#code',code)
            b.click('#enter button')

        try:
            b.wait_for_function('document.querySelector("video").videoWidth > 0',timeout=21000)
        except:
            print('Guest',b.locator('#message').inner_text(),'Host',status(a))
            raise
        b.wait_for_timeout(1200)
        b.keyboard.down('d')
        a.frames[1].wait_for_function("keys.has('KeyD')")
        b.keyboard.up('d')
        a.frames[1].wait_for_function("keys.size===0")
        b.click('#online')
        a.wait_for_timeout(1000)
        print('After disconnect',status(a),flush=True)
        b.click('#close')
        a.wait_for_timeout(500)
    browser.close()
