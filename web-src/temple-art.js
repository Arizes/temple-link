const stone=new Image()
stone.src='forest.png'
function forestMasonry(){
  c.save();c.translate(-275,0)
  ashlar([[305,1017],[1520,1017],[1520,930],[1541,909],[1626,909],[1626,1050],[292,1050]],1)
  ashlar([[282,877],[730,877],[726,910],[282,910]],2)
  ashlar([[281,735],[873,735],[943,806],[1440,806],[1456,837],[1220,837],[1185,870],[1154,870],[1127,837],[903,837],[835,768],[281,768]],4)
  ashlar([[447,560],[975,560],[1011,595],[1626,595],[1626,730],[1540,730],[1451,650],[1396,628],[942,628],[902,593],[447,593]],5)
  ashlar([[288,278],[483,278],[483,420],[942,420],[1011,347],[1210,347],[1283,420],[1433,420],[1470,456],[1470,488],[1415,488],[1388,453],[289,453]],7)
  ivy(8,378,267,1.15,true);ivy(9,317,354,1.4)
  ashlar([[646,171],[766,171],[835,242],[1626,242],[1626,275],[770,275],[770,347],[696,347],[696,205],[636,205]],6)
  for(const [j,x,y] of [[4,440,870],[0,660,868],[5,307,729],[8,814,733],[7,1031,797],[10,1360,799],[6,456,553],[0,745,550],[8,951,563],[5,1318,587],[6,544,412],[1,803,416],[9,990,357],[2,1226,373],[1,1410,416],[0,647,167],[5,697,299],[8,945,229],[1,1290,236],[8,758,1004],[2,1090,1010],[8,1530,905]])
    ivy(j,x,y,1.2)
  for(const i of [0,1])for(let y=10;y<1050;y+=172)relief(ruins,841,134,16,145,i?1615:288,y,19,175,!i)
  c.restore()
}
function timerText(ticks){
  const n=Math.floor(ticks/60)
  return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
}
function forestPaint(s){
  if(!ruinsBackdrop(forestLevel,0))return
  roomTime(s)
  c.save();c.translate(-275,0)
  dust(s)
  if(prefs.hints){
    c.save();c.font='small-caps 34px Georgia';c.textAlign='center'
    c.shadowColor='#030200';c.shadowBlur=4;c.strokeStyle='#150f03';c.lineWidth=3.5
    function hint(str,x,y,color='#f9d976'){
      c.strokeText(str,x,y);c.fillStyle=color;c.fillText(str,x,y)
    }
    const [red,blue]=s.players
    if(blue.y>=790&&blue.x<1450){
      hint('Use',483,815);hint('A W D',578,815,'#91ddff');hint('to',660,815)
      hint('move Watergirl',571,857)
    }
    if(red.y>880&&red.x<1450){
      hint('Use',483,955);hint('\u2190 \u2191 \u2192',576,955,'#ff5836');hint('to',665,955)
      hint('move Fireboy',571,997)
    }
    if(s.players.some(p=>p.y>875&&p.x>490))hint('Never mix fire and water!',1170,915)
    if(s.players.some(p=>p.on==='bridge'&&p.x>800))hint('Green mud kills them both',1150,710)
    if(s.players.some(p=>p.on==='bridge'&&p.x<=800))hint('Walk past the lever',833,683)
    if(s.players.some(p=>p.on==='middle'&&p.x<870))hint('Hold the plate for your partner',853,493)
    c.restore()
  }
  forestLevel.gems.forEach(([x,y,type],j)=>{if(!(s.gems&1<<j))jewel(x,y,type)})
  forestLevel.doors.forEach(([x,y],i)=>exitDoor(x,y,i,s.gems===255))
  switchPlate(658,560,s.pressed&1);switchPlate(1370,420,s.pressed&2)
  c.drawImage(stone,308,560,140,34,308,s.yellow,140,34)
  c.drawImage(stone,1470,455,143,35,1470,s.purple-1,143,35)
  c.drawImage(stone,1047,277,72,70,s.crate-36,upper(s.crate)-70,72,70)
  if(s.lever)halo(375,s.yellow+16,82,'#ffe12065')
  if(s.pressed)halo(1540,s.purple+16,84,'#ff43ef7a')
  c.save();c.translate(607,735);c.rotate(-1.19*(s.handle||0))
  c.beginPath();c.moveTo(-7,0);c.lineTo(14,-41);c.lineTo(14,-52)
  c.lineTo(35,-52);c.lineTo(35,-26);c.lineTo(11,0);c.closePath();c.clip()
  c.drawImage(stone,596,683,45,54,-11,-52,45,54);c.restore()
  if(s.lever)halo(577,695,22,'#fff32ccc')
  c.drawImage(stone,571,730,77,24,571,730,77,24)
  const solids=terrain(s)
  for(const [j,p] of s.players.entries()){
    if(s.reset&&s.lost===j){vapor(p,s.reset);continue}
    c.save()
    let room=110
    for(const [,a,b,,bottom] of solids){
      if(p.x<a||p.x>b)continue
      const gap=p.y-bottom(p.x)
      if(gap>0)room=Math.min(room,gap)
    }
    // The hair and flame can touch the stone without changing the collision body.
    c.beginPath();c.rect(p.x-75,p.y-room,150,room+12);c.clip()
    c.translate(p.x,p.y);c.scale(1.08,1.08)
    spirit({...p,x:0,y:0},j)
    c.restore()
  }
  for(const a of forestLevel.pools)pool(...a)
  c.restore()
}
function drawLevel(s){
  const first=!s.solo&&s.level===0
  if(canvas.width!==(first?1370:1200)){
    canvas.width=first?1370:1200
    canvas.height=first?1050:680
    $('#stage').classList.toggle('forest',first)
  }
  if(s.solo)paintTrial(s)
  else if(first)forestPaint(s)
  else paint(s)
}
