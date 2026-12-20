// Usage: node tools/tests/scenario_raster.js <dir> '{"name":"<css to inject>"}'  env SCEN, ROOMS, ROUNDS
// node scen_raster.js <dir> '<json variants>' : raster/paint/main per step for several scenarios with injected CSS.
const L=require('./menu_lib');const fs=require('fs');const path=require('path');
const dir=process.argv[2];const variants=JSON.parse(process.argv[3]);const only=(process.env.SCEN||'').split(',').filter(Boolean);
(async()=>{for(let round=0;round<+(process.env.ROUNDS||1);round++)for(const room of (process.env.ROOMS||'classic,night').split(','))for(const [name,css] of Object.entries(variants)){
 const {browser,page}=await L.open(dir,{apps:50,room,rate:4});if(css)await page.addStyleTag({content:css});await page.waitForTimeout(4500);
 const trace=path.join(require('os').tmpdir(),'scen-raster.json');
 const meas=async(fn,steps)=>{await browser.startTracing(page,{path:trace,categories:['devtools.timeline','disabled-by-default-devtools.timeline','cc']});await fn();await page.waitForTimeout(400);await browser.stopTracing();
  const ev=JSON.parse(fs.readFileSync(trace)).traceEvents;let r=0,m=0;for(const e of ev){if(e.ph!=='X')continue;if(e.name==='RasterTask')r+=e.dur;if(['UpdateLayoutTree','Layout','PrePaint','Paint','Layerize','Commit','EventDispatch'].includes(e.name))m+=e.dur}
  return (r/1000/steps).toFixed(1)+'/'+(m/1000/steps).toFixed(1)};
 const out=[];const run=async(k,fn,steps)=>{if(!only.length||only.includes(k))out.push(k+' '+await meas(fn,steps))};
 for(let i=0;i<5;i++){await L.press(page,'ArrowRight');await page.waitForTimeout(120)}
 await run('home',async()=>{for(let i=0;i<6;i++){await L.press(page,i%2?'ArrowLeft':'ArrowRight');await page.waitForTimeout(250)}},6);
 await L.press(page,'Enter');await page.waitForTimeout(700);
 await run('back+open',async()=>{for(let i=0;i<3;i++){await L.press(page,'Escape');await page.waitForTimeout(450);await L.press(page,'Enter');await page.waitForTimeout(450)}},6);
 await L.press(page,'Escape');await page.waitForTimeout(500);
 await run('settings-open',async()=>{for(let i=0;i<3;i++){await L.press(page,'ArrowUp');await page.waitForTimeout(450);await L.press(page,'Escape');await page.waitForTimeout(450)}},6);
 await L.press(page,'ArrowUp');await page.waitForTimeout(500);
 await run('settings-step',async()=>{for(let i=0;i<6;i++){await L.press(page,i<3?'ArrowDown':'ArrowUp');await page.waitForTimeout(250)}},6);
 await L.press(page,'Escape');await page.waitForTimeout(500);
 await run('hdmi-open',async()=>{for(let i=0;i<3;i++){await L.press(page,'ArrowDown');await page.waitForTimeout(450);await L.press(page,'ArrowUp');await page.waitForTimeout(450)}},6);
 await L.press(page,'ArrowDown');await page.waitForTimeout(500);
 await run('hdmi-step',async()=>{for(let i=0;i<6;i++){await L.press(page,i<3?'ArrowRight':'ArrowLeft');await page.waitForTimeout(250)}},6);
 console.log(`${room.padEnd(7)} ${name.padEnd(12)} raster/main ms per step: `+out.join(' | '));await browser.close()}})();
