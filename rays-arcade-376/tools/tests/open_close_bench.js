// node tools/tests/open_close_bench.js <dir> [<dir>...] : interleaved, repeated warmed My Apps open and back-home timing.
// env ROUNDS (browsers per build, default 3), STEPS (moves before leaving, default 0). Medians; headless timing varies by +-15 ms run to run.
const L=require('./menu_lib');
const inLib="document.querySelector('main').classList.contains('library')&&document.querySelector('nav:not(.away)').contains(document.activeElement)&&document.activeElement.dataset.theme!=null";
const atHome="!document.querySelector('main').classList.contains('library')";
(async()=>{const dirs=process.argv.slice(2);const res={};for(const d of dirs)res[d]={t:[],task:[],style:[],layout:[],back:[]};
 for(let round=0;round<+(process.env.ROUNDS||3);round++)for(const d of dirs){const {browser,page,cdp}=await L.open(d,{apps:50,rate:4});await cdp.send('Performance.enable');
  const m=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
  await page.waitForTimeout(5000);await page.evaluate(()=>dock[5].focus());
  for(let i=0;i<6;i++){const a=await m();const w=await L.armWatch(page,inLib);await L.press(page,'Enter');const t=await w();await page.waitForTimeout(250);const b=await m();
   if(i>0){res[d].t.push(t);res[d].task.push((b.TaskDuration-a.TaskDuration)*1000);res[d].style.push((b.RecalcStyleDuration-a.RecalcStyleDuration)*1000);res[d].layout.push((b.LayoutDuration-a.LayoutDuration)*1000)}
   for(let k=0;k<+(process.env.STEPS||0);k++){await L.press(page,'ArrowRight');await page.waitForTimeout(120)}
   const w2=await L.armWatch(page,atHome);await L.press(page,'Escape');const tb=await w2();if(i>0)res[d].back.push(tb);await page.waitForTimeout(500);}
  await browser.close()}
 const med=xs=>{xs=[...xs].sort((a,b)=>a-b);return xs[Math.floor(xs.length/2)].toFixed(1)};
 for(const d of dirs)console.log(d.split('/').pop(),'key->frame',med(res[d].t),'| main thread',med(res[d].task),'style',med(res[d].style),'layout',med(res[d].layout),'| back home',med(res[d].back),'(medians of',res[d].t.length,')');
})();
