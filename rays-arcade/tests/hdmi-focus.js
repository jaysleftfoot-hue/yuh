const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for (const fail of [true,false]){const p=await b.newPage();
await p.addInitScript(fail=>{window.Glasshouse={catalogue:f=>setTimeout(()=>fail?f(new Error('x')):f(null,{apps:[],inputs:[1,2].map(n=>({id:'in'+n,title:'HDMI '+n,port:'HDMI'+n}))}),300),open:(k,i,f)=>f(null),lgHome:f=>f(null),onHome(){},onChanged(){},storage:{set:(k,v,f)=>f(),all:f=>f(null,{})}}},fail);
await p.goto('file://'+process.argv[2]+'/index.html');await p.waitForTimeout(300);
await p.keyboard.press('ArrowDown');
const during=await p.evaluate(()=>document.activeElement.id||document.activeElement.tagName);
await p.waitForTimeout(500);
const after=await p.evaluate(()=>[document.activeElement.id||document.activeElement.dataset.id||document.activeElement.tagName,label.textContent]);
await p.keyboard.press('Enter');await p.waitForTimeout(100);
console.log(fail?'FAIL':'OK  ','focus while loading:',during,'| after load:',JSON.stringify(after),'| after OK inputs screen?',await p.evaluate(()=>main.classList.contains('inputs')));
await p.close()}
await b.close()})();
