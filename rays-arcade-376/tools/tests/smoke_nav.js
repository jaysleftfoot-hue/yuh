// node tools/tests/smoke_nav.js <unpacked package dir> : launch and navigation smoke test with real key input,
// standalone (webOS service bridge) and under Glasshouse, in both shifts.
const {chromium}=require('playwright');const path=require('path');const L=require('./menu_lib');
const dir=path.resolve(process.argv[2]);let fails=0;
const ok=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)fails++};
async function open(b,{room='classic',glass=false,extra={}}={}){
  const p=await b.newPage({viewport:{width:1920,height:1080}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(([room,glass,extra])=>{
    if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('arcadeRoom',room);localStorage.setItem('tv:remember','On');for(const[k,v]of Object.entries(extra))localStorage.setItem(k,v)}
    window.__launches=[];
    const apps=[{id:'youtube.leanback',title:'YouTube'},{id:'netflix',title:'Netflix'},{id:'amazon',title:'Prime Video'},{id:'com.tvweb.iptv',title:'Glasshouse IPTV'},
      {id:'com.rays.nxe.dashboard',title:'Rays NXE'},{id:'spotify',title:'Spotify'},{id:'plex',title:'Plex'},{id:'hulu',title:'Hulu'}];
    const inputs=[1,2,3,4].map(n=>({id:'hdmi'+n,title:'HDMI '+n+' - Console '+n,port:'HDMI'+n})).concat([{id:'tuner',title:'Live TV',tuner:true}]);
    if(glass){window.Glasshouse={catalogue:cb=>setTimeout(()=>cb(null,{apps,inputs}),20),open:(k,id,cb)=>{__launches.push(k+':'+id);cb(null,{})},lgHome:cb=>{__launches.push('lgHome');cb(null,{})},
      onHome:()=>{},onChanged:()=>{},onCovered:()=>{},isCovered:()=>false,storage:{set:(k,v,cb)=>cb&&cb(null),all:cb=>cb(null,{})}};}
    else window.PalmServiceBridge=class{call(u,payload){if(u.endsWith('/launch'))__launches.push(JSON.parse(payload).id);
      setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps})),20)}cancel(){}};
  },[room,glass,extra]);
  await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(1500);return {p,errors};
}
const st=p=>p.evaluate(()=>({id:document.activeElement?.dataset?.id,night:document.querySelector('main').classList.contains('night'),
  library:document.querySelector('main').classList.contains('library'),inputs:document.querySelector('main').classList.contains('inputs'),
  label:document.querySelector('#label').textContent,launches:[...__launches],tiles:[...document.querySelectorAll('nav:not(.away) button')].map(b=>b.dataset.id),
  settings:document.querySelector('#options').open,gallery:document.querySelector('#gallery').open,title:document.querySelector('#printTitle').textContent}));
