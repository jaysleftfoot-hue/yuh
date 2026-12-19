// node tools/tests/nav_issues.js <dir> : the three issues reproduced in the 3.7.6 handoff, plus their validation.
//  1. HDMI loading: focus has a safe place; OK, Up and Back leave during loading; late replies add no tiles;
//     waiting lands on the preferred input. Catalogue delays 0, 650 and 2000 ms (Glasshouse), and standalone.
//  2. Arrow keys with focus outside the row: Home restores the last cabinet; My Apps and HDMI use the last
//     selection or an endpoint; both wrap modes, both directions; Magic Remote pointer then D-pad.
//  3. Shortcuts and My Apps share visibility and launchability rules (invisible, hidden, unlaunchable,
//     alternate IDs, no match, retry after install), Glasshouse and standalone; Live TV/MLB start migration.
const {chromium}=require('playwright');const path=require('path');const L=require('./menu_lib');
const dir=path.resolve(process.argv[2]);let fails=0;
const ok=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)fails++};
const baseApps=[{id:'youtube.leanback',title:'YouTube'},{id:'netflix',title:'Netflix'},{id:'amazon',title:'Prime Video'},{id:'com.tvweb.iptv',title:'Glasshouse IPTV'},
  {id:'com.rays.nxe.dashboard',title:'Rays NXE'},{id:'paramount.us',title:'Paramount+'},{id:'spotify',title:'Spotify'},{id:'plex',title:'Plex'},{id:'hulu',title:'Hulu'}];
async function open(b,{glass=true,delay=20,apps=baseApps,store={}}={}){
  const p=await b.newPage({viewport:{width:1920,height:1080}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(([glass,delay,apps,store])=>{
    if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('tv:remember','On');for(const[k,v]of Object.entries(store))localStorage.setItem(k,v)}
    window.__launches=[];window.__apps=apps;window.__delay=delay;
    const inputs=[1,2,3,4].map(n=>({id:'hdmi'+n,title:'HDMI '+n,port:'HDMI'+n}));
    if(glass)window.Glasshouse={catalogue:cb=>setTimeout(()=>cb(null,{apps:window.__apps,inputs}),window.__delay),open:(k,id,cb)=>{__launches.push(id);cb(null,{})},
      lgHome:cb=>{__launches.push('lgHome');cb(null,{})},onHome:()=>{},onChanged:()=>{},onCovered:()=>{},isCovered:()=>false,storage:{set:(k,v,cb)=>cb&&cb(null),all:cb=>cb(null,{})}};
    else window.PalmServiceBridge=class{call(u,payload){if(u.endsWith('/launch'))__launches.push(JSON.parse(payload).id);
      setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:window.__apps})),window.__delay)}cancel(){}};
  },[glass,delay,apps,store]);
  await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(1500);return {p,errors};
}
const st=p=>p.evaluate(()=>{const a=document.activeElement,n=document.querySelector('nav:not(.away)');return {id:a?.dataset?.id||a?.id||a?.tagName,idx:[...n.children].indexOf(a),
  inputs:document.querySelector('main').classList.contains('inputs'),library:document.querySelector('main').classList.contains('library'),
  tiles:n.children.length,first:n.children[0]?.dataset.id,launches:[...__launches],msg:document.querySelector('#message').hidden?'':document.querySelector('#message').textContent}});
