(()=>{
const forestLevel={
  name:'Forest Temple',
  hint:'Jump the pools. Walk into the lever to lower the yellow lift.',
  gems:[[995,970,0],[1277,970,1],[536,492,0],[1099,529,1],[351,228,1],[681,120,0],[1109,195,1],[1352,316,0]],
  doors:[[1435,242],[1557,242]]
}
function forestStart(){
  return {level:0,players:[1017,877].map((y,i)=>({x:360,on:i?"start":"base",y,vx:0,vy:0,ground:true,facing:1,held:false,grace:6,buffer:0})),gems:0,locks:0,pressed:0,ticks:0,deaths:0,won:false,reset:0,lever:false,yellow:560,purple:456,crate:1082}
}
function ramp(x,a,b,low,high){return low+(high-low)*Math.min(1,Math.max(0,(x-a)/(b-a)))}
function upper(x){
  return x<1100?ramp(x,942,1011,420,347):x<1360?ramp(x,1210,1283,347,420):ramp(x,1433,1470,420,456)
}
const HALF=14,HEIGHT=64
const limit=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
function steering(p,keys,speed=278){
  const dir=Number(!!(keys&4))-Number(!!(keys&1))
  if(dir)p.facing=dir
  let change=p.ground?22:15
  if(dir)change=p.vx*dir<0?23:p.ground?14:12
  if(speed===300&&dir&&(!p.ground||(keys&2)))change=50
  p.vx+=limit(dir*speed-p.vx,-change,change)
  const jump=!!(keys&2)
  if(jump&&!p.held)p.buffer=6
  p.held=jump
  if(p.grace>0&&p.buffer>0){
    p.grace=p.buffer=0
    return true
  }
  if(p.grace>0)p.grace--
  if(p.buffer>0)p.buffer--
  return false
}
function terrain(s){
  const bridge=x=>ramp(x,873,943,735,806)
  const middle=x=>ramp(x,975,1011,560,595)
  const roof=x=>ramp(x,766,835,171,242)
  return [
    ['base',305,1615,x=>ramp(x,1400,1506,1017,909),()=>1080],
    ['start',305,730,()=>877,()=>910],
    ['bridge',305,1440,bridge,x=>bridge(x)+33],
    ['middle',447,1615,middle,x=>middle(x)+33],
    ['high',305,1470,upper,x=>upper(x)+33],
    ['shelf',646,1615,roof,x=>x>696&&x<770?347:roof(x)+34],
    ['yellow',305,447,()=>s.yellow,()=>s.yellow+33],
    ['purple',1470,1615,()=>s.purple,()=>s.purple+33],
    ['crate',s.crate-34,s.crate+34,()=>upper(s.crate)-68,()=>upper(s.crate)]
  ]
}
function forestBody(s,p,key){
  const oldX=p.x,oldY=p.y
  const jumped=steering(p,key)
  if(jumped){
    // The crate gives the extra height needed to clear the shelf.
    p.vy=p.on==='crate'?-640:-510
    p.ground=false;p.on=null
  }
  p.push=false
  let nx=limit(oldX+p.vx/60,321,1599)
  if(nx!==oldX+p.vx/60)p.vx=0
  if(oldY>242&&oldY<411){
    if(oldX<=682&&nx>682){nx=682;p.vx=0}
    if(oldX>=784&&nx<784){nx=784;p.vx=0}
  }
  if(p.on==='purple'&&s.purple<595&&s.purple>456&&nx<1484){
    nx=Math.min(oldX+3,1484);p.vx=0
  }
  const dx=nx-oldX
  const fromRight=dx<0
  const overlaps=(a,b)=>nx+HALF>a&&nx-HALF<b
  // Only enter a side face from outside it. Resting contacts cannot push a player across the wall.
  for(const [id,left,right,top,bottom] of terrain(s)){
    if(id===p.on||!overlaps(left,right))continue
    if(id==='high'&&p.on==='purple'&&nx>=oldX)continue
    const x=limit(nx,left,right)
    if(oldY<=top(x)+.01||oldY-HEIGHT>=bottom(x)-.01)continue

    if(fromRight?oldX-HALF<right-.01:oldX+HALF>left+.01)continue
    if(id==='crate'&&p.ground&&dx&&p.on==='high'){
      const target=limit(s.crate+(nx-s.crate+(fromRight?-48:48))*.59,485,1360)
      const blocked=s.players.some(q=>q!==p&&(
        (q.on==='crate'&&target>620&&target<850)||
        (q.on!=='crate'&&q.y>upper(target)-68&&q.y<upper(target)+64&&Math.abs(q.x-target)<48&&Math.abs(q.x-target)<Math.abs(q.x-s.crate))
      ))
      const push=blocked?0:target-s.crate
      for(const q of s.players)if(q.on==='crate'){
        q.x+=push
        q.y+=upper(target)-upper(s.crate)
      }
      s.crate+=push
      nx=s.crate+(fromRight?48:-48)
      p.push=true
      if(!push)p.vx=0
    }else{
      nx=fromRight?right+HALF:left-HALF
      p.vx=0
    }
  }
  const parts=terrain(s)
  const support=parts.find(([id,a,b])=>id===p.on&&overlaps(a,b))
  const surface=([,a,b,top])=>top(limit(nx,a,b))
  let y=oldY
  if(p.ground&&support)y=surface(support)
  if(p.ground&&s.purple===456&&["high","purple"].includes(p.on)&&nx>1440)y=upper(nx)
  p.vy=Math.min(820,p.vy+1040/60)
  let ny=y+p.vy/60
  let land=null
  for(const part of parts){
    const [id,left,right,top,bottom]=part
    if(!overlaps(left,right))continue
    const x=limit(nx,left,right)
    const floor=top(x),prior=top(limit(oldX,left,right))
    // The thick shelf has a narrow passage underneath it. Sample its corners too.
    const ceiling=Math.max(bottom(x),bottom(limit(nx-HALF,left,right)),bottom(limit(nx+HALF,left,right)))+HEIGHT
    const prevBottom=Math.max(bottom(limit(oldX,left,right)),bottom(limit(oldX-HALF,left,right)),bottom(limit(oldX+HALF,left,right)))+HEIGHT
    if(oldY>=Math.min(ceiling,prevBottom)-.01&&ny<ceiling){
      ny=ceiling;p.vy=Math.max(0,p.vy)
    }
    if(p.vy>=0&&(y<=floor+.001||oldY<=prior+.001)&&ny>=floor){
      ny=floor;land=id
    }
  }
  if(ny<128){ny=128;p.vy=0}
  p.x=nx;p.y=ny;p.on=land;p.ground=!!land
  if(land){p.vy=0;p.grace=5}
  if(land==='bridge'&&Math.abs(nx-610)<32&&Math.abs(oldX-610)>=32)s.lever=nx<oldX
}
function forestTick(s,inputs){
  if(s.won)return
  if(s.reset>0){
    if(!--s.reset){
      const old=s.players
      const {ticks,deaths,gems}=s
      Object.assign(s,forestStart(),{ticks,deaths,gems})
      s.players.forEach((p,i)=>p.held=old[i].held)
    }
    return
  }
  if(s.ticks||inputs.some(Boolean))s.ticks++
  const button=(x,on)=>s.players.some(p=>p.on===on&&Math.abs(p.x-x)<44)
  s.pressed=(button(658,'middle')?1:0)|(button(1371,'high')?2:0)
  for(const [id,goal] of [['yellow',s.lever?675:560],['purple',s.pressed?595:456]]){
    let delta=limit(goal-s[id],-3,3)
    const left=id==='yellow'?305:1470,right=id==='yellow'?447:1615
    for(const p of s.players){
      if(p.on===id){
        if(id==='purple'&&p.x<1484&&s.purple>=553&&delta<0)delta=Math.max(delta,553-s.purple)
        continue
      }
      if(p.x+HALF<=left||p.x-HALF>=right)continue
      if(p.y>=s[id]+HEIGHT+33&&delta>0)delta=Math.min(delta,p.y-HEIGHT-33-s[id])
      if(p.y<=s[id]&&delta<0)delta=Math.max(delta,p.y-s[id])
    }
    for(const p of s.players)if(p.on===id)p.y+=delta
    s[id]+=delta
  }
  for(let i=0;i<2;i++){
    const p=s.players[i]
    forestBody(s,p,inputs[i])
    const pool=(x,w,y)=>p.ground&&Math.abs(p.y-y)<4&&p.x>x&&p.x<x+w
    if(pool(1131,147,806)||(i===1&&pool(918,153,1017))||(i===0&&pool(1194,147,1017))){
      s.deaths++;s.reset=30;return
    }
    forestLevel.gems.forEach(([x,y,type],j)=>{
      if(type===i&&Math.hypot(p.x-x,p.y-44-y)<47)s.gems|=1<<j
    })
  }
  s.won=s.gems===255&&s.players.every((p,i)=>Math.abs(p.x-forestLevel.doors[i][0])<37&&p.on==='shelf')
}
if(typeof module!=='undefined')module.exports={forestLevel,forestStart,forestTick,steering,terrain}


const levels=[forestLevel,
  {
    name:'The Old Garden',
    hint:'Collect your matching crystals, then reach both doors. Green pools hurt both players.',
    ledges:[[0,610,1200],[738,460,462],[268,310,508],[0,160,348],[485,160,555]],
    pools:[[295,610,135,0],[535,610,133,1],[875,460,100,2]],
    gems:[[361,585,0],[600,585,1],[1070,416,0],[575,267,1],[178,118,0],[560,118,1]],
    doors:[[925,160],[804,160]]
  },
  {
    name:'The Sun Gate',
    hint:'Hold the gold plate until your partner crosses the striped gate. It will lock open.',
    ledges:[[0,610,1200],[0,460,400],[526,460,359],[841,310,359],[370,310,335],[0,160,274],[385,160,788]],
    pools:[[410,610,100,2],[661,610,140,1],[170,460,118,0],[594,160,104,2]],
    gems:[[735,583,1],[1000,567,0],[230,435,0],[690,417,1],[1080,266,0],[90,117,1]],
    gates:[[527,310,810,160]],doors:[[1080,160],[960,160]]
  },
  {
    name:'Split Current',
    hint:'Take separate paths to collect the crystals. The plate on the right opens the upper gate.',
    ledges:[[0,610,1200],[0,460,284],[425,460,299],[878,460,322],[105,310,372],[654,310,405],[0,160,675],[815,160,385]],
    pools:[[296,610,137,0],[728,610,129,1],[500,460,125,2],[285,160,113,2]],
    gems:[[365,584,0],[792,584,1],[128,416,1],[1080,415,0],[289,268,0],[752,268,1],[1130,117,1],[900,117,0]],
    gates:[[973,310,535,160,-1]],doors:[[89,160],[194,160]]
  },
  {
    name:'Twin Locks',
    hint:'Open the lower gate first. Jump up together on the far right for the second lock.',
    ledges:[[0,610,1200],[0,460,672],[820,460,380],[835,310,365],[371,310,315],[0,160,302],[445,160,736]],
    pools:[[275,610,125,1],[613,610,124,0],[210,460,85,2],[578,160,100,2]],
    gems:[[339,585,1],[674,585,0],[1010,569,1],[96,418,0],[940,415,0],[1114,268,1],[519,268,0],[166,117,1]],
    gates:[[350,460,565,460],[1050,310,790,160]],doors:[[1080,160],[963,160]]
  },
  {
    name:'Crown of Vines',
    hint:'Cross all three locks. Each gate stays open once a player steps through it.',
    ledges:[[0,610,1200],[0,460,321],[470,460,730],[0,310,770],[913,310,287],[0,160,347],[500,160,700]],
    pools:[[248,610,122,0],[534,610,117,1],[841,610,95,2],[609,460,78,2],[342,310,109,2],[590,160,98,2]],
    gems:[[309,585,0],[591,585,1],[1110,566,0],[96,418,1],[1080,419,1],[752,415,0],[566,268,0],[1070,267,1],[133,117,0],[752,118,1]],
    gates:[[443,610,761,610],[915,460,532,460,-1],[201,310,848,160]],doors:[[1078,160],[967,160]]
  }
]
const step=1/60
function fresh(level=0){
  if(level===0)return forestStart()
  return {level,players:[0,1].map(i=>({x:90+i*92,y:610,vx:0,vy:0,facing:1,ground:true,grace:5,buffer:0,held:false})),
    gems:0,locks:0,pressed:0,ticks:0,deaths:0,won:false,reset:0}
}
function animate(p){
  const moving=Math.abs(p.vx)
  p.stride=((p.stride||0)+(p.ground?moving/60/16:0))%(Math.PI*2)
  if(!p.ground)p.flight=true
  if(p.ground&&p.flight){p.land=8;p.flight=false}
  else p.land=Math.max(0,(p.land||0)-1)
  const approach=(a,b,k)=>a+(b-a)*k
  p.walk=approach(p.walk||0,p.ground?Math.min(1,moving/220):0,.32)
  p.lean=approach(p.lean||0,p.vx/300,.26)
  p.air=approach(p.air||0,p.ground?0:1,.4)
  p.rise=approach(p.rise||0,p.ground?0:Math.max(-1,Math.min(1,-p.vy/330)),.28)
}

function simulate(s,inputs){
  if(s.won)return
  simulateStep(s,inputs)
  for(const p of s.players)animate(p)
}
function simulateStep(s,inputs){
  if(s.level===0)return forestTick(s,inputs)
  if(s.won)return
  const l=levels[s.level]
  if(s.reset>0){
    if(!--s.reset){
      const old=s.players
      s.players=fresh(s.level).players
      for(let i=0;i<2;i++)s.players[i].held=old[i].held
      s.pressed=0
    }
    return
  }
  if(s.ticks||inputs.some(Boolean))s.ticks++
  s.pressed=0
  const gates=l.gates||[]
  gates.forEach(([x,y],j)=>{
    if(s.players.some(p=>Math.abs(p.x-x)<36&&p.ground&&p.y===y))s.pressed|=1<<j
  })
  for(let i=0;i<2;i++){
    const p=s.players[i],keys=inputs[i]
    const drop=(keys&8)&&!p.dropHeld&&p.ground&&p.y<610
    p.dropHeld=!!(keys&8)
    if(steering(p,keys,300)){
      p.vy=-823;p.ground=false
    }else if(drop){p.y+=2;p.vy=95;p.grace=0;p.ground=false}
    const oldX=p.x,oldY=p.y
    p.x=Math.max(17,Math.min(1183,p.x+p.vx*step))
    if(p.x===17||p.x===1183)p.vx=0
    p.vy=Math.min(1000,p.vy+(p.y<160?1030:1840)*step)
    p.y+=p.vy*step
    if(p.y<61){p.y=61;p.vy=0}
    p.ground=false
    for(const [x,y,w] of l.ledges){
      if(p.x<x-10||p.x>x+w+10||p.vy<0)continue
      if(oldY<=y&&p.y>=y){p.y=y;p.vy=0;p.ground=true;p.grace=6}
    }
    gates.forEach(([, ,gx,gy,d=1],j)=>{
      if(s.locks&(1<<j)||p.y>gy+38||p.y<gy-218)return
      if(s.pressed&(1<<j)){
        if((p.x-gx)*d>=16 && (oldX-gx)*d<16)s.locks|=1<<j
      }else if(Math.abs(p.x-gx)<28){
        p.x=gx+(oldX<gx?-28:28);p.vx=0
      }
    })
    for(const [x,y,w,type] of l.pools){
      if(i!==type && p.ground&&p.y===y&&p.x>x+3&&p.x<x+w-3){
        s.deaths++;s.reset=33;return
      }
    }
    l.gems.forEach(([x,y,type],j)=>{
      if(type===i&&Math.hypot(p.x-x,p.y-26-y)<36)s.gems|=1<<j
    })
  }
  const all=s.gems===(1<<l.gems.length)-1
  const open=s.locks===(1<<gates.length)-1
  s.won=all&&open&&s.players.every((p,i)=>p.ground&&p.y===l.doors[i][1]&&Math.abs(p.x-l.doors[i][0])<39)
}
if(typeof module!=='undefined')module.exports={levels,simulate,fresh}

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
  const first=s.level===0
  if(canvas.width!==(first?1370:1200)){
    canvas.width=first?1370:1200
    canvas.height=first?1050:680
    $('#stage').classList.toggle('forest',first)
  }
  if(first)forestPaint(s)
  else paint(s)
}

const titleArt=new Image()
titleArt.src='cover.png'
let homeWall
function vine(x,y,bend,len){
  c.save();c.translate(x,y)
  c.beginPath();c.moveTo(0,0)
  for(let n=1;n<=len;n++)c.lineTo(bend*Math.sin(n*.045),n)
  c.lineWidth=8;c.strokeStyle='#080c01';c.stroke()
  c.lineWidth=4;c.strokeStyle='#427315';c.stroke()
  for(let n=12;n<len;n+=21){
    const d=(n%2?1:-1),u=bend*Math.sin(n*.045)
    oval(u+d*8,n+5,8,17,'#101901',-d*.72)
    oval(u+d*9,n+5,6,15,n%2?'#5d931c':'#356710',-d*.72)
    oval(u+d*11,n+4,2,10,'#89aa24',-d*.72)
  }
  c.restore()
}
function hall(){
  const g=c.createLinearGradient(0,0,0,950)
  g.addColorStop(0,'#222409');g.addColorStop(.7,'#424017');g.addColorStop(1,'#161607')
  box(0,0,1370,1050,g)
  for(let r=0;r<21;r++)for(let j=-1;j<14;j++){
    const x=j*112+(r%2)*56,y=r*48
    const v=rand(r*31+j)
    box(x,y,111,47,'#1016039c',4)
    box(x+2,y+2,108,43,'rgba(91,88,38,'+(.21+v*.2)+')',5)
  }
  for(const side of [0,1]){
    c.save()
    if(side){c.translate(1370,0);c.scale(-1,1)}
    for(const [x,w] of [[276,94],[42,152]]){
      const shade=c.createLinearGradient(x,0,x+w,0)
      shade.addColorStop(0,'#272710');shade.addColorStop(.4,'#635932');shade.addColorStop(1,'#353017')
      for(let y=0;y<925;y+=76){
        box(x-3,y,w+6,77,'#181504',4)
        box(x,y+3,w,69,shade,4)
      }
      for(let y of [0,115,822,905]){
        box(x-22,y,w+44,47,'#191606',4)
        box(x-18,y+4,w+36,36,'#5c5026',5)
        box(x-15,y+5,w+30,6,'#8b7740')
        poly('#34280d',x+w/2-20,y+22,x+w/2,y+1,x+w/2+20,y+22,x+w/2,y+43)
      }
    }
    poly('#03060066',0,0,400,0,290,924,0,924)
    for(let j=0;j<12;j++)vine(j*36,-4,10+rand(j)*17,Math.floor(38+rand(j+7)*130+(12-j)*9))
    vine(190,0,16,480);vine(62,165,11,198)
    c.restore()
  }
  const shade=c.createRadialGradient(685,495,190,685,495,814)
  shade.addColorStop(0,'#130e0090');shade.addColorStop(.53,'#04090077');shade.addColorStop(1,'#000000e6')
  box(0,0,1370,1050,shade)
  for(let j=0;j<14;j++){
    const x=j*102
    box(x,918,102,68,'#060700')
    box(x+2,922,98,59,j%3?'#655a2c':'#726631',3)
    box(x+2,923,98,6,'#a79754')
    box(x,962,102,17,'#120e0038')
  }
  box(0,985,1370,65,'#161804')
  for(let x of [49,124,375,1002,1192,1314])vine(x,930,9,70)
  // Keep the title lettering from the supplied cover separate from the moving characters.
  c.save()
  c.beginPath();c.moveTo(307,49);c.lineTo(1064,49);c.lineTo(1064,318);c.lineTo(660,318);c.lineTo(596,242);c.lineTo(307,242);c.closePath();c.clip()
  const logo=document.createElement('canvas')
  logo.width=512;logo.height=174
  const logoCtx=logo.getContext('2d')
  logoCtx.drawImage(titleArt,0,-12)
  const pixels=logoCtx.getImageData(0,0,512,174),rgba=pixels.data
  for(let i=0;i<rgba.length;i+=4){
    const [r,g,b]=[rgba[i],rgba[i+1],rgba[i+2]]
    const ink=Math.max(r-g,b-g,r-b-35,g-b-35,32-Math.max(r,g,b))
    rgba[i+3]=limit((ink-4)*14,0,255)
  }
  logoCtx.putImageData(pixels,0,0)
  c.shadowColor='#000';c.shadowBlur=8;c.shadowOffsetY=6
  c.drawImage(logo,307,49,757,269)
  c.restore()
}
function renderHome(){
  if(!titleArt.naturalWidth||!sheet.naturalWidth)return
  if(!homeWall){
    canvas.width=1370;canvas.height=1050
    hall()
    homeWall=document.createElement('canvas')
    homeWall.width=1370;homeWall.height=1050
    homeWall.getContext('2d').drawImage(canvas,0,0)
  }
  c.drawImage(homeWall,0,0)
  for(let i=0;i<2;i++){
    const x=i?1140:230
    halo(x,825,242,hues[i]+'4f')
    c.save();c.translate(x,922);c.scale(3.95,3.95)
    spirit({x:0,y:0,ground:true,facing:i?-1:1},i)
    c.restore()
    const px=i?1244:126
    halo(px,437,123,hues[i]+'7a')
    const bob=5*Math.sin(t*2.4+i)
    c.save();c.translate(px,437+bob);c.scale(1.45,1.45)
    jewel(0,0,i);c.restore()
    for(let j=0;j<16;j++){
      const u=(rand(j*9+i)+t*.095)%1
      const dx=px+(rand(6*j)-.5)*240,dy=600-u*365
      halo(dx,dy,11,'#ffffcc52')
      oval(dx,dy,1.8,1.8,'#fff6b8')
    }
  }
}
function previewMap(g,n){
  if(!n){
    if(stone.naturalWidth)g.drawImage(stone,275,30,1370,1020,0,0,300,170)
    return
  }
  g.save();g.scale(.25,.25)
  const l=levels[n]
  g.fillStyle='#242708';g.fillRect(0,0,1200,680)
  for(const [x,y,w] of l.ledges){
    g.fillStyle='#968546';g.fillRect(x,y,w,33)
    g.fillStyle='#bfb16b';g.fillRect(x,y,w,5)
  }
  for(const [x,y,w,i] of l.pools){
    g.fillStyle=hues[i];g.fillRect(x,y-5,w,25)
  }
  for(const [x,y,i] of l.gems){
    g.fillStyle=hues[i];g.beginPath();g.moveTo(x-22,y-12);g.lineTo(x+22,y-12);g.lineTo(x,y+18);g.fill()
  }
  for(const [i,[x,y]] of l.doors.entries()){
    g.strokeStyle=hues[i];g.lineWidth=9;g.strokeRect(x-29,y-70,58,70)
  }
  for(const [x,y,a,b] of l.gates||[]){
    g.fillStyle='#ffc420';g.fillRect(x-28,y-16,56,16);g.fillRect(a-7,b-119,14,119)
  }
  g.restore()
}

let home=true,previous=null,remoteTap=0,clock=0
const physical=new Set()
let prior=null,blendAt=0
function acceptSnapshot(next){
  prior=state.level===next.level&&next.ticks>=state.ticks&&next.deaths===state.deaths&&next.reset===0?state:null
  blendAt=performance.now()
  if(next.level===state.level&&next.ticks>state.ticks){
    if(state.deaths!==next.deaths){tone(95,.38);notify('Try again ? Crystals saved',1.4)}
    else if(state.gems!==next.gems)tone(810)
    else if(state.locks!==next.locks||state.lever!==next.lever)tone(360,.28)
    else if(next.players.some((p,i)=>state.players[i].ground&&p.vy< -380))tone(240,.1)
  }
  state=next
}
function visualState(now){
  if(role!=='guest'||!prior||state.paused||state.won||state.reset||prior.reset)return state
  const alpha=limit((now-blendAt)/33,0,1)
  if(alpha===1)return state
  const mix=(a,b)=>a+(b-a)*alpha
  const copy={...state}
  for(const k of ['crate','purple','yellow'])if(!state.level)copy[k]=mix(prior[k],state[k])
  copy.players=state.players.map((p,i)=>{
    const q=prior.players[i]
    return {...p,x:mix(q.x,p.x),y:mix(q.y,p.y)}
  })
  return copy
}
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
  previous=modal.open&&!$('#paused').hidden?'paused':null
  if(id==='choose')updateList()
  $('#save').textContent=home||previous?'Back':'Resume'
  $('#resume').textContent=home||previous?'Back':'Resume'
  $('#paused h2').textContent=role==='guest'?'Game menu':'Paused'
  $('#pauseInfo').textContent=levels[state.level].name+'   /   '+timerText(state.ticks)

  for(const el of modal.querySelectorAll('section'))el.hidden=el.id!==id
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  if(!modal.open)modal.showModal()
  if(id==='paused')$('#continue').focus({preventScroll:true})
  clearKeys()
}
function hide(){
  previous=null;modal.close()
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
  stop();home=true;hide();clearKeys()
  $('#win').hidden=true;$('#remotePause').hidden=true;$('#toast').hidden=true
  state=fresh();shown=''
  canvas.width=1370;canvas.height=1050
  $('#stage').classList.add('forest')
  document.body.classList.add('home')
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  $('#play').focus({preventScroll:true})
}
$('#homeBtn').onclick=$('#finish').onclick=toHome
$('#play').onclick=()=>advance(0)
$('#network').onclick=()=>show('lobby')
$('#how').onclick=()=>show('instructions')
$('#options').onclick=()=>show('prefs')
$('#map').onclick=()=>show('choose')

