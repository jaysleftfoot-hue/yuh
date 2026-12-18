// node tests/screen-flicker.js <dir>: times each change of a focused cabinet's screen. A change before ~300 ms means a flash or a jump.
// When does a focused cabinet's screen first change after focus? A change near 180 ms is the still->frame-0 jump.
const {chromium}=require('playwright');
const dir=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{localStorage.setItem('tv:remember','On');window.PalmServiceBridge=class{call(u){setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:[]})),5)}}});
await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(2500);
const cdp=await p.context().newCDPSession(p);
for(const [i,visit] of [[0,1],[3,1],[6,1],[0,2],[3,2]]){
 await p.evaluate(()=>dock[7].focus());await p.waitForTimeout(700);
 const r=await p.evaluate(i=>{const s=dock[i].querySelector('.frontScreen').getBoundingClientRect();return [s.x+8,s.y+8,s.width-16,s.height-16]},i);
 await p.evaluate(i=>{window.__t=performance.now();dock[i].focus()},i);
 let first=null,prev=null,changes=[];const t0=Date.now();
 while(Date.now()-t0<450){const {data}=await cdp.send('Page.captureScreenshot',{format:'png',clip:{x:r[0],y:r[1],width:r[2],height:r[3],scale:1}});
  const ms=await p.evaluate(()=>Math.round(performance.now()-__t));if(prev===null){prev=data;first=ms;continue}if(data!==prev){changes.push(ms);prev=data}}
 console.log('cabinet',i,'visit',visit,'screen changes at ms:',changes.join(', '))}
await b.close()})();