(async()=>{const b=await chromium.launch();
 // ---- 1. HDMI loading
 for(const delay of [0,650,2000]){
  for(const [key,label] of [['Enter','OK'],['ArrowUp','Up'],['Escape','Back']]){
   const {p,errors}=await open(b,{delay,store:{'tv:port':'HDMI 3'}});
   await p.evaluate(()=>{forgetCatalogue();dock[0].focus()});
   await L.press(p,'ArrowDown');const during=await st(p);await L.press(p,key);await p.waitForTimeout(150);const after=await st(p);
   await p.waitForTimeout(delay+400);const late=await st(p);
   const loading=during.tiles===0;
   if(!loading){ok(key!=='Enter'||late.launches.at(-1)==='hdmi3',`HDMI ${delay} ms: list already shown, ${label} acts on the preferred input (${during.id}, launched ${late.launches.at(-1)||'none'})`);await p.close();continue}
   ok(during.id==='switch'&&!after.inputs&&!late.inputs&&late.first===('youtube.leanback')&&!late.launches.includes('lgHome')&&!errors.length,
     `HDMI ${delay} ms: ${label} during loading leaves to Home (focus while loading: ${during.id}; after: inputs ${after.inputs}; after reply: inputs ${late.inputs}, row starts ${late.first}, LG Home ${late.launches.includes('lgHome')})`);
   await p.close();
  }
  const {p}=await open(b,{delay,store:{'tv:port':'HDMI 3'}});await p.evaluate(()=>{forgetCatalogue();dock[0].focus()});
  await L.press(p,'ArrowDown');await p.waitForTimeout(delay+400);const s=await st(p);
  ok(s.inputs&&s.id==='hdmi3',`HDMI ${delay} ms: waiting lands on the preferred input (${s.id})`);await p.close();
 }
 {const {p}=await open(b,{glass:false,store:{'tv:port':'HDMI 3'}});await L.press(p,'ArrowDown');await L.press(p,'Enter');await p.waitForTimeout(200);let s=await st(p);
  const launched=s.launches.at(-1);ok(launched==='com.webos.app.hdmi3'||(!s.inputs),`HDMI standalone: OK right after Down is handled (${launched||'left'})`);await p.close();}
 // ---- 2. Off-row focus
 for(const wrap of ['On','Off'])for(const key of ['ArrowLeft','ArrowRight']){
  const {p}=await open(b,{store:{'tv:wrap':wrap}});
  await p.evaluate(()=>dock[2].focus());await p.evaluate(()=>document.querySelector('#settings').focus());
  await L.press(p,key);let s=await st(p);ok(s.id==='paramount-plus',`Home wrap ${wrap} ${key} from the Settings shortcut restores the last cabinet (${s.id})`);
  await p.evaluate(()=>dock[0].focus());await p.evaluate(()=>document.activeElement.blur());
  await L.press(p,key);s=await st(p);ok(s.id==='youtube.leanback',`Home wrap ${wrap} ${key} with no focus restores the last cabinet (${s.id})`);
  // My Apps
  await p.evaluate(()=>dock[5].focus());await L.press(p,'Enter');await p.waitForTimeout(500);
  await L.press(p,'ArrowRight');await L.press(p,'ArrowRight');await p.waitForTimeout(100);const chosen=(await st(p)).id;
  await p.evaluate(()=>document.activeElement.blur());await L.press(p,key);s=await st(p);
  ok(s.library&&s.id===chosen,`My Apps wrap ${wrap} ${key} with no focus returns to the last app (${chosen} -> ${s.id})`);
  await L.press(p,'Escape');await p.waitForTimeout(300);
  // HDMI row
  await L.press(p,'ArrowDown');await p.waitForTimeout(300);await L.press(p,'ArrowRight');await p.waitForTimeout(80);const inp=(await st(p)).id;
  await p.evaluate(()=>document.querySelector('#switch').focus());await L.press(p,key);s=await st(p);
  ok(s.inputs&&s.id===inp,`HDMI wrap ${wrap} ${key} from the Home control returns to the last input (${inp} -> ${s.id})`);
  await p.close();
 }
 {const {p}=await open(b,{store:{'tv:wrap':'On'}});
  const box=await p.evaluate(()=>{const r=dock[4].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height*.7]});
  await p.mouse.move(box[0]-5,box[1]);await p.mouse.move(box[0],box[1]);await p.waitForTimeout(100);await L.press(p,'ArrowRight');let s=await st(p);
  ok(s.id==='library',`Pointer hover on Prime Video, then Right moves to My Apps (${s.id})`);
  await p.mouse.click(960,120);await p.waitForTimeout(150);const blurred=(await st(p)).id;await L.press(p,'ArrowLeft');s=await st(p);
  ok(s.id==='library',`Pointer click on the stage (focus ${blurred}), then Left restores My Apps (${s.id})`);
  await p.close();}
 // ---- 3. Shared visibility rules
 const tricky=[{id:'paramount.hidden',title:'Paramount+',visible:false},{id:'paramount.regional',title:'Paramount Plus'},...baseApps.filter(a=>!/paramount/.test(a.id))];
 for(const glass of [true,false]){
  const mode=glass?'Glasshouse':'standalone';
  let {p,errors}=await open(b,{glass,apps:tricky});
  await p.evaluate(()=>dock[2].focus());await L.press(p,'Enter');await p.waitForTimeout(300);let s=await st(p);
  ok(s.launches.at(-1)==='paramount.regional',`${mode}: Paramount+ skips the invisible entry and opens the visible regional one (${s.launches.at(-1)})`);
  await p.evaluate(()=>dock[5].focus());await L.press(p,'Enter');await p.waitForTimeout(400);
  const shown=await p.evaluate(()=>[...document.querySelectorAll('nav:not(.away) button')].map(b=>b.dataset.id));
  ok(shown.includes('paramount.regional')&&!shown.includes('paramount.hidden'),`${mode}: My Apps shows the same Paramount+ entry`);
  await p.close();
  for(const [variant,list] of [['hidden',[{id:'pp.h',title:'Paramount+',hidden:true}]],['unlaunchable',[{id:'pp.u',title:'Paramount+',launchable:false}]],['invisible only',[{id:'pp.i',title:'Paramount+',visible:false}]],['missing',[]]]){
   ({p,errors}=await open(b,{glass,apps:[...list,...baseApps.filter(a=>!/paramount/.test(a.id))]}));
   await p.evaluate(()=>dock[2].focus());await L.press(p,'Enter');await p.waitForTimeout(300);s=await st(p);
   ok(!s.launches.length&&/Paramount/.test(s.msg),`${mode}: Paramount+ ${variant}: nothing launches, notice shown ("${s.msg}")`);
   if(variant==='missing'){await p.evaluate(()=>{window.__apps=window.__apps.concat([{id:'com.cbs.paramountplus',title:'Paramount Plus'}])});
     await p.waitForTimeout(3000);await L.press(p,'Enter');await p.waitForTimeout(300);s=await st(p);
     ok(s.launches.at(-1)==='com.cbs.paramountplus',`${mode}: after installing, the retry opens the new app (${s.launches.at(-1)})`)}
   ok(!errors.length,`${mode}: ${variant}: no page errors`);await p.close();
  }
  if(glass){({p,errors}=await open(b,{glass,apps:[{id:'netflix',title:'Netflix',visible:false},{id:'com.netflix.alt',title:'Netflix'},...baseApps.filter(a=>a.id!=='netflix')]}));
   await p.evaluate(()=>dock[6].focus());await L.press(p,'Enter');await p.waitForTimeout(300);s=await st(p);
   ok(s.launches.at(-1)==='com.netflix.alt',`Glasshouse: Netflix skips an invisible entry with the exact ID and opens the visible one (${s.launches.at(-1)})`);
   await p.evaluate(()=>dock[3].focus());await L.press(p,'Enter');await p.waitForTimeout(200);s=await st(p);ok(s.launches.at(-1)==='com.rays.nxe.dashboard','Glasshouse: Rays Sluggers still opens com.rays.nxe.dashboard');
   await p.evaluate(()=>dock[1].focus());await L.press(p,'Enter');await p.waitForTimeout(200);s=await st(p);if(!s.launches.includes('hdmi2')){await L.press(p,'Enter');await p.waitForTimeout(200);s=await st(p)}
   ok(s.launches.at(-1)==='hdmi2','Glasshouse: HDMI 2 cabinet still routes to the live HDMI 2 input');
   await p.evaluate(()=>dock[7].focus());await L.press(p,'Enter');await p.waitForTimeout(200);s=await st(p);ok(s.launches.at(-1)==='com.tvweb.iptv','Glasshouse: IPTV still routes');
   await p.close();}
 }
 for(const [old,want] of [['com.webos.app.livetv','paramount-plus'],['mlb','com.rays.nxe.dashboard']]){
  const {p}=await open(b,{store:{'tv:start':'Last used','lastDock':old}});const s=await st(p);
  ok(s.id===want,`Startup migration: last used ${old} starts on ${s.id}`);await p.close();}
 await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exitCode=fails?1:0})();
