const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const client=fs.readFileSync('web-src/client.js','utf8').replaceAll('\r','')
const {fresh}=require('../web-src/engine')
test('five wave phases travel right in water and left in lava and mud',()=>{
  const code=fs.readFileSync('web-src/ruins.js','utf8')
  const env={}
  vm.runInNewContext(code.slice(code.indexOf('function waveOffset'),code.indexOf('function pool(')),env)
  for(const type of [0,1,2]){
    const period=type===1?.4:.6
    const samples=Array.from({length:6},(_,k)=>env.waveOffset((k+.01)*period/5,type)+0)
    assert.deepEqual(samples,type===1?[0,7,14,21,28,0]:[0,-7,-14,-21,-28,0])
  }
})
function harness(){
  const env={
    state:fresh(),role:'local',home:false,elapsed:0,last:0,step:1/60,tick:0,clock:0,t:0,
    lastPacket:0,toastUntil:0,remoteTap:0,remoteKeys:0,taps:[0,0],modal:{open:false},
    prefs:{},performance:{now:()=>env.now},now:0,prior:null,blendAt:0,blendDuration:0,
    limit:(n,a,b)=>Math.max(a,Math.min(b,n)),fullMask:()=>0,
    $:()=>({hidden:true}),simulate:s=>s.ticks++,refresh(){},tone(){},sendState(){},
    drawLevel(){},requestAnimationFrame(){}
  }
  vm.runInNewContext(client.slice(client.indexOf('function acceptSnapshot'),client.indexOf('let state=fresh'))+
    client.slice(client.indexOf('let frozenFrame='),client.indexOf('\nstop()\nfunction readInvite')),env)
  return env
}
test('fixed ticks stay on time at 59.94, 60, 75, 120 and 144 Hz including display jitter',()=>{
  for(const rate of [59.94,60,75,120,144]){
    const env=harness()
    for(let i=1;i<=1800;i++){
      const now=i*1000/rate+Math.sin(i)*.45
      env.frame(now)
      assert.ok(Math.abs(env.tick-now*.06)<=.501)
      if(rate===60)assert.equal(env.tick,i)
    }
    const before=env.tick
    env.frame(env.last+1000/30)
    assert.equal(env.tick,before+2)
    env.frame(env.last+500)
    assert.equal(env.tick,before+8)
  }
})
test('a new snapshot continues the onscreen pose, while restart and death snap',()=>{
  const env=harness()
  env.role='guest'
  for(const dt of [16,10,50,33,5,7]){
    env.now+=dt
    const next=structuredClone(env.state)
    next.ticks++;next.players[1].x+=4
    next.players[1].turn=1
    const before=env.visualState(env.now).players[1]
    env.acceptSnapshot(next)
    const after=env.visualState(env.now).players[1]
    assert.equal(after.x,before.x)
    assert.equal(after.turn,before.turn||0)
  }
  env.acceptSnapshot(fresh())
  assert.equal(env.prior,null)
  env.acceptSnapshot({...fresh(),reset:27,deaths:1})
  assert.equal(env.prior,null)
})
