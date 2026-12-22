// Solo campaign. Powers: 0 fire, 1 water, 2 ice, 3 blast.
// Ledges are solid slabs, so every floor has to be crossed before climbing.
const soloLevels=[
  {
    name:'Ember Halls',
    hint:'J throws fire. Melt the ice walls and light every torch to open its gate. Jump to hit the high ones.',
    ledges:[[0,610,1200],[0,460,1050],[150,310,1050],[0,160,1050]],
    walls:[[390,482,44,128,0],[820,332,44,128,0],[460,182,44,128,0],[600,0,44,160,0]],
    targets:[[620,560,0],[760,508,0],[620,368,0],[1165,415,0],[40,265,0],[720,215,0]],
    gates:[[900,482,128,3],[400,332,128,12],[850,182,128,48]],
    gems:[[520,570],[760,420],[1000,270],[330,120]],
    door:[130,160]
  },
  {
    name:'The Clockwork Cistern',
    hint:'Hold K to spray water. Douse the flames, spin the wheels to open gates and fill the cistern to power the lift.',
    ledges:[[0,610,1200],[0,310,1000],[200,160,1000]],
    walls:[[350,332,70,278,1],[700,182,70,128,1],[600,0,70,160,1]],
    targets:[[640,450,1],[950,560,2],[500,235,1]],
    gates:[[800,332,278,1],[330,182,128,4]],
    lifts:[[1020,160,610,310,2]],
    gems:[[520,460],[1100,440],[590,270],[850,120]],
    door:[1090,160]
  },
  {
    name:'Glacier Crossing',
    hint:'Hold L while you walk to freeze a bridge over water. Freeze a geyser to stand on top of it.',
    ledges:[[0,610,1200],[0,460,1050],[400,160,800]],
    pools:[[280,610,280],[690,610,240],[470,460,400],[620,160,340]],
    geysers:[[65,460,130],[250,460,215]],
    gems:[[420,565],[810,565],[670,415],[65,285],[790,115]],
    door:[1110,160]
  },
  {
    name:'The Powder Keep',
    hint:'Space makes a blast that breaks rock. Barrels explode too, so light them with fire from a distance. You need every power here.',
    ledges:[[0,610,1200],[0,460,1050],[150,310,1050],[0,160,1050]],
    pools:[[500,610,240],[520,160,320]],
    walls:[[300,482,60,128,3],[930,482,60,128,3],[820,332,70,128,1],[680,182,60,128,3],[370,0,44,160,0]],
    barrels:[[870,610],[340,310],[480,310],[620,310]],
    targets:[[660,412,0],[520,400,1],[790,262,3]],
    gates:[[400,332,128,3],[900,182,128,4]],
    gems:[[620,565],[600,420],[1000,270],[680,115]],
    door:[120,160]
  }
]
const soloNeeds=[1,18,40,1]
const soloWallHealth=[3,10,0,1]
const soloTile=40
const soloIceTicks=900

