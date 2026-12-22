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
    browser.route('**/*',lambda r:r.fulfill(content_type='text/html',body=fixture if r.request.url.endswith('/play') else '<body><iframe src="'+url+'/play"></iframe></body>'))
    a,b=browser.new_page(),browser.new_page()
    for page in (a,b):
        page.on('console',lambda msg:print(msg.text[:180]) if msg.type=='error' else None)
        page.on('pageerror',lambda err:print(str(err)[:200]))
        page.set_default_timeout(5500)
        page.goto(url)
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
    for page in (a,b):internal(page,'relay',"this.value='"+os.environ.get('TEST_RELAY','ws://127.0.0.1:8787/pair')+"'")
    click(a,'find');a.wait_for_timeout(500)
    print(status(a))
    assert 'Looking' in status(a)
    a.wait_for_timeout(int(os.environ.get('WAIT_MS','0')))
    click(b,'find');b.wait_for_timeout(2400)
    print(status(a),status(b))
    assert 'Fireboy' in status(a) and 'Watergirl' in status(b)
    def color():return internal(b,'screen',"Array.from(this.querySelector('canvas').getContext('2d').getImageData(100,100,1,1).data)")
    print('Received',color(),internal(b,'screen',"this.querySelector('span').textContent"))
    assert color()[2]>200
    b.keyboard.down('d');b.wait_for_timeout(400)
    assert color()[0]>200
    b.keyboard.up('d');b.wait_for_timeout(350)
    assert color()[2]>200
    b.keyboard.down('d');b.wait_for_timeout(200)
    click(b,'toggle');click(b,'leave');a.wait_for_timeout(300)
    assert 'left' in status(a)
    assert a.frames[1].evaluate("keys.size")==0
    click(a,'create');a.wait_for_timeout(300)
    code=internal(a,'room','this.textContent')
    internal(b,'code',f"this.value='{code}'")
    internal(b,'code','this.form.requestSubmit()')
    b.wait_for_timeout(800)
    assert 'Watergirl' in status(b) and color()[2]>200
    print('Private rematch and disconnect cleanup passed')
    browser.close()
