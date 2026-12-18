// node tests/screen-loops.js <original assets dir> <dir of rotated o-front-*.gif>: every frame and delay must match, rotated to start on the still.
// Decode old and rotated GIFs with Chromium's ImageDecoder and compare every frame and its delay.
const {chromium}=require('playwright');const fs=require('fs');
const [src,dst]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route('https://check.local/',r=>r.fulfill({body:'<html></html>',contentType:'text/html'}));await p.goto('https://check.local/');
for(const s of 'dn')for(let i=0;i<8;i++){const f=`front-${s}${i}.gif`,k=i===2?3:10;
 const r=await p.evaluate(async([a,bb,png,k])=>{
  const dec=async b64=>{const d=new ImageDecoder({data:Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),type:'image/gif'});await d.tracks.ready;const n=d.tracks.selectedTrack.frameCount;const out=[];
   for(let j=0;j<n;j++){const {image}=await d.decode({frameIndex:j});const c=new OffscreenCanvas(image.displayWidth,image.displayHeight);const x=c.getContext('2d');x.drawImage(image,0,0);out.push({px:Array.from(x.getImageData(0,0,c.width,c.height).data).join(),dur:image.duration});image.close()}return out};
  const A=await dec(a),B=await dec(bb);const R=A.slice(k).concat(A.slice(0,k));
  const bad=R.findIndex((f,j)=>f.px!==B[j]?.px||f.dur!==B[j]?.dur);
  const pd=new ImageDecoder({data:Uint8Array.from(atob(png),c=>c.charCodeAt(0)),type:'image/png'});const {image}=await pd.decode();const c=new OffscreenCanvas(image.displayWidth,image.displayHeight);c.getContext('2d').drawImage(image,0,0);
  const still=Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data).join();
  return {n:[A.length,B.length],bad,startsOnStill:still===B[0].px}},[fs.readFileSync(src+'/'+f,'base64'),fs.readFileSync(dst+'/o-'+f,'base64'),fs.readFileSync(src+`/front-${s}${i}.png`,'base64'),k]);
 console.log(f,JSON.stringify(r))}
await b.close()})();
