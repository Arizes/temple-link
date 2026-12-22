const {test}=require('node:test')
const assert=require('node:assert/strict')
const {fresh,simulate,levels}=require('../web-src/engine')
const {soloStart,soloTick}=require('../web-src/solo')
test('the shelf stops a crate carrying a rider in either direction',()=>{
  for(const dir of [-1,1]){
    const s=fresh(),[rider,pusher]=s.players
    s.crate=dir<0?1290:930
    Object.assign(rider,{x:s.crate,y:352,on:'crate'})
    Object.assign(pusher,{x:s.crate-48*dir,y:420,on:'high'})
    for(let i=0;i<120;i++){
      simulate(s,[0,dir<0?1:4])
      assert.ok(rider.y>=340)
      assert.equal(rider.on,'crate')
    }
    assert.ok(Math.abs(s.crate-(dir<0?1290:930))>5)
  }
})
test('the yellow lift releases a rider onto the middle floor at its seam',()=>{
  for(let x=434;x<=460;x++)for(const keys of [0,4]){
    const s=fresh(),p=s.players[0]
    Object.assign(p,{x,y:560,on:'yellow'})
    s.lever=true
    for(let i=0;i<90;i++){
      if(i===47)s.lever=false
      simulate(s,[keys,0])
      assert.ok(p.x<=433||p.y<=560||p.y>=657)
    }
  }
})
test('a leftward landing inside the lever zone moves the lever',()=>{
  const s=fresh()
  Object.assign(s.players[0],{x:615,y:733,vx:-200,vy:155,on:null,ground:false})
  simulate(s,[1,0]);assert.ok(s.lever)
})
test('an occupied gate stays open without forcing a position change',()=>{
  for(let n=1;n<levels.length;n++)for(const [j,[,,x,y,d=1]] of (levels[n].gates||[]).entries()){
    for(let offset=-27;offset<=27;offset++){
      const s=fresh(n),p=s.players[0]
      s.pressed=1<<j
      Object.assign(p,{x:x+offset,y})
      for(let i=0;i<15;i++){
        const last=p.x
        simulate(s,[d===1?4:1,0])
        assert.ok(Math.abs(p.x-last)<=5.1)
        if((p.x-x)*d>=28)assert.ok(s.locks&1<<j)
      }
    }
  }
})
test('new power presses take priority, even while holding a different spell',()=>{
  for(const held of [16,32,64])for(const tap of [16,32,64,128]){
    if(tap===held)continue
    const s=soloStart(3)
    soloTick(s,held);soloTick(s,held|tap)
    assert.equal(16<<s.players[0].power,tap)
    for(let i=0;i<55;i++)soloTick(s,held)
    assert.equal(16<<s.players[0].power,held)
  }
})
test('switching powers respects independent recovery and buffers taps',()=>{
  const s=soloStart(0)
  let shots=0
  for(let n=0;n<60;n++){
    soloTick(s,n%2?16:32)
    if(s.events.includes('fire'))shots++
  }
  assert.ok(shots<=4&&shots>=3)
  const q=soloStart(0)
  shots=0
  for(let n=0;n<26;n++){
    soloTick(q,n===0||n===10?16:0)
    if(q.events.includes('fire'))shots++
  }
  assert.equal(shots,2)
})
test('powder keep slabs shield rocks, switches and players from explosions',()=>{
  for(const x of [700,790,340]){
    const s=soloStart(3)
    Object.assign(s.players[0],{x,y:460})
    if(x===340)s.barrels[1]=5
    for(let i=0;i<24;i++)soloTick(s,i<3?2:i>=8?128:0)
    assert.equal(s.walls[3],1)
    assert.equal(s.targets[2],0)
    assert.equal(s.deaths,0)
  }
})
test('the run timer includes respawn time in each co-op room',()=>{
  for(let level=0;level<levels.length;level++){
    const s=fresh(level);s.reset=3;s.ticks=5
    for(let i=0;i<3;i++)simulate(s,[0,0])
    assert.equal(s.ticks,8)
  }
})
