// node tools/tests/warm_memory.js <dir> [attract on|off] : idle warm-up cost.
// Renderer+GPU resident memory (sum of RSS), JS heap and image count at: cold (1 s), warm queue drained,
// after 10 shift flips, after 5 cover/uncover cycles, after 60 s idle. Then first-open times of the art-heavy
// screens (HDMI, Settings, gallery) and long frames during the whole run.
const L=require('./menu_lib');const fs=require('fs');
const dir=process.argv[2],attract=process.argv[3]||'on';
const rss=pids=>pids.reduce((t,p)=>{try{return t+Number(/VmRSS:\s+(\d+)/.exec(fs.readFileSync('/proc/'+p+'/status','utf8'))[1])}catch{return t}},0)/1024;
(async()=>{for(const room of ['classic','night']){
 const {browser,page,cdp}=await L.open(dir,{apps:50,room,rate:1,extra:{attract}});
 const bc=await browser.newBrowserCDPSession();
 const pids=async()=>(await bc.send('SystemInfo.getProcessInfo')).processInfo.filter(p=>p.type!=='browser').map(p=>p.id);
 await cdp.send('Performance.enable');
 const gc=async()=>{await cdp.send('HeapProfiler.collectGarbage');await page.waitForTimeout(400)};
 const snap=async label=>{await gc();const m=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
   const w=await page.evaluate(()=>({held:warmArt.length,warmed:warmed.size,left:nextWarmJob()}));
   return `${label}: RSS ${rss(await pids()).toFixed(0)} MiB, heap ${(m.JSHeapUsedSize/1048576).toFixed(1)} MiB, images held ${w.held}, warmed ${w.warmed}${w.left?', next '+w.left:''}`};
 const out=[];await page.waitForTimeout(1000);out.push(await snap('cold'));
 const t0=Date.now();await page.waitForFunction(()=>nextWarmJob()===null,null,{timeout:120000,polling:250});
 out.push(await snap(`drained after ${((Date.now()-t0)/1000+1).toFixed(1)} s`));
 for(let i=0;i<10;i++){await page.evaluate(i=>applyRoom(i%2?(document.querySelector('main').classList.contains('night')?'night':'classic'):(document.querySelector('main').classList.contains('night')?'classic':'night')),i);await page.waitForTimeout(1500)}
 out.push(await snap('10 shift flips'));
 for(let i=0;i<5;i++){for(const h of [true,false]){await page.evaluate(h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'))},h);await page.waitForTimeout(1200)}}
 out.push(await snap('5 cover/uncover'));
 await page.waitForTimeout(60000);out.push(await snap('60 s idle'));
 const t=async(key,cond,back)=>{const since=await page.evaluate(()=>performance.now());if(key==='tour')await page.evaluate(()=>tour.click());else await L.press(page,key);const ms=await L.timeUntil(page,cond,since);await page.waitForTimeout(500);await L.press(page,back);await page.waitForTimeout(800);return ms?.toFixed(0)};
 const hdmi=await t('ArrowDown',"document.querySelector('nav:not(.away) [data-kind=input]')",'ArrowUp');
 const set=await t('ArrowUp',"document.querySelector('#options').open",'Escape');
 const gal=await t('tour',"document.querySelector('#gallery').open",'Escape');
 const long=(await L.longFrames(page)).filter(l=>l.start>2000);
 console.log(`[${room} attract ${attract}]\n  `+out.join('\n  ')+`\n  open after idle: HDMI ${hdmi} ms, Settings ${set} ms, gallery ${gal} ms; long frames after 2 s: ${long.length}, worst ${Math.max(0,...long.map(l=>l.dur)).toFixed(0)} ms`);
 await browser.close()}})();
