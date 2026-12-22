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
