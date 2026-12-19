// node tools/tests/menu_browsing.js <build dir> [runs] : sustained browsing with real key input.
// env RATE (CPU slowdown, default 4), APPS (comma list, default 20,50), ROOMS (classic,night), MODES (cold,warm), OUT (json path)
const L=require('./menu_lib');const fs=require('fs');
const dir=process.argv[2],runs=+process.argv[3]||2,rate=+(process.env.RATE||4);
const appsList=(process.env.APPS||'20,50').split(',').map(Number),rooms=(process.env.ROOMS||'classic,night').split(','),modes=(process.env.MODES||'cold,warm').split(',');
(async()=>{
 const out=[];
 for(const apps of appsList)for(const room of rooms)for(const mode of modes)for(let r=0;r<runs;r++){
  const {browser,page,errors}=await L.open(dir,{apps,room,rate});
  await page.waitForTimeout(mode==='cold'?400:4500);
  const phase={},at={};const mark=async name=>{phase[name]=await L.keyCount(page);at[name]=await page.evaluate(()=>performance.now())};
  const t0=await page.evaluate(()=>performance.now());
  await mark('home');
  await L.hold(page,'ArrowRight',7);await page.waitForTimeout(300);
  await L.hold(page,'ArrowLeft',7);await page.waitForTimeout(300);
  for(let i=0;i<5;i++){await L.press(page,'ArrowRight');await page.waitForTimeout(200)}   // land on My Apps
  await mark('open');
  await L.press(page,'Enter');
  await page.waitForFunction(()=>document.querySelector('main').classList.contains('library'),null,{timeout:8000});
  await page.waitForTimeout(400);
  await mark('apps');
  await L.hold(page,'ArrowRight',apps+2);await page.waitForTimeout(300);
  await L.hold(page,'ArrowLeft',apps+2);await page.waitForTimeout(300);
  for(let i=0;i<12;i++){await L.press(page,'ArrowRight');await page.waitForTimeout(220)}
  await mark('back');
  await L.press(page,'Escape');await page.waitForTimeout(500);
  await mark('settings');
  await L.press(page,'ArrowUp');await page.waitForTimeout(400);
  await L.hold(page,'ArrowDown',6);await page.waitForTimeout(200);
  await L.hold(page,'ArrowUp',6);await page.waitForTimeout(200);
  await L.press(page,'Escape');await page.waitForTimeout(300);
  await mark('end');
  const all=await L.takeKeys(page,0);
  const long=await L.longFrames(page,t0);
  const cut=(a,b)=>all.slice(phase[a],phase[b]);
  const where=l=>{let w='start';for(const k of ['home','open','apps','back','settings','end'])if(l.start>=at[k])w=k;return w};
  const res={apps,room,mode,run:r,errors,longFrames:long.length,longMax:long.reduce((m,l)=>Math.max(m,l.dur),0),longList:long.map(l=>where(l)+':'+Math.round(l.dur)),
    menus:{home:cut('home','open'),myApps:cut('apps','back'),settings:cut('settings','end')}};
  out.push(res);
  const s=k=>{const ks=res.menus[k];return `${k}: handler ${JSON.stringify(L.stats(ks.map(x=>x.handler)))} frame ${JSON.stringify(L.stats(ks.map(x=>x.frame)))} missed ${ks.filter(x=>x.missed).length}/${ks.length}`};
  console.log(`[${apps} apps ${room} ${mode} #${r}] long>50ms ${res.longList.join(' ')||'none'} errors ${errors.length}\n  ${s('home')}\n  ${s('myApps')}\n  ${s('settings')}`);
  await browser.close();
 }
 if(process.env.OUT) fs.writeFileSync(process.env.OUT,JSON.stringify(out));
})();
