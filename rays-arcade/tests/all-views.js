// node tests/all-views.js <dir> <tag>: every home focus, My Apps and HDMI in both shifts, as ex/<tag>-*.png.
// The viewport is nudged before each shot to force a full redraw; partial redraws leave a few pixels that vary run to run.
// Screenshots of every home focus position, My Apps and HDMI inputs in both shifts and focus colours.
const {chromium}=require('playwright');
const [dir,tag]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();
for(const room of ['classic','night'])for(const ring of ['Gold','Cyan']){const p=await b.newPage({viewport:{width:1920,height:1080}});
 await p.addInitScript(([r,ring])=>{localStorage.setItem('arcadeRoom',r);localStorage.setItem('attract','off');localStorage.setItem('tv:focus',ring);localStorage.setItem('tv:remember','On');
  window.PalmServiceBridge=class{call(u){setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:Array.from({length:12},(_,i)=>({id:'a'+i,title:'App '+i}))})),10)}}},[room,ring]);
 await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(900);
 for(let i=0;i<8;i++){await p.evaluate(i=>dock[i].focus(),i);await p.waitForTimeout(60);await p.setViewportSize({width:1921,height:1080});await p.waitForTimeout(80);await p.setViewportSize({width:1920,height:1080});await p.waitForTimeout(150);await p.screenshot({path:`ex/${tag}-${room}-${ring}-home${i}.png`})}
 if(ring==='Gold'){await p.evaluate(()=>{dock[5].focus();return activate(dock[5])});await p.waitForTimeout(600);await p.setViewportSize({width:1921,height:1080});await p.waitForTimeout(80);await p.setViewportSize({width:1920,height:1080});await p.waitForTimeout(150);await p.screenshot({path:`ex/${tag}-${room}-apps.png`});
 await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.setViewportSize({width:1921,height:1080});await p.waitForTimeout(80);await p.setViewportSize({width:1920,height:1080});await p.waitForTimeout(150);await p.screenshot({path:`ex/${tag}-${room}-back.png`});
 await p.keyboard.press('ArrowDown');await p.waitForTimeout(500);await p.setViewportSize({width:1921,height:1080});await p.waitForTimeout(80);await p.setViewportSize({width:1920,height:1080});await p.waitForTimeout(150);await p.screenshot({path:`ex/${tag}-${room}-inputs.png`});
 await p.keyboard.press('ArrowUp');await p.waitForTimeout(300);await p.setViewportSize({width:1921,height:1080});await p.waitForTimeout(80);await p.setViewportSize({width:1920,height:1080});await p.waitForTimeout(150);await p.screenshot({path:`ex/${tag}-${room}-back2.png`})}
 await p.close()}
await b.close()})();