const goDock=async(p,i)=>{await p.evaluate(i=>dock[i].focus(),i);await p.waitForTimeout(80)};
(async()=>{const b=await chromium.launch();
 for(const room of ['classic','night']){
  let {p,errors}=await open(b,{room});let s=await st(p);
  ok(!errors.length&&s.id&&s.night===(room==='night'),`${room}: launches with focus on ${s.id}, label "${s.label}"`);
  await goDock(p,1);await L.press(p,'ArrowRight');await p.waitForTimeout(450);
  const gif=await p.evaluate(()=>document.activeElement.querySelector('.frontScreen').style.backgroundImage);
  ok(/\.gif/.test(gif),`${room}: focused cabinet screen plays its loop (${gif})`);
  await L.press(p,'ArrowDown');await p.waitForTimeout(500);s=await st(p);
  ok(s.inputs&&s.tiles.join()==='com.webos.app.hdmi1,com.webos.app.hdmi2,com.webos.app.hdmi3,com.webos.app.hdmi4',`${room}: HDMI screen lists HDMI 1–4 (${s.tiles.join(' ')})`);
  await p.evaluate(()=>document.querySelector('[data-port="3"]').focus());await L.press(p,'Enter');await p.waitForTimeout(150);
  s=await st(p);if(!s.launches.length){await L.press(p,'Enter');await p.waitForTimeout(150);s=await st(p)}
  ok(s.launches.at(-1)==='com.webos.app.hdmi3',`${room}: OK on HDMI 3 switches to it (${s.launches.join(' ')})`);
  await L.press(p,'ArrowUp');await p.waitForTimeout(300);s=await st(p);ok(!s.inputs&&!s.library,`${room}: Up returns home`);
  // My Apps order and saved focus.
  await goDock(p,5);await L.press(p,'Enter');await p.waitForTimeout(500);s=await st(p);
  const sorted=[...s.tiles].sort((a,b)=>0);const titles=await p.evaluate(()=>[...document.querySelectorAll('nav:not(.away) button')].map(b=>b.getAttribute('aria-label')));
  ok(s.library&&JSON.stringify(titles)===JSON.stringify([...titles].sort((a,b)=>a.localeCompare(b))),`${room}: My Apps lists apps A–Z standalone (${titles.join(', ')})`);
  await L.press(p,'ArrowRight');await L.press(p,'ArrowRight');await p.waitForTimeout(400);const chosen=(await st(p)).id;
  await L.press(p,'Escape');await p.waitForTimeout(400);await goDock(p,5);await L.press(p,'Enter');await p.waitForTimeout(500);s=await st(p);
  ok(s.library&&s.id===chosen,`${room}: My Apps reopens on the saved app (${chosen} -> ${s.id})`);
  // Held OK does not launch twice; held Back does not leave twice.
  const n0=s.launches.length;await p.keyboard.down('Enter');for(let i=0;i<4;i++){await p.waitForTimeout(60);await p.keyboard.down('Enter')}await p.keyboard.up('Enter');await p.waitForTimeout(300);
  s=await st(p);ok(s.launches.length===n0+1,`${room}: held OK launches once (${s.launches.length-n0})`);
  await p.keyboard.down('Escape');for(let i=0;i<4;i++){await p.waitForTimeout(60);await p.keyboard.down('Escape')}await p.keyboard.up('Escape');await p.waitForTimeout(300);
  s=await st(p);ok(!s.library&&!s.launches.includes('com.webos.app.home'),`${room}: held Back leaves My Apps once and does not exit to LG Home`);
  // Gallery.
  // Apps were opened above, so Up first enters the Last Seen list under the clock; Up past its top opens Settings.
  await L.press(p,'ArrowUp');const inList=await p.evaluate(()=>document.querySelector('#seen').contains(document.activeElement));
  for(let i=0;i<4&&inList;i++)await L.press(p,'ArrowUp');await p.waitForTimeout(400);s=await st(p);ok(inList&&s.settings,`${room}: Up enters the camera list, then opens Settings`);
  await L.press(p,'Escape');await p.waitForTimeout(300);
  await p.evaluate(()=>showPost(0));await p.waitForTimeout(300);const t1=(await st(p)).title;await L.press(p,'ArrowRight');await p.waitForTimeout(150);const t2=(await st(p)).title;
  await L.press(p,'Escape');await p.waitForTimeout(300);s=await st(p);ok(t1&&t2&&t1!==t2&&!s.gallery,`${room}: St. Pete gallery opens, pages (${t1} -> ${t2}) and closes`);
  // Pointer.
  const box=await p.evaluate(()=>{const r=dock[6].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height*.7]});
  await p.mouse.move(box[0]-4,box[1]);await p.mouse.move(box[0],box[1]);await p.waitForTimeout(100);s=await st(p);ok(s.id==='netflix',`${room}: pointer hover focuses Netflix (${s.id})`);
  await p.mouse.click(box[0],box[1]);await p.waitForTimeout(200);s=await st(p);ok(s.launches.at(-1)==='netflix',`${room}: pointer click launches Netflix`);
  // Shift switch persists.
  await p.evaluate(()=>document.querySelector('#settings').click());await p.waitForTimeout(400);
  const target=room==='night'?'classic':'night';await p.evaluate(t=>document.querySelector(`[data-room="${t}"]`).focus(),target);await L.press(p,'Enter');await p.waitForTimeout(300);
  await p.reload();await p.waitForTimeout(1200);s=await st(p);ok(s.night===(target==='night'),`${room}: switching to ${target} persists across a reload`);
  ok(!errors.length,`${room}: no page errors ${errors.join(' ')}`);await p.close();
  // Glasshouse: Rays NXE, IPTV, HDMI inputs, catalogue order.
  ({p,errors}=await open(b,{room,glass:true}));
  await goDock(p,3);await L.press(p,'Enter');await p.waitForTimeout(300);s=await st(p);ok(s.launches.at(-1)==='app:com.rays.nxe.dashboard',`${room}: Glasshouse: Rays NXE hands off (${s.launches.at(-1)})`);
  await goDock(p,7);await L.press(p,'Enter');await p.waitForTimeout(300);s=await st(p);ok(s.launches.at(-1)==='app:com.tvweb.iptv',`${room}: Glasshouse: IPTV opens (${s.launches.at(-1)})`);
  await goDock(p,0);await L.press(p,'ArrowDown');await p.waitForTimeout(500);s=await st(p);ok(s.tiles.join()==='hdmi1,hdmi2,hdmi3,hdmi4',`${room}: Glasshouse: HDMI 1–4 from live inputs (${s.tiles.join(' ')})`);
  await L.press(p,'ArrowUp');await p.waitForTimeout(300);await goDock(p,5);await L.press(p,'Enter');await p.waitForTimeout(500);
  const order=await p.evaluate(()=>[...document.querySelectorAll('nav:not(.away) button')].map(b=>b.dataset.id).join());
  ok(order==='youtube.leanback,netflix,amazon,com.tvweb.iptv,com.rays.nxe.dashboard,spotify,plex,hulu',`${room}: Glasshouse: My Apps keeps the catalogue order`);
  ok(!errors.length,`${room}: Glasshouse: no page errors ${errors.join(' ')}`);await p.close();
 }
 await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exitCode=fails?1:0})();
