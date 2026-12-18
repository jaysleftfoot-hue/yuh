const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.addInitScript(()=>{const d=CanvasRenderingContext2D.prototype.fillRect;window.fills=0;CanvasRenderingContext2D.prototype.fillRect=function(...a){window.fills++;return d.apply(this,a)}});await p.goto('file://'+process.argv[2]+'/index.html')
;await p.waitForTimeout(300);
const r=await p.evaluate(async()=>{tapeDeck.arcade(3);const w=ms=>new Promise(r=>setTimeout(r,ms));const c=document.querySelector('#tube');
 await w(300);const a=window.fills;await w(400);const b1=window.fills;
 document.body.classList.add('asleep');await w(100);const s1=window.fills;await w(400);const s2=window.fills;
 document.body.classList.remove('asleep');await w(400);const d=window.fills;
 tapeDeck.reset();return {moving:b1>a,pausedWhileAsleep:s1===s2,resumed:d>s2}});
console.log(JSON.stringify(r));await b.close()})();
