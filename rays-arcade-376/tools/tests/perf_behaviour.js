// node tools/tests/perf_behaviour.js <dir> : the 3.7.8 speed-ups keep their behaviour.
//  - HDMI tiles are reused while the input list is unchanged, rebuilt when Glasshouse reports a change,
//    and the row is empty (focus on the Home control) while a real request is pending.
//  - My Apps is laid out once while idle and invisible; it opens on the remembered app with fitted titles.
//  - The other shift's art is not decoded until Settings has been opened; then it is.
//  - A screen loop decoded once is reused when its cabinet is focused again.
//  - Rows that are not on screen are not focusable by the remote or the pointer.
const {chromium}=require('playwright');const path=require('path');const L=require('./menu_lib');
const dir=path.resolve(process.argv[2]);let fails=0;
const ok=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)fails++};
(async()=>{const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:1920,height:1080}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.addInitScript(()=>{localStorage.setItem('tv:remember','On');
  window.__launches=[];window.__delay=30;
  window.__apps=Array.from({length:30},(_,i)=>({id:'app'+i,title:['Netflix','YouTube','Prime Video','Spotify','Plex Media Server','Disney+','Hulu'][i%7]+(i>6?' '+i:'')}));
  window.__inputs=[1,2,3].map(n=>({id:'hdmi'+n,title:'HDMI '+n,port:'HDMI'+n}));
  window.Glasshouse={catalogue:cb=>setTimeout(()=>cb(null,{apps:window.__apps,inputs:window.__inputs}),window.__delay),open:(k,id,cb)=>{__launches.push(id);cb(null,{})},
   lgHome:cb=>cb(null,{}),onHome:()=>{},onChanged:f=>{window.__changed=f},onCovered:()=>{},isCovered:()=>false,storage:{set:(k,v,cb)=>cb&&cb(null),all:cb=>cb(null,{})}};});
 await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(6000);
 // Rehearsal and deferred shift art
 let s=await p.evaluate(()=>({rehearsed:rehearsed===library&&!!library,inRow:appsRow.children.length,onHome:nav===dockRow,
   other:[...warmed].filter(k=>/hall-n|app-n|front-n\d\.png|blackout/.test(k)),own:warmed.has('hall-d.webp')}));
 ok(s.rehearsed&&s.inRow===30&&s.onHome,`My Apps laid out while idle and invisible (${s.inRow} cabinets, Home still shown)`);
 ok(s.own&&!s.other.length,`Night art not decoded before Settings (${s.other.join(',')||'none'})`);
 await L.press(p,'ArrowUp');await p.waitForTimeout(4000);await L.press(p,'Escape');await p.waitForTimeout(300);
 s=await p.evaluate(()=>['hall-n.webp','blackout.webp','app-n0.webp','front-n0.png'].filter(k=>warmed.has(k)));
 ok(s.length===4,`Night art decoded once Settings has been opened (${s.join(',')})`);
 // Hidden rows
 s=await p.evaluate(()=>{appsRow.children[3].focus();const a=document.activeElement===appsRow.children[3];
   const r=appsRow.getBoundingClientRect();const hit=document.elementFromPoint(r.left+r.width/4,r.top+r.height/2);
   return {focusable:a,hitInApps:appsRow.contains(hit)}});
 ok(!s.focusable&&!s.hitInApps,`Hidden My Apps row is not focusable and not hit by the pointer (focus ${s.focusable}, hit ${s.hitInApps})`);
 await p.evaluate(()=>dock[0].focus());
 // My Apps open
 await p.evaluate(()=>dock[5].focus());await L.press(p,'Enter');await p.waitForTimeout(500);
 s=await p.evaluate(()=>{const a=document.activeElement;const over=[...nav.querySelectorAll('.wordmark')].filter(m=>{const r=m.getBoundingClientRect(),c=m.parentElement.getBoundingClientRect();return r.width>c.width+1}).length;
   return {lib:nav===appsRow&&appsRow.contains(a),dockHidden:dockRow.classList.contains('away'),over}});
 ok(s.lib&&s.dockHidden&&s.over===0,`My Apps opens in its row, Home row hidden, no title wider than its screen (${s.over})`);
 await L.press(p,'ArrowRight');await L.press(p,'ArrowRight');const chosen=await p.evaluate(()=>document.activeElement.dataset.id);
 await L.press(p,'Escape');await p.waitForTimeout(300);await L.press(p,'Enter');await p.waitForTimeout(400);
 s=await p.evaluate(()=>document.activeElement.dataset.id);ok(s===chosen,`Reopening My Apps returns to the last app (${chosen} -> ${s})`);
 await L.press(p,'Escape');await p.waitForTimeout(300);
 // HDMI reuse
 await L.press(p,'ArrowDown');await p.waitForTimeout(400);
 s=await p.evaluate(()=>{window.__tile=inputsRow.children[0];return [...inputsRow.children].map(t=>t.dataset.id).join()});
 ok(s==='hdmi1,hdmi2,hdmi3',`HDMI row lists the inputs (${s})`);
 await L.press(p,'ArrowUp');await p.waitForTimeout(300);await L.press(p,'ArrowDown');await p.waitForTimeout(50);
 s=await p.evaluate(()=>({same:inputsRow.children[0]===window.__tile,focus:document.activeElement.dataset.id}));
 ok(s.same&&/^hdmi/.test(s.focus),`Unchanged inputs: tiles reused and focused at once (${s.focus})`);
 await L.press(p,'ArrowUp');await p.waitForTimeout(300);
 await p.evaluate(()=>{window.__inputs=[1,2,3,4].map(n=>({id:'hdmi'+n,title:n===4?'HDMI 4 - Switch':'HDMI '+n,port:'HDMI'+n}));window.__delay=800;window.__changed()});
 await L.press(p,'ArrowDown');await p.waitForTimeout(60);
 s=await p.evaluate(()=>({tiles:inputsRow.children.length,focus:document.activeElement.id}));
 ok(s.tiles===0&&s.focus==='switch',`Changed inputs: row empty and focus on the Home control while loading (${s.tiles} tiles, ${s.focus})`);
 await p.waitForTimeout(1200);
 s=await p.evaluate(()=>({ids:[...inputsRow.children].map(t=>t.dataset.id).join(),same:inputsRow.children[0]===window.__tile}));
 ok(s.ids==='hdmi1,hdmi2,hdmi3,hdmi4'&&!s.same,`Changed inputs: new tiles after the reply (${s.ids})`);
 await L.press(p,'Enter');await p.waitForTimeout(200);s=await p.evaluate(()=>__launches.at(-1));ok(/^hdmi/.test(s),`OK connects the focused input (${s})`);
 await p.evaluate(()=>restore());await p.waitForTimeout(300);
 // Loop reuse
 await p.evaluate(()=>dock[0].focus());await p.waitForTimeout(600);await p.evaluate(()=>dock[1].focus());await p.waitForTimeout(600);
 s=await p.evaluate(()=>{const had=decodedLoops.has('front-d0.gif');dock[0].focus();return new Promise(r=>queueMicrotask(()=>queueMicrotask(()=>r({had,bg:screens[0].style.backgroundImage}))))});
 ok(s.had&&/front-d0\.gif/.test(s.bg),`A decoded loop is reused at once when its cabinet is focused again (${s.bg})`);
 ok(!errors.length,'No page errors '+errors.join(' | '));
 await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exitCode=fails?1:0})();
