// node tools/tests/image_memory.js <dir> [<dir>...] : decoded-image memory (Chromium memory-infra) after 8 s idle on Home,
// then after Settings has been open for 5 s, in both shifts. Uses memdump.js.
const L=require('./menu_lib');const dump=require('./memdump');
(async()=>{for(const room of ['classic','night'])for(const d of process.argv.slice(2)){const {browser,page,cdp,errors}=await L.open(d,{apps:50,rate:1,room});await page.waitForTimeout(8000);
 const a=await dump(cdp);const n=await page.evaluate(()=>warmed.size);
 await L.press(page,'ArrowUp');await page.waitForTimeout(5000);await L.press(page,'Escape');await page.waitForTimeout(500);const b=await dump(cdp);const n2=await page.evaluate(()=>warmed.size);
 console.log(room,d.split('/').pop(),`idle: decoded ${a.discardable} MiB cc ${a['cc/image_memory']} (warmed ${n}) | after Settings: decoded ${b.discardable} cc ${b['cc/image_memory']} (warmed ${n2}) errors ${errors.length}`);await browser.close()}})();
