// node tests/decode-stalls.js <dir>: image decode time when switching shift and when a screen starts moving.
const {chromium}=require('playwright');const fs=require('fs');
const dir=process.argv[2];
const trace=require('path').join(require('os').tmpdir(),'decode-stalls-trace.json');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{localStorage.setItem('tv:remember','On');window.PalmServiceBridge=class{call(u){setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:[{id:'a',title:'A'}]})),5)}}});
await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(5000);
const run=async(name,fn)=>{await b.startTracing(p,{path:trace,categories:['devtools.timeline','disabled-by-default-devtools.timeline','cc']});await fn();await p.waitForTimeout(800);await b.stopTracing();
 let dec=0,n=0,mx=0,ras=0;const urls={};for(const e of JSON.parse(fs.readFileSync(trace)).traceEvents){if(e.ph!=='X')continue;if(e.name==='ImageDecodeTask'){dec+=e.dur;n++}if(e.name==='Decode Image'){mx=Math.max(mx,e.dur)}if(e.name==='RasterTask')ras+=e.dur}
 console.log(name.padEnd(16),'decode',(dec/1e3).toFixed(1),'ms in',n,'tasks, biggest',(mx/1e3).toFixed(1),'| raster',(ras/1e3).toFixed(0))};
await run('to night',()=>p.evaluate(()=>applyRoom('night')));
await run('to day',()=>p.evaluate(()=>applyRoom('classic')));
await run('focus gif swap',()=>p.evaluate(()=>dock[2].focus()));
await b.close()})();
