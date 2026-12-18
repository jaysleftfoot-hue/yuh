const {chromium}=require('playwright');
const dir=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.addInitScript(()=>{window.PalmServiceBridge=class{call(u){setTimeout(()=>this.onservicecallback('{"returnValue":true,"apps":[{"id":"a","title":"A"},{"id":"b","title":"B"},{"id":"c","title":"C"}]}'),5)}}});
await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(2500);
const scen=process.argv[3]||'home';
if(scen==='apps'){await p.evaluate(()=>{dock[5].focus();return activate(dock[5])});await p.waitForTimeout(500)}
const cdp=await p.context().newCDPSession(p);
const events=[];cdp.on('Tracing.dataCollected',d=>events.push(...d.value));
const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r));
await cdp.send('Tracing.start',{traceConfig:{includedCategories:['devtools.timeline','disabled-by-default-devtools.timeline.stack']}});
for(let i=0;i<4;i++){await p.evaluate(()=>{const e=new KeyboardEvent('keydown',{bubbles:true,cancelable:true});Object.defineProperty(e,'keyCode',{get:()=>39});document.activeElement.dispatchEvent(e)});await p.waitForTimeout(100)}
await cdp.send('Tracing.end');await done;
const forced={};
for(const e of events){if((e.name==='Layout'||e.name==='UpdateLayoutTree'||e.name==='RecalculateStyles')&&e.ph==='B'||e.ph==='X'){const st=e.args?.beginData?.stackTrace||e.args?.data?.stackTrace;if(st&&(e.name==='Layout'||e.name==='UpdateLayoutTree')){const k=e.name+' <- '+st.slice(0,3).map(f=>f.functionName+'@'+f.url.split('/').pop()+':'+f.lineNumber).join(' < ');forced[k]=(forced[k]||0)+1}}}
console.log(JSON.stringify(forced,null,1));await b.close()})();
