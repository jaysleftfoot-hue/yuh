// Per-press main-thread cost of home-row moves, minus an identical run of no-op keys.
// env: RATE (CPU slowdown, default 1), N presses per block (200), GAP ms between presses (70). Usage: node bench2.js <dir> [runs]
const {chromium}=require('playwright');
const dir=process.argv[2], runs=+process.argv[3]||3, RATE=+(process.env.RATE||1), N=+(process.env.N||200), GAP=+(process.env.GAP||70);
(async()=>{const b=await chromium.launch();const res=[];
for(let r=0;r<runs;r++){const p=await b.newPage({viewport:{width:1920,height:1080}});
 const cdp=await p.context().newCDPSession(p);await cdp.send('Performance.enable');if(RATE>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});
 await p.addInitScript(()=>{localStorage.setItem('tv:remember','On');window.PalmServiceBridge=class{call(u){setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:[]})),5)}};
  window.__run=(real,n,gap)=>new Promise(res=>{let k=0;const s=()=>{if(k>=n)return setTimeout(res,300);const c=real?((Math.floor(k/7)%2)?37:39):1;const e=new KeyboardEvent('keydown',{bubbles:true,cancelable:true});Object.defineProperty(e,'keyCode',{get:()=>c});(document.activeElement||document).dispatchEvent(e);k++;setTimeout(s,gap)};s()});});
 await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(4000);
 const get=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
 const one=async real=>{const a=await get();await p.evaluate(([r,n,g])=>__run(r,n,g),[real,N,GAP]);const m=await get();const d=k=>(m[k]-a[k])*1000/N;return {task:d('TaskDuration'),script:d('ScriptDuration'),style:d('RecalcStyleDuration'),layout:d('LayoutDuration')}};
 await one(true);const i1=await one(false);const r1=await one(true);const i2=await one(false);const r2=await one(true);
 const x={};for(const k in r1)x[k]=(r1[k]+r2[k])/2-(i1[k]+i2[k])/2;res.push(x);await p.close()}
const avg=k=>(res.reduce((s,r)=>s+r[k],0)/res.length).toFixed(3);const rng=k=>res.map(r=>r[k].toFixed(2)).join('/');
console.log(`x${RATE} per press: task ${avg('task')} ms [${rng('task')}] | script ${avg('script')} style ${avg('style')} layout ${avg('layout')}`);
await b.close()})();
