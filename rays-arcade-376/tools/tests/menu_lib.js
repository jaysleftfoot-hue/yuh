// Shared harness for menu_latency.js and menu_browsing.js.
// Drives the launcher with real keyboard input (CDP key events, auto-repeat for held keys)
// at 1920x1080 and records, inside the page:
//   handler  - time from the first keydown listener to the last (all app handlers, incl. focus())
//   frame    - time from the key event to the end of the first frame drawn after the handler
//   eventDur - Chromium's Event Timing duration (input to presentation), only reported when >= 16 ms
//   long     - long animation frames (> 50 ms) and what they spent their time on
//   missed   - steps where focus did not move although it could, or the new focus was off screen
const {chromium}=require('playwright');

const known=['YouTube','Netflix','Prime Video','Disney+','Hulu','Max','Apple TV','Paramount+','Peacock','Pluto TV',
 'Twitch','Crunchyroll','Plex','Tubi','Web Browser','Spotify','ESPN','MLB','Fubo','Xbox','Minecraft','Fortnite',
 'Rocket League','Destiny 2','Fallout 4','Skyrim','Call of Duty Black Ops','Battlefield Hardline','Sports Center Live Scores and Highlights',
 'Kids Cartoon Classics Collection','Racing Replays','Rays Radio','Horror Movie Vault Midnight Edition'];
function mockApps(n){
  const apps=[];
  for(let i=0;i<n;i++){const t=i<known.length?known[i]:'Channel '+String(i+1).padStart(2,'0')+(i%5===0?' Extended Long Name For Testing':'');
    apps.push({id:'app.'+i,title:t,visible:true,launchable:true});}
  return apps;
}

const instrument=()=>{
  const log=window.__menuLog={keys:[],long:[]};
  const pending=new Map();
  const visible=el=>{ if(!el||!el.getBoundingClientRect) return false; const r=el.getBoundingClientRect();
    return r.width>0 && r.left>=-1 && r.right<=innerWidth+1 && r.top>=-1 && r.bottom<=innerHeight+1; };
  addEventListener('keydown',e=>{ e.__t0=performance.now(); e.__before=document.activeElement; },true);
  addEventListener('keydown',e=>{
    const t1=performance.now();
    const row=[...document.querySelector('nav:not(.away)').children];
    const rec={code:e.keyCode,repeat:e.repeat,ts:e.timeStamp,handler:t1-e.__t0,bi:row.indexOf(e.__before),ai:row.indexOf(document.activeElement),
      n:row.length,wrap:localStorage.getItem('tv:wrap')==='On',view:document.querySelector('main').className};
    log.keys.push(rec);
    requestAnimationFrame(()=>{ const ch=new MessageChannel(); ch.port1.onmessage=()=>{ rec.frame=performance.now()-rec.ts; rec.visible=visible(document.activeElement); }; ch.port2.postMessage(0); });
  });
  try{ new PerformanceObserver(l=>{ for(const en of l.getEntries()) if(en.name==='keydown'){ const k=log.keys.find(r=>Math.abs(r.ts-en.startTime)<1); if(k) k.eventDur=en.duration; } })
    .observe({type:'event',durationThreshold:16,buffered:true}); }catch{}
  try{ new PerformanceObserver(l=>{ for(const en of l.getEntries()) log.long.push({start:en.startTime,dur:en.duration,
      script:en.scripts.reduce((s,x)=>s+x.duration,0),style:en.styleAndLayoutStart?en.startTime+en.duration-en.styleAndLayoutStart:0,block:en.blockingDuration}); })
    .observe({type:'long-animation-frame',buffered:true}); }catch{}
};

