// node tools/tests/cameras.js <dir> : the Last Seen on Camera list under the clock, and the Settings sign above it.
// Records only launches that worked, newest first, four at most, one per id; rows reopen through the same routing;
// survives reloads and rejects bad stored data; Up/Down/Left/Back/Yellow/pointer paths; held keys stop at the edges;
// Confirm HDMI; both shifts; empty list; clock on and off; Glasshouse and standalone.
const {chromium}=require('playwright');const path=require('path');const L=require('./menu_lib');
const dir=path.resolve(process.argv[2]);let fails=0;
const ok=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)fails++};
const apps=[{id:'youtube.leanback',title:'YouTube'},{id:'netflix',title:'Netflix'},{id:'amazon',title:'Prime Video'},{id:'com.tvweb.iptv',title:'Glasshouse IPTV'},
  {id:'com.rays.nxe.dashboard',title:'Rays NXE'},{id:'paramount.us',title:'Paramount+'},{id:'spotify',title:'Spotify'},{id:'plex',title:'Plex'}];
async function open(b,{glass=true,store={},stored={},room='classic'}={}){
  const p=await b.newPage({viewport:{width:1920,height:1080}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(([glass,store,stored,room,list])=>{
    if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('arcadeRoom',room);for(const[k,v]of Object.entries(store))localStorage.setItem(k,v)}
    window.__launches=[];window.__apps=list;
    const inputs=[1,2,3,4].map(n=>({id:'hdmi'+n,title:'HDMI '+n+(n===3?' - PlayStation':''),port:'HDMI'+n}));
    if(glass)window.Glasshouse={catalogue:cb=>setTimeout(()=>cb(null,{apps:window.__apps,inputs}),20),open:(k,id,cb)=>{__launches.push(k+':'+id);cb(null,{})},
      lgHome:cb=>{__launches.push('lgHome');cb(null,{})},onHome:()=>{},onChanged:()=>{},onCovered:()=>{},isCovered:()=>false,
      storage:{set:(k,v,cb)=>cb&&cb(null),all:cb=>setTimeout(()=>cb(null,stored),50)}};
    else window.PalmServiceBridge=class{call(u,payload){if(u.endsWith('/launch'))__launches.push(JSON.parse(payload).id);
      setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:window.__apps})),20)}cancel(){}};
  },[glass,store,stored,room,apps]);
  await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(1200);return {p,errors};
}
const st=p=>p.evaluate(()=>{const a=document.activeElement,m=document.querySelector('main'),seen=document.querySelector('#seen');
  const box=e=>e.getBoundingClientRect().toJSON(),shown=e=>!!e&&e.checkVisibility();
  return {id:a?.dataset?.id||a?.id||a?.tagName,inSeen:seen.contains(a),settings:document.querySelector('#options').open,inputs:m.classList.contains('inputs'),
  rows:[...seen.querySelectorAll('button')].map(t=>t.dataset.id),names:[...seen.querySelectorAll('b')].map(t=>t.textContent),times:[...seen.querySelectorAll('span')].map(t=>t.textContent),
  heading:seen.querySelector('small')?.textContent,seenShown:shown(seen),east:shown(document.querySelector('#east')),hint:document.querySelector('#cams').textContent,
  label:document.querySelector('#label').textContent,launches:[...__launches],recent:localStorage.getItem('recent'),msg:document.querySelector('#message').hidden?'':document.querySelector('#message').textContent,
  settingsBox:box(document.querySelector('#settings')),clockBox:box(document.querySelector('#clock')),clockShown:shown(document.querySelector('#clock')),seenBox:box(seen)}});
