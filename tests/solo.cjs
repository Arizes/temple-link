const {test}=require('node:test')
const assert=require('node:assert/strict')
const {soloLevels,soloStart,soloTick}=require('../web-src/solo.js')
const FIRE=16,WATER=32,ICE=64,BLAST=128
function driver(level,hero=0){
  const s=soloStart(level,hero)
  const where=()=>JSON.stringify({x:s.players[0].x,y:s.players[0].y,gems:s.gems,targets:s.targets,walls:s.walls,barrels:s.barrels})
  const tick=(mask=0)=>{soloTick(s,mask);if(s.reset)throw Error('Died '+where())}
  const until=(check,mask=0,limit=600)=>{
    for(let k=0;k<limit;k++){if(check()||s.won)return;tick(typeof mask==='function'?mask(k):mask)}
    throw Error('Stuck '+check+' '+where())
  }
  const go=(x,extra=0)=>{
    const side=Math.sign(x-s.players[0].x)
    until(()=>(x-s.players[0].x)*side<=0,(side<0?1:4)|extra)
    until(()=>!s.players[0].vx&&s.players[0].ground)
  }
  const face=d=>{tick(d<0?1:4);until(()=>!s.players[0].vx)}
  // Tap jump on landing and steer toward d until standing at height y.
  const climb=(d,y)=>{
    until(()=>s.players[0].ground&&s.players[0].y===y,k=>(k%70<20?2:0)|(k%70>6?(d<0?1:4):0))
    until(()=>!s.players[0].vx)
  }
  const hop=mask=>until(()=>false||s.players[0].hopped,k=>{
    if(k>5&&s.players[0].ground)s.players[0].hopped=true
    return mask|(k<3?2:0)
  })
  const jump=mask=>{hop(mask);delete s.players[0].hopped}
  return {s,tick,until,go,face,climb,jump}
}
const solve=[
  ({s,go,face,until,climb,jump})=>{
    go(200);until(()=>!s.walls[0],FIRE)
    go(520);until(()=>s.targets[0],FIRE)
    until(()=>s.targets[1],k=>FIRE|(k%60<3?2:0))
    go(1120);climb(-1,460)
    face(1);until(()=>s.targets[3],FIRE)
    go(950);until(()=>!s.walls[1],FIRE)
    go(760);until(()=>s.targets[2],k=>FIRE|(k%60<3?2:0))
    jump(0);go(75);climb(1,310)
    face(-1);until(()=>s.targets[4],FIRE)
    face(1);until(()=>!s.walls[2],FIRE)
    go(560);until(()=>s.targets[5],k=>FIRE|(k%60<3?2:0))
    go(1120);climb(-1,160)
    until(()=>!s.walls[3],FIRE);go(130)
  },
  ({s,go,face,until,climb})=>{
    go(150);until(()=>!s.walls[0],WATER)
    go(500);until(()=>s.targets[0]>=18,k=>WATER|(k%60<3?2:0))
    go(850);until(()=>s.targets[1]>=40,WATER)
    until(()=>s.lifts[0].y===610&&s.lifts[0].wait>20,0,1500)
    go(1100);until(()=>s.players[0].y===310)
    go(960);until(()=>!s.walls[1],WATER)
    go(620);until(()=>s.targets[2]>=18,k=>WATER|(k%60<3?2:0))
    go(100);climb(1,160);go(380)
    until(()=>!s.walls[2],WATER);go(1090)
  },
  ({s,go,face,until,climb})=>{
    go(1000,ICE);go(1120);climb(-1,460)
    go(340,ICE);until(()=>s.geysers[1],ICE)
    go(180);until(()=>s.geysers[0],ICE)
    until(()=>s.players[0].ground&&s.players[0].y===330,k=>(k%80<20?2:0)|1)
    until(()=>!s.players[0].vx)
    go(70)
    until(()=>s.players[0].ground&&s.players[0].y===245,k=>(k%80<20?2:0)|(s.players[0].x<225?4:0))
    until(()=>!s.players[0].vx)
    climb(1,160);go(1110,ICE)
  },
  ({s,go,face,until,climb,jump})=>{
    go(230);until(()=>!s.walls[0],BLAST)
    go(450);until(()=>!s.walls[1],FIRE)
    go(790,ICE);go(1120);climb(-1,460)
    until(()=>!s.walls[2],WATER)
    go(770);until(()=>s.targets[0],k=>FIRE|(k%60<3?2:0))
    go(620);until(()=>s.targets[1]>=18,k=>WATER|(k%60<3?2:0))
    go(75);climb(1,310)
    until(()=>s.gates[1],FIRE)
    go(1120);climb(-1,160)
    go(460,ICE);until(()=>!s.walls[4],FIRE);go(120)
  }
]
solve.forEach((run,n)=>test('solves '+soloLevels[n].name,()=>{
  for(const hero of [0,1]){
    const d=driver(n,hero)
    run(d)
    assert.ok(d.s.won,JSON.stringify(d.s))
    assert.equal(d.s.deaths,0);assert.equal(d.s.hero,hero)
    assert.deepEqual(JSON.parse(JSON.stringify(d.s)),d.s)
  }
}))
test('no floor can be crossed without its power',()=>{
  for(let n=0;n<4;n++)for(const every of [1,40,70]){
    const s=soloStart(n,0)
    let far=0
    for(let k=0;k<2400;k++){
      soloTick(s,4|(k%every===0?2:0))
      far=Math.max(far,s.players[0].x)
    }
    assert.ok(far<600,'level '+n+' reached '+far)
    assert.ok(!s.won)
  }
})
test('hazards return the hero to the checkpoint without losing progress',()=>{
  const s=soloStart(2,1)
  while(!s.reset)soloTick(s,4)
  s.gems=1
  for(let k=0;k<40;k++)soloTick(s,0)
  assert.equal(s.deaths,1);assert.equal(s.reset,0);assert.equal(s.players[0].x,90);assert.equal(s.gems,1)
})
test('landing on a pool never creates an unsafe checkpoint',()=>{
  const s=soloStart(2)
  Object.assign(s.players[0],{x:550,y:459,vy:100,ground:false})
  soloTick(s,0)
  assert.equal(s.deaths,1)
  for(let i=0;i<70;i++)soloTick(s,0)
  assert.equal(s.deaths,1)
  assert.equal(s.players[0].y,610)
})
test('ice bridges thaw and can be frozen again',()=>{
  const s=soloStart(2,0)
  while(s.players[0].x<200)soloTick(s,4)
  for(let k=0;k<60;k++)soloTick(s,64)
  assert.ok(s.ice[0].some(Boolean))
  for(let k=0;k<1000;k++)soloTick(s,0)
  assert.ok(!s.ice[0].some(Boolean))
  for(let k=0;k<60;k++)soloTick(s,64)
  assert.ok(s.ice[0].some(Boolean))
})
