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
  c.save();c.translate(x,y)
  if((Math.floor(x/39)+Math.floor(y/31))%2){c.translate(w,0);c.scale(-1,1)}
  c.beginPath();c.moveTo(1,1);c.lineTo(w-3,0);c.lineTo(w,4);c.lineTo(w-1,h-2)
  c.lineTo(w*.75,h);c.lineTo(1,h-1);c.closePath();outline('#80b5b4',1.5)
  poly('#b4d6ce',2,2,w-4,2,w*.76,h*.27,3,h*.59)
  poly('#416d78',w*.27,h-2,w-2,h*.53,w-2,h-2)
  c.beginPath();c.moveTo(w*.38,1);c.lineTo(w*.49,h*.3);c.lineTo(w*.41,h*.54)
  c.lineTo(w*.64,h*.74);c.lineWidth=1.2;c.strokeStyle='#446d71';c.stroke()
  c.restore()
}
function frozenPool(x,y,w,row){
  for(let k=0;k<row.length;k++){
    if(!row[k])continue
    const start=k
    while(row[k+1])k++
    const left=start*soloTile,right=Math.min(w,(k+1)*soloTile)
    const edge=left===0?17:1,end=right===w?17:1
    c.save();c.translate(x,y)
    const thaw=row[start]<150||row[k]<150
    if(thaw)c.globalAlpha=.83+.16*Math.sin(t*10)
    c.beginPath();c.moveTo(left,-2)
    for(let u=left+14;u<right-6;u+=17)c.lineTo(u,-2+Math.sin(u*1.72)*1.55)
    c.lineTo(right,-1);c.lineTo(right-end,13);c.lineTo(left+edge,13)
    c.closePath();outline('#83b7b9',1.4)
    c.clip()
    for(let u=left+edge;u<right;u+=30+Math.floor(rand(u)*32)){
      poly('#b3d8d1',u-16,0,u+16,-1,u+6,3,u-16,6)
      c.beginPath();c.moveTo(u,12);c.lineTo(u+5,8);c.lineTo(u+1,5)
      c.lineTo(u+(rand(u*3)>.5?-7:11),-1)
      c.moveTo(u+4,8);c.lineTo(u+13,6)
      c.strokeStyle='#47747a';c.lineWidth=1.2;c.stroke()
    }
    c.restore()
  }
}
function spring(x,y,h,frozen){
  c.save();c.translate(x,y)
  if(frozen){
    for(let z=0;z<h;z+=42)iceBlock(-18,-h+z,36,Math.min(42,h-z))
    iceBlock(-48,-h,96,17)
    for(const dx of [-42,-33,21,30])pendant(dx,-h+15,9,21+dx%8)
  }else{
    const top=-h+2.4*Math.sin(t*3+x)
    c.beginPath();c.moveTo(-21,-5)
    c.bezierCurveTo(-32,top*.44,-14,top*.86,-27,top+10)
    c.quadraticCurveTo(-34,top-5,-7,top+1)
    c.quadraticCurveTo(13,top-9,27,top+8)
    c.bezierCurveTo(12,top*.72,28,top*.3,22,-4)
    c.closePath();outline('#28686c',1.7)
    for(let k=0;k<6;k++){
      const dx=-17+k*6.6,u=(k*.41+t*.53)%1,z=-12+u*(top+23)
      c.beginPath();c.moveTo(dx,z);c.quadraticCurveTo(dx+4,z-10,dx+1,z-21)
      c.strokeStyle=k%2?'#539996':'#173e40';c.lineWidth=k%2?2:1.3;c.stroke()
    }
    for(let j=0;j<9;j++){
      const dx=(j-4)*6.2
      oval(dx,top+5+Math.sin(t*4+j)*2,4.1,2.3,'#78a9a3')
    }
    for(const dir of [-1,1]){
      const u=(t*1.5+x*.02)%1
      oval(dir*(21+17*u),top+3-23*u+56*u*u,2.2,3.2,'#548a82')
    }
  }
  c.drawImage(stones,373,320,93,42,-43,-17,86,30)
  ivy(1,-46,-22,.64)
  c.restore()
}
function trialWall([x,y,w,h,kind],hp){
  if(!hp)return
  if(kind===1){
    const size=hp/soloWallHealth[1]
    box(x,y,w,h,'#aa40005c',3)
    for(let j=0;j<4;j++){
      const dx=x+10+16*j
      c.beginPath();c.moveTo(dx,y)
      for(let d=7;d<h;d+=7)c.lineTo(dx+Math.sin(d*.065+t*6+j*3)*5,y+d)
      c.strokeStyle='#d281267c';c.lineWidth=2;c.stroke()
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
  const l=soloLevels[s.level]
  if(!ruinsBackdrop(l,s.level+6))return
  c.save();c.lineJoin='round';c.lineCap='round'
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
    frozenPool(x,y,w,s.ice[j])
  }
  for(const [j,[x,y,h]] of (l.geysers||[]).entries()){
    spring(x,y,h,s.geysers[j])
  }
  l.walls?.forEach((wall,j)=>trialWall(wall,s.walls[j]))
  l.targets?.forEach(([x,y,kind],j)=>trialTarget(x,y,kind,s.targets[j]/soloNeeds[kind]))
  l.gates?.forEach(([x,y,h,mask],j)=>{
    if(!s.gates[j]){
      portcullis(x,y,h)
    }
    box(x-5,y,34,18,'#151003',3)
    const links=s.targets.map((_,k)=>k).filter(k=>mask&1<<k)
    links.forEach((k,n)=>roundPart(x+12+(n-(links.length-1)/2)*14,y+9,5,5,
      s.targets[k]>=soloNeeds[l.targets[k][2]]?'#8bff59':'#ef3424'))
  })
  l.lifts?.forEach(([x,w,low,high],j)=>{
    const lift=s.lifts[j]
    for(const dx of [15,w-15])chain(x+dx,high-8,lift.y)
    c.drawImage(ruins,226,277,89,21,x,lift.y,w,24)
    roundPart(x+w/2,lift.y+11,6,6,lift.on?'#66dbea':'#595742')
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
  roomTime(s)
}
