// node tools/tests/js_profile.js <dir> : CPU self time per function (JS and native calls such as focus, showModal) for Home steps,
// My Apps open/back, Settings open/close and HDMI open/close. env ROOM (classic). 4x CPU slowdown, 50 apps.
const L=require('./menu_lib');
(async()=>{const {browser,page,cdp}=await L.open(process.argv[2],{apps:50,room:process.env.ROOM||'classic',rate:4});await page.waitForTimeout(4500);
 await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:100});
 const prof=async(name,fn)=>{await cdp.send('Profiler.start');await fn();const {profile}=await cdp.send('Profiler.stop');
  const byId=new Map(profile.nodes.map(n=>[n.id,n]));const self=new Map();const dt=profile.timeDeltas;
  profile.samples.forEach((id,i)=>{const n=byId.get(id);const f=n.callFrame;const k=(f.functionName||'(anon)')+' '+(f.url.split('/').pop())+':'+(f.lineNumber+1);self.set(k,(self.get(k)||0)+(dt[i]||0)/1000)});
  const top=[...self].filter(([k])=>!/^\((idle|program|garbage collector)\)/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,14);
  console.log('== '+name);for(const [k,v] of top)console.log('  '+v.toFixed(1).padStart(7)+' ms  '+k)};
 await prof('home 20 single steps',async()=>{for(let i=0;i<20;i++){await L.press(page,i%4<2?'ArrowRight':'ArrowLeft');await page.waitForTimeout(200)}});
 for(let i=0;i<5;i++){await L.press(page,'ArrowRight');await page.waitForTimeout(150)}
 await prof('my apps open+back x5',async()=>{for(let i=0;i<5;i++){await L.press(page,'Enter');await page.waitForTimeout(400);await L.press(page,'Escape');await page.waitForTimeout(400)}});
 await prof('settings open+close x5',async()=>{for(let i=0;i<5;i++){await L.press(page,'ArrowUp');await page.waitForTimeout(400);await L.press(page,'Escape');await page.waitForTimeout(400)}});
 await prof('hdmi open+close x5',async()=>{for(let i=0;i<5;i++){await L.press(page,'ArrowDown');await page.waitForTimeout(500);await L.press(page,'ArrowUp');await page.waitForTimeout(400)}});
 await browser.close()})();
