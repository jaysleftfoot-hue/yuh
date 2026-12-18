const {chromium}=require('playwright');
const dir=process.argv[2], N=+process.argv[3]||3000;
(async()=>{const b=await chromium.launch();const all={};
for (const glass of [false,true]) for (const room of ['classic','night']) for (const seed of [1,2]) {
 const p=await b.newPage({viewport:{width:1920,height:1080}});
 const errs=new Set();p.on('pageerror',e=>errs.add(e.message.split('\n')[0]));p.on('console',m=>{if(m.type()==='error')errs.add('console: '+m.text())});
 await p.addInitScript(([room,glass])=>{
  localStorage.setItem('arcadeRoom',room);
  const apps=Array.from({length:25},(_,i)=>({id:'app'+i,title:['YouTube','Netflix','Prime Video','MLB','Hulu','Spotify','Glasshouse IPTV','Minecraft Kids','Fortnite Battle Royale Edition'][i%9]+(i>8?' '+i:'')}));
  if(glass){
   const cb=(f,...r)=>setTimeout(()=>f(null,...r),15);
   const store={};
   window.Glasshouse={catalogue:f=>cb(f,{apps,inputs:[1,2,3,4].map(n=>({id:'in'+n,title:'HDMI '+n+' - Box',port:'HDMI'+n}))}),open:(k,id,f)=>cb(f,{}),lgHome:f=>cb(f,{}),
    onHome(){},onChanged(){},onCovered(){},isCovered:()=>false,storage:{set:(k,v,f)=>{store[k]=v;cb(f)},all:f=>cb(f,{...store})}};
  } else window.PalmServiceBridge=class{call(u){setTimeout(()=>this.onservicecallback(JSON.stringify(u.endsWith('listApps')?{returnValue:true,apps}:{returnValue:true})),15)}};
 },[room,glass]);
 await p.goto('file://'+dir+'/index.html');await p.waitForTimeout(400);
 await p.evaluate(async([N,seed])=>{
  let s=seed*9301;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  const codes=[13,13,13,27,461,37,38,39,40,37,39,38,40,403,404,405,406];
  for(let i=0;i<N;i++){
   const keyCode=codes[Math.floor(rnd()*codes.length)],repeat=rnd()<.1;
   const ev=new KeyboardEvent('keydown',{bubbles:true,cancelable:true,repeat});Object.defineProperty(ev,'keyCode',{get:()=>keyCode});
   (document.activeElement||document.body).dispatchEvent(ev);
   window.__hist=(window.__hist||[]).concat(keyCode).slice(-12);
   await new Promise(r=>setTimeout(r,0));
   const a=document.activeElement,dlg=document.querySelector('dialog[open]');
   const hunting=main.classList.contains('hunting'), asleep=document.body.classList.contains('asleep');
   let bad='';
   if(!asleep && !busy){
    if(dlg && dlg.id!=='tapes' && !dlg.contains(a)) bad='focus outside open '+dlg.id;
    else if(!dlg && !hunting && (a===document.body||!a)) bad='focus lost (no dialog)';
    else if(a && a!==document.body && (a.offsetParent===null && getComputedStyle(a).position!=='fixed')) bad='focus on hidden element '+(a.id||a.tagName+'.'+a.className);
   }
   if(bad){await new Promise(r=>setTimeout(r,250));const a2=document.activeElement;if(document.querySelector('dialog[open]')||main.classList.contains('hunting')||(a2&&a2!==document.body))bad='';}
   if(bad){window.__bad=window.__bad||{};if(!window.__bad[bad])window.__bad[bad]=window.__hist.join(',')+' main='+main.className+' dlg='+(dlg&&dlg.id)}
   if(rnd()<.03){const t=document.elementFromPoint(rnd()*1920,rnd()*1080);t&&t.click()}
   if(i%25===0)await new Promise(r=>setTimeout(r,20));
  }
 },[N,seed]);
 await p.waitForTimeout(300);
 const k=`glass=${glass} ${room} seed${seed}`;all[k]=[...errs,JSON.stringify(await p.evaluate(()=>window.__bad||{}))];await p.close();
}
console.log(JSON.stringify(all,null,1));await b.close()})();