function soloHero(x,y,facing){
  return {x,y,vx:0,vy:0,facing,ground:true,walk:0,stride:0,air:0,rise:0,lean:0,turn:0,land:0,
    grace:6,buffer:0,held:false,flight:false,ready:[0,0,0,0],powerKeys:0,queued:0,until:0,cast:0,power:0}
}
function soloStart(index,hero=0){
  const l=soloLevels[index]
  return {
    solo:true,level:index,hero,players:[soloHero(90,610,1)],ticks:0,deaths:0,won:false,reset:0,
    gems:0,open:false,check:[90,610,1],
    shots:[],bursts:[],events:[],
    walls:(l.walls||[]).map(w=>soloWallHealth[w[4]]),
    targets:(l.targets||[]).map(()=>0),
    gates:(l.gates||[]).map(()=>false),
    ice:(l.pools||[]).map(([, ,w])=>Array(Math.ceil(w/soloTile)).fill(0)),
    geysers:(l.geysers||[]).map(()=>false),
    barrels:(l.barrels||[]).map(()=>-1),
    lifts:(l.lifts||[]).map(([, ,y])=>({y,dir:-1,wait:60,on:false}))
  }
}
function soloLit(s,mask){
  return soloLevels[s.level].targets.every((q,j)=>!(mask&1<<j)||s.targets[j]>=soloNeeds[q[2]])
}
function soloSolids(s){
  const l=soloLevels[s.level]
  const list=l.ledges.map(([x,y,w])=>[x,y,w,y===610?70:22])
  ;(l.walls||[]).forEach((w,j)=>{if(s.walls[j]>0&&w[4]!==1)list.push(w)})
  ;(l.gates||[]).forEach(([x,y,h],j)=>{if(!s.gates[j])list.push([x,y,24,h])})
  return list
}
function soloDie(s){
  if(s.reset)return
  s.deaths++;s.reset=33;s.shots=[];s.events.push('death')
}
function soloHitTarget(s,j,kind){
  const type=soloLevels[s.level].targets[j][2]
  const need=soloNeeds[type],match=type===2?1:type
  if(match!==kind||s.targets[j]>=need)return
  if(++s.targets[j]===need)s.events.push('target')
}
function soloExplode(s,x,y,r,deadly){
  const l=soloLevels[s.level],p=s.players[0]
  function reaches(a,b){
    if(y===b)return true
    return !l.ledges.some(([left,top,width])=>{
      const start=(top-y)/(b-y),end=(top+22-y)/(b-y)
      const near=Math.max(0,Math.min(start,end)),far=Math.min(1,Math.max(start,end))
      if(near>=far)return false
      const x1=x+near*(a-x),x2=x+far*(a-x)
      return Math.max(x1,x2)>left&&Math.min(x1,x2)<left+width
    })
  }
  s.bursts.push({x,y,r,age:0});s.events.push('blast')
  ;(l.walls||[]).forEach(([a,b,w,h,kind],j)=>{
    const dx=x-Math.max(a,Math.min(a+w,x)),dy=y-Math.max(b,Math.min(b+h,y))
    if(kind===3&&s.walls[j]&&Math.hypot(dx,dy)<r&&reaches(x-dx,y-dy)){s.walls[j]=0;s.events.push('break')}
  })
  ;(l.targets||[]).forEach(([a,b],j)=>{if(Math.hypot(a-x,b-y)<r+20&&reaches(a,b))soloHitTarget(s,j,3)})
  ;(l.barrels||[]).forEach(([a,b],j)=>{
    if(s.barrels[j]===-1&&Math.hypot(a-x,b-28-y)<r&&reaches(a,b-28))s.barrels[j]=deadly?14:50
  })
  if(deadly&&Math.hypot(p.x-x,p.y-38-y)<95&&reaches(p.x,p.y-38))soloDie(s)
}
function soloCast(s,p,keys){
  p.cast=Math.max(0,p.cast-1)
  const held=keys&240,pressed=held&~p.powerKeys
  p.powerKeys=held
  if(pressed){p.queued=pressed;p.until=s.ticks+8}
  const wanted=(s.ticks<=p.until&&p.queued)||(held&(16<<p.power))||held
  if(!wanted)return
  const power=[16,32,64,128].findLastIndex(bit=>wanted&bit)
  if(s.ticks<p.ready[3]||s.ticks<p.ready[power])return
  p.queued=0;p.power=power;p.cast=12;p.ready[power]=s.ticks+[16,4,9,43][power]
  if(power===3)return soloExplode(s,p.x,p.y-38,125,false)
  const [speed,lift]=[[660,0],[580,-90],[430,160]][power],low=keys&8
  s.shots.push({kind:power,x:p.x+p.facing*12,y:p.y-42,vx:p.facing*speed*(low?.7:1),vy:low?speed*.7:lift,life:100})
  if(power!==1||s.ticks%3===0)s.events.push(['fire','water','ice'][power])
}
function soloShotHit(s,q,oldY,solids){
  const l=soloLevels[s.level],inside=(x,y,w,h)=>q.x>x-6&&q.x<x+w+6&&q.y>y-6&&q.y<y+h+6
  for(let j=0;j<s.targets.length;j++){
    const [x,y,type]=l.targets[j]
    if(s.targets[j]<soloNeeds[type]&&Math.hypot(q.x-x,q.y-y)<34){
      if((type===2?1:type)!==q.kind)continue
      soloHitTarget(s,j,q.kind);return true
    }
  }
  if(q.kind===0)for(let j=0;j<s.barrels.length;j++){
    const [x,y]=l.barrels[j]
    if(s.barrels[j]===-1&&Math.abs(q.x-x)<26&&q.y>y-64&&q.y<y){s.barrels[j]=24;return true}
  }
  if(q.kind===2)for(let j=0;j<s.geysers.length;j++){
    const [x,y,h]=l.geysers[j]
    if(!s.geysers[j]&&inside(x-24,y-h,48,h)){s.geysers[j]=true;s.events.push('freeze');return true}
  }
  if(q.kind===2)for(let j=0;j<s.ice.length;j++){
    const [x,y,w]=l.pools[j]
    if(q.x>=x&&q.x<x+w&&oldY<=y&&q.y>=y-14){
      const at=Math.floor((q.x-x)/soloTile)
      for(let k=Math.max(0,at-1);k<=Math.min(s.ice[j].length-1,at+1);k++)s.ice[j][k]=soloIceTicks
      s.events.push('freeze');return true
    }
  }
  for(let j=0;j<s.walls.length;j++){
    const [x,y,w,h,kind]=l.walls[j]
    if(!s.walls[j]||!inside(x,y,w,h))continue
    if(kind===q.kind){if(!--s.walls[j])s.events.push(kind?'douse':'melt');return true}
    if(kind!==1)return true
  }
  return solids.some(b=>inside(...b))
}
function soloShots(s){
  const solids=soloSolids(s)
  s.shots=s.shots.filter(q=>{
    const oldY=q.y
    q.vy+=[0,520,900][q.kind]/60
    q.x+=q.vx/60;q.y+=q.vy/60
    return --q.life>0&&q.x>0&&q.x<1200&&q.y<680&&!soloShotHit(s,q,oldY,solids)
  })
}
function soloWorld(s){
  const l=soloLevels[s.level],p=s.players[0]
  s.bursts=s.bursts.filter(b=>++b.age<30)
  s.ice.forEach(row=>row.forEach((n,k)=>{if(n)row[k]--}))
  s.barrels.forEach((n,j)=>{
    if(n>0&&--s.barrels[j]===0)soloExplode(s,l.barrels[j][0],l.barrels[j][1]-28,175,true)
  })
  s.gates.forEach((open,j)=>{
    if(!open&&soloLit(s,l.gates[j][3])){s.gates[j]=true;s.events.push('gate')}
  })
  s.lifts.forEach((q,j)=>{
    const [x,w,low,high,mask]=l.lifts[j]
    q.on=soloLit(s,mask)
    if(!q.on)return
    if(q.wait>0){q.wait--;return}
    const old=q.y
    q.y=Math.max(high,Math.min(low,q.y+q.dir*2))
    if(p.ground&&Math.abs(p.y-old)<3&&p.x>x-10&&p.x<x+w+10)p.y=q.y
    if(q.y===high||q.y===low){q.dir*=-1;q.wait=110}
  })
}
function soloMove(s,p,keys){
  const l=soloLevels[s.level],dir=(keys&4?1:0)-(keys&1?1:0)
  if(dir)p.facing=dir
  const goal=dir*300,push=dir?(p.ground?42:30):(p.ground?36:16)
  p.vx+=Math.max(-push,Math.min(push,goal-p.vx))
  p.buffer=keys&2&&!p.held?8:Math.max(0,p.buffer-1)
  p.held=!!(keys&2)
  p.grace=p.ground?7:Math.max(0,p.grace-1)
  if(p.buffer&&p.grace){p.vy=-823;p.ground=false;p.buffer=p.grace=0;s.events.push('jump')}
  const solids=soloSolids(s),half=14,tall=76
  p.x=Math.max(17,Math.min(1183,p.x+p.vx/60))
  for(const [x,y,w,h] of solids){
    if(p.y<=y||p.y-tall>=y+h||p.x+half<=x||p.x-half>=x+w)continue
    p.x=p.x<x+w/2?x-half:x+w+half;p.vx=0
  }
  const oldY=p.y
  p.vy=Math.min(1000,p.vy+1840/60)
  p.y+=p.vy/60;p.ground=false
  let slab=false
  for(const [x,y,w,h] of solids){
    if(p.y<y||p.y-tall>=y+h||p.x+half<=x||p.x-half>=x+w)continue
    if(p.vy>=0&&oldY<=y+1){p.y=y;p.vy=0;p.ground=slab=true}
    else if(p.vy<0){p.y=y+h+tall;p.vy=0}
  }
  if(p.y<tall){p.y=tall;p.vy=Math.max(0,p.vy)}
  const tops=s.lifts.map((q,j)=>[l.lifts[j][0],q.y,l.lifts[j][1]])
  s.geysers.forEach((on,j)=>{if(on)tops.push([l.geysers[j][0]-48,l.geysers[j][1]-l.geysers[j][2],96])})
  for(const [x,y,w] of tops)if(p.vy>=0&&oldY<=y+3&&p.y>=y&&p.x>x-10&&p.x<x+w+10){p.y=y;p.vy=0;p.ground=true;slab=false}
  // A checkpoint must remain safe after ice thaws or a wall disappears.
  if(slab&&p.y<s.check[1]&&l.ledges.some(([x,y,w])=>y===p.y&&p.x>=x&&p.x<=x+w)
    &&!l.pools?.some(([x,y,w])=>y===p.y&&p.x>=x&&p.x<=x+w)
    &&!l.walls?.some(([x,y,w,h,kind],j)=>kind===1&&s.walls[j]&&p.y===y+h&&p.x>=x&&p.x<=x+w))
      s.check=[p.x,p.y,p.facing]
}
function soloHazards(s,p){
  const l=soloLevels[s.level]
  s.ice.forEach((row,j)=>{
    const [x,y,w]=l.pools[j]
    if(!p.ground||p.y!==y||p.x<x+6||p.x>x+w-6)return
    const near=[-14,0,14].some(d=>row[Math.floor((p.x+d-x)/soloTile)]>0)
    if(!near)soloDie(s)
  })
  s.walls.forEach((n,j)=>{
    const [x,y,w,h,kind]=l.walls[j]
    if(n&&kind===1&&p.x>x&&p.x<x+w&&p.y>y&&p.y-66<y+h)soloDie(s)
  })
}
function soloAnimate(p){
  const speed=Math.abs(p.vx),ease=(a,b,k)=>a+(b-a)*k
  p.stride=(p.stride+(p.ground?speed/60/13:0))%(Math.PI*2)
  if(!p.ground)p.flight=true
  if(p.ground&&p.flight){p.land=8;p.flight=false}
  else p.land=Math.max(0,p.land-1)
  p.turn=ease(p.turn,p.cast&&p.power<3?p.facing:speed>105?Math.sign(p.vx):0,.66)
  p.walk=ease(p.walk,p.ground?Math.min(1,speed/220):0,.32)
  p.lean=ease(p.lean,p.vx/300,.26)
  p.air=ease(p.air,p.ground?0:1,.4)
  p.rise=ease(p.rise,p.ground?0:Math.max(-1,Math.min(1,-p.vy/330)),.28)
}
function soloTick(s,mask){
  if(s.won)return
  s.events=[]
  if(s.reset){
    s.ticks++
    s.bursts=s.bursts.filter(b=>++b.age<30)
    if(!--s.reset){
      s.players=[soloHero(...s.check)]
      s.players[0].held=!!(mask&2)
    }
    return
  }
  if(s.ticks||mask)s.ticks++
  const l=soloLevels[s.level],p=s.players[0]
  soloWorld(s)
  if(s.reset)return
  soloMove(s,p,mask)
  soloCast(s,p,mask)
  soloShots(s)
  soloHazards(s,p)
  soloAnimate(p)
  if(s.reset)return
  l.gems.forEach(([x,y],j)=>{
    if(!(s.gems&1<<j)&&Math.hypot(p.x-x,p.y-40-y)<46){s.gems|=1<<j;s.events.push('gem')}
  })
  s.open=s.gems===(1<<l.gems.length)-1
  if(s.open&&p.ground&&p.y===l.door[1]&&Math.abs(p.x-l.door[0])<30){s.won=true;s.events.push('win')}
}
if(typeof module!=='undefined')module.exports={soloLevels,soloStart,soloTick,soloLit,soloNeeds,soloWallHealth,soloTile,soloIceTicks}
