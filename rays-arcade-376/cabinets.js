// Individual housings and illuminated header ornaments, in cabinet theme order.
// Width weight, height %, top radius, enamel, original SVG outlines.
const housings=[
 [99,98,5,'#ff5846','<path fill="currentColor" d="M12 19h136v5H12zM25 13h12v6H25zm24 0h12v6H49zm48 0h12v6H97zm24 0h12v6h-12z"/><circle cx="80" cy="13" r="10"/><circle fill="currentColor" cx="80" cy="13" r="5"/>'],
 [110,93,15,'#ff6fcd','<path d="M56 24a24 23 0 0 1 48 0Z" fill="#ffad62"/><path d="M54 13h52M54 18h52M52 22h56" stroke="#9c225c" stroke-width="3"/><path d="M4 22h40l8-7M156 22h-40l-8-7"/>'],
 [91,95,0,'#8bdf58','<path d="M8 24V14h22V6h24v10h20v-5h30V3h23v11h25v10" fill="#3a703d"/><path stroke="#bef885" d="M10 16h18m4-8h20m54-3h19"/>'],
 [114,103,6,'#87c6ff','<path d="M5 23V9h38v14m74 0V9h38v14" fill="#102f65"/><path stroke="#fff" stroke-dasharray="3 3" stroke-width="4" d="M9 14h31M9 20h31m80-6h31m-31 6h31"/><path fill="#ffdc48" d="m80 0 4 10 22 3-22 3-4 11-4-11-22-3 22-3Z"/>'],
 [96,97,19,'#f6b756','<path d="M9 24v-5h22v-6h21v-6h19V1h18v6h19v6h21v6h22v5" fill="#65421c"/><path d="M80 24 61 10m19 14V3m0 21 19-14M44 22h72"/>'],
 [98,92,10,'#d8b06b','<path d="M7 22h146" stroke-width="5"/><circle cx="80" cy="17" r="15" stroke-width="5" stroke-dasharray="7 4"/><circle cx="80" cy="17" r="7" fill="#b07c36"/>'],
 [89,101,3,'#c0d2f2','<path d="M6 25 45 15 28 4l40 13L80 0l12 17 40-13-17 11 39 10Z" fill="#343846"/><path d="m80 5 6 12-6 9-6-9Z" fill="currentColor"/>'],
 [107,95,8,'#68c0ff','<path d="m12 24 31-17h26L48 24m100 0L117 7H91l21 17"/><circle cx="80" cy="15" r="10"/>'],
 [91,99,22,'#b3d5ff','<circle cx="80" cy="16" r="15"/><path d="M16 24Q80 4 144 24"/>'],
 [104,92,14,'#ff795e','<path d="m25 22 28-15 27 15 27-15 28 15M80 1v21"/>'],
 [105,98,8,'#ffb84a','<path d="m15 23 30-12 20 3L80 1l15 13 20-3 30 12"/><path d="M26 22h108" stroke-dasharray="3 6" stroke-width="4"/>'],
 [94,96,2,'#9aabff','<path d="m21 24 10-15 9 7 9-15 13 22 36-10 16-10 21 21Z"/>'],
 [93,100,4,'#f78631','<path stroke-width="6" d="m58 23 8-20m6 20 8-20m6 20 8-20m6 20 8-20"/>'],
 [110,91,12,'#68dbfb','<path stroke="#ff5050" d="M30 23V9h50v14" fill="#a82125"/><path d="M80 23V9h50v14" fill="#2c71bc"/>'],
 [103,96,7,'#ffe443','<path d="m5 24 13-15 14 15 19-9 10 9h38l10-9 19 9 14-15 13 15"/><path fill="currentColor" d="M80 1h19L84 12h9L65 26l10-12H65Z"/>']
];
function housing(button,index){
 const [w,h,r,c,shape]=housings[index];
 for(const [key,value] of Object.entries({weight:w,rise:h+'%',radius:r+'%',trim:c,wide:(w*.17)+'vw',tall:(h*.35)+'vw'}))button.style.setProperty('--'+key,value);
 let cap=button.querySelector('.crest');
 if(!cap){cap=document.createElement('i');cap.className='crest';cap.setAttribute('aria-hidden','true');button.append(cap)}
 // Parse each ornament once; every cabinet of that theme gets a copy of the same nodes.
 if(!crests[index]){const t=document.createElement('template');t.innerHTML='<svg viewBox="0 0 160 28" fill="#080911" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+shape+'</svg>';crests[index]=t.content}
 cap.replaceChildren(crests[index].cloneNode(true));
}
const crests=[];
dock.forEach((el,i)=>housing(el,[2,1,0,3,4,5,6,14][i]));
