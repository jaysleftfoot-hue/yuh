// node tools/tests/paint_regions.js <dir> : screen area invalidated by one focus change on Home, in My Apps and in
// Settings (trace PaintInvalidationTracking rects, union per step) and raster tasks per step. Attract is off so a
// playing screen loop does not count.
const L=require('./menu_lib');const fs=require('fs');const os=require('os');const path=require('path');
const dir=process.argv[2];const trace=path.join(os.tmpdir(),'paint-regions.json');
function unionArea(rs){ // rasterise rects on a 1/8 grid
  const W=240,H=135,g=new Uint8Array(W*H);for(const [x,y,w,h] of rs){for(let j=Math.max(0,Math.floor(y/8));j<Math.min(H,Math.ceil((y+h)/8));j++)for(let i=Math.max(0,Math.floor(x/8));i<Math.min(W,Math.ceil((x+w)/8));i++)g[j*W+i]=1}
  return g.reduce((a,b)=>a+b,0)/(W*H)}
(async()=>{for(const room of ['classic','night']){
 const {browser,page}=await L.open(dir,{apps:50,room,rate:1,extra:{attract:'off'}});
 await page.waitForTimeout(6000);
 const step=async(label,keys)=>{const per=[];for(const k of keys){
   await browser.startTracing(page,{path:trace,categories:['disabled-by-default-devtools.timeline.invalidationTracking','devtools.timeline','cc']});
   await L.press(page,k);await page.waitForTimeout(250);await browser.stopTracing();
   const ev=JSON.parse(fs.readFileSync(trace)).traceEvents;const rs=[];let raster=0;
   for(const e of ev){if(e.name==='PaintInvalidationTracking'&&e.args?.data?.clip){const c=e.args.data.clip;const xs=[c[0],c[2],c[4],c[6]],ys=[c[1],c[3],c[5],c[7]];rs.push([Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)])}
     if(e.name==='RasterTask'&&e.ph==='X')raster+=e.dur/1000}
   per.push(`${(unionArea(rs)*100).toFixed(1)}% (${rs.length} rects, raster ${raster.toFixed(1)} ms)`)}
   console.log(`[${room}] ${label}: ${per.join(' / ')}`)};
 await step('home focus change',['ArrowRight','ArrowRight','ArrowLeft']);
 await page.evaluate(()=>dock[5].focus());await page.keyboard.press('Enter');await page.waitForTimeout(600);
 await step('my apps focus change',['ArrowRight','ArrowRight','ArrowLeft']);
 await page.keyboard.press('Escape');await page.waitForTimeout(400);await page.keyboard.press('ArrowUp');await page.waitForTimeout(400);
 await step('settings focus change',['ArrowDown','ArrowDown','ArrowUp']);
 await browser.close()}})();
