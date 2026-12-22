const forestLevel={
  name:'Forest Temple',
  hint:'Jump the pools. Walk into the lever to lower the yellow lift.',
  gems:[[995,970,0],[1277,970,1],[536,492,0],[1099,529,1],[351,228,1],[681,120,0],[1109,195,1],[1352,316,0]],
  doors:[[1435,242],[1557,242]]
}
function forestStart(){
  return {level:0,players:[1017,877].map(y=>({x:360,y,vx:0,vy:0,ground:true,facing:1,held:false,grace:6,buffer:0})),gems:0,locks:0,pressed:0,ticks:0,deaths:0,won:false,reset:0,lever:false,yellow:560,purple:456,crate:1082}
}
function ramp(x,a,b,low,high){return low+(high-low)*Math.min(1,Math.max(0,(x-a)/(b-a)))}
function upper(x){
  return x<1100?ramp(x,942,1011,420,347):x<1360?ramp(x,1210,1283,347,420):ramp(x,1433,1470,420,456)
}
function surfaces(s,x){
  const a=[ramp(x,1400,1506,1017,909)]
  if(x<=741)a.push(877)
  if(x<1446)a.push(ramp(x,873,943,735,806))
  a.push(x<447?s.yellow:ramp(x,975,1011,560,595))
  a.push(x>=1470?s.purple:upper(x))
  if(x>=647)a.push(ramp(x,766,835,171,242))
  if(Math.abs(x-s.crate)<48)a.push(upper(s.crate)-68)
  return a
}
function forestTick(s,inputs){
  if(s.won)return
  if(s.reset>0){
    if(!--s.reset){
      const old=s.players
      s.players=forestStart().players
      s.players.forEach((p,i)=>p.held=old[i].held)
    }
    return
  }
  if(s.ticks||inputs.some(Boolean))s.ticks++
  const people=s.players
  const button=(x,y)=>people.some(p=>p.ground&&Math.abs(p.x-x)<46&&Math.abs(p.y-y)<5)
  s.pressed=(button(658,560)?1:0)|(button(1371,420)?2:0)
  const lift=(key,goal,left,right)=>{
    const delta=Math.max(-3,Math.min(3,goal-s[key]))
    for(const p of people)if(p.x>=left&&p.x<right&&p.ground&&p.y===s[key])p.y+=delta
    s[key]+=delta
  }
  lift('yellow',s.lever?735:560,305,447)
  lift('purple',s.pressed?595:456,1470,1615)
  for(let i=0;i<2;i++){
    const p=people[i],key=inputs[i]
    const dir=Number(!!(key&4))-Number(!!(key&1))
    if(dir)p.facing=dir
    p.vx+=Math.max(-66,Math.min(66,dir*370-p.vx))
    if(key&2&&!p.held)p.buffer=7
    p.held=!!(key&2)
    const floor=p.ground
    if(p.buffer>0&&p.grace>0){p.vy=-872;p.grace=p.buffer=0;p.ground=false}
    if(p.grace>0)p.grace--
    if(p.buffer>0)p.buffer--
    const oldY=p.y,oldX=p.x
    let nx=Math.min(1588,Math.max(330,p.x+p.vx/60))
    if(p.y>=340&&p.y<=458&&p.y>upper(s.crate)-55&&Math.abs(nx-s.crate)<49){
      const side=oldX<s.crate?-1:1
      if(p.ground)s.crate=Math.min(1395,Math.max(482,s.crate+p.vx/90))
      nx=s.crate+49*side
    }
    if(p.y>246&&p.y<404 && p.y-79<346 && oldX<677&&nx>677)nx=677
    if(p.y>246&&p.y<404 && p.y-79<346 && oldX>793&&nx<793)nx=793
    if(oldY>599&&oldY<759&&oldX<447&&nx>=447&&oldY<726)nx=446
    if(oldY>460&&oldY<581&&oldX>=1470&&nx<1470)nx=1470
    p.x=nx
    p.vy=Math.min(1100,p.vy+1870/60)
    p.y+=p.vy/60
    if(oldY>838&&oldX<1444&&nx<1444&&nx>744){
      const ceiling=ramp(nx,873,943,735,806)+112
      if(p.y<ceiling&&oldY>=ceiling-8){p.y=ceiling;p.vy=Math.min(0,p.vy)}
    }
    if(oldY>635&&oldY<=807&&oldX>445&&nx>445&&nx<1450){
      const ceiling=ramp(nx,975,1011,560,595)+113
      if(p.y<ceiling&&oldY>=ceiling-8){p.y=ceiling;p.vy=Math.min(0,p.vy)}
    }
    if(oldY>=460&&oldY<=595&&nx>447&&nx<1470&&oldY>=upper(nx)+108&&p.y<upper(nx)+108){p.y=upper(nx)+108;p.vy=0} if(nx>647&&oldY>=316&&p.y<316&&oldX>647){p.y=316;p.vy=0} if(p.y<122){p.y=122;p.vy=0}
    p.ground=false
    for(const y of surfaces(s,nx)){
      if(p.vy>=0&&oldY<=(y+(floor?8:0))&&p.y>=(y-(floor?8:0))){
        p.y=y;p.vy=0;p.ground=true;p.grace=6
      }
    }
    if(p.ground&&p.y===735&&Math.abs(p.x-610)<37&&Math.abs(oldX-610)>=37)s.lever=!s.lever
    const pool=(x,w,y)=>p.ground&&Math.abs(p.y-y)<4&&nx>x&&nx<x+w
    if(pool(1131,147,806)||(i===1&&pool(918,153,1017))||(i===0&&pool(1194,147,1017))){
      s.deaths++;s.reset=30;return
    }
    forestLevel.gems.forEach(([x,y,type],j)=>{
      if(type===i&&Math.hypot(p.x-x,p.y-44-y)<47)s.gems|=1<<j
    })
  }
  s.won=s.gems===255&&people.every((p,i)=>Math.abs(p.x-forestLevel.doors[i][0])<37&&p.y===242)
}

if(typeof module!=='undefined')module.exports={forestLevel,forestStart,forestTick}
