// node tools/tests/layers_probe.js <dir> : composited layers on home and My Apps, and idle raster per second.
const L=require('./menu_lib');const fs=require('fs');const os=require('os');const path=require('path');
const dir=process.argv[2];
(async()=>{
 const {browser,page,cdp}=await L.open(dir,{apps:50,room:process.env.ROOM||'classic',rate:1});
 await page.waitForTimeout(3000);
 await cdp.send('LayerTree.enable');
 let layers=[];cdp.on('LayerTree.layerTreeDidChange',e=>{if(e.layers)layers=e.layers});
 const show=async name=>{await page.waitForTimeout(600);
   const desc=[];for(const l of layers){if(!l.drawsContent)continue;let why=[];try{why=(await cdp.send('LayerTree.compositingReasons',{layerId:l.layerId})).compositingReasonIds}catch{}
     const node=l.backendNodeId?(await cdp.send('DOM.describeNode',{backendNodeId:l.backendNodeId}).catch(()=>null)):null;
     desc.push(`${l.width}x${l.height}@${l.offsetX},${l.offsetY} ${node?node.node.nodeName+(node.node.attributes?'['+node.node.attributes.join(' ').slice(0,60)+']':''):''} ${why.join(',')}`)}
   console.log(name+': '+desc.length+' drawing layers\n  '+desc.join('\n  '));};
 await cdp.send('DOM.getDocument');
 await show('home');
 const trace=path.join(os.tmpdir(),'layers-probe.json');
 const idle=async name=>{await browser.startTracing(page,{path:trace,categories:['devtools.timeline','disabled-by-default-devtools.timeline','cc']});await page.waitForTimeout(2000);await browser.stopTracing();
   let r=0,p=0,n=0;for(const e of JSON.parse(fs.readFileSync(trace)).traceEvents){if(e.ph!=='X')continue;if(e.name==='RasterTask'){r+=e.dur;n++}if(e.name==='Paint')p+=e.dur}
   console.log(`${name}: raster ${(r/2000).toFixed(1)} ms/s in ${(n/2).toFixed(0)} tasks/s, paint ${(p/2000).toFixed(1)} ms/s`)};
 await idle('home idle, focused screen animating');
 for(let i=0;i<5;i++){await L.press(page,'ArrowRight');await page.waitForTimeout(100)}
 await L.press(page,'Enter');await show('my apps');
 await idle('my apps idle (attract reel)');
 await browser.close();
})();
