const {forestLevel,forestStart,forestTick,steering}=require('./forest.js')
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
