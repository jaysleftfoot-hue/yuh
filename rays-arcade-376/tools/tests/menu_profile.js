// node tools/tests/menu_profile.js <build dir> : traces three scenarios and splits their cost by pipeline stage.
// env RATE (default 4), APPS (default 50), ROOM (classic). Raster runs on unthrottled raster threads here; on the TV it is GPU work.
const L=require('./menu_lib');const fs=require('fs');const os=require('os');const path=require('path');
const dir=process.argv[2],rate=+(process.env.RATE||4),apps=+(process.env.APPS||50),room=process.env.ROOM||'classic';
const names={UpdateLayoutTree:'style',Layout:'layout',PrePaint:'prepaint',Paint:'paint',Layerize:'layerize',Commit:'commit',
 RasterTask:'raster',ImageDecodeTask:'decode',FunctionCall:'script',EventDispatch:'event',HitTest:'hittest',UpdateLayer:'updlayer'};
(async()=>{
 const {browser,page}=await L.open(dir,{apps,room,rate});
 await page.waitForTimeout(+(process.env.SETTLE||4500));
 const trace=path.join(os.tmpdir(),'menu-profile-trace.json');
 const scen=async(name,fn,steps)=>{
  await browser.startTracing(page,{path:trace,categories:['devtools.timeline','disabled-by-default-devtools.timeline','cc','benchmark','blink.user_timing']});
  await fn();await page.waitForTimeout(500);await browser.stopTracing();
  const ev=JSON.parse(fs.readFileSync(trace)).traceEvents;const tot={};let paintArea=0,paints=0,frames=0,dropped=0;
  for(const e of ev){
   if(e.ph==='X'&&names[e.name]){const k=names[e.name];tot[k]=(tot[k]||0)+e.dur/1000;}
   if(e.name==='Paint'&&e.ph==='X'&&e.args?.data?.clip){const c=e.args.data.clip;const xs=[c[0],c[2],c[4],c[6]],ys=[c[1],c[3],c[5],c[7]];paintArea+=(Math.max(...xs)-Math.min(...xs))*(Math.max(...ys)-Math.min(...ys));paints++}
   if(e.name==='PipelineReporter'&&e.ph==='b'){frames++;const st=e.args?.chrome_frame_reporter?.state;if(st&&st!=='STATE_PRESENTED_ALL')dropped++}
  }
  const per=Object.fromEntries(Object.entries(tot).map(([k,v])=>[k,+(v/steps).toFixed(2)]));
  console.log(`${name} (per step, ms): ${JSON.stringify(per)} paint ${(paintArea/steps/1e6).toFixed(2)} Mpx/step in ${(paints/steps).toFixed(1)} paints; frames ${frames}, not fully presented ${dropped}`);
 };
 for(let i=0;i<5;i++){await L.press(page,'ArrowRight');await page.waitForTimeout(150)}
 await scen('home 6 single steps',async()=>{for(let i=0;i<6;i++){await L.press(page,i%2?'ArrowLeft':'ArrowRight');await page.waitForTimeout(300)}},6);
 await L.press(page,'Enter');await page.waitForTimeout(800);
 await scen('my apps held right x20',()=>L.hold(page,'ArrowRight',19),20);
 await scen('my apps single steps x6',async()=>{for(let i=0;i<6;i++){await L.press(page,i%2?'ArrowLeft':'ArrowRight');await page.waitForTimeout(300)}},6);
 await scen('back home + reopen x3',async()=>{for(let i=0;i<3;i++){await L.press(page,'Escape');await page.waitForTimeout(400);await L.press(page,'Enter');await page.waitForTimeout(400)}},6);
 await L.press(page,'Escape');await page.waitForTimeout(400);
 await scen('settings open/close x3',async()=>{for(let i=0;i<3;i++){await L.press(page,'ArrowUp');await page.waitForTimeout(400);await L.press(page,'Escape');await page.waitForTimeout(400)}},6);
 await scen('hdmi open/close x3',async()=>{for(let i=0;i<3;i++){await L.press(page,'ArrowDown');await page.waitForTimeout(500);await L.press(page,'ArrowUp');await page.waitForTimeout(400)}},6);
 await browser.close();
})();