const home=async(p,i)=>{await p.evaluate(i=>{restore();dock[i].focus()},i);await p.waitForTimeout(50)};
const key=(p,keyCode)=>p.evaluate(k=>document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:k,bubbles:true})),keyCode);
(async()=>{const b=await chromium.launch();
 for(const glass of [true,false]){
  const tag=glass?'Glasshouse':'standalone';
  let {p,errors}=await open(b,{glass,store:{'tv:clock':'12 hour'}});let s;
  // Empty: no list, the painting shows, Up opens Settings as before.
  s=await st(p);ok(!s.seenShown&&s.east&&s.hint==='▲ SETTINGS',`${tag}: no history: no list, painting shown, footer reads ▲ SETTINGS`);
  await home(p,0);await L.press(p,'ArrowUp');await p.waitForTimeout(250);s=await st(p);ok(s.settings,`${tag}: no history: Up opens Settings`);
  await L.press(p,'Escape');await p.waitForTimeout(150);
  // Launches: YouTube, Paramount+ (resolver), HDMI 3 from the HDMI screen.
  await home(p,0);await L.press(p,'Enter');await p.waitForTimeout(200);
  await home(p,2);await L.press(p,'Enter');await p.waitForTimeout(200);
  await home(p,0);await L.press(p,'ArrowDown');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('nav.inrow [data-port="3"]').focus());await L.press(p,'Enter');await p.waitForTimeout(200);
  await home(p,0);s=await st(p);
  const third=glass?'hdmi3':'com.webos.app.hdmi3';
  ok(s.rows.join()===[third,'paramount-plus','youtube.leanback'].join(),`${tag}: list shows launches newest first (${s.rows})`);
  ok(s.names[0]===(glass?'HDMI 3 • PlayStation':'HDMI 3')&&s.names[1]==='Paramount+'&&/^\d{1,2}:\d\d [AP]M$/.test(s.times[0]),`${tag}: rows named after what was opened, with the time (${s.names} • ${s.times[0]})`);
  ok(s.seenShown&&!s.east&&s.hint==='▲ CAMERAS',`${tag}: with history the list replaces the painting and the footer reads ▲ CAMERAS`);
  // Layout: Settings above the clock, the list beneath it, all in the top-right corner, clear of the cabinets.
  ok(s.settingsBox.bottom<=s.clockBox.top&&s.clockBox.bottom<=s.seenBox.top&&Math.abs(s.settingsBox.right-s.clockBox.right)<2&&Math.abs(s.seenBox.right-s.clockBox.right)<2&&s.seenBox.bottom<440,
    `${tag}: Settings above the clock, list beneath, right-aligned, above the cabinets (${Math.round(s.settingsBox.bottom)}≤${Math.round(s.clockBox.top)}, ${Math.round(s.clockBox.bottom)}≤${Math.round(s.seenBox.top)}, list ends ${Math.round(s.seenBox.bottom)})`);
  // Up goes into the list; Down walks it; Down past the bottom returns to the same cabinet.
  await home(p,3);await L.press(p,'ArrowUp');await p.waitForTimeout(60);s=await st(p);ok(s.inSeen&&s.id===third&&s.label===s.names[0],`${tag}: Up from a cabinet focuses CAM 1 and names it (${s.id} • ${s.label})`);
  await L.press(p,'ArrowDown');await L.press(p,'ArrowDown');s=await st(p);ok(s.id==='youtube.leanback'&&s.inSeen,`${tag}: Down moves through the list`);
  await L.press(p,'ArrowDown');await p.waitForTimeout(60);s=await st(p);ok(!s.inSeen&&s.id==='com.rays.nxe.dashboard'&&!s.inputs,`${tag}: Down past the bottom returns to the cabinet, not HDMI (${s.id})`);
  for(const [k,name] of [['ArrowLeft','Left'],['ArrowRight','Right'],['Escape','Back']]){
   await L.press(p,'ArrowUp');await L.press(p,k);await p.waitForTimeout(80);s=await st(p);
   ok(!s.inSeen&&s.id==='com.rays.nxe.dashboard'&&!s.launches.includes('lgHome'),`${tag}: ${name} in the list returns to the cabinet (${s.id})`);
  }
  // Up past the top opens Settings; closing it returns to the cabinet.
  await L.press(p,'ArrowUp');await L.press(p,'ArrowDown');await L.press(p,'ArrowUp');await L.press(p,'ArrowUp');await p.waitForTimeout(250);s=await st(p);
  ok(s.settings,`${tag}: Up past the top of the list opens Settings`);
  await L.press(p,'Escape');await p.waitForTimeout(150);s=await st(p);ok(!s.settings&&s.id==='com.rays.nxe.dashboard',`${tag}: closing Settings returns to the cabinet`);
  // Held keys stop at the edges.
  await home(p,1);await L.hold(p,'ArrowUp',8);await p.waitForTimeout(200);s=await st(p);ok(s.inSeen&&!s.settings,`${tag}: holding Up enters the list without running into Settings`);
  await L.hold(p,'ArrowDown',8);await p.waitForTimeout(200);s=await st(p);ok(!s.inputs&&s.id===s.rows.at(-1),`${tag}: holding Down stops on the last row, never reaching HDMI (${s.id})`);
  await home(p,1);
  // OK on a row reopens through the same routing and moves it to CAM 1.
  await L.press(p,'ArrowUp');await L.press(p,'ArrowDown');let n=(await st(p)).launches.length;await L.press(p,'Enter');await p.waitForTimeout(250);s=await st(p);
  ok(s.launches.length===n+1&&s.launches.at(-1)===(glass?'app:paramount.us':'paramount.us'),`${tag}: OK on CAM 2 reopens Paramount+ through its resolver (${s.launches.at(-1)})`);
  ok(s.rows[0]==='paramount-plus'&&s.rows.length===3&&s.inSeen&&s.id==='paramount-plus',`${tag}: it moves to CAM 1 without a duplicate, focus stays on it (${s.rows} • ${s.id})`);
  // Four at most.
  await home(p,6);await L.press(p,'Enter');await p.waitForTimeout(200);
  await home(p,3);await L.press(p,'Enter');await p.waitForTimeout(200);
  s=await st(p);ok(s.rows.length===4&&s.rows[0]==='com.rays.nxe.dashboard'&&s.rows[1]==='netflix'&&!s.rows.includes('youtube.leanback'),`${tag}: four rows at most, oldest dropped (${s.rows})`);
  // A failed launch is not recorded.
  if(glass){await p.evaluate(()=>{window.__apps=window.__apps.filter(a=>a.id!=='paramount.us');forgetCatalogue()});
   await home(p,2);await L.press(p,'Enter');await p.waitForTimeout(250);s=await st(p);
   ok(/Paramount\+ unavailable/.test(s.msg)&&s.rows[0]==='com.rays.nxe.dashboard',`${tag}: a failed launch is not put on camera`);}
  // Yellow and pointer.
  await home(p,1);await key(p,405);await p.waitForTimeout(250);s=await st(p);ok(s.settings,`${tag}: Yellow opens Settings from Home`);await L.press(p,'Escape');await p.waitForTimeout(100);
  await home(p,1);await L.press(p,'ArrowUp');await key(p,405);await p.waitForTimeout(250);s=await st(p);ok(s.settings,`${tag}: Yellow opens Settings from the list`);await L.press(p,'Escape');await p.waitForTimeout(100);
  await home(p,1);await p.click('#settings');await p.waitForTimeout(250);s=await st(p);ok(s.settings,`${tag}: pointer click on the Settings sign`);await L.press(p,'Escape');await p.waitForTimeout(100);
  await home(p,1);await p.click('#cams');await p.waitForTimeout(100);s=await st(p);ok(s.inSeen,`${tag}: pointer click on ▲ CAMERAS focuses the list`);
  n=s.launches.length;await p.click('#seen button:nth-of-type(2)');await p.waitForTimeout(250);s=await st(p);ok(s.launches.length===n+1,`${tag}: pointer click on a row opens it`);
  // Clock off: the list moves up under Settings. 24 hour times follow the clock setting.
  await p.evaluate(()=>{savePreference('tv:clock','Off');office.sync();savePreference('tv:clock','24 hour');office.sync();renderSeen()});await p.waitForTimeout(100);s=await st(p);
  ok(/^\d\d:\d\d$/.test(s.times[0]),`${tag}: times follow the 24 hour clock setting (${s.times[0]})`);
  await p.evaluate(()=>{savePreference('tv:clock','Off');office.sync()});await p.waitForTimeout(100);s=await st(p);
  ok(!s.clockShown&&s.seenBox.top-s.settingsBox.bottom<20,`${tag}: with the clock off the list sits right under Settings`);
  // My Apps and HDMI hide the corner.
  await home(p,0);await L.press(p,'ArrowDown');await p.waitForTimeout(300);s=await st(p);ok(!s.seenShown,`${tag}: the HDMI screen hides the list`);
  // Confirm HDMI.
  await p.evaluate(g=>{savePreference('tv:confirm','On');savePreference('recent',JSON.stringify([{id:'netflix',title:'Netflix',at:Date.now()},{id:g?'hdmi2':'com.webos.app.hdmi2',kind:g?'input':undefined,title:'HDMI 2',at:Date.now()-1}]));},glass);
  await home(p,0);await p.evaluate(()=>renderSeen());await L.press(p,'ArrowUp');n=(await st(p)).launches.length;
  await L.press(p,'Enter');await p.waitForTimeout(200);s=await st(p);ok(s.launches.length===n+1,`${tag}: with Confirm HDMI on, an app row opens with one OK`);
  await home(p,0);await L.press(p,'ArrowUp');await L.press(p,'ArrowDown');n=(await st(p)).launches.length;
  await L.press(p,'Enter');await p.waitForTimeout(150);const once=(await st(p)).launches.length;await L.press(p,'Enter');await p.waitForTimeout(200);s=await st(p);
  ok(once===n&&s.launches.length===n+1,`${tag}: an input row asks for the second OK (${once-n} then ${s.launches.length-n})`);
  await p.evaluate(()=>savePreference('tv:confirm','Off'));
  // Persistence.
  await p.reload();await p.waitForTimeout(1200);s=await st(p);
  ok(s.rows.length===2&&/hdmi2$/.test(s.rows[0])&&s.rows[1]==='netflix',`${tag}: the list survives a reload (${s.rows})`);
  ok(!errors.length,`${tag}: no page errors ${errors.join(' ')}`);await p.close();
 }
 // Both shifts.
 for(const room of ['classic','night']){
  const {p,errors}=await open(b,{room,store:{recent:JSON.stringify([{id:'netflix',title:'Netflix',at:Date.now()}])}});
  let s=await st(p);ok(s.heading===(room==='night'?'LAST SEEN ON CAMERA':'CAMERA REPLAY'),`${room}: list heading (${s.heading})`);
  await p.evaluate(r=>applyRoom(r),room==='night'?'classic':'night');s=await st(p);
  ok(s.heading===(room==='night'?'CAMERA REPLAY':'LAST SEEN ON CAMERA'),`${room}: a shift change updates the heading (${s.heading})`);
  ok(!errors.length,`${room}: no page errors ${errors.join(' ')}`);await p.close();
 }
 // Glasshouse storage: bad data ignored, good data loads late.
 {
  let r=await open(b,{stored:{recent:'{"oops":1}'}});let s=await st(r.p);ok(!s.rows.length&&!r.errors.length,`Glasshouse: malformed stored list is ignored`);await r.p.close();
  const good=JSON.stringify([{id:'plex',kind:'app',title:'Plex',at:Date.now()},{id:'x',title:'',at:1},{id:'y',title:'Y',at:'soon'}]);
  r=await open(b,{stored:{recent:good}});s=await st(r.p);ok(s.rows.join()==='plex'&&s.seenShown,`Glasshouse: a stored list loads late, invalid entries dropped (${s.rows})`);await r.p.close();
 }
 await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})();
