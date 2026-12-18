const {chromium}=require('playwright');
const dir=process.argv[2];
(async()=>{const b=await chromium.launch();
const page=async(init)=>{const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(init||(()=>{}));
 await p.addInitScript(()=>{window.calls=[];const apps=['Zeta','Alpha','Mid'].map((t,i)=>({id:'id'+i,title:t}));
  window.PalmServiceBridge=class{call(u){calls.push(u.split('/').pop());setTimeout(()=>this.onservicecallback(JSON.stringify(u.endsWith('listApps')?{returnValue:true,apps}:{returnValue:true})),5)}}});
 await p.goto('file://'+dir+'/index.html');p.errs=errs;return p};
let p=await page();
await p.waitForTimeout(3500);
const pre=await p.evaluate(()=>({calls:calls.slice(),built:!!library,fontsLoaded:document.fonts.check('1em Scratch')}));
await p.evaluate(()=>{calls.length=0;dock[5].focus();return activate(dock[5])});
const open=await p.evaluate(()=>({calls:calls.slice(),order:[...nav.children].map(b=>b.getAttribute('aria-label')).join(','),focused:document.activeElement.getAttribute('aria-label')}));
console.log('after idle warm:',JSON.stringify(pre),'\nopen My Apps:',JSON.stringify(open));
// change sort while home, should rebuild in background with Z-A
await p.evaluate(()=>{restore();savePreference('tv:sort','Z–A');library=null;scheduleWarm(0)});await p.waitForTimeout(800);
await p.evaluate(()=>{calls.length=0;dock[5].focus();return activate(dock[5])});
console.log('after sort Z-A:',await p.evaluate(()=>[...nav.children].map(b=>b.getAttribute('aria-label')).join(',')+' calls='+calls.length));
console.log('errors',p.errs);await p.close();
// startup cabinet setting honored
p=await page(()=>{localStorage.setItem('tv:start','Netflix')});await p.waitForTimeout(300);
console.log('startup=Netflix focused:',await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'selected:',await p.evaluate(()=>selected.getAttribute('aria-label')));await p.close();
p=await page(()=>{localStorage.setItem('tv:start','Last used');localStorage.setItem('lastDock','amazon')});await p.waitForTimeout(300);
console.log('startup=Last used(amazon):',await p.evaluate(()=>document.activeElement.getAttribute('aria-label')));
// browser without TV: no warm, no errors
const q=await b.newPage();const qe=[];q.on('pageerror',e=>qe.push(e.message));await q.goto('file://'+dir+'/index.html');await q.waitForTimeout(3500);
console.log('no TV: library built?',await q.evaluate(()=>!!library),'errors',qe);
await b.close()})();
