let home=true,previous=null,remoteTap=0,clock=0
const physical=new Set()
let prior=null,blendAt=0,blendDuration=1000/60
function acceptSnapshot(next){
  const now=performance.now()
  prior=role==='guest'&&state.level===next.level&&next.ticks>=state.ticks&&next.deaths===state.deaths&&
    !next.reset&&!state.reset&&!state.paused&&!state.won?visualState(now):null
  blendDuration=limit(next.ticks-state.ticks,1,2)*1000/60
  blendAt=now
  if(next.level===state.level&&next.ticks>state.ticks){
    if(state.deaths!==next.deaths){tone(95,.38);notify('Try again · Crystals saved',1.4)}
    else if(state.gems!==next.gems)tone(810)
    else if(state.locks!==next.locks||state.lever!==next.lever)tone(360,.28)
    else if(next.players.some((p,i)=>state.players[i].ground&&p.vy< -380))tone(240,.1)
  }
  state=next
}
function visualState(now){
  if(role!=='guest'||!prior||state.paused||state.won||state.reset||prior.reset)return state
  const alpha=limit((now-blendAt)/blendDuration,0,1)
  if(alpha===1)return state
  const mix=(a,b)=>a+(b-a)*alpha
  const copy={...state}
  for(const k of ['crate','purple','yellow'])if(!state.level)copy[k]=mix(prior[k],state[k])
  copy.players=state.players.map((p,i)=>{
    const q=prior.players[i]
    const pose={...p,x:mix(q.x,p.x),y:mix(q.y,p.y)}
    for(const field of ['turn','lean','walk','air','rise'])pose[field]=mix(q[field]||0,p[field]||0)
    const delta=(p.stride||0)-(q.stride||0)
    pose.stride=(q.stride||0)+(delta< -Math.PI?delta+2*Math.PI:delta)*alpha
    return pose
  })
  return copy
}
let state=fresh(),role='local',peer=null,link=null,pending=false,remoteKeys=0,lastPacket=0,session=0
let audio,toastUntil=0,elapsed=0,last=performance.now(),shown='',tick=0
const modal=$('dialog'),held=[0,0],touch=[0,0],taps=[0,0]
const names=['Fireboy','Watergirl'],title=n=>String(n+1).padStart(2,'0')+' · '+levels[n].name
const fullMask=i=>held[i]|touch[i]|taps[i]
const bind={ArrowLeft:[0,1],ArrowUp:[0,2],ArrowRight:[0,4],ArrowDown:[0,8],KeyA:[1,1],KeyW:[1,2],KeyD:[1,4],KeyS:[1,8]}
const powers={KeyJ:16,KeyK:32,KeyL:64,Space:128}
const campaign=()=>state.solo?soloLevels:levels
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
  if(id==='choose'&&state.solo)id='trials'
  previous=modal.open&&!$('#paused').hidden?'paused':null
  if(id==='choose')updateList()
  if(id==='trials')updateTrials()
  $('#duoHelp').hidden=!!state.solo
  $('#singleHelp').hidden=!home&&!state.solo
  $('#save').textContent=home||previous?'Back':'Resume'
  $('#resume').textContent=home||previous?'Back':'Resume'
  $('#paused h2').textContent=role==='guest'?'Game menu':'Paused'
  $('#pauseInfo').textContent=campaign()[state.level].name+'   /   '+timerText(state.ticks)

  for(const el of modal.querySelectorAll('section'))el.hidden=el.id!==id
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  if(!modal.open)modal.showModal()
  if(id==='paused')$('#continue').focus({preventScroll:true})
  clearKeys()
  syncPause()
}
function hide(){
  previous=null;modal.close()
  syncPause()
  if(!home)canvas.focus({preventScroll:true})
}
function back(){
  if(previous)show(previous)
  else hide()
}
modal.addEventListener('cancel',e=>{e.preventDefault();back()})
$('#close').onclick=e=>{e.preventDefault();back()}
function enterGame(){
  previous=null
  home=false;document.body.classList.remove('home')
  elapsed=0;last=performance.now()
  hide()
}
function toHome(){
  if(!pending)stop()
  home=true;hide();clearKeys()
  document.body.classList.remove('solo')
  $('#spells').hidden=true
  $('#win').hidden=true;$('#remotePause').hidden=true;$('#toast').hidden=true
  state=fresh();shown=''
  canvas.width=1370;canvas.height=1050
  $('#stage').classList.add('forest')
  document.body.classList.add('home')
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  $('#play').focus({preventScroll:true})
  if(pending)notify('Still waiting for a partner. Open Online co-op to cancel.',4)
}
$('#homeBtn').onclick=$('#finish').onclick=toHome
$('#play').onclick=()=>advance(0)
$('#single').onclick=()=>show('trials')
$('#trialBack').onclick=back
$('#network').onclick=()=>show('lobby')
$('#how').onclick=()=>show('instructions')
$('#credits').onclick=()=>show('about')
$('#returnHome').onclick=$('#mapBack').onclick=back
$('#options').append($('#settings svg').cloneNode(true))
$('#options').onclick=()=>show('prefs')
$('#map').onclick=()=>show('choose')