async function open(dir,{apps=20,room='classic',rate=4,wrap='Off',extra={}}={}){
  const browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  const cdp=await page.context().newCDPSession(page);
  if(rate>1) await cdp.send('Emulation.setCPUThrottlingRate',{rate});
  const list=mockApps(apps);
  await page.addInitScript(([room,wrap,list,extra])=>{
    if(!sessionStorage.getItem('seeded')){ localStorage.clear(); sessionStorage.setItem('seeded','1');
      localStorage.setItem('arcadeRoom',room); localStorage.setItem('tv:remember','On'); localStorage.setItem('tv:wrap',wrap);
      for(const [k,v] of Object.entries(extra)) localStorage.setItem(k,v); }
    window.__catalogueCalls=0;
    window.PalmServiceBridge=class{ call(url){ if(url.includes('listApps')) window.__catalogueCalls++;
      setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:window.__apps||list})),40); } cancel(){} };
  },[room,wrap,list,extra]);
  await page.addInitScript(instrument);
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('file://'+require('path').resolve(dir)+'/index.html');
  return {browser,page,cdp,errors};
}

// Waits for the first frame after `cond` becomes true; returns ms from `since` (a page timestamp).
async function timeUntil(page,cond,since,timeout=5000){
  return page.evaluate(([src,since,timeout])=>new Promise(res=>{ const f=new Function('return ('+src+')');
    const t=performance.now(); const tick=()=>{ if(f()){ requestAnimationFrame(()=>{ const ch=new MessageChannel(); ch.port1.onmessage=()=>res(performance.now()-since); ch.port2.postMessage(0); }); return; }
      if(performance.now()-t>timeout) return res(null); requestAnimationFrame(tick); }; tick(); }),[cond,since,timeout]);
}

async function press(page,key){ await page.keyboard.down(key); await page.keyboard.up(key); }
// Holds a key: one press plus auto-repeats every `every` ms.
async function hold(page,key,repeats,every=60){
  await page.keyboard.down(key);
  for(let i=0;i<repeats;i++){ await page.waitForTimeout(every); await page.keyboard.down(key); }
  await page.keyboard.up(key);
}

// Pulls key records since index `from`, classifies missed steps for arrow keys in a row.
async function takeKeys(page,from){
  await page.waitForTimeout(120);
  return page.evaluate(from=>__menuLog.keys.slice(from).map(r=>{
    let expected=null;
    if(r.bi>=0 && (r.code===37||r.code===39)){ const n=r.bi+(r.code===39?1:-1); expected=r.wrap?(n+r.n)%r.n:Math.max(0,Math.min(r.n-1,n)); }
    const moved=expected===null||expected===r.bi||r.ai===expected;
    return {code:r.code,repeat:r.repeat,view:r.view,handler:r.handler,frame:r.frame,eventDur:r.eventDur||null,missed:!moved||(expected!==null&&r.visible===false)};
  }),from);
}
const keyCount=page=>page.evaluate(()=>__menuLog.keys.length);
const longFrames=(page,since=0)=>page.evaluate(s=>__menuLog.long.filter(l=>l.start>=s),since);

function stats(xs){ xs=xs.filter(x=>x!=null).sort((a,b)=>a-b); if(!xs.length) return {n:0};
  const q=p=>xs[Math.min(xs.length-1,Math.floor(p*(xs.length-1)+.5))];
  return {n:xs.length,p50:+q(.5).toFixed(2),p95:+q(.95).toFixed(2),max:+xs[xs.length-1].toFixed(2)}; }

module.exports={open,timeUntil,press,hold,takeKeys,keyCount,longFrames,stats,mockApps};

// Arms a watcher for the next keydown; resolves with ms from that key to the end of the first
// frame drawn once `cond` (a JS expression) holds. Call before pressing; await the returned handle.
async function armWatch(page,cond,timeout=6000){
  await page.evaluate(([src,timeout])=>{ const f=new Function('return ('+src+')');
    window.__watch=new Promise(res=>{ addEventListener('keydown',e=>{ const since=e.timeStamp,t=performance.now();
      const tick=()=>{ if(f()){ requestAnimationFrame(()=>{ const ch=new MessageChannel(); ch.port1.onmessage=()=>res(performance.now()-since); ch.port2.postMessage(0); }); return; }
        if(performance.now()-t>timeout) return res(null); requestAnimationFrame(tick); };
      setTimeout(tick,0); },{capture:true,once:true}); }); },[cond,timeout]);
  return ()=>page.evaluate(()=>window.__watch);
}
module.exports.armWatch=armWatch;
