(()=>{
const forestLevel={
  name:'Forest Temple',
  hint:'Jump the pools. Walk into the lever to lower the yellow lift.',
  gems:[[995,970,0],[1277,970,1],[536,492,0],[1099,529,1],[351,228,1],[681,120,0],[1109,195,1],[965,195,0]],
  doors:[[1435,242],[1557,242]],
  pools:[[918,1017,153,0],[1194,1017,147,1],[1131,806,147,2]]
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
function steering(p,keys,speed=248){
  const dir=Number(!!(keys&4))-Number(!!(keys&1))
  if(dir)p.facing=dir
  let change=p.ground?(speed===300?22:35):15
  if(dir)change=p.vx*dir<0?23:p.ground?(speed===300?14:7):12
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
function basinDepth(x,left,width){
  return limit(Math.min(x-left,left+width-x)*.8,0,19)
}
function baseHeight(x){
  return 1017+basinDepth(x,918,153)+basinDepth(x,1194,147)
}
function terrain(s){
  const bridge=x=>ramp(x,873,943,735,806)
  const middle=x=>ramp(x,975,1011,560,595)
  const roof=x=>ramp(x,766,835,171,242)
  return [
    ['base',305,1615,baseHeight,()=>1080],
    ['step',1520,1615,()=>909,()=>1080],
    ['start',305,730,()=>877,()=>910],
    ['bridge',305,1440,bridge,x=>bridge(x)+33],
    ['middle',447,1615,middle,x=>middle(x)+33],
    ['high',305,1470,upper,x=>upper(x)+33],
    ['perch',305,483,()=>278,()=>420],
    ['shelf',646,1615,roof,x=>x>696&&x<770?347:roof(x)+34],
    ['yellow',305,447,()=>s.yellow,()=>s.yellow+33],
    ['purple',1470,1615,()=>s.purple,()=>s.purple+33],
    ['crate',s.crate-34,s.crate+34,()=>upper(s.crate)-68,()=>upper(s.crate)]
  ]
}
function forestBody(s,p,key){
  const oldX=p.x,oldY=p.y,wasOn=p.on
  const jumped=steering(p,key)
  if(jumped){
    // The crate gives the extra height needed to clear the shelf.
    p.vy=p.on==='crate'?-568:-442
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
      const target=limit(s.crate+(nx-s.crate+(fromRight?-48:48))*.59,517,1360)
      const blocked=s.players.some(q=>{
        if(q===p)return false
        if(q.on!=='crate')return q.y>upper(target)-68&&q.y<upper(target)+64&&Math.abs(q.x-target)<48&&Math.abs(q.x-target)<Math.abs(q.x-s.crate)
        if(target>620&&target<850)return true
        const cx=q.x+target-s.crate,feet=upper(target)-68
        return terrain(s).some(([part,a,b,floor,ceiling])=>{
          if(part==='crate'||cx+HALF<=a||cx-HALF>=b)return false
          return [cx-HALF,cx,cx+HALF].some(u=>{
            const at=limit(u,a,b)
            return feet>floor(at)&&feet-HEIGHT<ceiling(at)
          })
        })
      })
      const push=blocked?0:target-s.crate
      for(const q of s.players)if(q.on==='crate'){
        q.x+=push
        q.y+=upper(s.crate+push)-upper(s.crate)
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
  p.vy=Math.min(820,p.vy+820/60)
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
  if(land==='bridge'&&Math.abs(nx-610)<32&&(wasOn!=='bridge'||Math.abs(oldX-610)>=32)&&nx!==oldX)s.lever=nx<oldX
}
function forestTick(s,inputs){
  if(s.won)return
  if(s.reset>0){
    s.ticks++
    if(!--s.reset){
      const old=s.players
      const {ticks,deaths,gems}=s
      Object.assign(s,forestStart(),{ticks,deaths,gems})
      s.players.forEach((p,i)=>p.held=old[i].held)
    }
    return
  }
  if(s.ticks||inputs.some(Boolean))s.ticks++
  s.handle=limit((s.handle||0)+(s.lever?.14:-.14),0,1)
  const button=(x,on)=>s.players.some(p=>p.on===on&&Math.abs(p.x-x)<44)
  s.pressed=(button(658,'middle')?1:0)|(button(1371,'high')?2:0)
  for(const [id,goal] of [['yellow',s.lever?675:560],['purple',s.pressed?595:456]]){
    const rate=id==='yellow'?1.2:1.5
    let delta=limit(goal-s[id],-rate,rate)
    const left=id==='yellow'?305:1470,right=id==='yellow'?447:1615
    for(const p of s.players){
      if(id==='yellow'&&p.on===id&&s.yellow===560&&delta>0&&p.x+HALF>right)p.on='middle'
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
    for(const [x,y,w,type] of forestLevel.pools){
      if(type===i||!p.ground||p.y<y||p.y>y+20||p.x<=x||p.x>=x+w)continue
      s.deaths++;s.reset=30;s.lost=i;return
    }
    forestLevel.gems.forEach(([x,y,type],j)=>{
      if(type===i&&Math.hypot(p.x-x,p.y-44-y)<47)s.gems|=1<<j
    })
  }
  s.won=s.gems===255&&s.players.every((p,i)=>Math.abs(p.x-forestLevel.doors[i][0])<37&&p.on==='shelf')
}
if(typeof module!=='undefined')module.exports={forestLevel,forestStart,forestTick,steering,terrain,baseHeight}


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
function animate(p,keys){
  const moving=Math.abs(p.vx)
  p.stride=((p.stride||0)+(p.ground?moving/60/12.4:0))%(Math.PI*2)
  if(!p.ground)p.flight=true
  if(p.ground&&p.flight){p.land=8;p.flight=false}
  else p.land=Math.max(0,(p.land||0)-1)
  const approach=(a,b,k)=>a+(b-a)*k
  const turning=(keys&5)===1||(keys&5)===4
  const turn=p.push||turning&&moving?p.facing:moving>105?Math.sign(p.vx):0
  p.turn=approach(p.turn||0,turn,.66)
  p.walk=approach(p.walk||0,p.ground?Math.min(1,moving/220):0,.32)
  p.lean=approach(p.lean||0,p.vx/300,.26)
  p.air=approach(p.air||0,p.ground?0:1,.4)
  p.rise=approach(p.rise||0,p.ground?0:Math.max(-1,Math.min(1,-p.vy/380)),p.ground?.54:.48)
}

function simulate(s,inputs){
  if(s.won)return
  simulateStep(s,inputs)
  s.players.forEach((p,i)=>animate(p,inputs[i]))
}
function simulateStep(s,inputs){
  if(s.level===0)return forestTick(s,inputs)
  if(s.won)return
  const l=levels[s.level]
  if(s.reset>0){
    s.ticks++
    if(!--s.reset){
      const old=s.players
      s.players=fresh(s.level).players
      for(let i=0;i<2;i++)s.players[i].held=old[i].held
      s.pressed=0
    }
    return
  }
  if(s.ticks||inputs.some(Boolean))s.ticks++
  const previouslyOpen=s.pressed
  s.pressed=0
  const gates=l.gates||[]
  gates.forEach(([x,y,gx,gy],j)=>{
    const occupied=(previouslyOpen&1<<j)&&s.players.some(p=>Math.abs(p.x-gx)<28&&p.y<=gy+38&&p.y>=gy-218)
    if(occupied||s.players.some(p=>Math.abs(p.x-x)<36&&p.ground&&p.y===y))s.pressed|=1<<j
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
        if((p.x-gx)*d>=16 && (oldX-gx)*d<28)s.locks|=1<<j
      }else if(Math.abs(p.x-gx)<28){
        p.x=gx+(oldX<gx?-28:28);p.vx=0
      }
    })
    for(const [x,y,w,type] of l.pools){
      if(i!==type && p.ground&&p.y===y&&p.x>x+3&&p.x<x+w-3){
        s.deaths++;s.reset=33;s.lost=i;return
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
function gate([x,y,gx,gy],idx,s){
  const up=(s.locks|s.pressed)&1<<idx,locked=s.locks&1<<idx
  switchPlate(x,y,up)
  label(locked?'\u2713':String(idx+1),x,y-22,16,locked?'#bde897':'#ffdc6e')
  const h=Math.min(136,gy-32)
  if(!up){
    portcullis(gx-12,gy-h,h)
    label(String(idx+1),gx,gy-h+24,17,'#ffe893')
  }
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
function paint(s){
  const l=levels[s.level]
  if(!ruinsBackdrop(l,s.level))return
  roomTime(s)
  const open=s.gems===(1<<l.gems.length)-1&&s.locks===(1<<(l.gates||[]).length)-1
  dust(s)
  l.doors.forEach(([x,y],i)=>exitDoor(x,y,i,open))
  l.gems.forEach((a,i)=>{if(!(s.gems&1<<i))jewel(...a)})
  l.gates?.forEach((a,i)=>gate(a,i,s))
  s.players.forEach((p,i)=>{
    if(s.reset&&s.lost===i){vapor(p,s.reset);return}
    const fluid=l.pools.find(([x,y,w,type])=>i===type&&p.ground&&p.y===y&&p.x>x&&p.x<x+w)
    spirit(fluid?{...p,y:p.y+basinDepth(p.x,fluid[0],fluid[2])}:p,i)
    if(!s.ticks)label(i?'WATERGIRL':'FIREBOY',p.x,p.y-99,13,light[i])
  })
  l.pools.forEach(a=>pool(...a))
}

// Game poses use the feet as the origin. The head follows travel independently
// of the leg cycle so a short hop doesn't restart the running animation.
const ink='#130e0a'
function outline(fill,width=1.75){
  c.fillStyle=fill;c.fill()
  c.strokeStyle=ink;c.lineWidth=width;c.stroke()
}
function roundPart(x,y,w,h,color,angle=0,width=1.65){
  c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);outline(color,width)
}
function limb(x,y,mx,my,tx,ty,color,width){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,tx,ty)
  c.lineWidth=width+2.8;c.strokeStyle=ink;c.stroke()
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function flame(side,pitch,wave){
  c.save()
  c.rotate(-side*Math.PI/2+pitch)
  c.beginPath();c.moveTo(-22,-5)
  c.quadraticCurveTo(-23,-15,-19,-25+wave)
  c.quadraticCurveTo(-18,-18,-15,-14)
  c.bezierCurveTo(-15,-23,-7+wave,-24,-12+wave,-37)
  c.quadraticCurveTo(-3,-32,-2,-20)
  c.quadraticCurveTo(5,-25,4-wave,-42)
  c.quadraticCurveTo(14,-31,14,-15)
  c.quadraticCurveTo(18,-19,18,-26-wave)
  c.bezierCurveTo(25,-12,25,8,16,16)
  c.bezierCurveTo(3,29,-23,21,-22,-5)
  c.closePath();outline('#ff3605',2)
  c.beginPath();c.moveTo(-19,-7)
  c.quadraticCurveTo(-18,-16,-14,-8)
  c.quadraticCurveTo(-8,-12,-9+wave,-24)
  c.quadraticCurveTo(-2,-19,-1,-11)
  c.quadraticCurveTo(8,-17,7-wave,-28)
  c.quadraticCurveTo(14,-17,11,-6)
  c.quadraticCurveTo(18,-9,18,-15)
  c.bezierCurveTo(30,27,-23,35,-19,-7)
  c.fillStyle='#f60700';c.fill()
  if(!prefs.still){
    const u=(t*2.6)%1
    if(u<.6){
      c.globalAlpha*=1-u/.6
      oval(4+wave*2,-44-u*14,1.6,3.1,'#ff5904',wave*.16)
    }
  }
  c.restore()
}
function ponytail(side,rise,fall,wave){
  const length=Math.max(side,fall)
  c.save()
  c.translate((-10-8*fall+5*rise)*side,-18+side*(5+10*fall-3*rise))
  c.rotate((1-side)*1.42*fall+side*(1.07*fall-.79*rise)+wave*.061)
  if(length>.04){
    c.scale(length,.55+.45*length)
    c.beginPath();c.moveTo(1,1)
    c.bezierCurveTo(-13,-1,-20,-19+wave,-47,-10+wave)
    c.bezierCurveTo(-30,-5,-30,21+wave,-11,8)
    c.quadraticCurveTo(-4,2,1,1);c.closePath()
    outline('#00bffe',1.9)
    c.beginPath();c.moveTo(-38,-11+wave)
    c.quadraticCurveTo(-27,-10,-28,5+wave)
    c.quadraticCurveTo(-21,11,-17,9)
    c.quadraticCurveTo(-16,-4,-21,-8+wave)
    c.fillStyle='#8eeaff';c.fill()
  }
  c.restore()
  if(side<.96&&fall<.55){
    roundPart(0,-20,10*(1-side)+1,10*(1-side)+1,'#00c4ff')
    oval(-2,-25,4*(1-side),2*(1-side),'#aff9ff')
    c.beginPath();c.moveTo(-16,7);c.lineTo(-20,23);c.lineTo(-6,15);c.closePath();outline('#00bdff')
  }
}
function fringe(side,up){
  c.save();c.translate(9*side,up?-3:0)
  c.beginPath();c.moveTo(-1,-19)
  c.bezierCurveTo(-11,-26,-22-8*side,-17,-25-7*side,-5)
  c.quadraticCurveTo(-6-5*side,-5,0,-16)
  c.quadraticCurveTo(6,-6,24-7*side,-5)
  c.quadraticCurveTo(17-7*side,-25,0,-19)
  c.closePath();outline('#00c0fb',1.8)
  oval(-12-3*side,-14,5.7,4.2,'#9cecfe',-.66)
  oval(8-2*side,-14,4.5,3.6,'#9cecfe',.77)
  c.restore()
}
function face(i,side,blink,look,up){
  c.save();c.translate(0,up?(i?-4:-14):look*11);c.scale(1,up?.82:1-.28*look)
  for(const j of [-1,1]){
    const size=j===1?1:1-side
    if(size<.15)continue
    const x=j*7.35+side*(j===1?4:15),y=-2
    c.save();c.translate(x,y);c.scale(size,blink)
    if(i){
      c.beginPath();c.moveTo(-4.5,3);c.bezierCurveTo(-5,-7,5,-7,4.5,3)
      c.quadraticCurveTo(0,2,-4.5,3);outline('#9bffff',1.55)
    }else roundPart(0,0,j===1?4.3:5,j===1?4:4.7,'#ffe71c',0,1.6)
    oval(side,0,1.23,1.42,ink);c.restore()
  }
  c.beginPath();c.moveTo(-6+16*side,10-side)
  c.quadraticCurveTo(1+13*side,14-side,7+9*side,8+4*side)
  c.strokeStyle=ink;c.lineWidth=1.9;c.stroke()
  c.restore()
}
function spirit(p,i){
  const still=prefs.still,walk=p.walk||0,phase=p.stride||0
  const turn=limit(p.turn??((p.lean||0)*2),-1,1)
  const side=Math.abs(turn),direction=side<.04?1:Math.sign(turn)
  const rise=p.rise||0,air=p.air||0,fall=Math.max(0,-rise)
  const wave=still?0:Math.sin(t*12+i*2)*1.6+Math.sin(t*19)*.7
  const land=still?0:Math.max(0,((p.land||0)-3)/5)*.66
  const bob=still?0:Math.abs(Math.sin(phase))*walk*.68+Math.sin(t*4+i)*.75*(1-walk)
  const frontAir=air*(1-side)
  const hip=-10+land*2-bob*.5-1.4*walk-2.7*frontAir,skin=i?'#02b4ed':'#e20701'
  c.save();c.translate(p.x,p.y);c.scale(direction,1)
  c.lineCap='round';c.lineJoin='round'
  if(p.ground)oval(0,0,13,2.7,'#0006')
  halo(0,-39,65,hues[i]+'a2')
  const swing=Math.sin(phase)*walk
  for(const j of [-1,1]){
    const lift=Math.max(0,j*Math.cos(phase))*walk
    const foot=j*(3.4*(1-side)+6.3*swing)+side*air*(j>0?2:-7)-lift*6
    const tuck=side*air*(j===1?1:6)
    limb(j*2*(1-side),hip,foot*.45+side*(3+lift*5+air*2),hip+3,foot,-2.5-lift*7-tuck,skin,3.5)
  }
  const chest=hip-10+1.8*land,lean=side*(p.push?5:2)
  limb(lean,chest,lean,hip,0,hip,skin,9-side*4)
  for(const j of [-1,1]){
    const casting=p.cast>0&&j===1
    const x=lean+j*(4-side*3),reach=casting?18:p.push?13:j*((1-side)*(4+air*1.5)-Math.sin(phase-.34)*walk*6)-air*side*5
    limb(x,chest,x+reach*.6,chest+4,x+reach,chest+(casting?-3:p.push?1:8)-air*(1+3*side)-Math.abs(swing)*2,skin,2.7)
  }
  c.translate(lean+side*1.5,chest-20-bob*.5+land)
  const pitch=limit(-rise*(i?.79:1.16)*side,-1.08,1.18)
  const drop=Math.min(1,fall*(1.87-.87*side))
  // The front-facing upstroke is a separate pose. Only the flame points down.
  const up=!still&&side<.14&&air>.84&&rise>.39&&p.vy< -100
  if(i&&!up)ponytail(side,Math.max(0,rise),drop,wave)
  if(!i)flame(side,up?Math.PI:pitch,wave)
  c.rotate(pitch)
  if(i){
    roundPart(0,0,20.4,20.5,'#00bfff',0,2)
    oval(-11,10,3.2,2.2,'#81e9ff',.75)
    fringe(side,up)
  }
  const blink=still?1:limit(Math.abs(((t+i*1.71)%4.3)-3.73)*21,.12,1)
  face(i,side,blink,(1-side)*drop,up)
  c.restore()
}

const ruins=new Image()
ruins.src='ruins.png'
let foliage,stones,scenery,sceneryLevel
const roomLooks=[
  ['#1714000b',1.2],['#20270014',1.45],['#6a370018',.74],
  ['#00334418',.97],['#1d11001a',.85],['#10260017',1.63],
  ['#6016001b',.87],['#08282822',1.21],['#12323620',.78],['#4316031a',.68]
]
// The source is the supplied temple frame. Keep the original brush marks
// when separating the trailing foliage from the stone it grows over.
function materialLayers(){
  function layer(ivy){
    const sheet=document.createElement('canvas')
    sheet.width=ruins.width;sheet.height=ruins.height
    const g=sheet.getContext('2d')
    g.drawImage(ruins,0,0)
    const img=g.getImageData(0,0,sheet.width,sheet.height),d=img.data
    for(let k=0;k<d.length;k+=4){
      const [r,v,b]=[d[k],d[k+1],d[k+2]]
      const leaf=v>r+13&&v>b+8
      if(ivy?!leaf:!leaf&&r<59&&v<60&&b<22)d[k+3]=0
    }
    g.putImageData(img,0,0)
    return sheet
  }
  stones=layer(false);foliage=layer(true)
}
function relief(src,sx,sy,w,h,x,y,dw,dh,flip=false){
  if(!flip){c.drawImage(src,sx,sy,w,h,x,y,dw,dh);return}
  c.save();c.translate(x+dw,y);c.scale(-1,1);c.drawImage(src,sx,sy,w,h,0,0,dw,dh);c.restore()
}
const clusters=[
  [170,96,40,35],[302,89,48,39],[480,449,72,40],[642,448,76,42],
  [235,449,45,39],[371,440,68,48],[78,444,76,48],[620,101,56,47],
  [395,314,92,59],[769,304,70,64],[484,91,63,38],[483,346,40,32]
]
function ivy(idx,x,y,size=1,flip=false){
  const [a,b,w,h]=clusters[idx]
  relief(foliage,a,b,w,h,x,y,w*size,h*size,flip)
}
function weatheredWall(w,h,look){
  const sw=208,sh=108,scale=w===1370?1.48:1.13
  const tw=Math.round(sw*scale),th=Math.round(sh*scale)
  for(let y=0;y<h;y+=th)for(let x=0;x<w;x+=tw){
    relief(ruins,321,150,sw,sh,x,y,tw,th,(x/tw+y/th)%2===1)
  }
  box(0,0,w,h,roomLooks[look][0])
}
const courses=[[145,96,130],[220,96,151],[483,96,133],[90,454,149],[235,454,177],[434,454,168],[581,454,137],[4,611,106],[667,611,102]]
function ashlar(points,seed){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
  c.save();c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.lineJoin='round'
  c.shadowColor='#050500bd';c.shadowOffsetY=4;c.shadowBlur=6
  c.fillStyle='#494219';c.fill();c.shadowColor='transparent'
  c.strokeStyle='#100f03';c.lineWidth=2.4;c.stroke();c.clip()
  const rows=Math.max(1,Math.round((bottom-top)/29)),height=(bottom-top)/rows
  for(let row=0;row<rows;row++){
    const y=top+row*height
    let n=row*5+seed
    for(let x=left-13-(row%2)*62;x<right;){
      const bare=row&&top===610
      const [u,v,width]=bare?[[219,97,87],[22,611,84],[535,97,83],[692,612,68]][n%4]:courses[(n*7+3)%courses.length]
      const span=Math.round(width*(1.03+.18*(n%3)))
      relief(ruins,u,v,width,24,x,y,span,height+1,n%2!==0)
      x+=span-1;n++
    }
    if(row)box(left,y,right-left,1.5,'#21170477')
    if(row&&top===610)box(left,y,right-left,height,'#140f047a')
  }
  c.restore()
}
function masonry(x,y,w,h,k){
  const left=x>0,right=x+w<1200,a=x+w
  const chip=right?Math.min(13,h*.45):0
  ashlar([[x,y],[a,y],[a,y+h*.37],[a-chip,y+h-1],[a-46,y+h],[a-52,y+h-3],
    [a-59,y+h],[x+34,y+h],[x+27,y+h-2],[x+(left?8:0),y+h],[x,y+h-(left?8:0)]],k)
  for(let dx=36+k%4*34;dx<w-32;dx+=227){
    const at=x+dx
    c.beginPath();c.moveTo(at,y+.5);c.lineTo(at-3,y+6);c.lineTo(at+2,y+9)
    c.lineTo(at-2,y+15);c.moveTo(at+2,y+9);c.lineTo(at+7,y+7)
    c.strokeStyle='#231b0bce';c.lineWidth=1.3;c.stroke()
  }
}
function surround(w,h,look){
  const dense=roomLooks[look][1]
  for(let i=0;i<2;i++){
    const x=i?w-20:0
    for(let y=0,j=0;y<h;y+=148,j++){
      const u=j%2?1:840
      relief(ruins,u,128,15,146,x,y,20,149,i===0)
      if(j%2===look%2)ivy((j+look)%7,x-9,y+42,.74,!!i)
    }
  }
  for(let x=0;x<w;x+=218)relief(ruins,21,0,198,11,x,0,219,13)
  for(let n=0;n<4*dense;n++){
    ivy((look+n)%7,37+(n*283+look*53)%(w-110),-12,1.1,n%2===0)
  }
  // Recessed corner buttresses sit behind the contact surfaces.
  c.save();c.globalAlpha=.84
  for(const side of [0,1]){
    const wide=side?(look%3===1?108:look===8?106:79):look===8?42:64
    const x=side?w-wide:0
    relief(stones,724,204,118,162,x,h-70-wide*1.32,wide,wide*1.33,!side)
    if(side&&look===8)ivy(9,x+25,h-143,1.18)
    if((look+side)%2===0&&look!==0&&look!==8)relief(stones,724,204,118,162,x,153-wide*.93,wide,wide*.98,!side)
  }
  c.restore()
}
function pendant(x,y,w,h){
  c.beginPath();c.moveTo(x,y)
  c.lineTo(x+w,y);c.lineTo(x+w*.68,y+h*.32);c.lineTo(x+w*.38,y+h);c.closePath()
  outline('#83a6a2',1)
  poly('#cadbc6',x+1,y,x+w*.35,y+2,x+w*.38,y+h*.72)
}
function chain(x,top,bottom){
  c.drawImage(ruins,259,143,23,24,x-12,top-11,24,25)
  for(let y=top+13;y<bottom;y+=25){
    const h=Math.min(25,bottom-y)
    c.drawImage(ruins,265,179,11,h,x-5,y,11,h)
  }
}
function tendril(x,y,length,dir){
  c.save();c.translate(x,y);c.scale(dir,1)
  c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(2,length*.19,21,length*.31,12,length*.55)
  c.quadraticCurveTo(5,length*.83,18,length)
  c.strokeStyle='#0b1000';c.lineWidth=4;c.stroke()
  c.strokeStyle='#354513';c.lineWidth=2;c.stroke()
  ivy(10,-11,-5,.69);ivy(0,7,length*.32,.45,true);ivy(1,-3,length*.65,.42)
  c.restore()
}
function fixtures(look){
  const hangers=[[],[[316,207,310],[728,207,310]],[[566,345,460],[830,345,460]],
    [[161,194,310],[420,194,310],[702,203,310],[1001,203,310]],[[432,214,310],[676,214,310]],
    [[520,362,460],[717,362,460]],[],[],[[412,298,460],[957,298,460]],[]]
  for(const args of hangers[look])chain(...args)
  const trails=[
    [[129,5,83,1],[1096,5,112,-1],[594,271,60,1],[1240,624,68,-1]],
    [[321,177,55,-1],[700,330,87,-1],[1082,7,92,-1],[52,6,118,1],[820,481,59,-1]],
    [[54,7,63,1],[671,179,49,1],[1000,337,64,-1]],
    [[103,180,51,1],[1175,9,113,-1],[989,330,58,-1]],
    [[228,180,82,1],[1168,3,99,-1],[635,329,69,1]],
    [[82,3,97,1],[967,5,119,1],[319,176,56,-1],[154,330,85,-1],[680,327,72,1],[1090,332,69,-1],[783,479,52,1]],
    [[173,9,71,1],[924,180,65,-1],[1127,324,70,-1]],
    [[72,11,96,1],[513,174,45,-1],[965,326,112,-1],[45,323,78,1]],
    [[90,6,118,-1],[1142,7,54,-1],[504,175,72,1],[1033,176,94,-1],[1000,474,59,1]],
    [[84,174,67,1],[1123,323,41,-1]]
  ]
  for(const args of trails[look])tendril(...args)
}
function trim(l,look){
  const density=roomLooks[look][1]
  const avoid=(x,y)=>l.pools?.some(([u,v,w])=>v===y&&x>u-26&&x<u+w+26)
  for(const [j,[x,y,w]] of l.ledges.entries()){
    const h=y===610?70:look>=6?22:30
    masonry(x,y,w,h,look+3*j)
    for(let u=x+21+((look+j)*31)%80,k=0;u<x+w-15;k++,u+=Math.round((110+(k%3)*58)/density)){
      const a=(look*3+k*5+j*2)%clusters.length
      if(!avoid(u,y))ivy(a,u-19,y-7,.77+.13*(k%4),k%2===0)
      else ivy((a+3)%7,u-28,y+12,.57)
    }
    if(w>300){
      const px=x===0?x:x+w>1190?1180:x+w-46
      ivy(j%2?8:7,px-15,y-5,.95,!!(j%2))
    }
    if(look===8&&y<600){
      for(const [u,length] of (y===160?[[448,16],[529,22],[917,14],[1103,25]]:[[143,11],[262,16],[593,24],[924,12]])){
        pendant(u,y+h-2,9,length);pendant(u+10,y+h-2,6,length*.6)
        if(length>15)pendant(u+17,y+h-2,6,length*1.2)
      }
    }
  }
}
function clockFrame(x){
  c.save();c.translate(x,0)
  c.beginPath();c.moveTo(-89,-2);c.lineTo(-63,42);c.lineTo(63,42);c.lineTo(89,-2)
  outline('#100f03',3)
  c.strokeStyle='#8d7534';c.lineWidth=3;c.stroke()
  relief(foliage,344,0,172,34,-98,-8,196,33)
  c.restore()
}
function ruinsBackdrop(l,look){
  if(!ruins.naturalWidth||!stone.naturalWidth)return false
  if(sceneryLevel!==l){
    if(!stones)materialLayers()
    const w=canvas.width,h=canvas.height
    c.save();c.imageSmoothingEnabled=false
    weatheredWall(w,h,look)
    surround(w,h,look)
    fixtures(look)
    if(look===0)forestMasonry()
    else trim(l,look)
    c.restore()
    scenery??=document.createElement('canvas')
    scenery.width=w;scenery.height=h
    scenery.getContext('2d').drawImage(canvas,0,0)
    sceneryLevel=l
  }else c.drawImage(scenery,0,0)
  return true
}
function roomTime(s){
  clockFrame(canvas.width/2)
  c.save()
  c.fillStyle='#ffdf37';c.font='27px Georgia,serif';c.textAlign='center'
  c.fillText(timerText(s.ticks),canvas.width/2,30)
  c.restore()
}
function waveOffset(seconds,type){
  // Five distinct drawings per cycle. Lava and mud run against the water.
  const frame=Math.floor(seconds*(type===1?12.5:25/3))
  return (type===1?1:-1)*(frame%5)*7
}
function pool(x,y,w,i){
  const depth=16,rim=Math.min(23,w*.19),offset=waveOffset(t,i)
  c.save();c.translate(x,y)
  c.beginPath();c.moveTo(-3,-4);c.lineTo(w+3,-4);c.lineTo(w,0)
  c.lineTo(w-rim,depth);c.lineTo(rim,depth);c.lineTo(0,0);c.closePath();c.clip()
  function layer(z,color){
    c.beginPath();c.moveTo(offset-35,z-2)
    for(let j=offset-35;j<=w;j+=35)c.quadraticCurveTo(j+17.5,z+4.2,j+35,z-2)
    c.lineTo(w+40,depth+2);c.lineTo(-36,depth+2);c.closePath()
    c.fillStyle=color;c.fill()
    c.strokeStyle=z?'#dc3204':'#090e02';c.lineWidth=z?.7:1.6;c.stroke()
  }
  layer(0,['#fd5f0a','#317d80','#196b05'][i])
  if(!i)layer(7,'#ef1804')
  c.restore()
  c.save();c.translate(x,y)
  c.beginPath();c.moveTo(0,0);c.lineTo(rim,depth);c.lineTo(w-rim,depth);c.lineTo(w,0)
  c.strokeStyle='#100d02';c.lineWidth=1.6;c.stroke();c.restore()
}
function dust(s){
  if(prefs.still)return
  for(let i=0;i<6;i++){
    const life=(t*.26+i*.391)%1,seed=Math.floor(t*.26+i*.391)*19+i*47+s.level
    const x=65+rand(seed+6)*(canvas.width-130),y=77+rand(seed+11)*(canvas.height-128)-life*45
    const strength=Math.sin(Math.PI*life)**5
    if(strength<.04)continue
    c.save();c.globalAlpha=strength*.67
    halo(x,y,36,'#fffee285');oval(x,y,1.65,1.65,'#fffde4');c.restore()
  }
}
function vapor(p,remaining){
  const u=1-remaining/33
  c.save();c.globalAlpha=Math.pow(1-u,.72)*.83
  for(let j=0;j<8;j++){
    const x=p.x+Math.sin(j*4.25)*(11+u*29),y=p.y-20-u*(35+rand(j+1)*36)
    halo(x,y,30,'#e4e1d595')
  }
  c.restore()
}
function jewel(x,y,i){
  const v=0
  c.save();c.translate(x,y+v)
  halo(0,0,32,i?'#00acdb4b':'#db30003d')
  c.beginPath();c.moveTo(-20,-6);c.lineTo(-13,-16);c.lineTo(13,-16);c.lineTo(20,-6);c.lineTo(0,17);c.closePath();c.clip()
  c.drawImage(ruins,i?434:389,50,32,28,-21,-18,42,37);c.restore()
}
function exitDoor(x,y,i,open){
  c.drawImage(ruins,i?84:16,30,61,66,x-38,y-83,76,83)
  ivy(i?1:5,x-49,y-6,.62,!!i)
  if(open){
    box(x-24,y-66,48,66,'#0f1005e8')
    halo(x,y-32,57,hues[i]+'79')
    label(i?'♀':'♂',x,y-26,26,hues[i])
  }
}
function switchPlate(x,y,on){
  c.drawImage(ruins,on?195:149,on?82:440,39,14,x-28,y-(on?9:16),56,on?9:16)
}
function portcullis(x,y,h){
  c.drawImage(ruins,416,367,23,87,x,y,24,h)
  if(h>112)ivy(0,x+10,y+h*.4,.68,true)
}

const stone=new Image()
stone.src='forest.png'
function forestMasonry(){
  c.save();c.translate(-275,0)
  ashlar([[305,1017],[1520,1017],[1520,930],[1541,909],[1626,909],[1626,1050],[292,1050]],1)
  ashlar([[282,877],[730,877],[726,910],[282,910]],2)
  ashlar([[281,735],[873,735],[943,806],[1440,806],[1456,837],[1220,837],[1185,870],[1154,870],[1127,837],[903,837],[835,768],[281,768]],4)
  ashlar([[447,560],[975,560],[1011,595],[1626,595],[1626,730],[1540,730],[1451,650],[1396,628],[942,628],[902,593],[447,593]],5)
  ashlar([[288,278],[483,278],[483,420],[942,420],[1011,347],[1210,347],[1283,420],[1433,420],[1470,456],[1470,488],[1415,488],[1388,453],[289,453]],7)
  ivy(8,378,267,1.15,true);ivy(9,317,354,1.4)
  ashlar([[646,171],[766,171],[835,242],[1626,242],[1626,275],[770,275],[770,347],[696,347],[696,205],[636,205]],6)
  for(const [j,x,y] of [[4,440,870],[0,660,868],[5,307,729],[8,814,733],[7,1031,797],[10,1360,799],[6,456,553],[0,745,550],[8,951,563],[5,1318,587],[6,544,412],[1,803,416],[9,990,357],[2,1226,373],[1,1410,416],[0,647,167],[5,697,299],[8,945,229],[1,1290,236],[8,758,1004],[2,1090,1010],[8,1530,905]])
    ivy(j,x,y,1.2)
  for(const i of [0,1])for(let y=10;y<1050;y+=172)relief(ruins,841,134,16,145,i?1615:288,y,19,175,!i)
  c.restore()
}
function timerText(ticks){
  const n=Math.floor(ticks/60)
  return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
}
function forestPaint(s){
  if(!ruinsBackdrop(forestLevel,0))return
  roomTime(s)
  c.save();c.translate(-275,0)
  dust(s)
  if(prefs.hints){
    c.save();c.font='small-caps 34px Georgia';c.textAlign='center'
    c.shadowColor='#030200';c.shadowBlur=4;c.strokeStyle='#150f03';c.lineWidth=3.5
    function hint(str,x,y,color='#f9d976'){
      c.strokeText(str,x,y);c.fillStyle=color;c.fillText(str,x,y)
    }
    const [red,blue]=s.players
    if(blue.y>=790&&blue.x<1450){
      hint('Use',483,815);hint('A W D',578,815,'#91ddff');hint('to',660,815)
      hint('move Watergirl',571,857)
    }
    if(red.y>880&&red.x<1450){
      hint('Use',483,955);hint('\u2190 \u2191 \u2192',576,955,'#ff5836');hint('to',665,955)
      hint('move Fireboy',571,997)
    }
    if(s.players.some(p=>p.y>875&&p.x>490))hint('Never mix fire and water!',1170,915)
    if(s.players.some(p=>p.on==='bridge'&&p.x>800))hint('Green mud kills them both',1150,710)
    if(s.players.some(p=>p.on==='bridge'&&p.x<=800))hint('Walk past the lever',833,683)
    if(s.players.some(p=>p.on==='middle'&&p.x<870))hint('Hold the plate for your partner',853,493)
    c.restore()
  }
  forestLevel.gems.forEach(([x,y,type],j)=>{if(!(s.gems&1<<j))jewel(x,y,type)})
  forestLevel.doors.forEach(([x,y],i)=>exitDoor(x,y,i,s.gems===255))
  switchPlate(658,560,s.pressed&1);switchPlate(1370,420,s.pressed&2)
  c.drawImage(stone,308,560,140,34,308,s.yellow,140,34)
  c.drawImage(stone,1470,455,143,35,1470,s.purple-1,143,35)
  c.drawImage(stone,1047,277,72,70,s.crate-36,upper(s.crate)-70,72,70)
  if(s.lever)halo(375,s.yellow+16,82,'#ffe12065')
  if(s.pressed)halo(1540,s.purple+16,84,'#ff43ef7a')
  c.save();c.translate(607,735);c.rotate(-1.19*(s.handle||0))
  c.beginPath();c.moveTo(-7,0);c.lineTo(14,-41);c.lineTo(14,-52)
  c.lineTo(35,-52);c.lineTo(35,-26);c.lineTo(11,0);c.closePath();c.clip()
  c.drawImage(stone,596,683,45,54,-11,-52,45,54);c.restore()
  if(s.lever)halo(577,695,22,'#fff32ccc')
  c.drawImage(stone,571,730,77,24,571,730,77,24)
  const solids=terrain(s)
  for(const [j,p] of s.players.entries()){
    if(s.reset&&s.lost===j){vapor(p,s.reset);continue}
    c.save()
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
  for(const a of forestLevel.pools)pool(...a)
  c.restore()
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

const titleArt=new Image(),mapArt=new Image()
titleArt.src='hall.png'
mapArt.src='paths.png'
mapArt.onload=()=>{if(!$('#choose').hidden)updateList()}
function renderHome(){
  if(!titleArt.naturalWidth)return
  c.drawImage(titleArt,8,4,889,662,0,0,1370,1050)
  if(prefs.still)return
  c.save()
  c.globalCompositeOperation='lighter'
  for(let i=0;i<5;i++){
    const x=530+72*i+Math.sin(t*.61+i)*11
    c.globalAlpha=.042+.027*Math.sin(t*.88+i*3)
    c.save();c.translate(x,0);c.transform(1,0,(i-2)*.048,1,0,0)
    const ray=c.createLinearGradient(-48,0,48,0)
    ray.addColorStop(0,'#ffe69200');ray.addColorStop(.51,'#ffefba');ray.addColorStop(1,'#ffe69200')
    c.fillStyle=ray;c.fillRect(-48,0,96,1050);c.restore()
  }
  for(let i=0;i<24;i++){
    const u=(rand(i*17)+t*(.045+.053*rand(i+15)))%1
    const x=688+(rand(i+22)-.5)*570+Math.sin(i+t)*19,y=1010-u*1000
    c.globalAlpha=Math.sin(u*Math.PI)*(.53+.46*Math.sin(t*2.9+i*7))
    halo(x,y,16,'#fffad49c')
    oval(x,y,2.3,2.3,'#fffdeb')
    if(i%6===2){oval(x,y,1,8,'#ffffd8');oval(x,y,8,1,'#ffffd8')}
  }
  for(const i of [0,1]){
    const x=i?175:1180
    c.globalAlpha=.2+.14*Math.sin(t*3+i*2)
    halo(x,969,77,hues[i]+'b8')
    for(let j=0;j<6;j++){
      const u=(t*.54+rand(j+1))%1
      c.globalAlpha=.68*Math.sin(u*Math.PI)
      oval(x+Math.sin(t*2+j*19)*37,996-u*128,1.7,2.9,i?'#aeffff':'#ff9d18')
    }
  }
  c.restore()
}

const waypoints=[[450,561],[224,421],[674,421],[243,205],[660,205],[450,117]]
const routes=[
  [0,1,428,466,284,571],[0,2,490,470,609,571],
  [1,3,44,399,120,185],[2,4,865,382,738,183],
  [3,5,309,204,368,101],[4,5,584,181,561,94],
  [1,2,333,281,548,286]
]
function drawPaths(){
  const g=$('#routes').getContext('2d')
  if(!mapArt.naturalWidth)return
  g.save()
  // Blend the painted corners into the wood around the six playable rooms.
  for(let row=0;row<5;row++)for(let col=0;col<6;col++){
    g.save();g.translate(col*156,row*140)
    if(col%2){g.translate(156,0);g.scale(-1,1)}
    if(row%2){g.translate(0,140);g.scale(1,-1)}
    g.drawImage(mapArt,543,505,156,140,0,0,156,140);g.restore()
  }
  const shade=g.createRadialGradient(438,308,50,450,315,525)
  shade.addColorStop(0,'#ffcc5526');shade.addColorStop(1,'#1a0d0040')
  g.fillStyle=shade;g.fillRect(0,0,900,670)
  g.restore()
  const corners=document.createElement('canvas')
  corners.width=900;corners.height=670
  const ctx=corners.getContext('2d')
  for(const [x,y,r] of [[0,0,133],[900,0,183],[0,670,180],[900,670,193]]){
    const fade=ctx.createRadialGradient(x,y,r*.62,x,y,r)
    fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000')
    ctx.fillStyle=fade;ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  ctx.globalCompositeOperation='source-in'
  ctx.drawImage(mapArt,12,7,892,672,0,0,900,670)
  g.drawImage(corners,0,0)
  for(const [from,to,...handles] of routes){
    g.beginPath();g.moveTo(...waypoints[from]);g.bezierCurveTo(...handles,...waypoints[to])
    for(const [width,color] of [[20,'#2515005c'],[13,'#1e1103'],[8,times[from]?'#ffcd1b':'#a07425']]){
      g.lineWidth=width;g.strokeStyle=color;g.stroke()
    }
  }
}
function drawGem(g,n,current){
  g.save();g.clearRect(0,0,104,94);g.translate(52,44)
  const shape=n===5?[[ -42,-12],[-22,-34],[22,-34],[42,-12],[0,38]]:
    n===1||n===2?[[0,-36],[38,19],[27,32],[-27,32],[-38,19]]:
    [[0,-37],[32,-18],[32,18],[0,37],[-32,18],[-32,-18]]
  const face=(points,fill,stroke,width)=>{
    g.beginPath();points.forEach(([x,y])=>g.lineTo(x,y));g.closePath()
    g.lineJoin='round';g.lineWidth=width;g.strokeStyle=stroke;g.stroke();g.fillStyle=fill;g.fill()
  }
  face(shape,'#100907','#241507',20)
  face(shape,'#100907',current?'#ffeb16':times[n]?'#ffb20e':'#b28e45',12)
  face(shape,'#131009','#0a0806',5)
  const colors=times[n]?['#6cfce2','#02aa80','#0a725c']:current?['#f698ff','#ad36ff','#6a02b1']:['#d4d2c9','#878683','#55565b']
  shape.forEach(([x,y],j)=>{
    const [u,v]=shape[(j+1)%shape.length]
    face([[0,-5],[x*.88,y*.88],[u*.88,v*.88]],colors[j%3],colors[j%3],1)
  })
  g.fillStyle='#fff';g.font='bold 36px Georgia';g.textAlign='center';g.lineWidth=5;g.strokeStyle='#251007'
  g.strokeText(n+1,0,11);g.fillText(n+1,0,11);g.restore()
}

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

})()