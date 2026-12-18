// Static, local monitor artwork keeps the menu independent of cabinet playback.
(()=>{
 const $=s=>document.querySelector(s);
 const icons=[
 'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 'M20 15A9 9 0 1 1 9 3a9 9 0 0 0 11 12ZM17 3v6m-3-3h6',
 'M2 4h20v13H2ZM8 21h8m-4-4v4M6 9V8h4',
 'M2 6h8l2 3h10v11H2ZM2 10h20',
 'M2 5h20v14H2ZM6 19l2-4h8l2 4M9 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0h6a2 2 0 1 1 4 0 2 2 0 1 1-4 0',
 'M9 8v6M6 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M4 14h16l2 6H2ZM16 11h3',
 'M4 4h16v16H4ZM10 8l6 4-6 4Z',
 'M2 4h20v16H2ZM2 17l6-6 5 5 3-3 6 6M16 8h1v1h-1Z'
 ];
 const hints=[
 'Open the party room with warm lights, daytime cabinets and ten Day Shift tapes.',
 'Enter the arcade after closing. Includes horror imagery, blood and gore. Ages 18+.',
 'Choose a startup cabinet, fine-tune remote navigation and set the idle dimmer.',
 'Follow clues around the arcade to uncover eight stories across both shifts.',
 'Track down hidden recordings and play their mini-games with the arrow keys.',
 'Try the cabinet challenges and collect prizes for the current shift.',
 'Play a preview only on the highlighted cabinet, or turn previews off.',
 'Explore St. Petersburg landmarks. Inspect a painting for details hidden in each shift.'
 ];
 const routes=[...document.querySelectorAll('#routes button')];
 const scene=$('#scene .glass');
 function describe(i){
   const btn=routes[i],night=i===1||(i>1&&nightShift());
   const art=['party-room','party-room','party-room','evidence','front-@2','front-@3','front-@0','murals'][i];
   const image=art.includes('@')?art.replace('@',night?'n':'d')+'.png':art+'.webp';
   scene.style.backgroundImage='url('+image+')';
   scene.style.backgroundSize=art==='party-room'?'auto 200%':art==='murals'||art==='evidence'?'400% auto':'cover';
   scene.style.backgroundPosition=i===3||i===7?(night?'0% 83%':'0% 17%'):art==='party-room'?(night?'center bottom':'center top'):'center';
   $('#scene small').textContent=['SHIFT 01','SHIFT 02','SYSTEM','ARCHIVE','ARCHIVE','CHALLENGES','DISPLAY','ART COLLECTION'][i];
   $('#scene h3').textContent=btn.querySelector('strong').textContent;
   $('#scene p').textContent=hints[i];
 }
 routes.forEach((b,i)=>{
   b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>');
   b.addEventListener('focus',()=>describe(i));
 });
 $('#cancel').addEventListener('focus',()=>{scene.style.backgroundImage='url(party-room.webp)';scene.style.backgroundSize='auto 200%';scene.style.backgroundPosition=nightShift()?'center bottom':'center top';$('#scene small').textContent='HOME';$('#scene h3').textContent='Return to arcade';$('#scene p').textContent='Close settings and go back to the cabinets.'});
 const switches=$('#switches');
 function readout(){
   const row=document.activeElement;
   const i=[...switches.children].indexOf(row);
   if(i<0)return;
   const [,name,values]=tvChoices[i], value=row.lastChild.textContent;
   $('#dial').textContent='CH '+String(i+1).padStart(2,'0');
   $('#readout b').textContent=value;
   $('#readout h3').textContent=name;
   $('#segments').innerHTML=values.map(v=>v===value?'<i class="lit"></i>':'<i></i>').join('');
 }
 switches.addEventListener('focusin',readout);
 new MutationObserver(readout).observe(switches,{subtree:true,childList:true});
})();
