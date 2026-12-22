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
function halo(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent')
  box(x-r,y-r,2*r,2*r,g)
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

const sprites=[
  {
    x:343,y:466,size:.244,
    head:'M263 199 Q270 203 267 213 L256 257 Q253 296 268 325 Q276 352 306 364 Q336 378 383 360 Q405 347 420 318 Q434 289 418 224 Q414 205 398 185 L396 212 Q386 190 359 147 C365 127 357 129 355 109 C343 99 328 137 345 157 Q352 175 343 201 Q337 178 318 168 Q322 191 307 200 Q294 187 293 209 Q292 217 280 230 Q274 204 263 199 Z',
    body:'M306 356 L383 355 L377 383 L377 421 L311 421 L311 391 Z',
    arms:[[312,368,'M303 358 L286 403 Q281 419 301 419 Q313 422 319 398 L324 364Z'],[376,368,'M365 360 L382 357 L404 396 Q410 410 396 417 Q383 423 374 407 L361 384Z']],
    legs:[[329,412,'M312 404 L346 405 L346 419 L340 457 L346 455 Q344 467 323 465 Q311 464 312 448Z'],[361,412,'M344 404 L377 404 L377 450 Q377 467 365 465 Q346 465 344 458Z']]
  },{
    x:172,y:369,size:.265,
    head:'M95 162 Q72 163 78 151 L83 136 Q92 116 115 110 C112 57 184 47 196 99 L196 108 Q220 105 252 157 L264 171 L249 172 Q261 226 214 264 Q183 291 132 272 L96 290 L92 287 L100 245 Q78 205 95 162 Z M105 253 L102 276 L121 266Z',
    body:'M132 263 L207 261 L205 326 L140 326 L140 297 Z',
    arms:[[138,277,'M130 265 L114 305 Q109 323 131 323 Q141 323 146 304 L151 275Z'],[199,276,'M192 266 L211 261 L231 298 Q238 316 223 321 Q212 325 201 308 L190 286Z']],
    legs:[[156,316,'M140 309 L172 310 L172 327 L171 361 Q165 371 149 368 Q140 367 140 354Z'],[188,316,'M171 310 L205 310 L205 353 Q204 369 194 368 Q174 370 172 355Z']]
  }
]
function piece(g,path,px=0,py=0,angle=0){
  g.save()
  if(angle){g.translate(px,py);g.rotate(angle);g.translate(-px,-py)}
  g.clip(new Path2D(path),'evenodd')
  g.drawImage(sheet,0,0)
  g.restore()
}
sheet.onload=()=>{
  for(const [i,sp] of sprites.entries()){
    const g=document.querySelector('#face'+i).getContext('2d')
    const scale=i?.36:.321
    g.translate(36,44);g.scale(scale,scale);g.translate(-sp.x,i?-174:-239)
    piece(g,sp.head)
  }
}
sheet.src='duo.png'
function spirit(p,i){
  const {x,y,ground,facing}=p,sp=sprites[i]
  if(!sheet.naturalWidth)return
  const still=prefs.still,walk=p.walk||0,air=p.air||0,rise=p.rise||0
  const phase=p.stride||0,stride=Math.sin(phase)*walk
  const idle=still?0:Math.sin(t*3.1+i*1.4)*(1-air)*(1-walk)
  const land=still?0:Math.sin((p.land||0)*Math.PI/8)
  const lean=(p.lean||0)*facing
  const stepBob=still?0:Math.abs(stride)*6
  c.save();c.translate(x,y)
  if(ground)oval(0,1,18,4,'#0007')
  halo(0,-42,69,hues[i]+'a2')
  c.scale(facing*sp.size,sp.size)
  c.translate(-sp.x,-sp.y)
  for(const [j,[a,b,path]] of sp.legs.entries()){
    const side=j?1:-1
    c.save()
    c.translate(0,-Math.max(0,Math.cos(phase)*side)*walk*11-air*(j?6:14)+land*2)
    piece(c,path,a,b,side*(stride*.7+air*.47+rise*.25+land*.19)-rise*.18)
    c.restore()
  }
  c.translate(lean*3,-stepBob-air*4+land*8+idle*2)
  for(const [j,[a,b,path]] of sp.arms.entries()){
    const side=j?1:-1
    const sweep=air*.88-rise*.42
    const swing=-stride*.71+side*(.075+idle*.06+sweep+land*.34)
    piece(c,path,a,b,p.push?-.99+side*.21:swing)
  }
  piece(c,sp.body)
  c.translate(lean*4,3*idle+5*land)
  piece(c,sp.head,sp.x,sp.y-115,lean*.08-rise*.13+idle*.022+(p.push?.13:0))
  c.restore()
}
function paint(s){
  c.clearRect(0,0,1200,680)
  if(stone.naturalWidth)wall(c,0,0,1200,680)
  for(let i=0;i<43;i++){
    const x=rand(i)*1200+Math.sin(i+t)*9,y=(rand(i+47)*680-t*8+68000)%680
    halo(x,y,9,'#eaff8030');oval(x,y,1.4,1.4,'#fff89fab')
  }
  const l=levels[s.level]
  const open=s.gems===(1<<l.gems.length)-1&&s.locks===(1<<(l.gates||[]).length)-1
  l.ledges.forEach(a=>brick(...a,a[1]===610?72:30))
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
