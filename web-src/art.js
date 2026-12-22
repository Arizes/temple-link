const $=s=>document.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d')
const hues=['#ff3e21','#39dafa','#9ce946']
const light=['#ffba46','#aafffc','#e8ff75']
const dark=['#ac1008','#086798','#467f1c']
let t=0
function box(x,y,w,h,fill,r=0){
  c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function oval(x,y,w,h,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill()
}
function poly(fill,...p){
  c.fillStyle=fill;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()
}
const glows=new Map()
function halo(x,y,r,color){
  const key=color+'-'+r
  let tile=glows.get(key)
  if(!tile){
    tile=document.createElement('canvas')
    tile.width=tile.height=r*2
    const ctx=tile.getContext('2d')
    const g=ctx.createRadialGradient(r,r,0,r,r,r)
    g.addColorStop(0,color);g.addColorStop(1,'transparent')
    ctx.fillStyle=g;ctx.fillRect(0,0,r*2,r*2)
    glows.set(key,tile)
  }
  c.drawImage(tile,x-r,y-r)
}
function label(str,x,y,size,fill){
  c.font='bold '+size+'px Trebuchet MS, sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#07222ae0';c.strokeText(str,x,y);c.fillStyle=fill;c.fillText(str,x,y)
}
function rand(k){return (Math.sin(k*435.2+15)*43758.54%1+1)%1}
function pool(x,y,w,i){
  halo(x+w/2,y,91,hues[i]+'34')
  box(x-3,y-2,w+6,22,'#06171d',7)
  const g=c.createLinearGradient(0,y,0,y+20)
  g.addColorStop(0,light[i]);g.addColorStop(.26,hues[i]);g.addColorStop(1,dark[i])
  c.beginPath();c.moveTo(x,y)
  for(let j=0;j<=w;j+=3)c.lineTo(x+j,y+2*Math.sin(t*4+j/9))
  c.lineTo(x+w-12,y+17);c.lineTo(x+11,y+17);c.closePath();c.fillStyle=g;c.fill()
  for(let j=0;j<6;j++){
    const u=(j*.312+t*.6)%1
    oval(x+10+rand(j+x)*(w-20),y-u*22,2*(1-u)+.5,2*(1-u)+.5,light[i]+'ac')
  }
}
function gate([x,y,gx,gy],idx,s){
  const up=(s.locks|s.pressed)&1<<idx,locked=s.locks&1<<idx
  const color=locked?'#9bfbb2':'#ffd66b'
  halo(x,y-6,50,color+'57')
  box(x-33,y-7,66,9,'#513b2b',3)
  box(x-27,y-(up?7:13),54,7,color,3)
  label(locked?'✓':String(idx+1),x,y-21,16,color)
  const h=up?0:Math.min(136,gy-32)
  box(gx-13,gy-h,26,h,'#19292a',3)
  for(let j=0;j<h-10;j+=18)poly('#ffc357',gx-10,gy-j-2,gx+10,gy-j-10,gx+10,gy-j-17,gx-10,gy-j-9)
  box(gx-21,gy-8,42,8,color,3)
  if(!up){box(gx-19,gy-h-9,38,26,'#3b3930',6);label(String(idx+1),gx,gy-h+11,17,color)}
}
const sheet=new Image()

sheet.onload=()=>{
  const heads=[
    'M263 199 Q270 203 267 213 L256 257 Q253 296 268 325 Q276 352 306 364 Q336 378 383 360 Q405 347 420 318 Q434 289 418 224 Q414 205 398 185 L396 212 Q386 190 359 147 C365 127 357 129 355 109 C343 99 328 137 345 157 Q352 175 343 201 Q337 178 318 168 Q322 191 307 200 Q294 187 293 209 Q292 217 280 230 Q274 204 263 199 Z',
    'M95 162 Q72 163 78 151 L83 136 Q92 116 115 110 C112 57 184 47 196 99 L196 108 Q220 105 252 157 L264 171 L249 172 Q261 226 214 264 Q183 291 132 272 L96 290 L92 287 L100 245 Q78 205 95 162 Z M105 253 L102 276 L121 266Z'
  ]
  heads.forEach((path,i)=>{
    const g=$('#face'+i).getContext('2d')
    const scale=i?.36:.321
    g.translate(36,44);g.scale(scale,scale);g.translate(i?-172:-343,i?-174:-239)
    g.clip(new Path2D(path),'evenodd');g.drawImage(sheet,0,0)
  })
}
sheet.src='duo.png'
let scenery,sceneryLevel
function paint(s){
  const l=levels[s.level]
  if(!stone.naturalWidth)return
  if(sceneryLevel!==l){
    wall(c,0,0,1200,680)
    l.ledges.forEach(a=>brick(...a,a[1]===610?72:30))
    scenery??=document.createElement('canvas')
    scenery.width=1200;scenery.height=680
    scenery.getContext('2d').drawImage(canvas,0,0)
    sceneryLevel=l
  }else c.drawImage(scenery,0,0)
  for(let i=0;i<43;i++){
    const x=rand(i)*1200+Math.sin(i+t)*9,y=(rand(i+47)*680-t*8+68000)%680
    if(l.ledges.some(([a,b,w])=>x>=a&&x<a+w&&y>=b&&y<b+(b===610?72:30)))continue
    halo(x,y,9,'#eaff8030');oval(x,y,1.4,1.4,'#fff89fab')
  }
  const open=s.gems===(1<<l.gems.length)-1&&s.locks===(1<<(l.gates||[]).length)-1
  l.pools.forEach(a=>pool(...a))
  l.doors.forEach(([x,y],i)=>exitDoor(x,y,i,open))
  l.gems.forEach((a,i)=>{if(!(s.gems&1<<i))jewel(...a)})
  l.gates?.forEach((a,i)=>gate(a,i,s))
  s.players.forEach((p,i)=>{
    if(s.reset){c.save();c.globalAlpha=s.reset/33}
    spirit(p,i)
    if(s.reset)c.restore()
    if(!s.ticks)label(i?'WATERGIRL':'FIREBOY',p.x,p.y-99,13,light[i])
  })
}
