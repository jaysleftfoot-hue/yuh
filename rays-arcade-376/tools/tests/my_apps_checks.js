// node tools/tests/my_apps_checks.js <dir> : functional checks for My Apps with real key and pointer input.
// Remembered app at the far end, wrap both ways, edges without wrap, pointer hover and click, theme cycling,
// long names fitting their screens, and a catalogue change arriving mid-navigation (Glasshouse bridge).
const {chromium}=require('playwright');const path=require('path');const L=require('./menu_lib');
const dir=path.resolve(process.argv[2]);let fails=0;
const ok=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)fails++};
const state=p=>p.evaluate(()=>{const n=document.querySelector('nav:not(.away)'),a=document.activeElement,r=a.getBoundingClientRect(),v=n.getBoundingClientRect();
  return {id:a.dataset.id,theme:a.dataset.theme,idx:[...n.children].indexOf(a),count:n.children.length,library:document.querySelector('main').classList.contains('library'),
   visible:r.left>=v.left-1&&r.right<=v.right+1,launched:window.__launched||null}});
async function page(b,{apps=50,wrap='Off',room='classic',glass=false,last='app.49'}={}){
  const p=await b.newPage({viewport:{width:1920,height:1080}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const list=L.mockApps(apps);
  await p.addInitScript(([list,wrap,room,glass,last])=>{
    localStorage.setItem('tv:remember','On');localStorage.setItem('tv:wrap',wrap);localStorage.setItem('arcadeRoom',room);localStorage.setItem('lastApp',last);
    window.__apps=list;
    if(glass){const store={};let changed,home;
      window.Glasshouse={catalogue:cb=>setTimeout(()=>cb(null,{apps:window.__apps,inputs:[]}),30),open:(k,id,cb)=>{window.__launched=id;cb(null,{})},lgHome:cb=>cb(null,{}),
       onHome:f=>home=f,onChanged:f=>changed=f,onCovered:()=>{},isCovered:()=>false,
       storage:{set:(k,v,cb)=>{store[k]=v;cb&&cb(null)},all:cb=>cb(null,{...store})},__change:()=>changed&&changed()};}
    else window.PalmServiceBridge=class{call(u,payload){if(u.includes('launch'))window.__launched=JSON.parse(payload).id;
      setTimeout(()=>this.onservicecallback(JSON.stringify({returnValue:true,apps:window.__apps})),30)}cancel(){}};
  },[list,wrap,room,glass,last]);
  await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(3500);
  return {p,errors};
}
const sortedIds=n=>L.mockApps(n).sort((a,b)=>a.title.localeCompare(b.title)).map(a=>a.id);
const openApps=async p=>{for(let i=0;i<5;i++){await L.press(p,'ArrowRight');await p.waitForTimeout(80)}await L.press(p,'Enter');await p.waitForTimeout(700)};
(async()=>{const b=await chromium.launch();
 for(const room of ['classic','night']){
  const order=sortedIds(50);let {p,errors}=await page(b,{room,last:order[49]});
  await openApps(p);let s=await state(p);
  ok(s.library&&s.id===order[49]&&s.visible,`${room}: remembered app at the far end is focused and fully visible (${s.id}, visible ${s.visible})`);
  await L.press(p,'ArrowRight');await p.waitForTimeout(100);s=await state(p);ok(s.id===order[49],`${room}: no wrap: Right at the end stays (${s.id})`);
  let allVisible=true,steps=0;for(let i=0;i<49;i++){await L.press(p,'ArrowLeft');await p.waitForTimeout(25);const t=await state(p);steps+=t.idx===48-i;allVisible&&=t.visible}
  ok(steps===49&&allVisible,`${room}: 49 Left presses moved 49 steps, every focus fully visible (${steps}, ${allVisible})`);
  // Long names fit their screens.
  const overflow=await p.evaluate(()=>[...document.querySelectorAll('nav:not(.away) .wordmark')].filter(m=>{const r=m.getBoundingClientRect(),c=m.parentElement.getBoundingClientRect();return r.width>c.width+1||r.height>c.height+1}).length);
  ok(overflow===0,`${room}: every title fits its cabinet screen (${overflow} overflow)`);
  // Theme cycle.
  const before=(await state(p)).theme;await L.press(p,'ArrowUp');await p.waitForTimeout(150);s=await state(p);
  const saved=await p.evaluate(id=>localStorage.getItem('cabinet:'+id),s.id);
  ok(s.theme!==before&&saved===s.theme&&s.visible,`${room}: Up cycles the cabinet theme ${before}->${s.theme}, saved ${saved}, still visible`);
  // Pointer.
  const target=await p.evaluate(()=>{const n=document.querySelector('nav:not(.away)').children[3].getBoundingClientRect();return [n.left+n.width/2,n.top+n.height/2]});
  await p.mouse.move(target[0]-5,target[1]);await p.mouse.move(target[0],target[1]);await p.waitForTimeout(120);s=await state(p);
  ok(s.idx===3,`${room}: pointer hover focuses the cabinet under it (${s.idx})`);
  await p.mouse.click(target[0],target[1]);await p.waitForTimeout(200);s=await state(p);ok(s.launched===order[3],`${room}: pointer click launches it (${s.launched})`);
  ok(errors.length===0,`${room}: no page errors ${errors.join(' ')}`);await p.close();
  // Wrap both ways.
  ({p,errors}=await page(b,{room,wrap:'On',apps:20,last:sortedIds(20)[19]}));
  await openApps(p);await L.press(p,'ArrowRight');await p.waitForTimeout(150);s=await state(p);ok(s.idx===0&&s.visible,`${room}: wrap: Right at the end goes to the first, visible (${s.idx})`);
  await L.press(p,'ArrowLeft');await p.waitForTimeout(150);s=await state(p);ok(s.idx===19&&s.visible,`${room}: wrap: Left at the start goes to the last, visible (${s.idx})`);
  await p.close();
  // Catalogue change during navigation (Glasshouse).
  ({p,errors}=await page(b,{room,glass:true,apps:30,last:'app.10'}));
  await openApps(p);s=await state(p);ok(s.library&&s.id==='app.10',`${room}: Glasshouse My Apps opens on app.10 (${s.id})`);
  await p.keyboard.down('ArrowRight');for(let i=0;i<4;i++){await p.waitForTimeout(60);await p.keyboard.down('ArrowRight')}
  await p.evaluate(()=>{window.__apps=window.__apps.filter(a=>a.id!=='app.12').concat([{id:'app.new',title:'Brand New App'}]);Glasshouse.__change()});
  for(let i=0;i<4;i++){await p.waitForTimeout(60);await p.keyboard.down('ArrowRight')}await p.keyboard.up('ArrowRight');await p.waitForTimeout(600);
  s=await state(p);ok(!s.library,`${room}: a catalogue change mid-navigation returns home (${s.library})`);
  await p.waitForTimeout(2500);await p.evaluate(()=>dock[5].focus());await L.press(p,'Enter');await p.waitForTimeout(700);
  s=await state(p);const ids=await p.evaluate(()=>[...document.querySelector('nav:not(.away)').children].map(b=>b.dataset.id));
  ok(s.library&&ids.includes('app.new')&&!ids.includes('app.12')&&s.visible,`${room}: reopened My Apps has the new list (${ids.length} apps, focus ${s.id}, visible ${s.visible})`);
  ok(errors.length===0,`${room}: no page errors after catalogue change ${errors.join(' ')}`);await p.close();
 }
 await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exitCode=fails?1:0})();
