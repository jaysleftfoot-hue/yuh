// Artwork is loaded on demand. Only the active timed game has a clock.
const reels=(()=>{
 const dark='#080616',white='#fff8db',gold='#ffce3a',red='#ff324e',steel='#556584';
 const colors=['#fa589c','#f19035','#47cfff','#79dc60','#ffcd31','#b879ef','#62eecc','#ff4782','#22c0e4','#ffb735',
 '#f03f50','#ac94df','#ff6d37','#38fabc','#fbb42d','#8abaeb','#df718c','#ed5733','#ac8bff','#ff253c'];
 function paint(c){
  c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
  function box(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
  function dot(x,y,r,k){c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  function poly(k,...p){c.fillStyle=k;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.fill()}
  function line(k,w,...p){c.strokeStyle=k;c.lineWidth=w;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()}
  function candle(x,y){box(x-4,y,8,24,'#ca7360');box(x-4,y,4,23,white);poly(red,x-6,y-3,x,y-20,x+6,y-4,x,y);dot(x,y-5,3,gold)}
  function eye(x,y,k){poly(k,x-18,y,x-9,y-8,x+8,y-8,x+18,y,x+8,y+8,x-8,y+8);dot(x,y,8,dark);dot(x,y,3,k)}
  function car(x,y){poly(red,x-21,y-3,x-14,y-15,x+14,y-15,x+21,y-3,x+21,y+10,x-21,y+10);box(x-12,y-12,24,8,dark);box(x-5,y+3,10,5,gold);for(let i of [-16,16]){box(x+i-4,y+10,8,4,dark);box(x+i-4,y,8,3,white)}}
  return {box,dot,poly,line,candle,eye,car}
 }
 const pictures=new Map(), T='#49fdea',B='#268eff',G='#88ea50';
 function picture(id){
  if(!pictures.has(id)){const img=new Image();img.src='reel'+id+'.png';pictures.set(id,img)}
  return pictures.get(id)
 }
 function cover(el,id){
  const img=picture(id),c=el.getContext('2d');
  const draw=()=>c.drawImage(img,0,0);
  if(img.naturalWidth)draw();else img.addEventListener('load',draw,{once:true})
 }
 function start(id,c,win,current){
  const {box,dot,poly,line,candle,eye,car}=paint(c), k=colors[id]||T;
  const txt=(v,x,y,col=white,size=8)=>{c.fillStyle=col;c.font=size+'px Pixel, monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(String(v),x,y)};
  const frame=(title,hint)=>{
   art(id);box(0,0,320,160,'#070719c9');box(0,0,320,21,dark);box(0,136,320,24,dark);
   txt(title,160,11,k);txt(note||hint,160,147,note?gold:white)
  };
  const cycle=(v,d,n)=>(v+n+d)%n;
  let x=0,y=0,n=0,note='',a=[],round=0;
  const stage=picture(id);
  if(!stage.naturalWidth)stage.addEventListener('load',()=>{if(!tick&&current())draw()},{once:true});
  function art(i){const image=picture(i);if(image.naturalWidth)c.drawImage(image,0,0,320,160);else box(0,0,320,160,dark)}
  // Each reel owns its controls and its display; leaving discards the whole run.
  let input,draw;
  let tick;
  if(id===3){
   // A pitch and a hit have separate flight paths. The strike window spans 360 ms.
   let pitch=0,flight=0,swings=0,feet=0,finished=false;
   const batter=(swing)=>{
    box(121,95,15,17,'#c8d9fb');box(124,85,10,10,'#ec975d');box(122,82,12,6,'#153979');box(122,87,17,2,gold);
    line(white,5,126,111,119,124);line(white,5,131,111,138,124);
    line('#e9a968',4,125,98,139,104);
    if(swing)line(gold,4,137,104,168,99);else line(gold,4,139,104,116,77);
   };
   function swing(){
    swings++;const error=Math.abs(pitch-31);
    feet=Math.max(90,Math.round(456-error*12));flight=1;pitch=0;
    if(error<=4){n++;note='HOME RUN! '+feet+' FT'}else note=feet+' FT   /   OUT';
   }
   input=(dx,dy,ok)=>{
    if(!ok||flight)return;
    if(finished){n=swings=0;finished=false}
    if(!pitch){pitch=1;note=''}else swing()
   };
   tick=()=>{
    if(pitch&&++pitch>40)swing();
    if(flight&&++flight>32){
     flight=0;
     if(n===3)return win();
     finished=swings===5;note=finished?'OK RETRY':'OK NEXT PITCH'
    }
   };
   draw=()=>{
    art(28);box(0,0,320,18,dark);txt('HR '+n+'/3    SWINGS '+swings+'/5',160,9,gold);
    box(0,128,320,32,dark);box(40,131,240,7,steel);box(199,131,54,7,gold);
    box(38+pitch*6,129,5,11,white);
    batter(flight>0&&flight<12);
    if(flight){
     const p=flight/32,px=160+p*125,py=109-65*p*feet/456-45*Math.sin(Math.PI*p);
     dot(px,py,4-p*2,white)
    }else if(pitch)dot(160,72+pitch*1.27,2+pitch*.09,white);
    txt(note||(pitch?'OK SWING':'OK PITCH'),160,150,white)
   }
  }else if(id===10){
   let t=0,flash=0,hit=false;
   function pos(){return 32+Math.abs((t*(3+n)%512)-256)}
   const marks=[135,221,86];
   input=(dx,dy,ok)=>{
    if(!ok||flash)return;
    hit=Math.abs(pos()-marks[n])<=18;flash=12
   };
   tick=()=>{
    if(!flash)t++;
    else if(!--flash&&hit){if(++n===3)return win();t=0}
   };
   draw=()=>{
    art(27);box(0,0,320,160,'#06041e66');const px=pos(),target=marks[n];
    line(red,5,target-18,103,target+18,127);line(red,5,target-18,127,target+18,103);
    if(flash)poly('#fff0a4c9',160,160,target-55,31,target+55,31);
    // Bear sprite, aligned to the mark at its feet.
    const p=[dark,'#64372e','#ba6339','#ffbb60',white];
    const row=['...00000...','...01110...','..0000000..','11.22222.11','12222222221','.200222002.','.204020402.','.223303322.','..3000003..','..2333332..','...00000...','.220101022.','.222333222.','.222333222.','..2233322..','..22...22..','.000...000.'];
    row.forEach((r,j)=>[...r].forEach((v,i)=>{if(v!=='.')box(px-22+4*i,42+4*j,4,4,p[v])}));
    box(0,0,320,18,dark);txt('CAM 01    FLASHES '+n+'/3',160,9,white);
    box(0,136,320,24,dark);txt(flash?(hit?'STOPPED!':'MISSED'):'OK FLASH ON THE X',160,148,gold)
   }
  }else if(id===7){
   let t=0,delay=0;
   input=(dx,dy,ok)=>{
    if(!ok||delay)return;
    if(Math.abs(t-22)<=4){if(++n===5)return win();note='ON BEAT!'}else note='OFF BEAT';
    delay=9
   };
   tick=()=>{if(delay){if(!--delay){t=0;note=''}}else t=(t+1)%32};
   draw=()=>{
    art(7);box(0,0,320,160,'#08042088');box(0,57,320,47,dark);box(194,57,54,47,gold);
    line(red,3,221,54,221,107);
    const px=65+t*7;
    dot(px,89,8,T);box(px+5,65,4,25,T);box(px+5,65,12,6,T);
    txt('BEATS   '+n+'/5',160,25);box(0,130,320,30,dark);txt(note||'OK ON THE GOLD BEAT',160,145)
   }
  }else if(id===11){
   const secret=[3,1,4];a=[0,0,0];let hints=[];
   input=(dx,dy,ok)=>{
    x=cycle(x,dx,3);
    if(dy){a[x]=cycle(a[x],-dy,10);hints[x]=''}
    if(ok){hints=a.map((v,i)=>v===secret[i]?'SET':v<secret[i]?'HIGHER':'LOWER');if(hints.every(h=>h==='SET'))win()}
   };
   draw=()=>{
    frame('SECURITY VAULT','OK TEST DIALS');
    a.forEach((v,i)=>{const px=75+85*i;dot(px,74,35,i===x?gold:steel);dot(px,74,31,dark);
     for(let j=0;j<10;j++)dot(px+26*Math.sin(j*.628),74-26*Math.cos(j*.628),2,j===v?red:white);
     txt(v,px,75,k,18);txt(hints[i]||'?',px,122)})
   }
  }else if(id===1){
   const block=[1,0,1,2,1,0,1,2,1];x=1;
   input=(dx,dy,ok)=>{
    if(!dx&&!ok)return;
    x=Math.min(2,Math.max(0,x+dx));
    if(x===block[n]){n=0;x=1;note='CRASH! BACK TO MILE 1'}
    else if(++n===9)win()
   };
   draw=()=>{
    frame('SKYWAY   MILE '+(n+1)+' / 9','DODGE THE NEXT BARRIER');
    box(53,23,214,112,'#262339');
    for(let j=0;j<4;j++)for(let h=0;h<8;h++)box(53+71*j,24+h*14,2,8,j%3?white:gold);
    for(let j=0;j<3&&n+j<9;j++){let px=64+71*block[n+j],py=79-26*j;box(px,py,51,11,red);for(let h=0;h<4;h++)poly(white,px+h*12,py+11,px+h*12+6,py,px+h*12+11,py,px+h*12+5,py+11)}
    car(89+71*x,118)
   }
  }else if(id===9||id===25){
   x=3;y=2;let pings=[];
   input=(dx,dy,ok)=>{
    x=Math.min(6,Math.max(0,x+dx));y=Math.min(4,Math.max(0,y+dy));
    if(ok){let dist=Math.abs(x-5)+Math.abs(y-1);if(!dist)return win();pings[y*7+x]=dist;note=dist+' STEPS AWAY'}
   };
   draw=()=>{
    frame(id===9?'DEPTH SCANNER':'FIND THE TRANSMITTER','OK PING   /   FIND ZERO');
    for(let j=0;j<35;j++){let px=76+(j%7)*28,py=37+Math.floor(j/7)*21;box(px-12,py-9,25,19,'#0b3634');txt(pings[j]||'.',px,py,k)}
    const px=76+x*28,py=37+y*21;line(gold,1,px,25,px,133);line(gold,1,49,py,271,py);dot(px,py,6,gold);txt(pings[y*7+x]||'+',px,py,dark)
   }
  }else if(id===14){
   const loads=[2,3,5,8,12],target=[10,19];
   const total=()=>loads.reduce((sum,v,i)=>sum+(a[i]?v:0),0);
   input=(dx,dy,ok)=>{
    x=cycle(x,dx,5);
    if(ok){a[x]=!a[x];if(total()===target[n]){if(++n===2)return win();a=[];note='CIRCUIT ONE ONLINE'}}
   };
   draw=()=>{
    frame('LOAD '+total()+' / '+target[n]+' AMPS',total()>target[n]?'OVERLOAD! DISCONNECT A FUSE':'OK TOGGLE FUSE');
    loads.forEach((v,i)=>{let px=52+i*54;box(px-19,36,38,75,i===x?gold:steel);box(px-16,39,32,69,dark);box(px-10,47,20,53,a[i]?'#18705c':'#58213b');box(px-13,a[i]?46:83,26,17,a[i]?white:red);txt(v+'A',px,123)})
   }
  }else if(id===15){
   a=[1,0,3,4,2];
   input=(dx,dy,ok)=>{
    x=cycle(x,dx,4);
    if(ok){[a[x],a[x+1]]=[a[x+1],a[x]];if(a.every((v,i)=>v===i))win()}
   };
   draw=()=>{
    frame('SIGNAL SCRAMBLE','OK SWAP AT GOLD LINE');
    a.forEach((v,i)=>{c.drawImage(stage,v*32,0,32,80,40+i*48,27,48,99);txt(v+1,64+i*48,132,k)});
    const px=88+48*x;box(px-1,24,3,103,gold);poly(gold,px-6,23,px+6,23,px,32)
   }
  }else if(id===16){
   const word='DRAGON',letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
   input=(dx,dy,ok)=>{
    x=cycle(x,dx+13*dy,26);
    if(!ok||a.includes(letters[x]))return;
    a.push(letters[x]);
    if([...word].every(v=>a.includes(v)))return win();
    if(!word.includes(letters[x])&&++n===6){a=[];n=0;note='SIX MISSES! TRY AGAIN'}
   };
   draw=()=>{
    frame('CLUE: WINGED BEAST   '+(6-n)+' LIVES','OK GUESS LETTER');
    txt([...word].map(v=>a.includes(v)?v:'_').join(' '),160,47,white,14);
    [...letters].forEach((v,i)=>{const px=28+i%13*22,py=i<13?85:113;
     box(px-10,py-11,20,22,x===i?gold:a.includes(v)?'#462031':'#27304a');txt(v,px,py,x===i?dark:a.includes(v)?k:white,10)})
   }
  }else if(id===17){
   n=9;x=1;
   input=(dx,dy,ok)=>{
    if(dx)x=dx<0?1:2;
    if(!ok)return;
    if(n-x===1)return win();
    if(n-x<1){n=9;note='YOU TOOK THE LAST! RETRY';return}
    n-=x;
    const take=(n-1)%3||1;n-=take;note='RIVAL TOOK '+take
   };
   draw=()=>{
    frame('LEAVE ONE FOR THE RIVAL','OK TAKE YOUR PICK');
    for(let i=0;i<n;i++){const px=160-(n-1)*15+i*30;dot(px,74,7,k);box(px+4,44,4,30,k);box(px+4,44,11,6,white)}
    for(let j=1;j<=2;j++){box(100*j-40,99,100,24,x===j?gold:steel);txt('TAKE '+j,100*j+10,111,x===j?dark:white)}
   }
  }else if(id===18){
   a=[[3,2,1],[],[]];let held=0;
   input=(dx,dy,ok)=>{
    x=cycle(x,dx,3);
    if(!ok)return;
    if(!held)held=a[x].pop()||0;
    else if(!a[x].length||a[x][a[x].length-1]>held){a[x].push(held);held=0;if(a[2].length===3)win()}
    else note='SMALL RINGS ON TOP'
   };
   draw=()=>{
    frame('MOVE THE TOWER RIGHT',held?'OK DROP':'OK LIFT');
    function ring(i,h,v){let w=v*12+5;box(65+i*95-w,h,2*w,14,[dark,red,gold,k][v])}
    a.forEach((stack,i)=>{box(62+i*95,52,6,72,steel);box(22+i*95,124,86,5,i===x?gold:steel);stack.forEach((v,j)=>ring(i,109-16*j,v))});
    if(held)ring(x,30,held);else txt('V',65+x*95,38,gold)
   }
  }else if(id===20){
   const targets=[[1,0],[0,1],[2,1]];
   x=1;y=1;
   input=(dx,dy,ok)=>{
    x=cycle(x,dx,3);y=cycle(y,dy,2);
    if(ok){if(targets[n][0]===x&&targets[n][1]===y){if(++n===3)return win();note='GOAL!'}else note='SAVED!'}
   };
   draw=()=>{
    frame('BOOST ARENA   '+n+'/3','OK BOOST');
    box(13,76,294,56,'#186c55');
    for(let i=0;i<6;i++){let a=i%3,b=Math.floor(i/3);
     box(70+a*60,27+b*24,58,22,targets[n][0]===a&&targets[n][1]===b?gold:steel)}
    const px=99+x*60;
    line(white,2,160,96,px,38+y*24);dot(px,38+y*24,6,white);
    dot(160,92,10,white);dot(160,92,4,dark);car(160,116)
   }
  }else if(id===21){
   let height=12,speed=1;x=1;
   input=(dx,dy,ok)=>{
    x=Math.min(6,Math.max(0,x+dx));speed=Math.max(1,speed+(dy<0?-2:1));height-=speed;
    if(height<=0){if(x===5&&speed<=2)return win();note='HARD LANDING! RETRY';height=12;speed=1;x=1}
   };
   draw=()=>{
    frame('ALT '+height+'    SPEED '+speed,'UP BRAKE    OK COAST');
    box(10,125,300,8,steel);box(220,120,40,5,T);
    const px=40+x*40,py=113-height*6;
    poly(white,px-18,py+6,px,py-12,px+18,py+6,px,py+1);dot(px,py,4,B)
   }
  }else if(id===22){
   a=[1,3,5,0,4];x=3;
   input=(dx,dy,ok)=>{
    x=cycle(x,dx,7);
    if(ok){const j=a.indexOf(x);if(j>=0)a.splice(j,1);if(!a.length)return win();
     a=a.map(v=>(v+1)%7);note=j<0?'MISS':'SHIELD DOWN'}
   };
   draw=()=>{
    frame('ORBIT   '+a.length+' SHIELDS','OK FIRE   /   DRIFT RIGHT');
    for(let j=0;j<7;j++){let px=40+40*j;box(px,41,1,71,'#203654');if(a.includes(j)){dot(px,51,13,red);dot(px,51,8,dark);dot(px,51,3,gold)}}
    const px=40+40*x;poly(T,px,95,px-15,121,px,116,px+15,121)
   }
  }else if(id===23){
   const hands=[[7,5,8,6],[10,9,6],[8,3,10]],dealer=[18,17,20];
   let cards=2;
   const sum=()=>hands[round].slice(0,cards).reduce((p,v)=>p+v,0);
   input=(dx,dy,ok)=>{
    if(ok)cards++;
    if(dy===1||sum()>=21||cards===hands[round].length){
     const value=sum();note=value>21?'BUST':value>dealer[round]?'WIN':'HOUSE WINS';
     if(note==='WIN'&&++n===2)return win();
     round=(round+1)%3;cards=2
    }
   };
   draw=()=>{
    frame('HOUSE '+dealer[round]+'   YOU '+sum()+'   WINS '+n+'/2','OK DRAW    DOWN STAND');
    box(16,28,288,102,'#0e523e');
    hands[round].slice(0,cards).forEach((v,i)=>{box(49+i*58,43,49,72,white);txt(v,74+i*58,77,i%2?red:dark,14)})
   }
  }else if(id===24){
   const hills=[0,1,2,1,2,3,2,1];let ramps=4;
   input=(dx,dy,ok)=>{
    if(!dx&&!ok)return;
    const nx=Math.max(0,x+(ok?1:dx));
    if(hills[nx]>hills[x]){if(!ok){note='OK BUILD RAMP';return}ramps--}
    x=nx;if(x===7)return win();
    if(++n===7){note='STORM! TRY AGAIN';x=n=0;ramps=4}
   };
   draw=()=>{
    frame('STORM '+(7-n)+'   RAMPS '+ramps,'RIGHT MOVE    OK CLIMB');
    for(let i=0;i<8;i++){let px=16+36*i,py=113-hills[i]*16;
     box(px,py,35,134-py,'#523895');box(px,py,35,5,G);
     if(x===i){dot(px+17,py-20,6,gold);box(px+12,py-14,10,14,B)}
     if(i===7)box(px+8,py-17,18,17,gold)}
   }
  }else if(id===26){
   const lane=[2,0,1,2,1];x=1;
   input=(dx,dy,ok)=>{
    if(!dx&&!ok)return;
    x=Math.max(0,Math.min(2,x+dx));
    if(x===lane[round]&&++n===3)return win();
    if(++round===5){round=n=0;x=1;note='SUSPECT ESCAPED'}
   };
   draw=()=>{
    frame('INTERCEPTS '+n+'/3   TURN '+(round+1)+'/5','MATCH LANE   OK HOLD');
    for(let j=0;j<4;j++)box(40+80*j,25,2,105,steel);
    car(80+80*lane[round],49);car(80+80*x,109);box(70+80*x,91,10,4,B);box(80+80*x,91,10,4,red)
   }
  }else{
   const threats=[1,0,2,3,0,1];let power=5;
   input=(dx,dy,ok)=>{
    if(!ok){x=dy<0?3:dy>0?0:dx<0?1:2;return}
    power-=[0,1,1,2][x];
    if((x&threats[n])!==threats[n]||power<0){note=power<0?'BLACKOUT! RETRY':'BREACH! RETRY';n=0;power=5}
    else if(++n===6)return win();
    x=0
   };
   draw=()=>{
    frame((n||12)+' AM   POWER '+power+' / 5','GUARD RED EYES   OK COMMIT');
    for(let i=1;i<=2;i++){let px=100*i-40;box(px,30,97,93,steel);box(px+4,34,89,85,dark);
     if(threats[n]&i)eye(px+48,60,red);else txt('CLEAR',px+48,60,steel);
     box(px+4,90,89,29,x&i?'#23775a':'#402034');txt(x&i?'SEALED':'OPEN',px+48,105)}
   }
  }
  return {draw,tick,play(key){if(!tick)note='';input((key==='R')-(key==='L'),(key==='D')-(key==='U'),key==='E')}};
 }
 return {start,cover,picture};
})();
