// Each recording is tied to a physical location in the room. Progress keys stay
// independent of cabinet order, settings, and the original Secret Files.
const tapeDeck=(()=>{
 const $=id=>document.getElementById(id), box=$('tapes'), rack=$('rack'), tube=$('tube'), ctx=tube.getContext('2d');
 const keys=$('tapeKeys'), title=$('tapeTitle'), score=$('tapeScore');
 const data=[
  ['Cake Run','Collect the three cupcakes before the party.','The last candle burns blue.','UUDL'],
  ['Vice Run','Left or Right changes lanes. OK holds your lane. Dodge nine roadblocks in the getaway car.','The getaway car disappears over the bridge.','RRUD'],
  ['Ice Mine','Slide across the ice blocks and stop on the diamond. OK resets.','The diamond is yours.','DLUR'],
  ['Home Run Derby','OK pitches. Press OK again in the gold zone. Hit three homers in five pitches at the Trop.','A shot off the catwalk!','URDL'],
  ['Dive Lights','Power the underwater city. OK switches a porthole and its neighbors. Light them all.','The pier lights come back on.','UDUD'],
  ['Vault Salvage','Open Vault 101 by matching four pairs of supplies. Press OK to search.','Fresh supplies for Vault 101.','LLDU'],
  ['Dragon Shout','Learn the runes. OK hides them. Repeat the shout with the arrows.','An egg cracks under the moon.','LURU'],
  ['Amp Rush','Press OK as each note crosses the gold line. Land five beats.','The crowd demands an encore.','UDLR'],
  ['Pier Parade','Walk on every plank once. OK resets the path.','Footprints lead to the old pier.','LUUR'],
  ['Ray Watch','Move the sonar cursor. OK pings the distance in horizontal plus vertical steps. Find the ray.','A ray swims past the pier.','RDLD'],
  ['Flash Trap','Hit OK to shine your flashlight when the bear stands on the X. Stop it three times.','The bear freezes under the spotlight.','DDRU'],
  ['Vice Heist','Crack the bank safe. Left and Right pick a dial. Up and Down turn it. OK tests.','A spare key falls out.','LLUD'],
  ['Ore Cart','Push the ore block onto the gold cross in the mine. OK resets.','The ore cart rolls into daylight.','DRUL'],
  ['Steal Home','Sneak past the fielders to home plate. OK waits one turn.','Safe at the Trop!','LDRU'],
  ['Deep Current','Restore two flooded districts. Arrows select a fuse. OK toggles it. Match the amperage.','The old sign lights up.','DUDU'],
  ['Vault Signal','Restore the vault terminal. Left and Right move the divider. OK swaps adjacent strips.','One face is still missing.','RRDU'],
  ['Rune Wall','Decode the mountain inscription. Arrows choose letters. OK guesses. Six misses reset.','A dragon circles the summit.','RLDD'],
  ['Amp Duel','Left takes one beat, Right takes two. OK confirms. Force your rival to take the last beat.','The amps fall silent.','DRDR'],
  ['Bell Tower','Move all rings to the right post. Arrows choose a post. OK lifts or drops. Smaller goes on top.','The bell rings underwater.','LDLU'],
  ['Six AM','Left or Right guards a door. Up guards both. Down rests. OK advances an hour. Save power.','Sunlight reaches the service door.','ULDR'],
  ['Boost Cup','Aim at the open corner with the arrows. OK boosts the car into the ball. Score three goals.','Hat trick!'],
  ['Moonfall','Left and Right steer. Up fires the landing thruster. Land on the beacon at speed 2 or less.','Touchdown.'],
  ['Solar Siege','Move your ship left or right and fire with OK. Break all five shields. Enemies drift after each shot.','Orbit secured.'],
  ['Neon 21','Beat the dealer without going over 21. OK draws a card. Down stands. Win two hands.','The house pays out.'],
  ['Storm Drop','Steer with arrows. OK places a ramp and advances. Get to the crate before the storm closes.','Supply drop secured.'],
  ['Black Signal','Find the hidden transmission on the radar. OK reports the distance in horizontal plus vertical steps.','Signal intercepted.'],
  ['Hot Pursuit','Left and Right steer your cruiser. OK holds lane. Block the getaway car three times.','Road secured.']
 ];
 const arrow={U:'▲',D:'▼',L:'◀',R:'▶'}, delta={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]};
 const locations=[...dock,$('tour'),$('east')];
 // The previous edition's clears unlock replacement games without awarding a new win.
 const changed=[1,3,7,9,10,12,13,16,17];
 const slot=i=>(changed.includes(i)?'arc:':i<9?'tape:':'remix:')+i;
 const status=i=>preference(slot(i))||(changed.includes(i)&&(preference('tape:'+i)||preference('remix:'+i))?'found':i>=9&&preference('tape:'+i)?'found':'');
 const shift=()=>nightShift()?10:0;
 const num=i=>String(i+1).padStart(2,'0');
 let id=0,phase='',spot=0,typed='',state,origin,feedback='';
 function info(a,b){$('tapeInfo').firstChild.textContent=a;$('tapeInfo').lastChild.textContent=b}
 function range(){return Array.from({length:10},(_,i)=>i+shift())}
 function refresh(){
  const total=data.filter((_,i)=>status(i)==='clear').length;
  $('tapeMenu').lastChild.textContent=total+' / 20 cleared';
  if(phase==='list') list();
 }
 let cabinet=-1,timer;
 const gameFor=(index,night=nightShift())=>index<7||index===14?(index===14?7:index)+(night?10:0):index+13;
 function arcade(index){
  cabinet=index;id=gameFor(index);origin=selected;play()
 }
 function stop(){cancelAnimationFrame(timer);timer=null}
 function show(mode){
  stop();
  phase=mode;
  rack.hidden=mode!=='list';tube.hidden=mode==='list';
  box.classList.toggle('dark',nightShift());
  if(!box.open)box.showModal();
  if(mode!=='list') $('tapeBack').blur();
 }
 function highlight(i){
  id=i;
  const found=status(i);
  info(data[i][0],found?data[i][1]:'Find '+locationName(i%10)+' on the home screen. OK starts a guided hunt.');
  keys.textContent='ARROWS  SELECT     OK  '+(found?'REPLAY':'HUNT')+'     BACK  EXIT';
 }
 function locationName(n){return n<8?locations[n].getAttribute('aria-label'):(n===8?'the left painting':'the right painting')}
 function list(){
  show('list');
  if(Math.floor(id/10)!==shift()/10)id=shift();
  title.textContent='LOST TAPES';
  score.textContent=(nightShift()?'NIGHT':'DAY')+' SHIFT   '+range().filter(i=>status(i)==='clear').length+' / 10';
  rack.replaceChildren();
  range().forEach(i=>{
   const b=document.createElement('button');
   b.dataset.state=status(i)||'locked';
   b.innerHTML='<canvas width="160" height="80"></canvas><b></b><span></span>';
   reels.cover(b.firstChild,i);
   b.querySelector('b').textContent=data[i][0];
   b.lastChild.textContent=status(i)==='clear'?'★ CLEARED':status(i)?'READY':'HUNT';
   b.onfocus=()=>highlight(i); b.onpointermove=()=>{if(document.activeElement!==b)b.focus()};
   b.onclick=()=>{id=i;if(status(i))play();else hunt()};
   rack.append(b);
  });
  rack.children[id%10].focus();
 }
 function open(){origin=selected;id=range().find(i=>status(i)!=='clear')??shift();list()}
 function clearAim(){locations.forEach(el=>el.classList.remove('aim'));main.classList.remove('hunting');$('huntBar').hidden=true}
 function reset(){stop();cabinet=-1;clearAim();phase='';if(box.open)box.close()}
 function finish(){reset();focusHome(origin||selected)}
 function back(){
  if(cabinet>=0){reset();extras.showModal();browse();return}
  if(phase==='list')finish();
  else {clearAim();list()}
 }
 function point(n){
  locations[spot].classList.remove('aim');spot=n;
  locations[spot].classList.add('aim');
  $('huntBar').textContent='REC '+num(id)+'   •   '+locationName(id%10)+'   /   ◀ ▶ MOVE   ▲ WALL   ▼ ROW   OK CHECK   BACK CANCEL';
 }
 function hunt(){
  phase='hunt';box.close();main.classList.add('hunting');
  $('huntBar').hidden=false;point(dock.indexOf(origin)>=0?dock.indexOf(origin):0);
 }
 function check(){
  if(spot!==id%10){$('huntBar').textContent='No signal. Try '+locationName(id%10)+'   •   BACK CANCEL';return}
  clearAim();code();
 }
 function code(){
  show('code');typed='';feedback='';title.textContent='TRACKING';score.textContent=cabinet>=0?prizes[cabinet][0]:'REC '+num(id);
  info(data[id][0],'Tap the four directions on the label. No time limit.');
  keys.textContent='ARROWS  ENTER CODE     BACK  TAPES';draw();
 }
 const ink='#060718', white='#fff4d8', yellow='#ffce42', red='#ff556f';
 const tint=()=>nightShift()?'#ff5367':['#ff8bb4','#ffb64d','#65eeff','#94ed7c','#ffe348','#eb91ff','#8aedec','#fb6492','#72beff','#ffd34c'][id]||yellow;
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 function msg(s,x,y,c=white,size=8){
  ctx.fillStyle=c;ctx.font=size+'px Pixel,monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,y)
 }
 const icons={
  skate:['..www...','..wbw...','..wbww..','..wwwbw.','.wwwwwww','..w...w.','cccccccc','........'],
  forklift:['.yyy....','.y.w....','.y.w..y.','.yyyy.y.','yyyyy.y.','yyyyy.y.','.ww.w.yy','.kk.k...'],
  fielder:['..rrr...','.rrrrrr.','..sks...','..sss...','rwwwwwo.','..rrr...','..w.w...','.rr.rr..'],
  plate:['........','wwwwwww.','wwwwwww.','wwwwwww.','wwwwwww.','.wwwww..','..www...','...w....'],
  ore:['cccccccc','cwwccwwb','cwbccwwb','ccbwwbcb','ccwwwbcb','cwbbcccb','cbbccbbb','bbbbbbbb'],
  med:['wwwwwwww','wwrrrwww','wwrrrwww','rrrrrrrr','rrrrrrrr','wwrrrwww','wwrrrwww','wwwwwwww'],
  cell:['..www...','.wwwww..','.wyyyw..','.wyyww..','.wwyyw..','.wyyyw..','.wwwww..','........'],
  cap:['..rrr...','.rwwwr..','rwrrrwr.','rwrwrwr.','rwrrrwr.','.rwwwr..','..rrr...','........'],
  kid:['..yyy...','.yyyyyy.','..ssks..','..ssss..','.cwwcc..','s.cwwc.s','..bbbb..','.ww..ww.'],
  cake:['...y....','...w....','..ppp...','.pwpwp..','ppppppp.','.yoyoy..','.oyoyo..','..yyy...'],
  star:['...y....','...y....','..yyy...','yyyyyyy.','.yyyyy..','..yyy...','.yy.yy..','.y...y..'],
  box:['yyyyyyyy','yooooooy','yyoooyyy','yoyyy ooy','yooyyooy','yoy ooyoy','yyooooyy','yyyyyyyy'],
  ghost:['..rrr...','.rrrrr..','rrrrrrr.','rwkrwkr.','rrrrrrr.','rrrrrrr.','rr.r.rr.','r..r..r.'],
  hat:['...y....','...p....','..ppp...','..www...','.ppppp..','.wwwww..','ppppppp.','yyyyyyy.'],
  exit:['wwwwwww.','wcccc cw.','wc...cw.','wc...cw.','wc..ycw.','wc...cw.','wc...cw.','wwwwwww.']
 };
 function sprite(name,x,y){
  const palette={s:'#ef956e',y:yellow,k:ink,w:white,c:tint(),p:'#ff7adc',r:red,b:'#4564cd',o:'#af512a'};
  icons[name].forEach((row,j)=>[...row].forEach((v,i)=>{if(palette[v])rect(x+i*2,y+j*2,2,2,palette[v])}));
 }
 function scene(){
  rect(0,0,320,160,ink);
  const color=tint();
  if(phase==='game'){
   const art=reels.picture(id);
   if(art.naturalWidth){
    ctx.imageSmoothingEnabled=false;ctx.drawImage(art,0,0,320,160);
    rect(0,0,320,160,'#050519ad');rect(0,0,320,22,ink);rect(0,132,320,28,ink);return
   }
  }
  for(let i=0;i<40;i++){
   rect(i*8,0,8,4,i%2?color:'#393651');rect(i*8,156,8,4,i%2?'#393651':color);
   const h=8+(i*31+id*7)%45;rect(i*8,155-h,7,h,nightShift()?'#24162f':'#142644');
   rect(i*8+2,158-h,2,2,i%3?color:yellow);
   if(i<5||i>34)rect(i*8,(i*31+id*5)%90+12,2,2,i%2?white:color);
  }
  for(const x of [2,300]){
   for(let j=0;j<5;j++)rect(x+(j%2)*3,6+j*5,14,5,j%2?'#8b2552':'#b43945');
   rect(x+3,30,8,59,'#581936');rect(x+5,32,2,55,'#ba3855');
  }
 }
 function draw(){
  if(phase==='game'&&state.reel){state.reel.draw();return}
  scene();const c=tint();
  if(phase==='code'){
   msg('INPUT  •  '+locationName(id%10).toUpperCase(),160,28,c);
   [...data[id][3]].forEach((a,i)=>{
    const x=57+i*54, col=i<typed.length?c:i===typed.length?yellow:'#545372';
    rect(x,53,44,46,col);rect(x+2,55,40,42,ink);
    ctx.save();ctx.translate(x+22,76);ctx.rotate('URDL'.indexOf(a)*Math.PI/2);
    for(let j=0;j<6;j++)rect(-2*j-2,-12+j*2,4*j+4,2,col);
    rect(-4,0,8,10,col);ctx.restore();
   });
   msg(feedback||'TRACK '+typed.length+' / 4',160,123,feedback?red:white);return;
  }
  if(phase==='won'){
   for(let j=0;j<9;j++)sprite('star',56+j*24,24+Math.abs(j-4)*4);
   if(cabinet>=0){msg('PRIZE WON',160,78,yellow,14);msg(prizes[cabinet][nightShift()?2:1].toUpperCase(),160,112,white);return}
   msg('TAPE '+num(id)+' CLEARED',160,78,yellow,14);
   msg(range().every(i=>status(i)==='clear')?'SHIFT COMPLETE':'RECORDING SAVED',160,112,c);return;
  }
  if(phase!=='game')return;
  if(state.map) board(); else panel();
 }
 function win(){
  stop();
  if(cabinet>=0)savePreference(prizeKey(cabinet),'1');
  else savePreference(slot(id),'clear');
  refresh();phase='won';
  info(data[id][0],data[id][2]);keys.textContent=cabinet>=0?'OK  COLLECTION':'OK  TAPES     BACK  TAPES';draw();
 }
 // # wall, S start, + goal, B crate, * pickup. Movement is turn-based.
 const maps={
  0:['S..#...*...','.#.#.##.#..','.*...#..#..','###..#..##.','...#.....*.'],
  1:['...#.......','.#...##+#..','S..B.......','.#...#..#..','...#.......'],
  2:['S....#.....','..#.....#..','......#....','.##.....#..','....#.....+'],
  3:['.....#.....','..#.....#..','S.........+','..#.....#..','.....#.....'],
  8:['S...#######','....#######','##......###','##.####.###','##......###'],
 };
 function init(){
  if([1,3,7].includes(id)||id>=9&&id!==12&&id!==13){const run=state={};run.reel=reels.start(id,ctx,win,()=>phase==="game"&&state===run);return}
  const s=state={m:id===12?1:id%10,x:0,y:0,turn:0,cur:0,step:0,open:[],done:[],map:maps[id===12?1:id===13?3:id]?.map(row=>[...row])};
  feedback='';
  if(s.map){
   s.map.forEach((row,y)=>row.forEach((v,x)=>{if(v==='S'){s.x=x;s.y=y;row[x]='.'}}));
   if(s.m===8)s.map[0][0]='x';
  }else if(s.m===4){
   s.bits=Array(9).fill(true);
   [0,4,8].forEach(toggle);
  }else if(s.m===5){
   s.cards=[2,1,0,2,3,0,3,1];
  }else if(s.m===6)s.echo='URDLU';
  else {s.level=[0,0,0,0];s.goal=[3,1,4,2]}
 }
 function play(){
  if(cabinet<0&&!status(id))savePreference(slot(id),'found');
  show('game');init();
  if(!state.reel){
   const run=state,img=reels.picture(id);
   if(!img.naturalWidth)img.addEventListener('load',()=>{if(phase==='game'&&state===run)draw()},{once:true})
  }
  title.textContent=data[id][0].toUpperCase();score.textContent=cabinet>=0?prizes[cabinet][0]:'REC '+num(id);
  info(nightShift()?'Night Shift':'Day Shift',data[id][1]);
  keys.textContent='ARROWS  PLAY     OK  ACTION     BACK  '+(cabinet>=0?'ARCADE':'TAPES');draw();
  // Fixed 25 Hz game steps, drawn on the display's frame clock. The browser stops
  // the loop while the launcher is hidden; a stall never replays more than 2 steps.
  if(state.reel?.tick){
   const run=state;let last=performance.now(),lag=0;
   const step=now=>{
    if(phase!=='game'||state!==run){timer=null;return}
    timer=requestAnimationFrame(step);
    const gap=Math.min(now-last,80);last=now;
    if(covered||document.body.classList.contains('asleep'))return;
    lag+=gap;let moved=false;
    while(lag>=40&&phase==='game'&&state===run){run.reel.tick();lag-=40;moved=true}
    if(moved&&phase==='game'&&state===run)draw();
   };
   timer=requestAnimationFrame(step);
  }
 }
 function guards(){
  const t=state.turn;
  return [3,7].map((x,i)=>[x,Math.abs(((t+2*i)%8)-4)]);
 }
 function board(){
  const s=state,c=tint();
  s.map.forEach((row,y)=>row.forEach((v,x)=>{
   const X=50+20*x,Y=29+20*y;
   const wall=v==='#';
   if(id===8){
    rect(X,Y,20,20,wall?'#073564':v==='x'?'#22656c':'#bb743e');
    if(wall)rect(X+2+(x*y)%6,Y+6+(x+y)%5,9,2,'#2181ba');
    else{rect(X,Y,19,2,'#542e28');rect(X+3,Y+4,2,2,ink);rect(X+15,Y+15,2,2,ink)}
   }else if(s.m===3){
    rect(X,Y,20,20,wall?'#713b32':y===2?'#b86a38':x%2?'#16613c':'#22834b');
    if(wall)rect(X,Y,20,4,white);
    if(y===2)rect(X+3,Y+9,12,1,white)
   }else if(id===2){
    rect(X,Y,20,20,wall?'#183264':'#398bb5');
    if(wall){rect(X,Y,20,5,'#aff7ff');rect(X+3,Y,4,9,'#aff7ff')}
    else rect(X+3,Y+6,7,1,'#8fdbff')
   }else if(s.m===1){
    rect(X,Y,19,19,wall?'#74431e':'#323643');
    if(wall){rect(X,Y,19,4,'#68c93a');rect(X+2,Y+9,6,3,'#ad6c2d')}
   }else{
    rect(X,Y,19,19,wall?'#98466b':(x+y)%2?'#351836':'#492344');
    if(wall){rect(X,Y,19,3,'#fa94bd');rect(X+8,Y+3,2,7,ink);rect(X,Y+10,19,2,ink)}
   }
   if(v==='*')sprite('cake',X+2,Y+1);
   if(v==='B')sprite('ore',X+2,Y+1);
   if(v==='+') {if(s.m===1)msg('+',X+10,Y+10,yellow,14);else sprite(s.m===2?'ore':'plate',X+2,Y+1)}

  }));
  if(s.m===3)guards().forEach(([x,y])=>sprite('fielder',52+x*20,30+y*20));
  sprite(id===2?'skate':s.m===1?'forklift':'kid',52+s.x*20,30+s.y*20);
  msg('MOVE '+s.turn,160,16,c);
  msg(feedback||('OK  '+(s.m===3?'WAIT':'RESET')),160,142,feedback?red:yellow);
 }
 function walk(a){
  const s=state,m=s.m;
  if(a==='E'&&m!==3){init();return}
  const [dx,dy]=delta[a]||[0,0], at=(x,y)=>s.map[y]?.[x]??'#';
  const hit=()=>guards().some(([x,y])=>s.x===x&&s.y===y);
  do{
   const x=s.x+dx,y=s.y+dy,v=at(x,y);
   if(v==='#'||v==='x')break;
   if(v==='B'){
    const dest=at(x+dx,y+dy);
    if(dest==='#')break;
    if(dest==='+')return win();
    s.map[y+dy][x+dx]='B';s.map[y][x]='.';
   }
   if(v==='*'){s.map[y][x]='.';if(!s.map.flat().includes('*'))return win()}
   s.x=x;s.y=y;
   if(m===8){s.map[y][x]='x';if(!s.map.flat().includes('.'))return win()}
   if(m===3&&hit()){init();feedback='SPOTTED';return}
  }while(m===2);
  s.turn++;
  if(m===3&&hit()){init();feedback='SPOTTED';return}
  if(at(s.x,s.y)==='+')win();
 }
 function toggle(i){
  for(let j=0;j<9;j++)if(Math.abs(j%3-i%3)+Math.abs(Math.floor(j/3)-Math.floor(i/3))<=1)state.bits[j]=!state.bits[j];
 }
 function panel(){
  const s=state,c=tint();
  if(s.m===4||s.m===5){
   const cols=s.bits?3:4, count=s.bits?9:s.cards.length;
   for(let j=0;j<count;j++){
    const x=160-26*cols+j%cols*52,y=18+Math.floor(j/cols)*38;
    rect(x,y,48,34,s.cur===j?yellow:'#3d446c');
    rect(x+3,y+3,42,28,ink);
    if(s.bits){
     for(const [r,col] of [[13,'#ae7036'],[10,'#5c3926'],[8,s.bits[j]?c:'#282441']]){
      ctx.fillStyle=col;ctx.beginPath();ctx.arc(x+24,y+17,r,0,Math.PI*2);ctx.fill()
     }
    }else if(s.done.includes(j)||s.open.includes(j)){
     sprite(['med','cell','cap','box'][s.cards[j]],x+16,y+8);
     if(s.done.includes(j))rect(x+4,y+27,40,2,c);
    }else msg('?',x+24,y+18,white,12);
   }
   msg(s.bits?('POWER UP'):'MATCHED '+s.done.length/2,160,144,c);
  }else if(s.echo){
   msg(!s.hidden?'MEMORIZE':'REPEAT',160,35,c,10);
   const order=s.echo;
   for(let i=0;i<s.echo.length;i++){
    const x=160+(i-(s.echo.length-1)/2)*40;
    rect(x-17,58,34,39,'#323961');
    const v=!s.hidden?s.echo[i]:i<s.step?order[i]:'?';
    msg(({L:'<',R:'>',U:'^',D:'v'})[v]||'?',x,79,i<s.step?c:yellow,16);
   }
   msg(feedback||(!s.hidden?'OK TO HIDE':'YOUR TURN'),160,122,feedback?red:white);
  }else{
   s.goal.forEach((v,i)=>{
    const x=66+i*51;
    for(let j=0;j<5;j++)rect(x,103-18*j,34,14,j<s.level[i]?c:'#333455');
    rect(x-4,103-18*(v-1),4,14,yellow);rect(x+34,103-18*(v-1),4,14,yellow);
    if(i===s.cur)rect(x,122,34,4,yellow);
    msg(s.level[i]+'/'+v,x+17,140,white);
   });
   msg('LEVEL / TARGET',160,16,c);
  }
 }
 function action(a){
  const s=state;feedback='';
  if(s.reel){s.reel.play(a);if(phase==='game')draw();return}
  if(s.map)walk(a);
  else if(s.bits||s.cards){
   const w=s.bits?3:4,n=s.bits?9:s.cards.length;
   if(a!=='E')s.cur=(s.cur+delta[a][0]+delta[a][1]*w+n)%n;
   else if(s.bits){
    toggle(s.cur);if(s.bits.every(Boolean))win();
   }else{
    if(s.open.length===2)s.open=[];
    if(!s.done.includes(s.cur)&&!s.open.includes(s.cur))s.open.push(s.cur);
    if(s.open.length===2&&s.cards[s.open[0]]===s.cards[s.open[1]]){
     s.done.push(...s.open);s.open=[];if(s.done.length===n)win();
    }
   }
  }else if(s.echo){
   if(a==='E'){s.hidden=!s.hidden;s.step=0}
   else if(s.hidden){
    if(a===s.echo[s.step]){if(++s.step===s.echo.length)win()}
    else {s.step=0;s.hidden=false;feedback='RETRY  /  OK TO HIDE'}
   }
  }else if(a==='E')init();
  else if(delta[a][0])s.cur=(s.cur+4+delta[a][0])%4;
  else{
   {
    const i=s.cur;s.level[i]=(s.level[i]-delta[a][1]+6)%6;
   }
   if(s.level.every((v,i)=>v===s.goal[i]))win();
  }
  draw();
 }
 function input(a){
  if(phase==='hunt'){
   if(a==='E')check();
   else if(a==='U')point(spot>=8?spot:spot<4?8:9);
   else if(a==='D')point(spot<8?spot:spot===8?0:7);
   else point(spot>=8?17-spot:(spot+8+delta[a][0])%8);
  }else if(phase==='list'){
   if(a==='E')rack.children[id%10].click();
   else rack.children[(id%10+10+delta[a][0]+delta[a][1]*5)%10].focus();
  }else if(phase==='code'&&a!=='E'){
   feedback='';
   if(data[id][3][typed.length]===a)typed+=a;
   else {typed='';feedback='REWIND  /  TRY AGAIN'}
   if(typed.length===4)play();else draw();
  }else if(phase==='game')action(a);
  else if(phase==='won'&&a==='E')back();
 }
 function key(e){
  const k=e.keyCode;
  if(!phase){
   if(k!==405||busy||main.classList.contains('library')||document.querySelector('dialog[open]'))return false;
   e.preventDefault();
   if(!e.repeat){origin=selected;id=shift()+dock.indexOf(selected);code()}
   return true;
  }
  const a=({37:'L',38:'U',39:'R',40:'D',13:'E'})[k];
  if(!a&&k!==461&&k!==27)return true;
  e.preventDefault();
  if(!e.repeat){if(a)input(a);else back()}
  return true;
 }
 const bar=document.createElement('div');bar.id='huntBar';bar.hidden=true;main.append(bar);
 main.addEventListener('click',e=>{
  if(phase!=='hunt')return;
  e.preventDefault();e.stopImmediatePropagation();
  const i=locations.indexOf(e.target.closest('button'));
  if(i>=0){point(i);check()}else back();
 },true);
 $('tapeBack').onclick=back;
 box.oncancel=e=>{e.preventDefault();back()};
 const pad=document.createElement('div');pad.id='tapePad';
 for(const a of ['L','U','E','D','R']){
  const b=document.createElement('button');b.className='tapePad';b.textContent=arrow[a]||'OK';
  b.onclick=()=>input(a);pad.append(b);
 }
 box.append(pad);
 refresh();
 return {open,key,reset,refresh,arcade,gameFor,details:index=>data[gameFor(index)]};
})();
window.tapeDeck=tapeDeck;
