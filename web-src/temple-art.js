const stone=new Image()
stone.src='forest.png'
function forestMasonry(){
  c.save();c.translate(-275,0)
  ashlar([[305,1017],[1400,1017],[1506,909],[1626,909],[1626,1050],[292,1050]],1)
  ashlar([[282,877],[730,877],[726,910],[282,910]],2)
  ashlar([[281,735],[873,735],[943,806],[1440,806],[1456,837],[903,837],[835,768],[281,768]],4)
  ashlar([[447,560],[975,560],[1011,595],[1626,595],[1626,730],[1540,730],[1451,650],[1396,628],[942,628],[902,593],[447,593]],5)
  ashlar([[288,420],[942,420],[1011,347],[1210,347],[1283,420],[1433,420],[1470,456],[1470,488],[1415,488],[1388,453],[289,453]],7)
  ashlar([[646,171],[766,171],[835,242],[1626,242],[1626,275],[770,275],[770,347],[696,347],[696,205],[636,205]],6)
  for(const [j,x,y] of [[4,440,870],[0,660,868],[5,307,729],[8,814,733],[7,1031,797],[10,1360,799],[6,456,553],[0,745,550],[8,951,563],[5,1318,587],[6,544,412],[1,803,416],[9,990,357],[2,1226,373],[1,1410,416],[0,647,167],[5,697,299],[8,945,229],[1,1290,236],[8,758,1004],[2,1090,1010],[8,1480,925]])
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
  pool(918,1017,153,0);pool(1194,1017,147,1);pool(1131,806,147,2)
  if(s.ticks<161&&prefs.hints){
    c.save();c.font='small-caps 29px Georgia';c.textAlign='left'
    c.shadowColor='#030200';c.shadowBlur=3;c.fillStyle='#eec445'
    c.fillText('Watergirl   A  W  D',425,833)
    c.fillText('Fireboy   ?  ?  ?',425,977);c.restore()
  }
  forestLevel.gems.forEach(([x,y,type],j)=>{if(!(s.gems&1<<j))jewel(x,y,type)})
  forestLevel.doors.forEach(([x,y],i)=>exitDoor(x,y,i,s.gems===255))
  switchPlate(658,560,s.pressed&1);switchPlate(1370,420,s.pressed&2)
  c.drawImage(stone,308,560,140,34,308,s.yellow,140,34)
  c.drawImage(stone,1470,455,143,35,1470,s.purple-1,143,35)
  c.drawImage(stone,1047,277,72,70,s.crate-36,upper(s.crate)-70,72,70)
  c.save();c.translate(607,735);c.scale(s.lever?-1:1,1)
  c.drawImage(stone,596,683,45,54,-11,-52,45,54);c.restore()
  c.drawImage(stone,571,730,77,24,571,730,77,24)
  const solids=terrain(s)
  for(const [j,p] of s.players.entries()){
    c.save();if(s.reset)c.globalAlpha=s.reset/30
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
