// node tools/tests/restyle_counts.js <dir> : how many elements Chromium restyles when My Apps opens, both shifts.
// Guards 3.8.2: hidden rows keep their computed style, so an open restyles a handful of elements, not the whole row.
// Breaks if an inherited property (visibility, pointer-events, color, font, an inheriting custom property) is put on
// nav.away or on main.library / main.inputs, or if a web font loads after the idle rehearsal.
const L=require('./menu_lib');const fs=require('fs');const os=require('os');const path=require('path');
const dir=process.argv[2];const limit=+(process.env.LIMIT||40);let fails=0;
const ok=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)fails++};
(async()=>{for(const room of ['classic','night']){
 const {browser,page}=await L.open(dir,{apps:50,room,rate:4});await page.waitForTimeout(5000);
 const trace=path.join(os.tmpdir(),'restyle-counts.json');
 const most=async()=>Math.max(0,...JSON.parse(fs.readFileSync(trace)).traceEvents.filter(e=>e.name==='UpdateLayoutTree'&&e.ph==='X').map(e=>e.args?.elementCount||0));
 const open=async label=>{await page.evaluate(()=>{restore();dock[5].focus()});await page.waitForTimeout(300);
  await browser.startTracing(page,{path:trace,categories:['devtools.timeline']});await L.press(page,'Enter');await page.waitForTimeout(500);await browser.stopTracing();
  const n=await most();ok(n<=limit,`${room}: My Apps ${label} restyles ${n} elements (limit ${limit}, 370 before 3.8.2)`)};
 await open('first open after the idle warm-up');
 await open('second open');
 await page.evaluate(()=>restore());await L.press(page,'ArrowDown');await page.waitForTimeout(500);await open('open after visiting HDMI');
 await page.evaluate(()=>{restore();dock[2].focus()});await L.press(page,'ArrowRight');await page.waitForTimeout(200);await open('open after Home steps');
 await browser.close();
}
console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
