// Per-scenario raster/decode/paint cost from a trace (raster threads are not CPU-throttled, so these are host numbers).
const {chromium}=require('playwright');const fs=require('fs');
const dir=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{localStorage.setItem('tv:remember','On');const apps=Array.from({length:60},(_,i)=>({id:'app'+i,title:'App number '+i}));
 window.PalmServiceBridge=class{call(u){setTimeout(()=>this.onservicecallback(JSON.stringify(u.endsWith('listApps')?{returnValue:true,apps}:{returnValue:true})),5)}};
 window.__keys=(code,n,every)=>new Promise(r=>{let k=0;const s=()=>{if(k>=n)return setTimeout(r,400);const e=new KeyboardEvent('keydown',{bubbles:true,cancelable:true,repeat:k>0});Object.defineProperty(e,'keyCode',{get:()=>code});(document.activeElement||document).dispatchEvent(e);k++;setTimeout(s,every)};s()});});
await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(4500);
const cats=['devtools.timeline','disabled-by-default-devtools.timeline','cc','blink'];
const run=async(name,fn)=>{await b.startTracing(p,{path:'r.json',categories:cats});await fn();await b.stopTracing();
 const ev=JSON.parse(fs.readFileSync('r.json')).traceEvents;let raster=0,decode=0,paint=0,tiles=0,area=0,maxTile=0;
 for(const e of ev){if(e.ph!=='X')continue;if(e.name==='RasterTask'){raster+=e.dur;tiles++;maxTile=Math.max(maxTile,e.dur)}
  if(e.name==='ImageDecodeTask')decode+=e.dur;if(e.name==='Paint'){paint+=e.dur;const c=e.args?.data?.clip;if(c)area+=Math.abs((c[2]-c[0])*(c[5]-c[1]))}}
 console.log(name.padEnd(22),'raster',(raster/1e3).toFixed(1).padStart(7),'ms tiles',String(tiles).padStart(4),'maxTile',(maxTile/1e3).toFixed(1).padStart(5),'| decode',(decode/1e3).toFixed(1).padStart(6),'| paint',(paint/1e3).toFixed(1).padStart(6),'area(Mpx)',(area/1e6).toFixed(2))};
await run('idle home 3s',()=>p.waitForTimeout(3000));
await run('home right x7',()=>p.evaluate(()=>__keys(39,7,150)));
await run('open apps',async()=>{await p.evaluate(()=>{dock[5].focus();return activate(dock[5])});await p.waitForTimeout(600)});
await run('idle apps 3s',()=>p.waitForTimeout(3000));
await run('apps right x30',()=>p.evaluate(()=>__keys(39,30,70)));
await run('back home',()=>p.evaluate(()=>__keys(461,1,10)));
await run('night toggle',()=>p.evaluate(()=>__keys(405,1,10)));
await run('idle night 3s',()=>p.waitForTimeout(3000));
await run('night right x7',()=>p.evaluate(()=>__keys(39,7,150)));
await b.close()})();
