// node tools/tests/all_views.js <dir> <tag> [outdir] : full-redraw screenshots of every home focus, My Apps, HDMI,
// Settings, TV options and the gallery, in both shifts and two focus colours. Compare runs with strict_diff.py.
// env CSS: extra CSS injected into the page (to test compositing hints on stills).
const {chromium}=require('playwright');const fs=require('fs');
const [dir,tag,out='ex']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch();
const redraw=async(p,name)=>{await p.setViewportSize({width:1921,height:1080});await p.waitForTimeout(80);await p.setViewportSize({width:1920,height:1080});await p.waitForTimeout(160);await p.screenshot({path:`${out}/${tag}-${name}.png`})};
for(const room of ['classic','night'])for(const ring of ['Gold','Cyan']){const p=await b.newPage({viewport:{width:1920,height:1080}});
 await p.addInitScript(([r,ring,css])=>{localStorage.setItem('arcadeRoom',r);localStorage.setItem('attract','off');localStorage.setItem('tv:focus',ring);localStorage.setItem('tv:remember','On');localStorage.setItem('lastApp','a5');
  if(css)document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=css;document.head.append(s)});
  window.PalmServiceBridge=class{call(u){setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:Array.from({length:12},(_,i)=>({id:'a'+i,title:['YouTube','Netflix','Hulu','Spotify','Minecraft','ESPN','Plex','Twitch','Max','Peacock','Fallout 4','Web Browser'][i]}))})),10)}}},[room,ring,process.env.CSS||'']);
 await p.goto('file://'+require('path').resolve(dir)+'/index.html');await p.waitForTimeout(1200);
 for(let i=0;i<8;i++){await p.evaluate(i=>dock[i].focus(),i);await p.waitForTimeout(60);await redraw(p,`${room}-${ring}-home${i}`)}
 if(ring==='Gold'){
  await p.evaluate(()=>{dock[5].focus();return activate(dock[5])});await p.waitForTimeout(700);await redraw(p,`${room}-apps`);
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(100);await redraw(p,`${room}-apps-step`);
  await p.keyboard.press('Escape');await p.waitForTimeout(300);await redraw(p,`${room}-back`);
  await p.keyboard.press('ArrowDown');await p.waitForTimeout(500);await redraw(p,`${room}-inputs`);
  await p.keyboard.press('ArrowUp');await p.waitForTimeout(300);await redraw(p,`${room}-back2`);
  await p.keyboard.press('ArrowUp');await p.waitForTimeout(400);await redraw(p,`${room}-settings`);
  await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowDown');await p.waitForTimeout(100);await p.keyboard.press('Enter');await p.waitForTimeout(400);await redraw(p,`${room}-tvoptions`);
  await p.keyboard.press('Escape');await p.waitForTimeout(200);await p.keyboard.press('Escape');await p.waitForTimeout(300);
  await p.evaluate(()=>showPost(1));await p.waitForTimeout(500);await redraw(p,`${room}-gallery`);
 }
 await p.close()}
await b.close()})();
