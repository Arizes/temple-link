const titleArt=new Image()
titleArt.src='cover.png'
let homeWall
function vine(x,y,bend,len){
  c.save();c.translate(x,y)
  c.beginPath();c.moveTo(0,0)
  for(let n=1;n<=len;n++)c.lineTo(bend*Math.sin(n*.045),n)
  c.lineWidth=8;c.strokeStyle='#080c01';c.stroke()
  c.lineWidth=4;c.strokeStyle='#427315';c.stroke()
  for(let n=12;n<len;n+=21){
    const d=(n%2?1:-1),u=bend*Math.sin(n*.045)
    oval(u+d*8,n+5,8,17,'#101901',-d*.72)
    oval(u+d*9,n+5,6,15,n%2?'#5d931c':'#356710',-d*.72)
    oval(u+d*11,n+4,2,10,'#89aa24',-d*.72)
  }
  c.restore()
}
function hall(){
  const g=c.createLinearGradient(0,0,0,950)
  g.addColorStop(0,'#222409');g.addColorStop(.7,'#424017');g.addColorStop(1,'#161607')
  box(0,0,1370,1050,g)
  for(let r=0;r<21;r++)for(let j=-1;j<14;j++){
    const x=j*112+(r%2)*56,y=r*48
    const v=rand(r*31+j)
    box(x,y,111,47,'#1016039c',4)
    box(x+2,y+2,108,43,'rgba(91,88,38,'+(.21+v*.2)+')',5)
  }
  for(const side of [0,1]){
    c.save()
    if(side){c.translate(1370,0);c.scale(-1,1)}
    for(const [x,w] of [[276,94],[42,152]]){
      const shade=c.createLinearGradient(x,0,x+w,0)
      shade.addColorStop(0,'#272710');shade.addColorStop(.4,'#635932');shade.addColorStop(1,'#353017')
      for(let y=0;y<925;y+=76){
        box(x-3,y,w+6,77,'#181504',4)
        box(x,y+3,w,69,shade,4)
      }
      for(let y of [0,115,822,905]){
        box(x-22,y,w+44,47,'#191606',4)
        box(x-18,y+4,w+36,36,'#5c5026',5)
        box(x-15,y+5,w+30,6,'#8b7740')
        poly('#34280d',x+w/2-20,y+22,x+w/2,y+1,x+w/2+20,y+22,x+w/2,y+43)
      }
    }
    poly('#03060066',0,0,400,0,290,924,0,924)
    for(let j=0;j<12;j++)vine(j*36,-4,10+rand(j)*17,Math.floor(38+rand(j+7)*130+(12-j)*9))
    vine(190,0,16,480);vine(62,165,11,198)
    c.restore()
  }
  const shade=c.createRadialGradient(685,495,190,685,495,814)
  shade.addColorStop(0,'#130e0090');shade.addColorStop(.53,'#04090077');shade.addColorStop(1,'#000000e6')
  box(0,0,1370,1050,shade)
  for(let j=0;j<14;j++){
    const x=j*102
    box(x,918,102,68,'#060700')
    box(x+2,922,98,59,j%3?'#655a2c':'#726631',3)
    box(x+2,923,98,6,'#a79754')
    box(x,962,102,17,'#120e0038')
  }
  box(0,985,1370,65,'#161804')
  for(let x of [49,124,375,1002,1192,1314])vine(x,930,9,70)
  // Keep the title lettering from the supplied cover separate from the moving characters.
  c.save()
  c.beginPath();c.moveTo(307,49);c.lineTo(1064,49);c.lineTo(1064,318);c.lineTo(660,318);c.lineTo(596,242);c.lineTo(307,242);c.closePath();c.clip()
  const logo=document.createElement('canvas')
  logo.width=512;logo.height=174
  const logoCtx=logo.getContext('2d')
  logoCtx.drawImage(titleArt,0,-12)
  const pixels=logoCtx.getImageData(0,0,512,174),rgba=pixels.data
  for(let i=0;i<rgba.length;i+=4){
    const [r,g,b]=[rgba[i],rgba[i+1],rgba[i+2]]
    const ink=Math.max(r-g,b-g,r-b-35,g-b-35,32-Math.max(r,g,b))
    rgba[i+3]=limit((ink-4)*14,0,255)
  }
  logoCtx.putImageData(pixels,0,0)
  c.shadowColor='#000';c.shadowBlur=8;c.shadowOffsetY=6
  c.drawImage(logo,307,49,757,269)
  c.restore()
}
function renderHome(){
  if(!titleArt.naturalWidth||!sheet.naturalWidth)return
  if(!homeWall){
    canvas.width=1370;canvas.height=1050
    hall()
    homeWall=document.createElement('canvas')
    homeWall.width=1370;homeWall.height=1050
    homeWall.getContext('2d').drawImage(canvas,0,0)
  }
  c.drawImage(homeWall,0,0)
  for(let i=0;i<2;i++){
    const x=i?1140:230
    halo(x,825,242,hues[i]+'4f')
    c.save();c.translate(x,922);c.scale(3.95,3.95)
    spirit({x:0,y:0,ground:true,facing:i?-1:1},i)
    c.restore()
    const px=i?1244:126
    halo(px,437,123,hues[i]+'7a')
    const bob=5*Math.sin(t*2.4+i)
    c.save();c.translate(px,437+bob);c.scale(1.45,1.45)
    jewel(0,0,i);c.restore()
    for(let j=0;j<16;j++){
      const u=(rand(j*9+i)+t*.095)%1
      const dx=px+(rand(6*j)-.5)*240,dy=600-u*365
      halo(dx,dy,11,'#ffffcc52')
      oval(dx,dy,1.8,1.8,'#fff6b8')
    }
  }
}
function previewMap(g,n){
  if(!n){
    if(stone.naturalWidth)g.drawImage(stone,275,30,1370,1020,0,0,300,170)
    return
  }
  g.save();g.scale(.25,.25)
  const l=levels[n]
  g.fillStyle='#242708';g.fillRect(0,0,1200,680)
  for(const [x,y,w] of l.ledges){
    g.fillStyle='#968546';g.fillRect(x,y,w,33)
    g.fillStyle='#bfb16b';g.fillRect(x,y,w,5)
  }
  for(const [x,y,w,i] of l.pools){
    g.fillStyle=hues[i];g.fillRect(x,y-5,w,25)
  }
  for(const [x,y,i] of l.gems){
    g.fillStyle=hues[i];g.beginPath();g.moveTo(x-22,y-12);g.lineTo(x+22,y-12);g.lineTo(x,y+18);g.fill()
  }
  for(const [i,[x,y]] of l.doors.entries()){
    g.strokeStyle=hues[i];g.lineWidth=9;g.strokeRect(x-29,y-70,58,70)
  }
  for(const [x,y,a,b] of l.gates||[]){
    g.fillStyle='#ffc420';g.fillRect(x-28,y-16,56,16);g.fillRect(a-7,b-119,14,119)
  }
  g.restore()
}
