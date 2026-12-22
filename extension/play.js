;(async()=>{
  const path='/0-fireboy-and-water-girl-in-the-forest-temple'
  const local='ws://127.0.0.1:8787/pair'
  const saved=await chrome.storage.local.get('relay')
  const panel=document.createElement('div')
  panel.id='temple-link'
  const root=panel.attachShadow({mode:'closed'})
  root.innerHTML=`
    <style>
    :host{all:initial;position:fixed;top:68px;right:14px;z-index:2147483647;color:#fff6dc;font:15px/1.4 system-ui,sans-serif}
    *{box-sizing:border-box} [hidden]{display:none!important}
    section{background:#10262c;border:1px solid #456068;box-shadow:0 8px 28px #0005;border-radius:15px;width:min(284px,94vw);overflow:auto;max-height:calc(100vh - 82px)}
    section.small{width:156px}
    header{display:flex;align-items:center;padding:9px 12px;gap:8px;font-size:16px;font-weight:750}
    header b{transform:rotate(45deg);background:#ff9656;width:10px;height:10px;box-shadow:5px -5px #5edbea;margin-right:5px}
    main{padding:0 14px 14px}
    p{margin:3px 0 12px;color:#ccdddb;font-size:14px}
    button,input{font:inherit;border:0;padding:10px;border-radius:8px;color:inherit;width:100%;background:#254349}
    button{font-weight:650;cursor:pointer}button:hover{filter:brightness(1.2)}
    button:focus-visible,input:focus{outline:2px solid #ffd786;outline-offset:1px}
    #toggle{margin-left:auto;width:26px;padding:0;background:none;font-size:20px}
    #webhost{background:#ffca66;color:#142321}
    #choices{display:grid;gap:8px}
    form{display:flex;gap:6px}form button{width:auto}input{background:#08191e;min-width:0}
    input::placeholder{color:#9cadb0}
    details{font-size:13px;color:#c9dbdc}summary{cursor:pointer;padding:5px 0}
    #room{font:700 24px monospace;letter-spacing:3px;text-align:center;display:block;color:#ffce70;margin:8px 0;user-select:all}
    #screen{position:fixed;inset:0;width:100vw;height:100vh;background:#04090d;z-index:-1;display:grid;place-items:center}
    canvas{width:min(100vw,133vh);height:auto;max-height:100vh;object-fit:contain}
    #screen span{position:absolute;bottom:12px;background:#10262c;padding:6px 12px;border-radius:8px}
    </style>
    <div id="screen" hidden><canvas width="716" height="537"></canvas><span>Waiting for video</span></div>
    <section><header><b></b>Temple Link<button id="toggle" aria-label="Collapse panel">−</button></header>
    <main><p id="status" role="status">Load the game first. The host shares the game screen and plays Fireboy. The guest plays Watergirl.</p>
    <div id="choices">
    <button id="webhost">Host online</button>
    <button id="invite">Invite a friend</button>
    <small>Browser guests join on <a style="color:#91efcd" target="_blank" rel="noopener" href="https://arizes.github.io/temple-link/">Temple Link</a>. PeerJS connections can reveal your IP address to your partner.</small>
    <details><summary>Local server play</summary>
    <button id="find">Find a partner</button>
    <button id="create">Create private room</button>
    <form><input id="code" maxlength="8" placeholder="Room code" aria-label="Room code" required><button>Join</button></form>
    <details><summary>Matchmaking server</summary>
    <input aria-label="Server address" id="relay" spellcheck="false">
    Use the same server as your partner. The default works on this computer only. The server carries game video and movement keys.</details></details>
    </div>
    <output id="room" hidden></output><button hidden id="leave">Cancel</button></main></section>`
  const $=sel=>root.querySelector(sel)
  const status=$('#status'), choices=$('#choices'), leave=$('#leave'), screen=$('#screen'), room=$('#room')
  $('#relay').value=saved.relay||local
  const ctx=$('canvas').getContext('2d')
  const controls=[['a','KeyA',65],['w','KeyW',87],['d','KeyD',68]]
  let online,socket,role,game,encoder,decoder,reader,stream,mask=0,applied=0,lastInput=0,interval,timeout
  function collapse(small){
    $('section').classList.toggle('small',small)
    $('main').hidden=small
    $('#toggle').textContent=small?'+':'−'
    $('#toggle').ariaLabel=small?'Expand panel':'Collapse panel'
  }
  $('#toggle').onclick=()=>collapse(!$('main').hidden)
  function findCanvas(){
    if(location.pathname.replace(/\/$/,'')!==path) return null
    for(const frame of document.querySelectorAll('iframe')){
      const doc=frame.contentDocument
      if(doc?.location.pathname===path+'/play') return doc.querySelector('canvas#stage0')
    }
    return null
  }
  function apply(next){
    const doc=game?.ownerDocument
    if(doc?.defaultView && doc.body) controls.forEach(([key,code,keyCode],i)=>{
      const bit=1<<i
      if((applied^next)&bit) doc.body.dispatchEvent(new doc.defaultView.KeyboardEvent(next&bit?'keydown':'keyup',
        {key,code,keyCode,which:keyCode,bubbles:true,cancelable:true,view:doc.defaultView}))
    })
    applied=next
  }
  function stop(message){
    clearInterval(interval);clearTimeout(timeout)
    const previous=online;online=null;previous?.destroy()
    const old=socket
    socket=null
    old?.close()
    apply(0)
    mask=0
    role=null
    reader?.cancel().catch(()=>{})
    stream?.getTracks().forEach(t=>t.stop())
    if(encoder && encoder.state!=='closed') encoder.close()
    if(decoder && decoder.state!=='closed') decoder.close()
    encoder=decoder=reader=stream=game=null
    screen.hidden=leave.hidden=room.hidden=true
    ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height)
    choices.hidden=false
    status.textContent=message
    collapse(false)
  }
  function sendKeys(){
    if(role==='guest' && socket?.readyState===1)socket.send(JSON.stringify({type:'keys',mask}))
  }
  function key(e){
    if(role!=='guest'||e.altKey||e.ctrlKey||e.metaKey)return
    const i=controls.findIndex(k=>k[1]===e.code)
    if(i<0)return
    e.preventDefault();e.stopImmediatePropagation()
    if(e.repeat)return
    if(e.type==='keydown')mask|=1<<i
    else mask&=~(1<<i)
    sendKeys()
  }
  for(const event of ['keydown','keyup'])window.addEventListener(event,key,true)
  window.addEventListener('blur',()=>{mask=0;sendKeys()})
  window.addEventListener('pagehide',()=>stop('Session closed.'))
  leave.onclick=()=>stop('Ready to play again.')
  async function broadcast(ws){
    try{
      game=findCanvas()
      if(!game)throw Error()
      stream=game.captureStream(30)
      reader=new MediaStreamTrackProcessor({track:stream.getVideoTracks()[0]}).readable.getReader()
      let last=-Infinity,force=true,width=0,height=0
      encoder=new VideoEncoder({
        error:()=>{if(socket===ws)stop('Video encoding failed. Try restarting your browser.')},
        output(chunk){
          if(socket!==ws || ws.readyState!==1)return
          if(ws.bufferedAmount>300000 && chunk.type!=='key'){force=true;return}
          const packet=new Uint8Array(chunk.byteLength+1)
          packet[0]=Number(chunk.type==='key')
          chunk.copyTo(packet.subarray(1))
          ws.send(packet)
        }
      })
      while(socket===ws){
        const {value:frame,done}=await reader.read()
        if(done||socket!==ws){frame?.close();break}
        try{
          if(encoder.encodeQueueSize>2)continue
          if(width!==frame.displayWidth || height!==frame.displayHeight){
            width=frame.displayWidth;height=frame.displayHeight
            encoder.configure({codec:'vp8',width,height,bitrate:1350000,framerate:30,latencyMode:'realtime'})
            force=true
          }
          const keyFrame=force||performance.now()-last>1000
          if(keyFrame){last=performance.now();force=false}
          encoder.encode(frame,{keyFrame})
        }finally{frame.close()}
      }
      if(socket===ws)stop('The game screen closed.')
    }catch{if(socket===ws)stop('Could not share the game canvas. Reload the game in Chrome or Edge.')}
  }
  function receive(ws){
    screen.hidden=false
    $('#screen span').textContent='Waiting for video'
    window.focus()
    panel.tabIndex=-1
    panel.focus({preventScroll:true})
    let frames=0,last=performance.now()
    decoder=new VideoDecoder({
      error:()=>{if(socket===ws)stop('Could not decode video. Try another match.')},
      output(frame){
        try{
          if(socket!==ws)return
          ctx.drawImage(frame,0,0,716,537)
          frames++
          const now=performance.now()
          if(frames===1 && !$('#screen span').textContent.includes('fps'))$('#screen span').textContent='Watergirl   ·   A W D'
          if(now-last>2000){
            $('#screen span').textContent='Watergirl   ·   A W D   ·   '+Math.round(1000*frames/(now-last))+' fps'
            frames=0;last=now
          }
        }finally{frame.close()}
      }
    })
    decoder.configure({codec:'vp8',optimizeForLatency:true})
  }
  function startHost(privateRoom){
    if(socket||online)return
    game=findCanvas()
    if(!game){status.textContent='Wait for the game to load, then try again.';return}
    const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const code=privateRoom?Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join(''):'public'
    const p=online=new Peer('templelink-arizes-1-'+code)
    choices.hidden=true
    leave.hidden=false
    leave.textContent='Cancel'
    status.textContent='Connecting…'
    timeout=setTimeout(()=>stop('The connection timed out.'),16000)
    p.on('open',()=>{
      if(p!==online)return
      clearTimeout(timeout)
      if(privateRoom){
        room.hidden=false;room.textContent=code
        status.textContent='Give this code to your guest at arizes.github.io/temple-link/ under Online co-op.'
      }else status.textContent='Waiting for a browser guest. Keep this page open.'
    })
    p.on('error',err=>{
      if(p===online)stop(err.type==='unavailable-id'?'Another host is waiting. Join them at arizes.github.io/temple-link/ or create a private invite.':'Could not connect. Check your network and retry.')
    })
    p.on('disconnected',()=>{if(p===online && !role)stop('Disconnected. Try hosting again.')})
    p.on('connection',conn=>{
      if(role||p!==online){conn.close();return}
      role='host'
      const end=()=>{if(online===p)stop('Your partner left. You can host again.')}
      conn.on('close',end);conn.on('error',end)
      conn.on('data',value=>{
        if(online===p && value==='streaming'){if(!p.disconnected)p.disconnect();return}
        if(online!==p||!Number.isInteger(value)||value<0||value>7)return
        lastInput=performance.now()
        apply(value)
      })
      timeout=setTimeout(end,17000)
      conn.on('open',()=>{
        if(online!==p)return
        clearTimeout(timeout)
        room.hidden=true
        leave.textContent='Leave match'
        status.textContent='You’re Fireboy. Choose a level and use the arrow keys. Your guest plays Watergirl.'
        try{
          stream=game.captureStream(30)
          const call=p.call(conn.peer,stream)
          call.on('close',end);call.on('error',end)
          lastInput=performance.now()
          interval=setInterval(()=>{
            if(findCanvas()!==game||performance.now()-lastInput>15000)return end()
            if(performance.now()-lastInput>900)apply(0)
          },200)
        }catch{end()}
      })
    })
  }
  $('#webhost').onclick=()=>startHost(false)
  $('#invite').onclick=()=>startHost(true)
  function bridge(address){
    const port=chrome.runtime.connect({name:'pair'})
    const socket={
      readyState:0,bufferedAmount:0,
      send(data){port.postMessage(typeof data==='string'?{text:data}:{video:data.toBase64()})},
      close(){socket.readyState=3;port.disconnect()}
    }
    port.onDisconnect.addListener(()=>{socket.readyState=3;socket.onclose?.()})
    port.onMessage.addListener(msg=>{
      if(msg.open){socket.readyState=1;socket.onopen?.()}
      else if('buffered' in msg)socket.bufferedAmount=msg.buffered
      else socket.onmessage?.({data:msg.video?Uint8Array.fromBase64(msg.video).buffer:msg.text})
    })
    port.postMessage({address})
    return socket
  }
  async function connect(type){
    if(socket)return
    if(!findCanvas()){status.textContent='Wait for Forest Temple to load, then try again.';return}
    if(!window.VideoEncoder||!window.VideoDecoder||!window.MediaStreamTrackProcessor){
      status.textContent='Use a current desktop version of Chrome or Edge.';return
    }
    const address=$('#relay').value.trim()
    let ws
    try{
      const url=new URL(address)
      if(!['wss:','ws:'].includes(url.protocol))throw Error()
      ws=bridge(url.href)
    }catch{status.textContent='Enter a secure wss:// server address or use the local default.';return}
    chrome.storage.local.set({relay:address})
    socket=ws

    choices.hidden=true
    leave.hidden=false
    leave.textContent='Cancel'
    status.textContent='Connecting…'
    timeout=setTimeout(()=>stop('Server timed out. Check the server address.'),10000)
    ws.onopen=()=>{
      if(socket!==ws)return
      ws.send(JSON.stringify({type,code:$('#code').value.trim().toUpperCase()}))
    }
    ws.onclose=()=>{if(socket===ws)stop(role?'Connection lost. Find another partner.':'Server unavailable. Start TempleLink.exe or check the server address.')}
    let synced=false
    ws.onmessage=({data})=>{
      if(socket!==ws)return
      clearTimeout(timeout)
      try{
        if(typeof data!=='string'){
          if(role!=='guest')return
          const bytes=new Uint8Array(data)
          if(decoder.decodeQueueSize>5)synced=false
          if(bytes[0])synced=true
          if(synced)decoder.decode(new EncodedVideoChunk({type:bytes[0]?'key':'delta',timestamp:Math.round(performance.now()*1000),data:bytes.subarray(1)}))
          return
        }
        const msg=JSON.parse(data)
        switch(msg.type){
          case 'waiting':status.textContent='Looking for a partner. Keep this tab open.';break
          case 'created':
            status.textContent='Share this room code with your friend. Keep this tab open.'
            room.hidden=false;room.textContent=msg.code;break
          case 'missing':stop('Room unavailable. Check the code and server.');break
          case 'ended':stop('Your partner left. You can queue again.');break
          case 'matched':
            if(role)return
            room.hidden=true;leave.textContent='Leave match'
            role=msg.host?'host':'guest'
            if(msg.host){
              status.textContent='You’re Fireboy. Click Play, choose a level and use the arrow keys. Your partner controls Watergirl.'
              interval=setInterval(()=>{
                if(findCanvas()!==game)stop('The game screen closed.')
                else if(performance.now()-lastInput>850)apply(0)
              },200)
              broadcast(ws)
            }else{
              status.textContent='You’re Watergirl. Use A and D to move and W to jump. Your partner chooses the level.'
              receive(ws);collapse(true);interval=setInterval(sendKeys,200)
            }
            break
          case 'keys':
            if(role==='host'&&Number.isInteger(msg.mask)){lastInput=performance.now();apply(msg.mask&7)}
        }
      }catch{stop('The video connection failed. Try another match.')}
    }
  }
  $('#find').onclick=()=>connect('find')
  $('#create').onclick=()=>connect('create')
  $('form').onsubmit=e=>{e.preventDefault();connect('join')}
  document.documentElement.append(panel)
})()
