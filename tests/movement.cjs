const {test}=require('node:test')
const assert=require('node:assert/strict')
const {simulate,fresh,levels}=require('../web-src/engine.js')

const advance=(s,n,keys=[0,0])=>{for(let i=0;i<n;i++)simulate(s,keys)}
const jump=(s,keys)=>{
  const p=s.players[0],y=p.y
  let top=y,frames=0
  do {
    simulate(s,keys)
    top=Math.min(top,p.y)
    frames++
    assert.ok(frames<100)
  }while(!p.ground)
  return [Math.round(y-top),frames]
}
test('two held jumps under the spawn floors never transfer between rooms',()=>{
  const s=fresh()
  assert.deepEqual(jump(s,[2,2]),[43,26])
  advance(s,90,[2,2])
  assert.deepEqual(s.players.map(p=>[p.y,p.on,p.ground]),[[1017,'base',true],[877,'start',true]])
})
test('both bodies match through takeoff, apex, fall, landing and jump release',()=>{
  const s=fresh()
  for(const p of s.players)Object.assign(p,{x:833,y:1017,on:'base'})
  let peak=1017
  for(let frame=0;frame<90;frame++){
    simulate(s,[frame===0?2:0,2])
    let [a,b]=s.players
    for(const k of ['x','y','vy','vx','ground','rise','land','air','walk'])assert.equal(a[k],b[k])
    peak=Math.min(peak,a.y)
    if(frame===8)assert.ok(a.rise>0)
    if(frame===48)assert.ok(a.rise<0)
    if(frame===63)assert.equal(a.land,8)
  }
  assert.equal(Math.round(1017-peak),115)
  assert.equal(s.players[0].land,0)
  assert.equal(s.players[0].y,1017)
})
test('speed ramps, braking, momentum, reversing, wall stops and opposed input',()=>{
  const s=fresh(),p=s.players[0]
  advance(s,10,[4,4]);assert.equal(p.vx,70)
  advance(s,50,[4,4]);assert.equal(p.vx,248)
  const x=p.x
  advance(s,16,[5,5]);assert.equal(p.vx,0);assert.ok(Math.abs(p.x-x-12.6)<.01)
  advance(s,90,[1,1]);assert.equal(p.x,321);assert.equal(p.vx,0)
  advance(s,200,[1,1]);assert.equal(p.y,1017)
  advance(s,1,[4,0]);assert.equal(p.vx,7)
})
test('recorded Forest runs end near the measured positions after braking',()=>{
  for(const [ticks,distance] of [[69,222],[153,578],[63,203]]){
    const s=fresh(),p=s.players[0]
    advance(s,ticks,[4,0])
    advance(s,15)
    assert.ok(Math.abs(p.x-360-distance)<8)
  }
})
test('both profiles follow motion, retain stride in flight and face forward after braking',()=>{
  const s=fresh()
  for(const p of s.players)Object.assign(p,{x:790,y:1017,on:'base'})
  advance(s,5,[4,4])
  for(const p of s.players)assert.ok(p.turn>.98)
  const stride=s.players[0].stride
  advance(s,6,[6,6])
  for(const p of s.players){assert.equal(p.stride,stride);assert.ok(p.rise>.7)}
  advance(s,38)
  for(const p of s.players){assert.ok(p.rise<0);assert.ok(Math.abs(p.turn)<.01)}
  advance(s,32,[1,1])
  for(const p of s.players)assert.ok(p.turn<-.98)
})
test('grounded movement stops at the stone step and reverses without a hop',()=>{
  const s=fresh(),p=s.players[0]
  p.x=1375
  for(const k of [4,1])for(let i=0;i<53;i++){
    simulate(s,[k,0]);assert.ok(p.ground);assert.equal(p.on,'base')
  }
})
test('walk off a shelf, jump during grace, no midair jump or held jump on landing',()=>{
  const s=fresh(),p=s.players[1];p.x=742
  advance(s,6,[0,4]);assert.ok(!p.ground)
  advance(s,1,[0,6]);assert.ok(p.vy<0)
  advance(s,3);let vy=p.vy;advance(s,1,[0,2]);assert.ok(p.vy>vy)
  advance(s,100,[0,2]);assert.equal(p.on,'base')
})
test('jump buffer accepts a tap just before landing',()=>{
  const s=fresh(),p=s.players[0]
  Object.assign(p,{x:820,y:1002,vy:300,ground:false,on:null,grace:0})
  advance(s,1,[2,0]);advance(s,5)
  assert.ok(p.vy<0)
})
test('matching pools are safe, the opposite color and acid reset without stale lift or crate state',()=>{
  for(const i of [0,1])for(const pool of [0,1,2]){
    const s=fresh(),p=s.players[i]
    Object.assign(p,{x:[990,1260,1200][pool],y:pool===2?806:1017,on:pool===2?'bridge':'base'})
    s.crate=780;s.lever=true
    advance(s,1)
    assert.equal(s.deaths,Number(i!==pool))
    if(i!==pool){
      advance(s,30)
      assert.equal(s.crate,1082);assert.equal(s.yellow,560);assert.equal(s.lever,false)
      assert.equal(s.players[i].x,360)
    }
  }
})
test('the yellow lift carries its rider and cannot pull either player through it',()=>{
  const s=fresh(),p=s.players[0]
  Object.assign(p,{x:360,y:560,on:'yellow'})
  s.lever=true
  advance(s,96);assert.equal(p.y,675)
  s.lever=false
  advance(s,96);assert.equal(p.y,560)
})
test('purple lift edge cannot pin a rider under the top ledge',()=>{
  const s=fresh(),p=s.players[0]
  s.purple=595;Object.assign(p,{x:1457,y:595,on:'purple'})
  for(let i=0;i<96;i++){
    const old=p.x
    advance(s,1);assert.ok(Math.abs(p.x-old)<=5)
    assert.equal(p.on,'purple')
  }
  assert.equal(p.y,456)
})
test('closed gate bars horizontal movement and releases when partner holds the plate',()=>{
  const s=fresh(2),[p,q]=s.players
  Object.assign(p,{x:766,y:160});advance(s,30,[4,0])
  assert.equal(p.x,782)
  Object.assign(q,{x:527,y:310})
  advance(s,32,[4,0]);assert.equal(s.locks,1)
})
test('both heroes descend into their own basin, can jump out and return to dry land',()=>{
  for(const [i,left] of [[0,918],[1,1194]]){
    const s=fresh(),p=s.players[i],keys=[0,0]
    Object.assign(p,{x:left-12,y:1017,on:'base'})
    keys[i]=4
    advance(s,34,keys)
    assert.equal(p.y,1036)
    keys[i]=2
    advance(s,1,keys)
    assert.ok(!p.ground&&p.vy<0)
    advance(s,70)
    assert.equal(p.y,1036)
    keys[i]=4
    advance(s,40,keys)
    assert.equal(p.y,1017)
    assert.equal(s.deaths,0)
  }
})
test('wrong pool identifies only the affected hero',()=>{
  for(const i of [0,1]){
    const s=fresh()
    Object.assign(s.players[i],{x:i?970:1230,y:1017,on:'base'})
    simulate(s,[0,0])
    assert.equal(s.lost,i)
    assert.equal(s.reset,30)
  }
})
test('the lower right step needs a jump, even at full speed',()=>{
  const s=fresh(),p=s.players[0]
  p.x=1350
  advance(s,75,[4,0])
  assert.deepEqual([p.x,p.y],[1506,1017])
  advance(s,65,[6,0])
  assert.deepEqual([p.on,p.y],['step',909])
})
test('all levels reset deterministically and require both exits',()=>{
  for(let i=0;i<levels.length;i++){
    const s=fresh(i),l=levels[i]
    s.gems=(1<<l.gems.length)-1;s.locks=(1<<(l.gates||[]).length)-1
    const move=n=>Object.assign(s.players[n],{x:l.doors[n][0],y:l.doors[n][1],on:'shelf'})
    move(0);advance(s,1);assert.equal(s.won,false)
    move(1);advance(s,1);assert.equal(s.won,true)
    const saved=JSON.stringify(s)
    advance(s,10,[6,6]);assert.equal(JSON.stringify(s),saved)
    assert.equal(fresh(i).ticks,0)
  }
})
