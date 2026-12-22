const {test}=require('node:test')
const assert=require('node:assert/strict')
const {simulate,fresh}=require('../web-src/engine.js')
test('Forest Temple from spawn to both doors',()=>{
  const s=fresh()
  function go(i,...steps){
    for(let goal of steps){
      const p=s.players[i],tx=Math.abs(goal)
      if(goal===0){for(let j=0;j<68;j++)simulate(s,[0,0]);continue}
      for(let k=0;k<420&&!s.won;k++){
        const d=tx-p.x
        const keys=(Math.abs(d)>Math.max(3,Math.abs(p.vx)*.039)?d<0?1:4:0)|(!k&&goal<0?2:0)
        simulate(s,i?[0,keys]:[keys,0])
        if(s.reset)throw Error('death '+[i,goal,p.x,p.y])
        if(Math.abs(d)<=4&&p.vx===0&&p.ground)break
        if(k===419)throw Error('blocked '+[i,goal,p.x,p.y,s.crate,s.pressed])
      }
      if(process.env.TRACE)console.log(i,goal,Math.round(p.y),s.gems,Math.round(s.crate),s.lever)
    }
  }
  const f=(...a)=>go(0,...a),w=(...a)=>go(1,...a)
  f(1183,-1390,1483,-1332,1313,-1070,381,0,-540,658)
  w(909,-1120,1483,-1332,1313,-1070,390,0,-536,1530)
  f(1099,1350)
  w(1371)
  f(1530)
  w(1150)
  f(0,1340,-1340,646,-395,352,-592,-710,1435)
  w(719,-348,351,-350,-594,-729,1557)
  assert.equal(s.won,true,JSON.stringify(s))
})
