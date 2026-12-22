const {simulate,fresh}=require('../web-src/engine.js')
const {terrain,baseHeight}=require('../web-src/forest.js')
let seed=37
function rand(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32}
let fails={},n=0
function fail(k,p,old){if(!fails[k])fails[k]=[0,old.x,old.y,p.x,p.y,p.on];fails[k][0]++}
for(let j=0;j<1000;j++){
  let s=fresh(),row=j%6
  const [x,y,on]=[[360,1017,'base'],[360,877,'start'],[990,806,'bridge'],[618,560,'middle'],[840,420,'high'],[1150,242,'shelf']][row]
  for(let i=0;i<2;i++)Object.assign(s.players[i],{x,y,on})
  let input=[0,0]
  for(let k=0;k<850&&!s.reset;k++){
    if(!(k%25))input=input.map(()=>[0,1,4,3,6,2][Math.floor(rand()*6)])
    let orig=s.players.map(p=>({...p}))
    simulate(s,input)
    n++
    for(let i=0;i<2;i++){
      const p=s.players[i],old=orig[i]
      if(Math.abs(p.x-old.x)>6||Math.abs(p.y-old.y)>16)fail('warp',p,old)
      if(p.y>baseHeight(p.x)+.01||p.y<120||p.x<320||p.x>1600)fail('bounds',p,old)
      for(const [id,left,right,top,bottom] of terrain(s)){
        if(p.x+13<=left||p.x-13>=right)continue
        const tx=Math.max(left,Math.min(p.x,right))
        if(p.y>top(tx)+1&&p.y-64<bottom(tx)-1)fail('overlap '+id,p,old)
      }
    }
  }
}
require('node:assert/strict').deepEqual(fails,{})
console.log('Checked',n,'steps for overlaps, discontinuities and world bounds')