function clearKeys(){physical.clear();held.fill(0);touch.fill(0);taps.fill(0);sendKeys()}
function advance(n){
  if(role==='guest')return
  state=fresh(n);clearKeys();enterGame();remoteTap=remoteKeys=0;shown='';tone(470)
}
function restart(){
  if(role==='guest')return notify('Fireboy controls level changes.')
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
$('#next').onclick=()=>advance((state.level+1)%levels.length)
const times=levels.map((_,n)=>{
  try{return Number(localStorage.getItem('best-ticks-'+n))||0}catch{return 0}
})
function remember(){
  const n=state.level
  if(!times[n]||state.ticks<times[n]){
    times[n]=state.ticks
    try{localStorage.setItem('best-ticks-'+n,state.ticks)}catch{}
  }
}
levels.forEach((l,n)=>{
  const b=document.createElement('button')
  b.innerHTML='<canvas width="300" height="170"></canvas><span></span><small></small>'
  b.querySelector('span').textContent=title(n)
  b.onclick=()=>advance(n);$('#list').append(b)
})
function updateList(){
  Array.from($('#list').children).forEach((b,n)=>{
    b.classList.toggle('current',!home&&n===state.level)
    b.querySelector('small').textContent=times[n]?'Best '+timerText(times[n]):'Uncleared'
    previewMap(b.querySelector('canvas').getContext('2d'),n)
  })
}
function keyboard(e){
  if(e.type==='keydown')unlock()
  if(e.type==='keydown'&&(e.metaKey||e.altKey||e.ctrlKey))return
  if(modal.open||home)return
  if(e.repeat){if(bind[e.code])e.preventDefault();return}
  if(e.type==='keydown'&&e.code==='Escape'){e.preventDefault();pauseGame();return}
  if(e.type==='keydown'&&e.code==='KeyR'){restart();return}
  if(!bind[e.code])return
  e.preventDefault()
  if(e.type==='keydown')physical.add(e.code)
  else physical.delete(e.code)
  held.fill(0)
  for(const code of physical){
    const [id,k]=bind[code],i=role==='local'?id:role==='host'?0:1
    if(!(fullMask(i)&k)&&e.type==='keydown'&&k===2&&code===e.code)taps[i]|=2
    held[i]|=k
  }
  sendKeys()
}
window.addEventListener('keydown',keyboard)
window.addEventListener('keyup',keyboard)
window.addEventListener('blur',clearKeys)
document.addEventListener('visibilitychange',()=>{
  clearKeys()
  if(document.hidden&&!home&&!state.won&&role==='local'&&!pending&&!modal.open)pauseGame()
})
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
  if(s.won)remember()
  $('#win').hidden=!s.won
  $('#again').hidden=role==='guest'
  $('#quickRestart').hidden=role==='guest'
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
  return s.players.every(p=>p&&['x','y','vx','vy','facing'].every(k=>Number.isFinite(p[k])&&Math.abs(p[k])<5000)&&Math.abs(p.facing)===1&&
    ['walk','stride','air','land','rise','lean'].every(k=>p[k]===undefined||Number.isFinite(p[k])&&Math.abs(p[k])<=10))
}
function sendKeys(){if(role==='guest'&&link?.open)link.send(fullMask(1))}
function stop(msg){
  session++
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
          clearKeys();enterGame()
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
  const dt=limit((now-last)/1000,0,.1);elapsed+=dt;last=now
  const frozen=modal.open&&$('#lobby').hidden||role==='guest'&&state.paused||state.won
  if(!frozen)clock+=dt
  t=prefs.still?0:clock
  if(home){elapsed=0;renderHome();requestAnimationFrame(frame);return}
  if(now>toastUntil)$('#toast').hidden=true
  if(role!=='local'&&now-lastPacket>15000)stop('Connection lost. Local play is ready.')
  while(elapsed>=step){
    elapsed-=step;tick++
    const paused=modal.open&&$('#lobby').hidden&&role!=='guest'
    if(role!=='guest')state.paused=paused
    if(paused){
      remoteTap=0
      if(role==='host'&&link?.open&&tick%10===0)link.send(state)
      continue
    }
    if(role!=='guest'){
      const {gems,deaths,locks,won,lever}=state
      const grounded=state.players.map(p=>p.ground)
      simulate(state,[fullMask(0),role==='host'?(now-lastPacket<800?remoteKeys|remoteTap:0):fullMask(1)])
      remoteTap=0
      if(state.gems!==gems)tone(810)
      else if(state.deaths!==deaths){tone(95,.38);notify('Try again · Crystals saved',1.4)}
      else if(locks!==state.locks||lever!==state.lever)tone(360,.28)
      else if(state.players.some((p,i)=>grounded[i]&&p.vy< -480))tone(240,.1)
      if(state.won&&!won){tone(550);setTimeout(()=>tone(720),120);setTimeout(()=>tone(940),240)}
      if(role==='host'&&link?.open&&tick%2===0&&link.dataChannel?.bufferedAmount<65536)link.send(state)
    }else if(tick%6===0)sendKeys()
    taps.fill(0)
  }
  $('#remotePause').hidden=!(role==='guest'&&state.paused===true)
  refresh();drawLevel(visualState(now));requestAnimationFrame(frame)
}
stop()
if(/^#room=[a-z0-9]{8}$/i.test(location.hash)){
  $('#code').value=location.hash.slice(6).toUpperCase()
  $('#status').textContent='Your private room code is ready. Select Join to connect.'
  show('lobby');history.replaceState(null,'',location.pathname)
}
requestAnimationFrame(frame)

})()