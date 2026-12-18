// node tests/screen-sweep.js <dir>: a held button sweeping the row starts only the first and the resting cabinet, the latter ~150 ms after the last press.
const {chromium}=require('playwright');const dir=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{window.PalmServiceBridge=class{call(u){setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:[]})),5)}}});
await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(2000);await p.evaluate(()=>dock[0].focus());await p.waitForTimeout(500);
const log=await p.evaluate(async()=>{const out=[];const obs=new MutationObserver(m=>m.forEach(r=>{const bg=r.target.style.backgroundImage;if(bg.includes('.gif'))out.push([Math.round(performance.now()-t0),bg])}));
 document.querySelectorAll('.frontScreen').forEach(s=>obs.observe(s,{attributes:true,attributeFilter:['style']}));
 let t0=performance.now();for(let i=0;i<5;i++){document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:39,repeat:i>0,bubbles:true}));await new Promise(r=>setTimeout(r,65))}
 const last=performance.now()-t0;await new Promise(r=>setTimeout(r,400));return {lastPress:Math.round(last-65),swaps:out}});
console.log(JSON.stringify(log));await b.close()})();
