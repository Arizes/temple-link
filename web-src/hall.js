const titleArt=new Image(),mapArt=new Image()
titleArt.src='hall.png'
mapArt.src='paths.png'
mapArt.onload=()=>{if(!$('#choose').hidden)updateList()}
function renderHome(){
  if(!titleArt.naturalWidth)return
  c.drawImage(titleArt,8,4,889,662,0,0,1370,1050)
  if(prefs.still)return
  c.save()
  c.globalCompositeOperation='lighter'
  for(let i=0;i<5;i++){
    const x=530+72*i+Math.sin(t*.61+i)*11
    c.globalAlpha=.042+.027*Math.sin(t*.88+i*3)
    c.save();c.translate(x,0);c.transform(1,0,(i-2)*.048,1,0,0)
    const ray=c.createLinearGradient(-48,0,48,0)
    ray.addColorStop(0,'#ffe69200');ray.addColorStop(.51,'#ffefba');ray.addColorStop(1,'#ffe69200')
    c.fillStyle=ray;c.fillRect(-48,0,96,1050);c.restore()
  }
  for(let i=0;i<24;i++){
    const u=(rand(i*17)+t*(.045+.053*rand(i+15)))%1
    const x=688+(rand(i+22)-.5)*570+Math.sin(i+t)*19,y=1010-u*1000
    c.globalAlpha=Math.sin(u*Math.PI)*(.53+.46*Math.sin(t*2.9+i*7))
    halo(x,y,16,'#fffad49c')
    oval(x,y,2.3,2.3,'#fffdeb')
    if(i%6===2){oval(x,y,1,8,'#ffffd8');oval(x,y,8,1,'#ffffd8')}
  }
  for(const i of [0,1]){
    const x=i?175:1180
    c.globalAlpha=.2+.14*Math.sin(t*3+i*2)
    halo(x,969,77,hues[i]+'b8')
    for(let j=0;j<6;j++){
      const u=(t*.54+rand(j+1))%1
      c.globalAlpha=.68*Math.sin(u*Math.PI)
      oval(x+Math.sin(t*2+j*19)*37,996-u*128,1.7,2.9,i?'#aeffff':'#ff9d18')
    }
  }
  c.restore()
}

const waypoints=[[450,561],[224,421],[674,421],[243,205],[660,205],[450,117]]
const routes=[
  [0,1,428,466,284,571],[0,2,490,470,609,571],
  [1,3,44,399,120,185],[2,4,865,382,738,183],
  [3,5,309,204,368,101],[4,5,584,181,561,94],
  [1,2,333,281,548,286]
]
function drawPaths(){
  const g=$('#routes').getContext('2d')
  if(!mapArt.naturalWidth)return
  g.save()
  // Blend the painted corners into the wood around the six playable rooms.
  for(let row=0;row<5;row++)for(let col=0;col<6;col++){
    g.save();g.translate(col*156,row*140)
    if(col%2){g.translate(156,0);g.scale(-1,1)}
    if(row%2){g.translate(0,140);g.scale(1,-1)}
    g.drawImage(mapArt,543,505,156,140,0,0,156,140);g.restore()
  }
  const shade=g.createRadialGradient(438,308,50,450,315,525)
  shade.addColorStop(0,'#ffcc5526');shade.addColorStop(1,'#1a0d0040')
  g.fillStyle=shade;g.fillRect(0,0,900,670)
  g.restore()
  const corners=document.createElement('canvas')
  corners.width=900;corners.height=670
  const ctx=corners.getContext('2d')
  for(const [x,y,r] of [[0,0,133],[900,0,183],[0,670,180],[900,670,193]]){
    const fade=ctx.createRadialGradient(x,y,r*.62,x,y,r)
    fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000')
    ctx.fillStyle=fade;ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  ctx.globalCompositeOperation='source-in'
  ctx.drawImage(mapArt,12,7,892,672,0,0,900,670)
  g.drawImage(corners,0,0)
  for(const [from,to,...handles] of routes){
    g.beginPath();g.moveTo(...waypoints[from]);g.bezierCurveTo(...handles,...waypoints[to])
    for(const [width,color] of [[20,'#2515005c'],[13,'#1e1103'],[8,times[from]?'#ffcd1b':'#a07425']]){
      g.lineWidth=width;g.strokeStyle=color;g.stroke()
    }
  }
}
function drawGem(g,n,current){
  g.save();g.clearRect(0,0,104,94);g.translate(52,44)
  const shape=n===5?[[ -42,-12],[-22,-34],[22,-34],[42,-12],[0,38]]:
    n===1||n===2?[[0,-36],[38,19],[27,32],[-27,32],[-38,19]]:
    [[0,-37],[32,-18],[32,18],[0,37],[-32,18],[-32,-18]]
  const face=(points,fill,stroke,width)=>{
    g.beginPath();points.forEach(([x,y])=>g.lineTo(x,y));g.closePath()
    g.lineJoin='round';g.lineWidth=width;g.strokeStyle=stroke;g.stroke();g.fillStyle=fill;g.fill()
  }
  face(shape,'#100907','#241507',20)
  face(shape,'#100907',current?'#ffeb16':times[n]?'#ffb20e':'#b28e45',12)
  face(shape,'#131009','#0a0806',5)
  const colors=times[n]?['#6cfce2','#02aa80','#0a725c']:current?['#f698ff','#ad36ff','#6a02b1']:['#d4d2c9','#878683','#55565b']
  shape.forEach(([x,y],j)=>{
    const [u,v]=shape[(j+1)%shape.length]
    face([[0,-5],[x*.88,y*.88],[u*.88,v*.88]],colors[j%3],colors[j%3],1)
  })
  g.fillStyle='#fff';g.font='bold 36px Georgia';g.textAlign='center';g.lineWidth=5;g.strokeStyle='#251007'
  g.strokeText(n+1,0,11);g.fillText(n+1,0,11);g.restore()
}
