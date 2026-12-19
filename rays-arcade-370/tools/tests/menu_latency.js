// node tools/tests/menu_latency.js <build dir> [runs] : key-to-frame time of individual menu actions.
// Each time runs from the key event to the end of the first frame drawn once the action's result is on screen.
// env RATE (CPU slowdown, default 4), APPS (default 20,50), ROOMS (classic,night), OUT (json path)
const L=require('./menu_lib');const fs=require('fs');
const dir=process.argv[2],runs=+process.argv[3]||3,rate=+(process.env.RATE||4);
const appsList=(process.env.APPS||'20,50').split(',').map(Number),rooms=(process.env.ROOMS||'classic,night').split(',');
const inLib="document.querySelector('main').classList.contains('library')&&!document.querySelector('main').classList.contains('inputs')&&document.querySelector('nav').contains(document.activeElement)&&document.activeElement.dataset.theme!=null";
const atHome="!document.querySelector('main').classList.contains('library')&&document.activeElement&&document.activeElement.parentElement===document.querySelector('nav')";
const inInputs="document.querySelector('main').classList.contains('inputs')&&document.activeElement&&document.activeElement.dataset.kind==='input'";
const inSettings="document.querySelector('#options').open&&document.querySelector('#options').contains(document.activeElement)";
async function act(page,key,cond){const done=await L.armWatch(page,cond);await L.press(page,key);return done();}
const moved="document.activeElement!==window.__prev";
async function step(page,key){await page.evaluate(()=>{window.__prev=document.activeElement});return act(page,key,moved);}
(async()=>{
 const out=[];
 for(const apps of appsList)for(const room of rooms)for(let r=0;r<runs;r++){
  const {browser,page,errors}=await L.open(dir,{apps,room,rate});
  const t={};const add=(k,v)=>(t[k]=t[k]||[]).push(v);
  await page.waitForTimeout(400);
  for(let i=0;i<5;i++){await L.press(page,'ArrowRight');await page.waitForTimeout(150)}
  add('myAppsCold',await act(page,'Enter',inLib));await page.waitForTimeout(600);
  add('backHome',await act(page,'Escape',atHome));await page.waitForTimeout(4500);
  for(let k=0;k<4;k++){
    add('myAppsWarm',await act(page,'Enter',inLib));await page.waitForTimeout(500);
    for(let i=0;i<3;i++){add('appsStep',await step(page,'ArrowRight'));await page.waitForTimeout(250)}
    const theme=await page.evaluate(()=>document.activeElement.dataset.theme);
    add('themeCycle',await act(page,'ArrowUp',`document.activeElement.dataset.theme!==${JSON.stringify(theme)}`));await page.waitForTimeout(400);
    add('backHome',await act(page,'Escape',atHome));await page.waitForTimeout(500);
    for(let i=0;i<2;i++){add('homeStep',await step(page,i?'ArrowLeft':'ArrowRight'));await page.waitForTimeout(250)}
    add('hdmiOpen',await act(page,'ArrowDown',inInputs));await page.waitForTimeout(400);
    add('hdmiBack',await act(page,'ArrowUp',atHome));await page.waitForTimeout(400);
    add('settingsOpen',await act(page,'ArrowUp',inSettings));await page.waitForTimeout(300);
    add('settingsStep',await step(page,'ArrowDown'));await page.waitForTimeout(250);
    add('settingsClose',await act(page,'Escape',atHome));await page.waitForTimeout(400);
  }
  const res={apps,room,run:r,errors,times:t};out.push(res);
  console.log(`[${apps} apps ${room} #${r}] errors ${errors.length} `+Object.entries(t).map(([k,v])=>`${k} ${v.map(x=>x==null?'TIMEOUT':x.toFixed(0)).join('/')}`).join(' | '));
  await browser.close();
 }
 const sum={};for(const res of out)for(const [k,v] of Object.entries(res.times))(sum[k]=sum[k]||[]).push(...v);
 console.log('ALL',JSON.stringify(Object.fromEntries(Object.entries(sum).map(([k,v])=>[k,{...L.stats(v),timeouts:v.filter(x=>x==null).length}]))));
 if(process.env.OUT) fs.writeFileSync(process.env.OUT,JSON.stringify(out));
})();
