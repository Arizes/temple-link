const {test}=require('node:test')
const assert=require('node:assert/strict')
const {levels,fresh,simulate}=require('../web-src/engine.js')
function play(n,run){
  n++
  test(levels[n].name,()=>{
    const s=fresh(n)
    let moves=[]
    function go(i,...targets){
      for(const action of targets){
        const p=s.players[i]
        const x=Math.abs(action)||p.x
        moves.push((i?'T':'C')+action)
        for(let k=0;k<360&&!s.won;k++){
          const d=x-p.x
          const input=(Math.abs(d)>Math.max(2,Math.abs(p.vx)*Math.max(0,(Math.abs(p.vx)/22-1)/120))?(d<0?1:4):0)|(k?0:action<0?2:action===0?8:0)
          simulate(s,i?[0,input]:[input,0])
          if(s.reset)throw Error('Pool at '+p.x+','+p.y+' on '+moves.join(' '))
          if(!p.vx&&Math.abs(d)<=5&&p.ground){if(process.env.TRACE)console.log(n,i,action,p.y);break}
          if(k===359)throw Error('Blocked at '+p.x+','+p.y+' on '+moves.join(' '))
        }
      }
    }
    run((...a)=>go(0,...a),(...a)=>go(1,...a))
    if(!s.won)throw Error(JSON.stringify(s))
    assert.equal(s.deaths,0)
  })
}
play(0,(c,t)=>{
  c(499,-730,-816,-1050,1000,-805,780,-610,310,-168,323,-535,925)
  t(265,-482,787,-800,-660,314,-290,322,-570,804)
})
play(1,(c,t)=>{
  c(-230,0,370,-591,0,633,-861,909,0,1002,893,-849,-1082,852,0,660,-527,-541)
  t(377,-592,735,0,-690,-527)
  c(550,-741,1080)
  t(400,-220,90,254,-438,558,-758,960)
})
play(2,(c,t)=>{
  t(-129,0,261,-466,450,0,808,-1000,-756,973)
  c(690,-915,1080,-1080,-916,-900,814,-650,463,0,450,284,-125,89);t(-1130,814,-650,414,-240,194)
})
play(3,(c,t)=>{
  c(-96,170,-350)
  t(339,-380,588,0,-789,1010,-936,-1114,1050)
  c(604,0,941,-941,850,-670,519,-534,560,-765,1080)
  t(855,0,-675,-510,0,406,-212,166,301,-514,566,-771,963)
})
play(4,(c,t)=>{
  c(443)
  t(-96,0,215,-429,596,812,-1014,1080,915)
  c(526,-756,0,807,-1030,1110,0,1110,-990,748,-560,504,-299,-133,201,0);t(-1070,-1080,752,967);c(-280,345,-530,565,-760,1078)
})
