// node tools/tests/cold_open.js <dir> : first My Apps open 0.4 s after load (cold) and after 4.5 s of idle warm-up:
// key-to-frame time, main-thread style/layout/script, long frames and the top self-time functions.
const L=require('./menu_lib');
(async()=>{for(const settle of [400,4500]){const {browser,page,cdp}=await L.open(process.argv[2],{apps:50,rate:4});await page.waitForTimeout(settle);
 for(let i=0;i<5;i++){await L.press(page,'ArrowRight');await page.waitForTimeout(150)}
 await cdp.send('Performance.enable');const m=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
 await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:100});await cdp.send('Profiler.start');
 const a=await m();const since=await page.evaluate(()=>performance.now());await L.press(page,'Enter');
 const t=await L.timeUntil(page,"document.querySelector('main').classList.contains('library')&&document.activeElement.dataset.theme!=null",since,8000);
 await page.waitForTimeout(300);const b=await m();const {profile}=await cdp.send('Profiler.stop');
 const byId=new Map(profile.nodes.map(n=>[n.id,n]));const self=new Map();profile.samples.forEach((id,i)=>{const f=byId.get(id).callFrame;const k=(f.functionName||'(anon)')+' '+f.url.split('/').pop()+':'+(f.lineNumber+1);self.set(k,(self.get(k)||0)+(profile.timeDeltas[i]||0)/1000)});
 const top=[...self].filter(([k])=>!/^\((idle|program)/.test(k)).sort((x,y)=>y[1]-x[1]).slice(0,10).map(([k,v])=>v.toFixed(1)+' '+k);
 const long=(await L.longFrames(page,since)).map(l=>l.dur.toFixed(0));
 console.log(`settle ${settle}: open ${t?.toFixed(0)} ms, task ${((b.TaskDuration-a.TaskDuration)*1000).toFixed(0)} style ${((b.RecalcStyleDuration-a.RecalcStyleDuration)*1000).toFixed(0)} layout ${((b.LayoutDuration-a.LayoutDuration)*1000).toFixed(0)} script ${((b.ScriptDuration-a.ScriptDuration)*1000).toFixed(0)} long [${long}]\n  `+top.join('\n  '));await browser.close()}})();
