// Game poses use the feet as the origin. The head follows travel independently
// of the leg cycle so a short hop doesn't restart the running animation.
const ink='#130e0a'
function outline(fill,width=1.75){
  c.fillStyle=fill;c.fill()
  c.strokeStyle=ink;c.lineWidth=width;c.stroke()
}
function roundPart(x,y,w,h,color,angle=0,width=1.65){
  c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);outline(color,width)
}
function limb(x,y,mx,my,tx,ty,color,width){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,tx,ty)
  c.lineWidth=width+2.8;c.strokeStyle=ink;c.stroke()
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function flame(side,pitch,wave){
  c.save()
  c.rotate(-side*Math.PI/2+pitch)
  c.beginPath();c.moveTo(-22,-5)
  c.quadraticCurveTo(-23,-15,-19,-25+wave)
  c.quadraticCurveTo(-18,-18,-15,-14)
  c.bezierCurveTo(-15,-23,-7+wave,-24,-12+wave,-37)
  c.quadraticCurveTo(-3,-32,-2,-20)
  c.quadraticCurveTo(5,-25,4-wave,-42)
  c.quadraticCurveTo(14,-31,14,-15)
  c.quadraticCurveTo(18,-19,18,-26-wave)
  c.bezierCurveTo(25,-12,25,8,16,16)
  c.bezierCurveTo(3,29,-23,21,-22,-5)
  c.closePath();outline('#ff3605',2)
  c.beginPath();c.moveTo(-19,-7)
  c.quadraticCurveTo(-18,-16,-14,-8)
  c.quadraticCurveTo(-8,-12,-9+wave,-24)
  c.quadraticCurveTo(-2,-19,-1,-11)
  c.quadraticCurveTo(8,-17,7-wave,-28)
  c.quadraticCurveTo(14,-17,11,-6)
  c.quadraticCurveTo(18,-9,18,-15)
  c.bezierCurveTo(30,27,-23,35,-19,-7)
  c.fillStyle='#f60700';c.fill()
  if(!prefs.still){
    const u=(t*2.6)%1
    if(u<.6){
      c.globalAlpha*=1-u/.6
      oval(4+wave*2,-44-u*14,1.6,3.1,'#ff5904',wave*.16)
    }
  }
  c.restore()
}
function ponytail(side,rise,fall,wave){
  const length=Math.max(side,fall)
  c.save()
  c.translate((-10-8*fall+5*rise)*side,-18+side*(5+10*fall-3*rise))
  c.rotate((1-side)*1.42*fall+side*(1.07*fall-.79*rise)+wave*.061)
  if(length>.04){
    c.scale(length,.55+.45*length)
    c.beginPath();c.moveTo(1,1)
    c.bezierCurveTo(-13,-1,-20,-19+wave,-47,-10+wave)
    c.bezierCurveTo(-30,-5,-30,21+wave,-11,8)
    c.quadraticCurveTo(-4,2,1,1);c.closePath()
    outline('#00bffe',1.9)
    c.beginPath();c.moveTo(-38,-11+wave)
    c.quadraticCurveTo(-27,-10,-28,5+wave)
    c.quadraticCurveTo(-21,11,-17,9)
    c.quadraticCurveTo(-16,-4,-21,-8+wave)
    c.fillStyle='#8eeaff';c.fill()
  }
  c.restore()
  if(side<.96&&fall<.55){
    roundPart(0,-20,10*(1-side)+1,10*(1-side)+1,'#00c4ff')
    oval(-2,-25,4*(1-side),2*(1-side),'#aff9ff')
    c.beginPath();c.moveTo(-16,7);c.lineTo(-20,23);c.lineTo(-6,15);c.closePath();outline('#00bdff')
  }
}
function fringe(side,up){
  c.save();c.translate(9*side,up?-3:0)
  c.beginPath();c.moveTo(-1,-19)
  c.bezierCurveTo(-11,-26,-22-8*side,-17,-25-7*side,-5)
  c.quadraticCurveTo(-6-5*side,-5,0,-16)
  c.quadraticCurveTo(6,-6,24-7*side,-5)
  c.quadraticCurveTo(17-7*side,-25,0,-19)
  c.closePath();outline('#00c0fb',1.8)
  oval(-12-3*side,-14,5.7,4.2,'#9cecfe',-.66)
  oval(8-2*side,-14,4.5,3.6,'#9cecfe',.77)
  c.restore()
}
function face(i,side,blink,look,up){
  c.save();c.translate(0,up?(i?-4:-14):look*11);c.scale(1,up?.82:1-.28*look)
  for(const j of [-1,1]){
    const size=j===1?1:1-side
    if(size<.15)continue
    const x=j*7.35+side*(j===1?4:15),y=-2
    c.save();c.translate(x,y);c.scale(size,blink)
    if(i){
      c.beginPath();c.moveTo(-4.5,3);c.bezierCurveTo(-5,-7,5,-7,4.5,3)
      c.quadraticCurveTo(0,2,-4.5,3);outline('#9bffff',1.55)
    }else roundPart(0,0,j===1?4.3:5,j===1?4:4.7,'#ffe71c',0,1.6)
    oval(side,0,1.23,1.42,ink);c.restore()
  }
  c.beginPath();c.moveTo(-6+16*side,10-side)
  c.quadraticCurveTo(1+13*side,14-side,7+9*side,8+4*side)
  c.strokeStyle=ink;c.lineWidth=1.9;c.stroke()
  c.restore()
}
function spirit(p,i){
  const still=prefs.still,walk=p.walk||0,phase=p.stride||0
  const turn=limit(p.turn??((p.lean||0)*2),-1,1)
  const side=Math.abs(turn),direction=side<.04?1:Math.sign(turn)
  const rise=p.rise||0,air=p.air||0,fall=Math.max(0,-rise)
  const wave=still?0:Math.sin(t*12+i*2)*1.6+Math.sin(t*19)*.7
  const land=still?0:Math.max(0,((p.land||0)-3)/5)*.66
  const bob=still?0:Math.abs(Math.sin(phase))*walk*.68+Math.sin(t*4+i)*.75*(1-walk)
  const frontAir=air*(1-side)
  const hip=-10+land*2-bob*.5-1.4*walk-2.7*frontAir,skin=i?'#02b4ed':'#e20701'
  c.save();c.translate(p.x,p.y);c.scale(direction,1)
  c.lineCap='round';c.lineJoin='round'
  if(p.ground)oval(0,0,13,2.7,'#0006')
  halo(0,-39,65,hues[i]+'a2')
  const swing=Math.sin(phase)*walk
  for(const j of [-1,1]){
    const lift=Math.max(0,j*Math.cos(phase))*walk
    const foot=j*(3.4*(1-side)+6.3*swing)+side*air*(j>0?2:-7)-lift*6
    const tuck=side*air*(j===1?1:6)
    limb(j*2*(1-side),hip,foot*.45+side*(3+lift*5+air*2),hip+3,foot,-2.5-lift*7-tuck,skin,3.5)
  }
  const chest=hip-10+1.8*land,lean=side*(p.push?5:2)
  limb(lean,chest,lean,hip,0,hip,skin,9-side*4)
  for(const j of [-1,1]){
    const casting=p.cast>0&&j===1
    const x=lean+j*(4-side*3),reach=casting?18:p.push?13:j*((1-side)*(4+air*1.5)-Math.sin(phase-.34)*walk*6)-air*side*5
    limb(x,chest,x+reach*.6,chest+4,x+reach,chest+(casting?-3:p.push?1:8)-air*(1+3*side)-Math.abs(swing)*2,skin,2.7)
  }
  c.translate(lean+side*1.5,chest-20-bob*.5+land)
  const pitch=limit(-rise*(i?.79:1.16)*side,-1.08,1.18)
  const drop=Math.min(1,fall*(1.87-.87*side))
  // The front-facing upstroke is a separate pose. Only the flame points down.
  const up=!still&&side<.14&&air>.84&&rise>.39&&p.vy< -100
  if(i&&!up)ponytail(side,Math.max(0,rise),drop,wave)
  if(!i)flame(side,up?Math.PI:pitch,wave)
  c.rotate(pitch)
  if(i){
    roundPart(0,0,20.4,20.5,'#00bfff',0,2)
    oval(-11,10,3.2,2.2,'#81e9ff',.75)
    fringe(side,up)
  }
  const blink=still?1:limit(Math.abs(((t+i*1.71)%4.3)-3.73)*21,.12,1)
  face(i,side,blink,(1-side)*drop,up)
  c.restore()
}
