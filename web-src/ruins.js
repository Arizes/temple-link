const ruins=new Image()
ruins.src='ruins.png'
let foliage,stones,scenery,sceneryLevel
const roomLooks=[
  ['#1714000b',1.2],['#20270014',1.45],['#6a370018',.74],
  ['#00334418',.97],['#1d11001a',.85],['#10260017',1.63],
  ['#6016001b',.87],['#08282822',1.21],['#12323620',.78],['#4316031a',.68]
]
// The source is the supplied temple frame. Keep the original brush marks
// when separating the trailing foliage from the stone it grows over.
function materialLayers(){
  function layer(ivy){
    const sheet=document.createElement('canvas')
    sheet.width=ruins.width;sheet.height=ruins.height
    const g=sheet.getContext('2d')
    g.drawImage(ruins,0,0)
    const img=g.getImageData(0,0,sheet.width,sheet.height),d=img.data
    for(let k=0;k<d.length;k+=4){
      const [r,v,b]=[d[k],d[k+1],d[k+2]]
      const leaf=v>r+13&&v>b+8
      if(ivy?!leaf:!leaf&&r<59&&v<60&&b<22)d[k+3]=0
    }
    g.putImageData(img,0,0)
    return sheet
  }
  stones=layer(false);foliage=layer(true)
}
function relief(src,sx,sy,w,h,x,y,dw,dh,flip=false){
  if(!flip){c.drawImage(src,sx,sy,w,h,x,y,dw,dh);return}
  c.save();c.translate(x+dw,y);c.scale(-1,1);c.drawImage(src,sx,sy,w,h,0,0,dw,dh);c.restore()
}
const clusters=[
  [170,96,40,35],[302,89,48,39],[480,449,72,40],[642,448,76,42],
  [235,449,45,39],[371,440,68,48],[78,444,76,48],[620,101,56,47],
  [395,314,92,59],[769,304,70,64],[484,91,63,38],[483,346,40,32]
]
function ivy(idx,x,y,size=1,flip=false){
  const [a,b,w,h]=clusters[idx]
  relief(foliage,a,b,w,h,x,y,w*size,h*size,flip)
}
function weatheredWall(w,h,look){
  const sw=208,sh=108,scale=w===1370?1.48:1.13
  const tw=Math.round(sw*scale),th=Math.round(sh*scale)
  for(let y=0;y<h;y+=th)for(let x=0;x<w;x+=tw){
    relief(ruins,321,150,sw,sh,x,y,tw,th,(x/tw+y/th)%2===1)
  }
  box(0,0,w,h,roomLooks[look][0])
}
const courses=[[145,96,130],[220,96,151],[483,96,133],[90,454,149],[235,454,177],[434,454,168],[581,454,137],[4,611,106],[667,611,102]]
function ashlar(points,seed){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
  c.save();c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.lineJoin='round'
  c.shadowColor='#050500bd';c.shadowOffsetY=4;c.shadowBlur=6
  c.fillStyle='#494219';c.fill();c.shadowColor='transparent'
  c.strokeStyle='#100f03';c.lineWidth=2.4;c.stroke();c.clip()
  const rows=Math.max(1,Math.round((bottom-top)/29)),height=(bottom-top)/rows
  for(let row=0;row<rows;row++){
    const y=top+row*height
    let n=row*5+seed
    for(let x=left-13-(row%2)*62;x<right;){
      const bare=row&&top===610
      const [u,v,width]=bare?[[219,97,87],[22,611,84],[535,97,83],[692,612,68]][n%4]:courses[(n*7+3)%courses.length]
      const span=Math.round(width*(1.03+.18*(n%3)))
      relief(ruins,u,v,width,24,x,y,span,height+1,n%2!==0)
      x+=span-1;n++
    }
    if(row)box(left,y,right-left,1.5,'#21170477')
    if(row&&top===610)box(left,y,right-left,height,'#140f047a')
  }
  c.restore()
}
function masonry(x,y,w,h,k){
  const left=x>0,right=x+w<1200,a=x+w
  const chip=right?Math.min(13,h*.45):0
  ashlar([[x,y],[a,y],[a,y+h*.37],[a-chip,y+h-1],[a-46,y+h],[a-52,y+h-3],
    [a-59,y+h],[x+34,y+h],[x+27,y+h-2],[x+(left?8:0),y+h],[x,y+h-(left?8:0)]],k)
  for(let dx=36+k%4*34;dx<w-32;dx+=227){
    const at=x+dx
    c.beginPath();c.moveTo(at,y+.5);c.lineTo(at-3,y+6);c.lineTo(at+2,y+9)
    c.lineTo(at-2,y+15);c.moveTo(at+2,y+9);c.lineTo(at+7,y+7)
    c.strokeStyle='#231b0bce';c.lineWidth=1.3;c.stroke()
  }
}
function surround(w,h,look){
  const dense=roomLooks[look][1]
  for(let i=0;i<2;i++){
    const x=i?w-20:0
    for(let y=0,j=0;y<h;y+=148,j++){
      const u=j%2?1:840
      relief(ruins,u,128,15,146,x,y,20,149,i===0)
      if(j%2===look%2)ivy((j+look)%7,x-9,y+42,.74,!!i)
    }
  }
  for(let x=0;x<w;x+=218)relief(ruins,21,0,198,11,x,0,219,13)
  for(let n=0;n<4*dense;n++){
    ivy((look+n)%7,37+(n*283+look*53)%(w-110),-12,1.1,n%2===0)
  }
  // Recessed corner buttresses sit behind the contact surfaces.
  c.save();c.globalAlpha=.84
  for(const side of [0,1]){
    const wide=side?(look%3===1?108:look===8?106:79):look===8?42:64
    const x=side?w-wide:0
    relief(stones,724,204,118,162,x,h-70-wide*1.32,wide,wide*1.33,!side)
    if(side&&look===8)ivy(9,x+25,h-143,1.18)
    if((look+side)%2===0&&look!==0&&look!==8)relief(stones,724,204,118,162,x,153-wide*.93,wide,wide*.98,!side)
  }
  c.restore()
}
function pendant(x,y,w,h){
  c.beginPath();c.moveTo(x,y)
  c.lineTo(x+w,y);c.lineTo(x+w*.68,y+h*.32);c.lineTo(x+w*.38,y+h);c.closePath()
  outline('#83a6a2',1)
  poly('#cadbc6',x+1,y,x+w*.35,y+2,x+w*.38,y+h*.72)
}
function chain(x,top,bottom){
  c.drawImage(ruins,259,143,23,24,x-12,top-11,24,25)
  for(let y=top+13;y<bottom;y+=25){
    const h=Math.min(25,bottom-y)
    c.drawImage(ruins,265,179,11,h,x-5,y,11,h)
  }
}
function tendril(x,y,length,dir){
  c.save();c.translate(x,y);c.scale(dir,1)
  c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(2,length*.19,21,length*.31,12,length*.55)
  c.quadraticCurveTo(5,length*.83,18,length)
  c.strokeStyle='#0b1000';c.lineWidth=4;c.stroke()
  c.strokeStyle='#354513';c.lineWidth=2;c.stroke()
  ivy(10,-11,-5,.69);ivy(0,7,length*.32,.45,true);ivy(1,-3,length*.65,.42)
  c.restore()
}
function fixtures(look){
  const hangers=[[],[[316,207,310],[728,207,310]],[[566,345,460],[830,345,460]],
    [[161,194,310],[420,194,310],[702,203,310],[1001,203,310]],[[432,214,310],[676,214,310]],
    [[520,362,460],[717,362,460]],[],[],[[412,298,460],[957,298,460]],[]]
  for(const args of hangers[look])chain(...args)
  const trails=[
    [[129,5,83,1],[1096,5,112,-1],[594,271,60,1],[1240,624,68,-1]],
    [[321,177,55,-1],[700,330,87,-1],[1082,7,92,-1],[52,6,118,1],[820,481,59,-1]],
    [[54,7,63,1],[671,179,49,1],[1000,337,64,-1]],
    [[103,180,51,1],[1175,9,113,-1],[989,330,58,-1]],
    [[228,180,82,1],[1168,3,99,-1],[635,329,69,1]],
    [[82,3,97,1],[967,5,119,1],[319,176,56,-1],[154,330,85,-1],[680,327,72,1],[1090,332,69,-1],[783,479,52,1]],
    [[173,9,71,1],[924,180,65,-1],[1127,324,70,-1]],
    [[72,11,96,1],[513,174,45,-1],[965,326,112,-1],[45,323,78,1]],
    [[90,6,118,-1],[1142,7,54,-1],[504,175,72,1],[1033,176,94,-1],[1000,474,59,1]],
    [[84,174,67,1],[1123,323,41,-1]]
  ]
  for(const args of trails[look])tendril(...args)
}
function trim(l,look){
  const density=roomLooks[look][1]
  const avoid=(x,y)=>l.pools?.some(([u,v,w])=>v===y&&x>u-26&&x<u+w+26)
  for(const [j,[x,y,w]] of l.ledges.entries()){
    const h=y===610?70:look>=6?22:30
    masonry(x,y,w,h,look+3*j)
    for(let u=x+21+((look+j)*31)%80,k=0;u<x+w-15;k++,u+=Math.round((110+(k%3)*58)/density)){
      const a=(look*3+k*5+j*2)%clusters.length
      if(!avoid(u,y))ivy(a,u-19,y-7,.77+.13*(k%4),k%2===0)
      else ivy((a+3)%7,u-28,y+12,.57)
    }
    if(w>300){
      const px=x===0?x:x+w>1190?1180:x+w-46
      ivy(j%2?8:7,px-15,y-5,.95,!!(j%2))
    }
    if(look===8&&y<600){
      for(const [u,length] of (y===160?[[448,16],[529,22],[917,14],[1103,25]]:[[143,11],[262,16],[593,24],[924,12]])){
        pendant(u,y+h-2,9,length);pendant(u+10,y+h-2,6,length*.6)
        if(length>15)pendant(u+17,y+h-2,6,length*1.2)
      }
    }
  }
}
function clockFrame(x){
  c.save();c.translate(x,0)
  c.beginPath();c.moveTo(-89,-2);c.lineTo(-63,42);c.lineTo(63,42);c.lineTo(89,-2)
  outline('#100f03',3)
  c.strokeStyle='#8d7534';c.lineWidth=3;c.stroke()
  relief(foliage,344,0,172,34,-98,-8,196,33)
  c.restore()
}
function ruinsBackdrop(l,look){
  if(!ruins.naturalWidth||!stone.naturalWidth)return false
  if(sceneryLevel!==l){
    if(!stones)materialLayers()
    const w=canvas.width,h=canvas.height
    c.save();c.imageSmoothingEnabled=false
    weatheredWall(w,h,look)
    surround(w,h,look)
    fixtures(look)
    if(look===0)forestMasonry()
    else trim(l,look)
    c.restore()
    scenery??=document.createElement('canvas')
    scenery.width=w;scenery.height=h
    scenery.getContext('2d').drawImage(canvas,0,0)
    sceneryLevel=l
  }else c.drawImage(scenery,0,0)
  return true
}
function roomTime(s){
  clockFrame(canvas.width/2)
  c.save()
  c.fillStyle='#ffdf37';c.font='27px Georgia,serif';c.textAlign='center'
  c.fillText(timerText(s.ticks),canvas.width/2,30)
  c.restore()
}
function waveOffset(seconds,type){
  // Five distinct drawings per cycle. Lava and mud run against the water.
  const frame=Math.floor(seconds*(type===1?12.5:25/3))
  return (type===1?1:-1)*(frame%5)*7
}
function pool(x,y,w,i){
  const depth=16,rim=Math.min(23,w*.19),offset=waveOffset(t,i)
  c.save();c.translate(x,y)
  c.beginPath();c.moveTo(-3,-4);c.lineTo(w+3,-4);c.lineTo(w,0)
  c.lineTo(w-rim,depth);c.lineTo(rim,depth);c.lineTo(0,0);c.closePath();c.clip()
  function layer(z,color){
    c.beginPath();c.moveTo(offset-35,z-2)
    for(let j=offset-35;j<=w;j+=35)c.quadraticCurveTo(j+17.5,z+4.2,j+35,z-2)
    c.lineTo(w+40,depth+2);c.lineTo(-36,depth+2);c.closePath()
    c.fillStyle=color;c.fill()
    c.strokeStyle=z?'#dc3204':'#090e02';c.lineWidth=z?.7:1.6;c.stroke()
  }
  layer(0,['#fd5f0a','#317d80','#196b05'][i])
  if(!i)layer(7,'#ef1804')
  c.restore()
  c.save();c.translate(x,y)
  c.beginPath();c.moveTo(0,0);c.lineTo(rim,depth);c.lineTo(w-rim,depth);c.lineTo(w,0)
  c.strokeStyle='#100d02';c.lineWidth=1.6;c.stroke();c.restore()
}
function dust(s){
  if(prefs.still)return
  for(let i=0;i<6;i++){
    const life=(t*.26+i*.391)%1,seed=Math.floor(t*.26+i*.391)*19+i*47+s.level
    const x=65+rand(seed+6)*(canvas.width-130),y=77+rand(seed+11)*(canvas.height-128)-life*45
    const strength=Math.sin(Math.PI*life)**5
    if(strength<.04)continue
    c.save();c.globalAlpha=strength*.67
    halo(x,y,36,'#fffee285');oval(x,y,1.65,1.65,'#fffde4');c.restore()
  }
}
function vapor(p,remaining){
  const u=1-remaining/33
  c.save();c.globalAlpha=Math.pow(1-u,.72)*.83
  for(let j=0;j<8;j++){
    const x=p.x+Math.sin(j*4.25)*(11+u*29),y=p.y-20-u*(35+rand(j+1)*36)
    halo(x,y,30,'#e4e1d595')
  }
  c.restore()
}
function jewel(x,y,i){
  const v=0
  c.save();c.translate(x,y+v)
  halo(0,0,32,i?'#00acdb4b':'#db30003d')
  c.beginPath();c.moveTo(-20,-6);c.lineTo(-13,-16);c.lineTo(13,-16);c.lineTo(20,-6);c.lineTo(0,17);c.closePath();c.clip()
  c.drawImage(ruins,i?434:389,50,32,28,-21,-18,42,37);c.restore()
}
function exitDoor(x,y,i,open){
  c.drawImage(ruins,i?84:16,30,61,66,x-38,y-83,76,83)
  ivy(i?1:5,x-49,y-6,.62,!!i)
  if(open){
    box(x-24,y-66,48,66,'#0f1005e8')
    halo(x,y-32,57,hues[i]+'79')
    label(i?'♀':'♂',x,y-26,26,hues[i])
  }
}
function switchPlate(x,y,on){
  c.drawImage(ruins,on?195:149,on?82:440,39,14,x-28,y-(on?9:16),56,on?9:16)
}
function portcullis(x,y,h){
  c.drawImage(ruins,416,367,23,87,x,y,24,h)
  if(h>112)ivy(0,x+10,y+h*.4,.68,true)
}