function clearKeys(){physical.clear();held.fill(0);touch.fill(0);taps.fill(0);sendKeys()}
function advance(n,solo=state.solo){
  if(role==='guest')return
  if(solo&&pending)stop('Starting Solo closed the waiting room.')
  state=solo?soloStart(n,chosenHero):fresh(n)
  document.body.classList.toggle('solo',!!solo)
  if(modal.open||home)clearKeys()
  else taps.fill(0)
  enterGame();remoteTap=remoteKeys=0;shown='';tone(470)
}
function restart(){
  if(role==='guest')return notify('Fireboy controls level changes.')
  if(state.solo)chosenHero=state.hero
  advance(state.level)
}
$('#again').onclick=$('#quickRestart').onclick=$('#restart').onclick=restart
$('#help').onclick=()=>{$('#resume').textContent='Back to game';show('instructions')}
$('#resume').onclick=back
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
  $('#match').hidden=!!state.solo
  show('paused')
}
$('#pause').onclick=pauseGame
$('#settings').onclick=$('#customize').onclick=()=>show('prefs')
$('#save').onclick=back;$('#continue').onclick=hide
$('#match').onclick=()=>role==='local'?show('lobby'):local()
$('#pick').onclick=()=>show('choose')
$('#full').onclick=()=>{
  if(document.fullscreenElement)document.exitFullscreen()
  else if($('#stage').requestFullscreen)$('#stage').requestFullscreen().catch(()=>notify('Fullscreen unavailable'))
  else notify('Rotate your device for a larger view.')
}
$('#levels').onclick=()=>role==='guest'?notify('Fireboy chooses the level.'):show('choose')
$('#next').onclick=()=>advance((state.level+1)%campaign().length)
const times=levels.map((_,n)=>{
  try{return Number(localStorage.getItem('best-ticks-'+n))||0}catch{return 0}
})
let chosenHero=0
const trialTimes=soloLevels.map((_,n)=>{
  try{return Number(localStorage.getItem('solo-best-'+n))||0}catch{return 0}
})
function updateTrials(){
  if(state.solo)chosenHero=state.hero
  showHero()
  Array.from($('#soloRooms').children).forEach((el,n)=>{
    el.querySelector('small').textContent=trialTimes[n]?'Best '+timerText(trialTimes[n]):'▶'
  })
}
function showHero(){
  for(const b of $('#heroes').children){
    const i=Number(b.dataset.hero)
    b.setAttribute('aria-pressed',String(i===chosenHero))
    if(sheet.naturalWidth){
      const g=b.querySelector('canvas').getContext('2d')
      g.clearRect(0,0,160,148)
      g.drawImage($('#face'+i),22,3,116,142)
    }
  }
}
sheet.addEventListener('load',showHero)
for(const b of $('#heroes').children)b.onclick=()=>{chosenHero=Number(b.dataset.hero);showHero();tone(chosenHero?600:410)}
soloLevels.forEach((room,n)=>{
  const b=document.createElement('button')
  b.textContent=(n+1)+' · '+room.name
  b.append(document.createElement('small'))
  b.onclick=()=>advance(n,true)
  $('#soloRooms').append(b)
})
function remember(){
  const n=state.level
  const records=state.solo?trialTimes:times
  if(!records[n]||state.ticks<records[n]){
    records[n]=state.ticks
    try{localStorage.setItem((state.solo?'solo-best-':'best-ticks-')+n,state.ticks)}catch{}
  }
}
levels.forEach((l,n)=>{
  const b=document.createElement('button')
  b.innerHTML='<canvas width="104" height="94"></canvas><span></span><small></small>'
  b.querySelector('span').textContent=l.name
  const [x,y]=waypoints[n]
  b.style.left=x/9+'%';b.style.top=y/6.7+'%'
  b.onclick=()=>advance(n);$('#list').append(b)
})
function updateList(){
  $('#mapBack').textContent=home?'Main menu':previous?'Back':'Resume'
  drawPaths()
  const next=times.findIndex(time=>!time)
  Array.from($('#list').children).forEach((b,n)=>{
    const current=home?n===next:n===state.level
    b.classList.toggle('current',current)
    b.querySelector('small').textContent=times[n]?'Best '+timerText(times[n]):n===next?'New':''
    drawGem(b.querySelector('canvas').getContext('2d'),n,current)
  })
}
function keyboard(e){
  if(e.type==='keydown')unlock()
  if(e.type==='keydown'&&(e.metaKey||e.altKey||e.ctrlKey))return
  if(modal.open||home)return
  if(e.repeat){if(bind[e.code]||state.solo&&powers[e.code])e.preventDefault();return}
  if(e.type==='keydown'&&e.code==='Escape'){e.preventDefault();pauseGame();return}
  if(e.type==='keydown'&&e.code==='KeyR'){restart();return}
  if(!bind[e.code]&&!(state.solo&&powers[e.code]))return
  e.preventDefault()
  if(e.type==='keydown')physical.add(e.code)
  else physical.delete(e.code)
  held.fill(0)
  for(const code of physical){
    const [id,k]=bind[code]||[0,powers[code]],i=state.solo?0:role==='local'?id:role==='host'?0:1
    if(e.type==='keydown'&&(k===2||k>=16)&&code===e.code)taps[i]|=k
    held[i]|=k
  }
  sendKeys()
}
for(const button of $('#spells').children){
  const k=Number(button.dataset.power)
  button.onpointerdown=e=>{
    if(modal.open||!state.solo)return
    e.preventDefault();button.setPointerCapture(e.pointerId)
    touch[0]|=k;taps[0]|=k
  }
  button.onlostpointercapture=()=>{touch[0]&=~k}
}
window.addEventListener('keydown',keyboard)
window.addEventListener('keyup',keyboard)
window.addEventListener('blur',clearKeys)
let heartbeat
function updateHeartbeat(){
  clearInterval(heartbeat)
  last=performance.now()
  if(document.hidden&&!home&&!state.won&&role!=='guest'&&!pending&&!modal.open)pauseGame()
  if(document.hidden&&role!=='local'){
    heartbeat=setInterval(()=>role==='host'?sendState():sendKeys(),1000)
  }
}
document.addEventListener('visibilitychange',()=>{clearKeys();updateHeartbeat()})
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
  const s=state,l=campaign()[s.level]
  const key=[s.level,s.gems,s.locks,s.won,role,pending,s.deaths,s.lever,s.pressed,s.solo,s.hero].join()
  if(shown===key)return
  shown=key
  $('#online').hidden=!!s.solo
  for(const [j,el] of Array.from($('#score').children).entries())el.hidden=!!s.solo&&Math.floor(j/2)!==s.hero
  $('#spells').hidden=!s.solo||s.won
  if(!s.solo)for(const i of [0,1]){
    let found=0,total=0
    l.gems.forEach((a,j)=>{if(a[2]===i){total++;if(s.gems&1<<j)found++}})
    $(i?'#blue':'#red').textContent=found+'/'+total
  }
  $('#levels span').textContent=s.solo?(s.level+1)+' · '+l.name:title(s.level)
  if(s.won)remember()
  $('#win').hidden=!s.won
  $('#again').hidden=role==='guest'
  $('#quickRestart').hidden=role==='guest'
  $('#next').disabled=role==='guest'
  $('#next').textContent=role==='guest'?'Waiting for Fireboy':s.level===campaign().length-1?'Play again':s.solo?'Next trial':'Next temple'
  $('#time').textContent=Math.floor(s.ticks/60)+' seconds · '+s.deaths+' resets'
  $('#mode').textContent=pending?'Looking for a partner…':role==='local'?'Local · 2 players':'Online · You play '+names[role==='host'?0:1]
  $('#online span').textContent=pending?'Waiting…':role==='local'?'Online co-op':'End co-op'
  $('#pad0').hidden=role==='guest';$('#pad1').hidden=role==='host'
  $('#back').hidden=role==='local'&&!pending
  if(s.solo){
    $('#pad1').hidden=true
    $('#mode').textContent='Solo · '+names[s.hero]
    $(s.hero?'#blue':'#red').textContent=l.gems.filter((_,i)=>s.gems&1<<i).length+'/'+l.gems.length
    $('#hint').textContent=l.hint
    return
  }
  $('#hint').textContent=s.gems===(1<<l.gems.length)-1&&s.locks===(1<<(l.gates||[]).length)-1?'Doors open! Stand together at your matching exits.':s.level===0&&(s.lever||s.gems>3)?'Use the purple switches to move the lift. Push the crate left and jump from it.':l.hint
}
function valid(s){
  if(!s||s.solo||!Number.isInteger(s.level)||!levels[s.level]||!Array.isArray(s.players)||s.players.length!==2)return false
  if(!['ticks','locks','gems','deaths','pressed','reset'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)||typeof s.won!=='boolean')return false
  if(!s.level&&![s.crate,s.purple,s.yellow].every(x=>Number.isFinite(x)&&x>=0&&x<1800))return false
  return s.players.every(p=>p&&['x','y','vx','vy','facing'].every(k=>Number.isFinite(p[k])&&Math.abs(p[k])<5000)&&Math.abs(p.facing)===1&&
    ['walk','stride','air','land','rise','lean','turn'].every(k=>p[k]===undefined||Number.isFinite(p[k])&&Math.abs(p[k])<=10))
}
function sendKeys(){if(role==='guest'&&link?.open)link.send(held[1]|touch[1])}
function sendState(){
  if(role==='host'&&link?.open&&link.dataChannel?.bufferedAmount<65536)link.send(state)
}
function syncPause(){
  if(role!=='host')return
  state.paused=modal.open
  remoteTap=0
  sendState()
}
function stop(msg){
  session++
  clearInterval(heartbeat)
  const old=peer;link=peer=null;pending=false;role='local';remoteKeys=remoteTap=0;prior=null;clearKeys();old?.destroy()
  $('#actions').hidden=false;$('#waiting').hidden=true
  $('#status').textContent=msg||'Join a partner or share a private link. You can play locally while you wait.'
  if(msg)notify(msg,3)
  shown=''
}
function local(){stop();enterGame()}
$('#local').onclick=$('#back').onclick=local
$('#online').onclick=()=>{
  if(role!=='local'){local();return}
  show('lobby')
}
$('#stay').onclick=enterGame
$('#copy').onclick=async()=>{
  const url=location.origin+location.pathname+'#room='+$('output').textContent
  try{await navigator.clipboard.writeText(url);$('#copy').textContent='Link copied'}
  catch{$('#status').textContent='Share the room code with your partner.'}
}
function connect(kind,code=''){
  stop()
  if(!window.Peer||!window.RTCPeerConnection)return stop('Online play is unavailable. Local play is ready.')
  pending=true
  const id=session,room='tl-garden-3-'+(code||'queue')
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
        else if(pending&&kind==='create'){
          link=null;conn.close()
          say('Join interrupted. Your partner can retry with the same code.')
        }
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
        if(host){if((data&2)&&!(remoteKeys&2))remoteTap=2;remoteKeys=data}
        else acceptSnapshot(data)
        if(pending){
          pending=false;role=host?'host':'guest'
          if(!host)conn.send(0)
          clearKeys();enterGame();updateHeartbeat()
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
      if(!pending&&link?.open)return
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
let frozenFrame=''
function frame(now){
  const dt=limit((now-last)/1000,0,.1);elapsed+=dt;last=now
  const paused=modal.open&&role!=='guest'
  const frozen=paused||role==='guest'&&state.paused||state.won
  if(!frozen)clock+=dt
  t=prefs.still?0:clock
  if(toastUntil&&now>toastUntil){$('#toast').hidden=true;toastUntil=0}
  if(home){
    const key=prefs.still||modal.open?'home-'+[sheet.naturalWidth,titleArt.naturalWidth,stone.naturalWidth,prefs.still].join():''
    if(!key||key!==frozenFrame)renderHome()
    frozenFrame=key;elapsed=0;requestAnimationFrame(frame);return
  }
  if(role!=='local'&&now-lastPacket>15000)stop('Connection lost. Local play is ready.')
  // Round accumulated time to the nearest tick and carry the error across frames.
  const steps=Math.round(elapsed/step)
  elapsed-=steps*step
  let publish=false
  for(let n=0;n<steps;n++){
    tick++
    if(role!=='guest')state.paused=paused
    if(paused){
      remoteTap=0
      if(tick%10===0)publish=true
      continue
    }
    if(role!=='guest'){
      const {gems,deaths,locks,won,lever}=state
      const grounded=state.players.map(p=>p.ground)
      if(state.solo)stepTrial(state,fullMask(0))
      else simulate(state,[fullMask(0),role==='host'?(now-lastPacket<800?remoteKeys|remoteTap:0):fullMask(1)])
      remoteTap=0
      if(state.gems!==gems)tone(810)
      else if(state.deaths!==deaths){tone(95,.38);notify(state.solo?'Try again':'Try again · Crystals saved',1.4)}
      else if(locks!==state.locks||lever!==state.lever)tone(360,.28)
      else if(state.players.some((p,i)=>grounded[i]&&!p.ground&&p.vy<0))tone(240,.1)
      if(state.won&&!won){tone(550);setTimeout(()=>tone(720),120);setTimeout(()=>tone(940),240)}
      publish=true
    }else if(tick%6===0)sendKeys()
    taps.fill(0)
  }
  if(publish)sendState()
  const remotePause=$('#remotePause'),hidePause=!(role==='guest'&&state.paused===true)
  if(remotePause.hidden!==hidePause)remotePause.hidden=hidePause
  refresh()
  const key=frozen?[state.solo,state.hero,state.level,state.ticks,state.deaths,state.reset,state.won,prefs.hints,prefs.still,stone.naturalWidth,sheet.naturalWidth,ruins.naturalWidth].join():''
  if(!key||key!==frozenFrame)drawLevel(visualState(now))
  frozenFrame=key
  requestAnimationFrame(frame)
}
stop()
function readInvite(){
  if(!/^#room=[a-z0-9]{8}$/i.test(location.hash))return
  const code=location.hash.slice(6).toUpperCase()
  history.replaceState(null,'',location.pathname+location.search)
  if((state.solo||pending||role!=='local')&&!confirm('Leave this session to open the new invite?'))return
  if(state.solo)toHome()
  if(pending||role!=='local')stop()
  $('#code').value=code
  $('#status').textContent='Your private room code is ready. Select Join to connect.'
  show('lobby')
}
window.addEventListener('hashchange',readInvite)
readInvite()
requestAnimationFrame(frame)
