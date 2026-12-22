const magic=['#ff672b','#24beff','#aefaff','#ffd43c']
function stepTrial(s,mask){
  if(s.won)return
  soloTick(s,mask)
  const p=s.players[0]
  for(const [i,b] of Array.from($('#spells').children).entries()){
    const active=p.cast>0&&p.power===i
    if(b.classList.contains('active')!==active)b.classList.toggle('active',active)
  }
  for(const event of s.events){
    const freq={fire:174,water:416,ice:674,blast:62,melt:355,douse:226,gate:540,target:716}[event]
    if(freq)tone(freq,event==='blast'?.35:.085)
  }
  if(s.events.includes('gem')&&s.open)notify('All crystals collected. The exit is open.',2)
}
function trialFire(x,y,size){
  c.save();c.translate(x,y);c.scale(size,size)
  halo(0,-19,66,'#ff6b0095')
  const dx=Math.sin(t*9+x)*4
  c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(-16,-1,-17,-19,-10,-30)
  c.quadraticCurveTo(-8,-22,-5,-24)
  c.quadraticCurveTo(1,-30,dx,-45)
  c.quadraticCurveTo(9,-37,9,-21)
  c.bezierCurveTo(18,-16,14,0,0,0);outline('#ff4510')
  poly('#ffdb30',-8,-7,-5,-18,0,-11,4+dx,-27,9,-8,4,-2,-4,-2)
  c.restore()
}
function trialTarget(x,y,kind,fraction){
  const on=fraction>=1
  c.save();c.translate(x,y)
  halo(0,0,51,on?'#c6ff8080':'#130b00cb')
  if(!kind){
    box(-5,0,10,24,'#140a02',3);box(-2,0,4,21,'#a16b2b')
    poly('#180e04',-17,-5,17,-5,10,9,-10,9)
    box(-14,-4,28,6,'#edb445',2)
    if(on)trialFire(0,-5,1)
    else{
      roundPart(0,-15,7,9,'#382613',0,2)
      oval(0,-16,3,4,'#fd7646')
    }
  }else if(kind===1){
    c.save();c.rotate(on?t*2:fraction*5)
    roundPart(0,0,24,24,'#774017',0,3)
    roundPart(0,0,18,18,'#2e220c')
    for(let k=0;k<8;k++){
      c.rotate(Math.PI/4)
      box(-3,-27,6,27,'#d39748');box(-8,-31,16,7,on?'#83ecff':'#ad6636',1)
    }
    roundPart(0,0,7,7,'#41d2ff');c.restore()
  }else if(kind===2){
    box(-24,-23,48,48,'#080f12',5)
    box(-20,-20,40,41,'#275360',3)
    box(-19,20-fraction*39,38,fraction*39,'#41d5ff',2)
    for(let n=0;n<4;n++)box(-18,n*9-12,10,2,'#80e6fb')
    box(-26,-25,52,5,'#ffe087')
  }else{
    roundPart(0,0,22,22,on?'#ce8726':'#3b2011',0,3)
    poly('#ffdb3c',-17,-8,-4,-5,1,-18,6,-5,17,-9,10,4,14,14,1,8,-12,17,-9,4)
  }
  if(kind===1||kind===2){
    box(-25,34,50,6,'#110b03',2)
    box(-24,35,48*fraction,4,on?'#b5ff6e':'#48daff',2)
  }
  c.restore()
}
function iceBlock(x,y,w,h){
  box(x,y,w,h,'#17405e',3);box(x+2,y+2,w-4,h-4,'#40c9ed',3)
  poly('#92f8ff',x+2,y+2,x+w-2,y+2,x+w-2,y+h*.23,x+3,y+h*.78)
  poly('#e2ffff',x+3,y+2,x+w*.68,y+2,x+3,y+h*.36)
  poly('#167fba',x+w*.36,y+h-2,x+w-2,y+h*.55,x+w-2,y+h-2)
}
function trialWall([x,y,w,h,kind],hp){
  if(!hp)return
  if(kind===1){
    const size=hp/soloWallHealth[1]
    const heat=c.createLinearGradient(0,y,0,y+h)
    heat.addColorStop(0,'#ffb20245');heat.addColorStop(1,'#ff300383')
    box(x,y,w,h,heat,6)
    for(let j=0;j<4;j++){
      const dx=x+10+16*j
      c.beginPath();c.moveTo(dx,y)
      for(let d=7;d<h;d+=7)c.lineTo(dx+Math.sin(d*.065+t*6+j*3)*5,y+d)
      c.strokeStyle='#ffc43777';c.lineWidth=2.5;c.stroke()
    }
    for(let i=0;i<4;i++)trialFire(x+12+i*15,y+h,(.85+.09*Math.sin(i+t*8))*(.55+size*.65))
    for(let i=0;i<15;i++){
      const u=(i*.17+t*.63)%1
      oval(x+9+rand(i*13)*(w-18),y+h-u*h,2,3,'#ffaa15')
    }
    box(x,y+h-5,w,5,'#ff4812')
  }else{
    const n=Math.ceil(h/39)
    for(let j=0;j<n;j++){
      const at=y+j*h/n
      if(!kind)iceBlock(x,at,w,h/n)
      else{
        box(x,at,w,h/n,'#141008',5);box(x+3,at+2,w-6,h/n-5,'#696457',4)
        poly('#a0987f',x+4,at+6,x+w-5,at+4,x+w-17,at+9,x+8,at+13)
      }
      if(hp<3)poly('#162329',x+9,at,x+w*.62,at+10,x+16,at+16,x+w*.7,at+h/n,x+10,at+16,x+w*.49,at+10)
    }
  }
  box(x+w/2-18,y+h-69,36,6,'#100c00',2)
  box(x+w/2-17,y+h-68,34*hp/soloWallHealth[kind],4,magic[kind],1)
}
function paintTrial(s){
  if(!stone.naturalWidth)return
  const l=soloLevels[s.level]
  if(sceneryLevel!==l){
    wall(c,0,0,1200,680)
    const tint=['#61080033','#0d586333','#19617752','#6c31133b'][s.level]
    box(0,0,1200,680,tint)
    for(let i=0;i<7;i++){
      const x=37+i*188
      box(x,0,42,620,'#0003')
      box(x+4,0,6,620,'#ebcb6321')
      for(let j=0;j<8;j++)box(x-5,j*89,52,8,'#06080157')
    }
    for(const [x,y,w] of l.ledges)brick(x,y,w,y===610?70:22)
    scenery??=document.createElement('canvas')
    scenery.width=1200;scenery.height=680
    scenery.getContext('2d').drawImage(canvas,0,0)
    sceneryLevel=l
  }else c.drawImage(scenery,0,0)
  c.save();c.lineJoin='round';c.lineCap='round'
  for(let j=0;j<22;j++){
    const x=rand(9*j)*1200+9*Math.sin(t+j),y=(8000+rand(j+11)*610-t*11)%610
    halo(x,y,10,'#ffeca644');oval(x,y,1.45,1.45,'#fff2ad')
  }
  const [ex,ey]=l.door
  exitDoor(ex,ey,s.hero,s.open)
  if(s.open){
    box(ex-24,ey-65,48,64,'#ffeb766e')
    halo(ex,ey-24,81,'#ffe26488')
  }else{
    roundPart(ex,ey-41,8,10,'#131303',0,3)
    box(ex-12,ey-40,24,18,'#e4be4e',2);oval(ex,ey-32,3,4,'#181004')
  }
  for(const [j,[x,y,w]] of (l.pools||[]).entries()){
    pool(x,y,w,1)
    s.ice[j].forEach((ticks,k)=>{
      if(!ticks)return
      c.globalAlpha=ticks<150?.67+.29*Math.sin(t*10):1
      iceBlock(x+k*soloTile,y-3,Math.min(soloTile,w-k*soloTile),19)
      c.globalAlpha=1
    })
  }
  for(const [j,[x,y,h]] of (l.geysers||[]).entries()){
    if(s.geysers[j]){
      iceBlock(x-18,y-h,36,h);iceBlock(x-48,y-h,96,18)
    }else{
      box(x-19,y-h,38,h,'#019fdd75',14)
      for(let k=0;k<11;k++){
        const u=(k*.27+t*1.21)%1
        oval(x+Math.sin(k*14+u*2)*22,y-8-u*(h-12),3,9,'#75e7ff')
      }
    }
  }
  l.walls?.forEach((wall,j)=>trialWall(wall,s.walls[j]))
  l.targets?.forEach(([x,y,kind],j)=>trialTarget(x,y,kind,s.targets[j]/soloNeeds[kind]))
  l.gates?.forEach(([x,y,h,mask],j)=>{
    if(!s.gates[j]){
      box(x,y,24,h,'#141308')
      for(let k=6;k<h-7;k+=15)box(x+3,y+k,18,9,'#ad7830',1)
    }
    box(x-5,y,34,18,'#151003',3)
    const links=s.targets.map((_,k)=>k).filter(k=>mask&1<<k)
    links.forEach((k,n)=>roundPart(x+12+(n-(links.length-1)/2)*14,y+9,5,5,
      s.targets[k]>=soloNeeds[l.targets[k][2]]?'#8bff59':'#ef3424'))
  })
  l.lifts?.forEach(([x,w,low,high],j)=>{
    const lift=s.lifts[j]
    for(const dx of [12,w-12])box(x+dx,high,4,low-high,'#9a8e5b80')
    box(x,lift.y,w,20,'#110f0d',3);box(x+3,lift.y+3,w-6,13,'#aaa997',2)
    box(x+12,lift.y+6,w-24,6,lift.on?'#67eaff':'#363433')
  })
  l.barrels?.forEach(([x,y],j)=>{
    if(!s.barrels[j])return
    box(x-26,y-64,52,64,'#140f03',8)
    for(let k=-2;k<=2;k++)box(x+9*k-4,y-61,8,58,'#924321',3)
    for(const dy of [-56,-15])box(x-26,y+dy,52,7,'#bbb29b',2)
    label('!',x,y-23,25,'#ffed70')
    if(s.barrels[j]>0)trialFire(x,y-63,.64)
  })
  l.gems.forEach(([x,y],j)=>{if(!(s.gems&1<<j))jewel(x,y,s.hero)})
  for(const q of s.shots){
    c.save();c.translate(q.x,q.y);c.rotate(Math.atan2(q.vy,q.vx))
    halo(0,0,31,magic[q.kind]+'bb')
    if(q.kind===2)iceBlock(-8,-6,16,12)
    else{
      poly(magic[q.kind],-30,1,-3,-7,5,0,-3,7)
      oval(0,0,9,7,magic[q.kind]);oval(1,-1,5,4,'#fff9bf')
    }
    c.restore()
  }
  const p=s.players[0]
  c.globalAlpha=s.reset?s.reset/33:1
  spirit(p,s.hero)
  c.globalAlpha=1
  for(const b of s.bursts){
    const u=b.age/30,r=b.r*(1-(1-u)**3)
    c.globalAlpha=(1-u)**1.4
    halo(b.x,b.y,150,'#ff9d0bce')
    c.beginPath();c.arc(b.x,b.y,r,0,2*Math.PI)
    c.strokeStyle='#ffe880';c.lineWidth=9*(1-u);c.stroke()
    for(let k=0;k<16;k++){
      const a=k*Math.PI/8,d=r*(.72+rand(k)*.5)
      oval(b.x+Math.cos(a)*d,b.y+Math.sin(a)*d,13,4,'#ff6809',a)
    }
  }
  c.restore()
  box(545,3,110,38,'#090800dc',7)
  label(timerText(s.ticks),600,31,25,'#ffe667')
}
