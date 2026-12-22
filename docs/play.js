const $=s=>document.querySelector(s)
const modal=$('dialog'),message=$('#message'),game=$('#game'),video=$('video')
const initial=message.textContent
let peer,link,timer,beat,mask=0,playing=false,deadline,attempt=0
function reset(reason){
  clearTimeout(timer);clearTimeout(deadline);clearInterval(beat)
  const old=peer
  peer=link=null;mask=0;playing=false
  old?.destroy()
  video.srcObject=null;video.hidden=true
  game.hidden=false
  $('#full').hidden=true;$('#help').hidden=false
  $('#options').hidden=false;$('#cancel').hidden=true
  $('#online').lastChild.textContent='Online co-op'
  $('.fire').hidden=false
  message.textContent=reason||initial
}
function end(reason){
  reset(reason)
  if(!modal.open)modal.showModal()
}
$('#online').onclick=()=>playing?end('You left the match.'):modal.showModal()
$('#help').onclick=()=>$('#instructions').showModal()
$('#full').onclick=()=>{
  if(document.fullscreenElement)document.exitFullscreen()
  else if($('#stage').requestFullscreen)$('#stage').requestFullscreen().catch(()=>{})
  else if(playing)video.webkitEnterFullscreen?.()
}
modal.onclose=()=>{if(!playing)reset()}
$('#cancel').onclick=()=>reset()
function keys(){if(link?.open)link.send(mask)}
function key(e){
  if(!playing)return
  const i=['KeyA','KeyW','KeyD'].indexOf(e.code)
  if(i<0)return
  e.preventDefault()
  if(e.repeat)return
  mask=e.type==='keydown'?mask|1<<i:mask&~(1<<i)
  keys()
}
window.addEventListener('keydown',key)
window.addEventListener('keyup',key)
window.addEventListener('blur',()=>{mask=0;keys()})
window.addEventListener('pagehide',()=>{if(peer)reset()})
function join(code){
  const id='templelink-arizes-1-'+code
  $('#options').hidden=true;$('#cancel').hidden=false
  message.textContent='Connecting…'
  const p=peer=new Peer()
  const active=()=>peer===p
  const fail=()=>{if(active())end('Could not connect. Check your network or try another host.')}
  const left=()=>{if(active())end('The host left. You can find another partner.')}
  deadline=setTimeout(fail,16000)
  function dial(){
    if(!active())return
    message.textContent=code==='public'?'Looking for a host…':'Joining room…'
    const n=++attempt
    const conn=link=p.connect(id,{reliable:true,serialization:'json'})
    conn.on('close',()=>{if(n===attempt && link===conn)left()})
    conn.on('open',()=>{
      if(!active() || link!==conn)return
      message.textContent='Waiting for game video…'
      clearTimeout(deadline);deadline=setTimeout(fail,18000)
      beat=setInterval(keys,180)
      keys()
    })
  }
  p.on('open',dial)
  p.on('error',err=>{
    if(!active())return
    if(err.type==='peer-unavailable' && !playing){
      link=null
      clearTimeout(deadline)
      if(code!=='public')return end('Room unavailable. Ask the host for a new code.')
      timer=setTimeout(dial,4500)
      deadline=setTimeout(fail,20000)
    }else fail()
  })
  p.on('call',call=>{
    if(!active()||call.peer!==id||playing)return call.close()
    call.on('close',left)
    call.on('error',fail)
    call.on('stream',stream=>{
      if(!active()||playing)return
      clearTimeout(deadline)
      playing=true
      video.onplaying=()=>{if(active()&&link?.open)link.send('streaming')}
      game.hidden=true;$('#full').hidden=false;$('#help').hidden=true
      video.hidden=false;video.srcObject=stream
      $('#online').lastChild.textContent='Leave game'
      $('.fire').hidden=true
      modal.close()
      window.focus()
    })
    call.answer()
  })
}
$('#search').onclick=()=>join('public')
$('#enter').onsubmit=e=>{
  e.preventDefault()
  const code=$('#code').value.trim().toUpperCase()
  if(!/^[A-Z0-9]{8}$/.test(code)){message.textContent='Enter the eight characters from your host.';return}
  join(code)
}
