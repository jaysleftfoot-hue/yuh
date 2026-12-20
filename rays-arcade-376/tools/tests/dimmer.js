// node tools/tests/dimmer.js <dir> : the idle dimmer with a fake clock. Sleeps after the set idle time, any key
// pushes it back, held arrows keep it awake, the waking key does nothing else, a shorter setting applies at once, Off never dims.
const {chromium}=require('playwright');const path=require('path');
const dir=path.resolve(process.argv[2]);let fails=0;
const ok=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)fails++};
async function open(b,dim){
  const p=await b.newPage({viewport:{width:1920,height:1080}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.clock.install();
  await p.addInitScript(d=>{localStorage.setItem('tv:dim',d);localStorage.setItem('attract','off')},dim);
  await p.goto('file://'+dir+'/index.html');await p.clock.runFor(1500);return {p,errors};
}
const asleep=p=>p.evaluate(()=>document.body.classList.contains('asleep'));
const focused=p=>p.evaluate(()=>document.activeElement?.dataset?.id);
(async()=>{const b=await chromium.launch();
 let {p,errors}=await open(b,'1 min');
 await p.clock.runFor(50000);ok(!await asleep(p),'1 min: awake after 51 s');
 await p.keyboard.press('ArrowRight');await p.clock.runFor(30000);ok(!await asleep(p),'a key at 51 s pushes dimming back (awake at 81 s)');
 for(let i=0;i<6;i++){await p.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await p.clock.runFor(20000)}
 ok(!await asleep(p),'presses every 20 s keep it awake for 2 more minutes');
 await p.clock.runFor(61000);ok(await asleep(p),'asleep one minute after the last press');
 const before=await focused(p);await p.keyboard.press('ArrowRight');ok(!await asleep(p)&&await focused(p)===before,`the waking key only wakes (focus stays on ${before})`);
 await p.clock.runFor(59000);ok(!await asleep(p),'awake 59 s after waking');await p.clock.runFor(2000);ok(await asleep(p),'asleep again 61 s after waking');
 ok(!errors.length,'no page errors '+errors.join(' '));await p.close();
 ({p,errors}=await open(b,'10 min'));
 await p.clock.runFor(30000);await p.evaluate(()=>{savePreference('tv:dim','1 min');office.sync()});
 await p.clock.runFor(61000);ok(await asleep(p),'switching 10 min to 1 min takes effect at once');await p.close();
 ({p,errors}=await open(b,'Off'));await p.clock.runFor(3600000);ok(!await asleep(p),'Off never dims (1 hour)');await p.close();
 await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})();
