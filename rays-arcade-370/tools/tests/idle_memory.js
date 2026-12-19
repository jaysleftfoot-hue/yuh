// node tools/tests/idle_memory.js <dir> : main-thread CPU while idle on Home (screen loop playing) and in My Apps,
// then DOM nodes, listeners and JS heap after opening and closing My Apps 20 times (after forced GC).
const L=require('./menu_lib');
const dir=process.argv[2];
(async()=>{for(const room of ['classic','night']){
 const {browser,page,cdp,errors}=await L.open(dir,{apps:50,room,rate:1});
 await cdp.send('Performance.enable');
 const m=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
 const gc=async()=>{await cdp.send('HeapProfiler.collectGarbage');await page.waitForTimeout(300);await cdp.send('HeapProfiler.collectGarbage')};
 await page.waitForTimeout(12000);
 const idle=async label=>{const a=await m();await page.waitForTimeout(10000);const b=await m();
   return `${label}: main thread ${((b.TaskDuration-a.TaskDuration)*100).toFixed(2)}% busy, style ${((b.RecalcStyleDuration-a.RecalcStyleDuration)*1000/10).toFixed(1)} ms/s, layout ${((b.LayoutDuration-a.LayoutDuration)*1000/10).toFixed(1)} ms/s`};
 const home=await idle('home idle');
 for(let i=0;i<5;i++){await L.press(page,'ArrowRight');await page.waitForTimeout(100)}
 await L.press(page,'Enter');await page.waitForTimeout(800);
 const apps=await idle('my apps idle');
 await L.press(page,'Escape');await page.waitForTimeout(800);
 await gc();const before=await m();
 for(let i=0;i<20;i++){await L.press(page,'Enter');await page.waitForTimeout(350);await L.press(page,'ArrowRight');await page.waitForTimeout(80);await L.press(page,'Escape');await page.waitForTimeout(350)}
 await page.waitForTimeout(1500);await gc();const after=await m();
 console.log(`[${room}] ${home} | ${apps}\n  after 20 My Apps open/close: nodes ${before.Nodes}->${after.Nodes}, listeners ${before.JSEventListeners}->${after.JSEventListeners}, heap ${(before.JSHeapUsedSize/1e6).toFixed(2)}->${(after.JSHeapUsedSize/1e6).toFixed(2)} MB, errors ${errors.length}`);
 await browser.close()}})();
