const stone=new Image()
stone.src='forest.png'
const bg=document.createElement('canvas')
bg.width=1370;bg.height=1050
let ready=false
function wall(g,x,y,w,h){
  for(let dx=0;dx<w;dx+=144)for(let dy=0;dy<h;dy+=70){
    const tw=Math.min(w-dx,144),th=Math.min(h-dy,70)
    const sx=327+((x+dx-327)%144+144)%144
    const sy=67+((y+dy-67)%70+70)%70
    g.drawImage(stone,sx,sy,tw,th,x+dx,y+dy,tw,th)
  }
}
function backdrop(){
  if(ready||!stone.naturalWidth)return
  const g=bg.getContext('2d')
  g.translate(-275,0)
  g.drawImage(stone,0,0)
  for(const a of [[315,777,95,99],[315,909,99,106],[308,560,140,34],[1470,455,143,35],[1047,272,72,75],[596,683,45,51]])wall(g,...a)
  g.fillStyle='#000'
  g.beginPath();g.moveTo(887,0);g.lineTo(1036,0);g.lineTo(1010,47);g.lineTo(914,47);g.fill()
  ready=true
}
function timerText(ticks){
  const n=Math.floor(ticks/60)
  return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
}
function forestPaint(s){
  backdrop()
  if(!ready)return
  c.drawImage(bg,0,0)
  c.save();c.translate(-275,0)
  c.fillStyle='#ffdf00';c.font='42px Georgia, serif';c.textAlign='center'
  c.fillText(timerText(s.ticks),960,40)
  if(s.ticks>160||!prefs.hints){
    wall(c,414,785,311,79)
    wall(c,410,918,553,44)
    wall(c,410,961,215,49)
  }
  forestLevel.gems.forEach(([x,y],j)=>{
    if(s.gems&1<<j)wall(c,x-35,y-33,70,Math.min(72,j===5?81:70))
  })
  for(let j=0;j<2;j++){
    const x=j?1370:658,y=j?398:539
    if(s.pressed&(1<<j)){
      wall(c,x-37,y-6,74,27)
      c.drawImage(stone,x-36,y,72,21,x-36,y+11,72,10)
    }
  }
  c.drawImage(stone,308,560,140,34,308,s.yellow,140,34)
  c.drawImage(stone,1470,455,143,35,1470,s.purple-1,143,35)
  c.drawImage(stone,1047,277,72,70,s.crate-36,upper(s.crate)-70,72,70)
  c.save();c.translate(607,735);c.scale(s.lever?-1:1,1)
  c.drawImage(stone,596,683,45,54,-11,-52,45,54);c.restore()
  if(s.gems===255)for(const [x,y] of forestLevel.doors)halo(x,y-50,83,'#ffdc6188')
  const solids=terrain(s)
  for(const [j,p] of s.players.entries()){
    c.save();if(s.reset)c.globalAlpha=s.reset/30
    let room=110
    for(const [,a,b,,bottom] of solids){
      if(p.x<a||p.x>b)continue
      const gap=p.y-bottom(p.x)
      if(gap>0)room=Math.min(room,gap)
    }
    // The hair and flame can touch the stone without changing the collision body.
    c.beginPath();c.rect(p.x-75,p.y-room,150,room+12);c.clip()
    c.translate(p.x,p.y);c.scale(1.08,1.08)
    spirit({...p,x:0,y:0},j)
    c.restore()
  }
  c.restore()
}
function brick(x,y,w,h){
  box(x-2,y-2,w+4,h+4,'#0c0b01',3)
  for(let row=0;row<h;row+=30)for(let dx=0;dx<w;dx+=65){
    const dw=Math.min(65,w-dx),dh=Math.min(30,h-row)
    if(stone.naturalWidth)c.drawImage(stone,395+Math.floor(rand(dx+y)*6)*72,32,dw,dh,x+dx,y+row,dw,dh)
    else box(x+dx,y+row,dw,dh,'#756938')
  }
  if(w>175&&y>250&&stone.naturalWidth)c.drawImage(stone,925,385,48,34,x+w*.2,y-29,43,30)
}
function jewel(x,y,i){
  if(!stone.naturalWidth)return
  c.save();c.translate(x,y+Math.sin(x+t*2)*2)
  c.beginPath();c.moveTo(-21,-5);c.lineTo(-13,-15);c.lineTo(13,-15);c.lineTo(21,-5);c.lineTo(0,19);c.closePath();c.clip()
  c.drawImage(stone,i?1080:651,i?171:96,58,51,-24,-19,49,42)
  c.restore()
}
function exitDoor(x,y,i,open){
  if(stone.naturalWidth)c.drawImage(stone,i?1508:1385,135,101,107,x-40,y-85,80,85)
  if(open)halo(x,y-40,68,hues[i]+'99')
}
function drawLevel(s){
  const first=!s.solo&&s.level===0
  if(canvas.width!==(first?1370:1200)){
    canvas.width=first?1370:1200
    canvas.height=first?1050:680
    $('#stage').classList.toggle('forest',first)
  }
  if(s.solo)paintTrial(s)
  else if(first)forestPaint(s)
  else paint(s)
}
