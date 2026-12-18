// node tests/screen-start.js <dir>: landing on a cabinet must start its screen at once, on the same picture as the still (no jump), even after a long idle.
const {chromium}=require('playwright');const dir=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{window.PalmServiceBridge=class{call(u){setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:[]})),5)}}});
await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(2500);
const cdp=await p.context().newCDPSession(p);
const shot=async r=>(await cdp.send('Page.captureScreenshot',{format:'png',clip:{x:r[0],y:r[1],width:r[2],height:r[3],scale:1}})).data;
for(const [i,wait] of [[0,700],[3,700],[5,6000],[2,700],[6,12000]]){
 await p.evaluate(()=>dock[7].focus());await p.waitForTimeout(wait);
 const r=await p.evaluate(i=>{const s=dock[i].querySelector('.frontScreen').getBoundingClientRect();return [s.x+8,s.y+8,s.width-16,s.height-16]},i);
 await p.evaluate(i=>dock[i].focus(),i);await p.waitForTimeout(30);
 const a=await shot(r);const bg=await p.evaluate(i=>dock[i].querySelector('.frontScreen').style.backgroundImage,i);
 await p.evaluate(()=>{dock[7].focus();localStorage.setItem('attract','off')});
 await p.evaluate(i=>{savePreference('attract','off');syncMotion();dock[i].focus()},i);await p.waitForTimeout(60);
 const still=await shot(r);await p.evaluate(()=>{savePreference('attract','on');syncMotion()});
 console.log('cabinet',i,'idle',wait,'bg',bg.slice(4,-1),'same as still:',a===still)}
await b.close()})();
