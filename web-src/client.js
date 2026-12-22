let state=fresh(),role='local',peer=null,link=null,pending=false,remoteKeys=0,lastPacket=0,session=0
let audio,toastUntil=0,elapsed=0,last=performance.now(),shown='',tick=0
const modal=$('dialog'),held=[0,0],touch=[0,0],taps=[0,0]
const names=['Fireboy','Watergirl'],title=n=>String(n+1).padStart(2,'0')+' · '+levels[n].name
const fullMask=i=>held[i]|touch[i]|taps[i]
const bind={ArrowLeft:[0,1],ArrowUp:[0,2],ArrowRight:[0,4],ArrowDown:[0,8],KeyA:[1,1],KeyW:[1,2],KeyD:[1,4],KeyS:[1,8]}
function tone(f,d=.12){
  if(!audio||!prefs.volume)return
  const o=audio.createOscillator(),g=audio.createGain()
  o.type='sine';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*1.4,audio.currentTime+d)
  g.gain.setValueAtTime(.001*prefs.volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d)
  o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+d)
}
function unlock(){
  if(!audio&&window.AudioContext)audio=new AudioContext()
  if(audio?.state==='suspended')audio.resume().catch(()=>{})
}
function notify(text,seconds=2){
  $('#toast').textContent=text;$('#toast').hidden=false;toastUntil=performance.now()+seconds*1000
}
function show(id){
  for(const el of modal.querySelectorAll('section'))el.hidden=el.id!==id
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  if(!modal.open)modal.showModal()
  clearKeys()
}
function hide(){modal.close();canvas.focus({preventScroll:true})}
function clearKeys(){held.fill(0);touch.fill(0);taps.fill(0);sendKeys()}
function advance(n){
  if(role==='guest')return
  state=fresh(n);clearKeys();hide();shown='';tone(470)
}
function restart(){
  if(role==='guest')return notify('Fireboy controls level changes.')
  advance(state.level)
}
$('#restart').onclick=restart
$('#help').onclick=()=>{$('#resume').textContent='Back to game';show('instructions')}
$('#resume').onclick=hide
const prefs={volume:65,hints:true,buttons:matchMedia('(pointer: coarse)').matches,still:matchMedia('(prefers-reduced-motion: reduce)').matches}
for(const name of Object.keys(prefs)){
  const el=$('#'+name)
  try{
    const value=localStorage.getItem('temple-'+name)
    if(value!==null)prefs[name]=name==='volume'?Math.min(100,Math.max(0,Number(value)||0)):value==='true'
  }catch{}
  const sync=()=>{
    $('#hint').hidden=!prefs.hints
    document.body.classList.toggle('touch',prefs.buttons)
  }
  if(name==='volume')el.value=prefs[name]
  else el.checked=prefs[name]
  el.oninput=()=>{
    prefs[name]=name==='volume'?+el.value:el.checked
    try{localStorage.setItem('temple-'+name,prefs[name])}catch{}
    sync()
  }
  if(name==='volume')el.onchange=()=>tone(460)
  sync()
}
function pauseGame(){
  $('#paused h2').textContent=role==='guest'?'Game menu':'Paused'
  $('#restart').disabled=$('#pick').disabled=role==='guest'
  $('#match').textContent=role==='local'?'Multiplayer':'Return to local play'
  show('paused')
}
$('#pause').onclick=pauseGame
$('#settings').onclick=$('#customize').onclick=()=>show('prefs')
$('#save').onclick=$('#continue').onclick=hide
$('#match').onclick=()=>role==='local'?show('lobby'):local()
$('#pick').onclick=()=>show('choose')
$('#full').onclick=()=>{
  if(document.fullscreenElement)document.exitFullscreen()
  else if($('#stage').requestFullscreen)$('#stage').requestFullscreen().catch(()=>notify('Fullscreen unavailable'))
  else notify('Rotate your device for a larger view.')
}
$('#levels').onclick=()=>role==='guest'?notify('Fireboy chooses the level.'):show('choose')
$('#next').onclick=()=>advance((state.level+1)%levels.length)
levels.forEach((l,n)=>{
  const b=document.createElement('button')
  b.textContent=title(n);b.onclick=()=>advance(n);$('#list').append(b)
})
function keyboard(e){
  if(e.type==='keydown')unlock()
  if(e.metaKey||e.altKey||e.ctrlKey)return
  if(modal.open)return
  if(e.code==='Escape'&&e.type==='keydown'){e.preventDefault();pauseGame();return}
  if(e.type==='keydown'&&e.code==='KeyR'&&!e.repeat)restart()
  if(!bind[e.code])return
  e.preventDefault()
  const [id,k]=bind[e.code],i=role==='local'?id:role==='host'?0:1
  if(e.type==='keydown'){
    if(!e.repeat&&k===2)taps[i]|=k
    held[i]|=k
  }else held[i]&=~k
  sendKeys()
}
window.addEventListener('keydown',keyboard)
window.addEventListener('keyup',keyboard)
window.addEventListener('blur',clearKeys)
window.addEventListener('pointerdown',unlock)
for(const i of [0,1]){
  for(const [v,k] of [['←',1],['↑',2],['→',4],['↓',8]]){
    const b=document.createElement('button')
    b.textContent=v;b.setAttribute('aria-label',names[i]+' '+v)
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);touch[i]|=k
      if(k===2)taps[i]|=2
      sendKeys()
    }
    b.onlostpointercapture=()=>{touch[i]&=~k;sendKeys()}
    $('#pad'+i).append(b)
  }
}
function refresh(){
  const s=state, l=levels[s.level]
  const key=[s.level,s.gems,s.locks,s.won,role,pending,s.deaths,s.lever,s.pressed].join()
  if(shown===key)return
  shown=key
  for(const i of [0,1]){
    let found=0,total=0
    l.gems.forEach((a,j)=>{if(a[2]===i){total++;if(s.gems&1<<j)found++}})
    $(i?'#blue':'#red').textContent=found+'/'+total
  }
  $('#levels span').textContent=title(s.level)
  $('#win').hidden=!s.won
  $('#next').disabled=role==='guest'
  $('#next').textContent=role==='guest'?'Waiting for Fireboy':s.level===levels.length-1?'Play again':'Next temple'
  $('#time').textContent=Math.floor(s.ticks/60)+' seconds · '+s.deaths+' resets'
  $('#mode').textContent=pending?'Looking for a partner…':role==='local'?'Local · 2 players':'Online · You play '+names[role==='host'?0:1]
  $('#online span').textContent=pending?'Waiting…':role==='local'?'Online co-op':'End co-op'
  $('#pad0').hidden=role==='guest';$('#pad1').hidden=role==='host'
  $('#back').hidden=role==='local'&&!pending
  $('#hint').textContent=s.gems===(1<<l.gems.length)-1&&s.locks===(1<<(l.gates||[]).length)-1?'Doors open! Stand together at your matching exits.':s.level===0&&(s.lever||s.gems>3)?'Use the purple switches to move the lift. Push the crate left and jump from it.':l.hint
}
function valid(s){
  if(!s||!Number.isInteger(s.level)||!levels[s.level]||!Array.isArray(s.players)||s.players.length!==2)return false
  if(!['ticks','locks','gems','deaths','pressed','reset'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)||typeof s.won!=='boolean')return false
  if(!s.level&&![s.crate,s.purple,s.yellow].every(x=>Number.isFinite(x)&&x>=0&&x<1800))return false
  return s.players.every(p=>p&&['x','y','vx','vy','facing'].every(k=>Number.isFinite(p[k])&&Math.abs(p[k])<5000)&&Math.abs(p.facing)===1)
}
function sendKeys(){if(role==='guest'&&link?.open)link.send(fullMask(1))}
function stop(msg){
  session++
  const old=peer;link=peer=null;pending=false;role='local';remoteKeys=0;clearKeys();old?.destroy()
  $('#actions').hidden=false;$('#waiting').hidden=true
  $('#status').textContent=msg||'Join a partner or share a private link. You can play locally while you wait.'
  if(msg)notify(msg,3)
  shown=''
}
function local(){stop();hide()}
$('#local').onclick=$('#back').onclick=local
$('#online').onclick=()=>{
  if(role!=='local'){local();return}
  show('lobby')
}
$('#stay').onclick=hide
$('#copy').onclick=async()=>{
  const url=location.origin+location.pathname+'#room='+$('output').textContent
  try{await navigator.clipboard.writeText(url);$('#copy').textContent='Link copied'}
  catch{$('#status').textContent='Share the room code with your partner.'}
}
function connect(kind,code=''){
  stop()
  if(!window.Peer||!window.RTCPeerConnection)return stop('Online play is unavailable. Local play is ready.')
  pending=true
  const id=session,room='tl-garden-2-'+(code||'queue')
  $('#actions').hidden=true;$('#waiting').hidden=false
  $('#copy').hidden=true;$('output').hidden=true
  const say=m=>$('#status').textContent=m
  say('Connecting…')
  function run(host){
    if(id!==session)return
    const p=peer=host?new Peer(room):new Peer()
    const active=()=>id===session&&p===peer
    const fail=m=>{if(active())stop(m)}
    function retry(){
      if(!active())return
      const old=peer;peer=null;old.destroy();link=null
      say('Looking for a partner…')
      setTimeout(()=>run(true),400+Math.random()*900)
    }
    function wire(conn){
      if(!active()||link){conn.close();return}
      link=conn
      const stale=()=>!active()||link!==conn
      const closed=()=>{
        if(stale())return
        if(pending&&kind==='queue')retry()
        else fail('Partner disconnected. Local play is ready.')
      }
      conn.on('error',closed);conn.on('close',closed)
      setTimeout(()=>{if(!stale()&&pending)closed()},14000)
      conn.on('open',()=>{
        if(stale())return
        if(host){
          if(state.won)state=fresh(state.level)
          conn.send(state)
        }else conn.send(0)
      })
      conn.on('data',data=>{
        if(stale())return
        if(host?(!Number.isInteger(data)||data<0||data>15):!valid(data))return
        lastPacket=performance.now()
        if(host)remoteKeys=data
        else state=data
        if(pending){
          pending=false;role=host?'host':'guest'
          if(!host)conn.send(0)
          clearKeys();hide()
          notify(host?'Partner joined. You play Fireboy.':'Connected. You play Watergirl.')
          if(host && kind==='queue')p.disconnect()
        }
      })
    }
    p.on('open',()=>{
      if(!active())return
      if(host){
        if(kind==='create'){
          $('output').hidden=false;$('output').textContent=code
          $('#copy').hidden=false;$('#copy').textContent='Copy invite link'
          say('Share this code or link. You’ll play Fireboy.')
        }else say('Waiting for another player. Keep this tab open.')
      }else{say('Joining your partner…');wire(p.connect(room,{reliable:true,serialization:'json'}))}
    })
    p.on('connection',conn=>host?wire(conn):conn.close())
    p.on('disconnected',()=>{if(active()&&pending)fail('Connection lost. Try again or play locally.')})
    p.on('error',e=>{
      if(!active())return
      if(kind==='queue'&&pending&&host&&e.type==='unavailable-id'){
        peer=null;p.destroy();run(false)
      }else if(kind==='queue'&&pending&&e.type==='peer-unavailable')retry()
      else fail(e.type==='peer-unavailable'?'Room unavailable. Check the code.':'Could not connect. Local play is ready.')
    })
    setTimeout(()=>{if(active()&&pending&&!p.open)fail('Connection timed out. Local play is ready.')},16000)
  }
  run(kind!=='join')
}
$('#find').onclick=()=>connect('queue')
$('#invite').onclick=()=>connect('create',Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join(''))
$('#enter').onsubmit=e=>{
  e.preventDefault()
  const code=$('#code').value.trim().toUpperCase()
  if(!/^[A-Z0-9]{8}$/.test(code))return stop('Enter an eight-character room code.')
  connect('join',code)
}
function frame(now){
  elapsed+=Math.min(.1,(now-last)/1000);last=now;t=now/1000
  if(now>toastUntil)$('#toast').hidden=true
  if(role!=='local'&&now-lastPacket>15000)stop('Connection lost. Local play is ready.')
  while(elapsed>=step){
    elapsed-=step;tick++
    const paused=modal.open&&$('#lobby').hidden&&role!=='guest'
    if(role!=='guest')state.paused=paused
    if(paused){
      if(role==='host'&&link?.open&&tick%10===0)link.send(state)
      continue
    }
    if(role!=='guest'){
      const {gems,deaths,locks,won}=state
      const jumping=state.players.some(p=>p.ground&&p.grace>0)
      simulate(state,[fullMask(0),role==='host'?(now-lastPacket<800?remoteKeys:0):fullMask(1)])
      if(state.gems!==gems)tone(810)
      else if(state.deaths!==deaths){tone(95,.38);notify('Try again · Crystals saved',1.4)}
      else if(locks!==state.locks)tone(360,.28)
      else if(jumping&&state.players.some(p=>p.vy< -780))tone(240,.1)
      if(state.won&&!won){tone(550);setTimeout(()=>tone(720),120);setTimeout(()=>tone(940),240)}
      if(role==='host'&&link?.open&&tick%2===0)link.send(state)
    }else if(tick%6===0)sendKeys()
    taps.fill(0)
  }
  $('#remotePause').hidden=!(role==='guest'&&state.paused===true)
  if(prefs.still)t=0
  refresh();drawLevel(state);requestAnimationFrame(frame)
}
stop()
if(/^#room=[a-z0-9]{8}$/i.test(location.hash)){
  $('#code').value=location.hash.slice(6).toUpperCase()
  $('#status').textContent='Your private room code is ready. Select Join to connect.'
  show('lobby');history.replaceState(null,'',location.pathname)
}
requestAnimationFrame(frame)
