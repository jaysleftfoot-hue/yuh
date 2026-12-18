// The launcher stores independent settings and finds, so unlocking two files
// while the Glasshouse bridge connects cannot overwrite the rest of a save.
const tvChoices = [
  ['start','Startup cabinet',['YouTube','Last used',...dock.slice(1).map(el=>el.getAttribute('aria-label'))],'Choose which cabinet gets focus when the launcher starts. Nothing opens automatically.'],
  ['port','HDMI menu starts on',['First available','HDMI 1','HDMI 2','HDMI 3','HDMI 4'],'Select a preferred input when you press Down. The front HDMI cabinet still opens HDMI 2.'],
  ['sort','My Apps order',['Default','A–Z','Z–A'],'Sort the installed app cabinets by name or keep the original list.'],
  ['remember','Remember my app',['Off','On'],'Return to the last highlighted cabinet when you reopen My Apps.'],
  ['wrap','Wrap navigation',['Off','On'],'Move from the last cabinet or HDMI input to the first with one more arrow press.'],
  ['confirm','Confirm HDMI',['Off','On'],'Require a second OK within four seconds before switching inputs.'],
  ['focus','Focus outline',['Gold','Bright white','Cyan'],'Change the selection border on the home screen, app cabinets and HDMI inputs.'],
  ['large','Navigation text',['Standard','Large'],'Increase the size of home shortcuts, the current selection and HDMI device names.'],
  ['clock','Home clock',['Off','12 hour','24 hour'],'Show the TV’s local time above the party room.'],
  ['dim','Idle dimmer',['Off','1 min','3 min','5 min','10 min'],'Dim the launcher after inactivity. The first button wakes it without opening anything.']
];
function tvValue(key) {
  const choices = tvChoices.find(row=>row[0]===key)[2];
  const value = preference('tv:'+key);
  return choices.includes(value) ? value : choices[0];
}
const office = (() => {
  const $ = id=>document.getElementById(id);
  const tv=$('tv'), files=$('files'), paintings=[tour,$('east')];
  let clockTimer, dimTimer, clueTimer, confirmUntil=0, confirmItem, trail='', cursor=0;
  let startup=true, lastPointer=0;
  const entries=[
    ['Birthday table','Inspect the flamingo painting during Day Shift.','One more candle','The invitation says six guests. Seven place settings are waiting.'],
    ['Prize counter','In Day Shift Arcade Extras, stay on FNAF for five seconds.','Golden giveaway','The bear at the prize counter has your seat number on its ticket.'],
    ['Double play','Start on MLB during Day Shift. Go left, right, left, right.','The missing cap','The ball is signed by someone who never played here.'],
    ['Art class','Inspect the melting clock in the Day Shift gallery.','Before the show','A balloon floats over the Trop. A purple handprint covers the artist’s name.'],
    ['Visitor','In Day Shift, start on YouTube and move right, right, left, left. Or select the guard in the left doorway.','Purple Guy','The guard left his keys on the tiles. Who opened the service door after closing?'],
    ['Call waiting','At night, leave TV options open for five seconds.','The office phone','A voice on the line says the back room should have been sealed.'],
    ['Service entrance','At night, stay on the HDMI screen for four seconds or select the red door.','Door ajar','A metal hand grips the door. Strands of olive fabric cling to the handle.'],
    ['Last sighting','Find the daytime visitor and the nighttime service entrance. Then inspect Sunken Gardens at night.','Springtrap','The flamingos took flight at midnight. Look behind the ferns on the far bank.']
  ];
  // Keep the original file IDs so moving the visitor to Day Shift preserves every save.
  const pages=[[0,1,2,3,4],[5,6,7]];
  const tabs=[$('dayFiles'),$('nightFiles')];
  const pageOf=i=>Number(pages[1].includes(i));
  const firstFile=page=>pages[page].find(n=>!has(n)) ?? pages[page][0];
  const has = i=>preference('file:'+i)==='1';
  const count = ()=>entries.reduce((n,_,i)=>n+Number(has(i)),0);
  const rows = tvChoices.map(([key,title,values,help],i)=>{
    const b=document.createElement('button');
    b.innerHTML='<span></span><strong></strong>';
    b.firstChild.textContent=title;
    b.onfocus=()=>$('tvHelp').textContent=help;
    b.onpointermove=()=>b.focus();
    b.onclick=event=>{
      const value=b.lastChild.getBoundingClientRect();
      const previous=event.detail && event.clientX>=value.left && event.clientX<value.left+value.width/2;
      change(i,previous?-1:1);
    };
    $('switches').append(b);
    return b;
  });
  function valid(key,value) {
    if (/^(tape|remix|arc):([0-9]|1[0-9])$/.test(key)) return value==="found" || value==="clear";
    if (/^file:[0-7]$/.test(key)) return value==='1';
    if (key==='lastDock') return dock.some(b=>b.dataset.id===value);
    if (key==='lastApp') return typeof value==='string' && value.length<=256;
    return tvChoices.some(([name,,choices])=>key==='tv:'+name && choices.includes(value));
  }
  function change(i,dir) {
    const [key,,values]=tvChoices[i];
    const n=values.indexOf(tvValue(key));
    savePreference('tv:'+key,values[(n+dir+values.length)%values.length]);
    if (key==='sort') {library=null;scheduleWarm();}
    rows[i].lastChild.textContent=values[(n+dir+values.length)%values.length];
    if (key==='clock') tick();
    if (key==='dim') armDimmer();
    if (key==='focus') main.dataset.outline=tvValue(key);
    if (key==='large') main.classList.toggle('large',tvValue(key)==='Large');
  }
  function tick() {
    clearTimeout(clockTimer);
    const mode=tvValue('clock'), clock=$('clock');
    clock.hidden=mode==='Off';
    if (clock.hidden || covered || document.hidden || document.body.classList.contains("asleep")) return;
    const date=new Date(), h=date.getHours(), min=String(date.getMinutes()).padStart(2,'0');
    clock.textContent=mode==='12 hour' ? (h%12||12)+':'+min+(h<12?' AM':' PM') : String(h).padStart(2,'0')+':'+min;
    clockTimer=setTimeout(tick,60025-Date.now()%60000);
  }
  function updateWall() {
    const night=nightShift();
    // Change the pair on a new visit, keeping both prints accessible in the gallery.
    paintings.forEach((el,i)=>{
      const n=(wallPair+i*2)%4;
      el.dataset.print=n;
      el.style.backgroundPosition=n*100/3+'% '+(night?'100%':'0%');
      el.setAttribute('aria-label',landmarks[n][0]);
    });
    trail=String(dock.indexOf(selected));
    armClues();
  }
  let wallPair=0;
  try {
    wallPair=Number(localStorage.getItem('wallPair')==='1');
    localStorage.setItem('wallPair',String(1-wallPair));
  } catch {}
  function sync(boot) {
    window.tapeDeck?.refresh();
    rows.forEach((el,i)=>el.lastChild.textContent=tvValue(tvChoices[i][0]));
    main.dataset.outline=tvValue('focus');
    main.classList.toggle('large',tvValue('large')==='Large');
    tick();
    armDimmer();
    if (boot && startup && !main.classList.contains('library') && !document.querySelector('dialog[open]')) {
      const choice=tvValue('start');
      const first=dock.find(el=>choice==='Last used' ? el.dataset.id===preference('lastDock') : el.getAttribute('aria-label')===choice);
      (first||dock[0]).focus(still);
    }
    refreshCount();
    if (files.open) renderFile(cursor);
    if (gallery.open) displayPost(0);
  }
  function armDimmer() {
    clearTimeout(dimTimer);
    const minutes=parseInt(tvValue('dim'),10);
    if (!minutes || covered || document.hidden) return;
    dimTimer=setTimeout(()=>{
      if (document.hidden || covered) return;
      if (extras.open && ['swing','watch','repeat'].includes(progressPhase)) return armDimmer();
      document.body.classList.add('asleep');
      syncFrontRow();
      clearTimeout(clockTimer);
      if (extras.open) setPreview(null);
      stopAttract();
      clearTimeout(clueTimer);
    },minutes*60000);
  }
  function wake() {
    if (!document.body.classList.contains('asleep')) return false;
    document.body.classList.remove('asleep');
    tick();
    if (extras.open) setPreview(loopPath(progressPhase==='secret'?'-secret':gameIndex));
    syncFrontRow();
    scheduleAttract();
    armClues();
    return true;
  }
  let blockClick=false;
  function interact(e) {
    if (e.type==='click' && blockClick) {
      blockClick=false;
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    if (e.type==='pointermove' && Date.now()-lastPointer<800) return;
    if (e.type==='pointermove') lastPointer=Date.now();
    startup=false;
    armDimmer();
    if (wake() && e.type!=='pointermove') {
      e.preventDefault();e.stopImmediatePropagation();
      if (e.type==='pointerdown') blockClick=true;
    } else if (e.type==='pointerdown') blockClick=false;
  }
  for (const name of ['keydown','pointerdown','pointermove','click']) document.addEventListener(name,interact,true);
  document.addEventListener('visibilitychange',visibility);
  function confirm(button) {
    if (!dock.includes(button) && !button.dataset.kind && !main.classList.contains('inputs')) return true;
    if (tvValue('confirm')!=='On' || !(button===dock[1] || main.classList.contains('inputs'))) return true;
    if (confirmItem===button && Date.now()<confirmUntil) {
      confirmItem=null;message.hidden=true;return true;
    }
    confirmItem=button;confirmUntil=Date.now()+4000;
    notice('Press OK again to switch to '+button.getAttribute('aria-label'));
    clearTimeout(timeout);
    timeout=setTimeout(()=>message.hidden=true,4000);
    return false;
  }
  function focused(item) {
    confirmItem=null;
    if (!dock.includes(item)) {trail='';return;}
    if (!startup && tvValue('start')==='Last used') savePreference('lastDock',item.dataset.id);
    trail=(trail+dock.indexOf(item)).slice(-5);
    if (trail==='32323' && !nightShift()) unlock(2);
    if (trail==='01210' && !nightShift()) unlock(4);
  }
  function armClues() {
    clearTimeout(clueTimer);
    if (document.hidden || covered || document.body.classList.contains('asleep')) return;
    let id=-1;
    if (!nightShift() && extras.open && document.activeElement===gameGrid.children[0] && progressPhase==='browse') id=1;
    if (nightShift() && tv.open) id=5;
    if (nightShift() && main.classList.contains('inputs')) id=6;
    if (id!==-1 && !has(id)) clueTimer=setTimeout(()=>{
      if (!document.hidden && !covered && (id!==1 || progressPhase==='browse')) unlock(id);
    },id===6 ? 4000 : 5000);
  }
  const observer=new MutationObserver(armClues);
  for (const el of [tv,extras,main]) observer.observe(el,{attributes:true,attributeFilter:['open','class']});
  extras.addEventListener('focusin',armClues);
  const stamps=entries.map(([name],i)=>{
    const b=document.createElement('button');
    b.innerHTML='<i></i><span></span>';
    b.lastChild.textContent=name;
    b.firstChild.style.backgroundPosition=position(i);
    b.onfocus=()=>renderFile(i);
    b.onclick=()=>{ b.focus(); zoom(); };
    $('drawers').append(b);
    return b;
  });
  function position(i){return (i%4)*100/3+'% '+(i<4?0:100)+'%';}
  function refreshCount() {
    $('fileCount').textContent=count()+' / 8';
    $('viewLog').querySelector('span').textContent=count()+' / 8 found';
    stamps.forEach((b,i)=>{
      b.classList.toggle('found',has(i));
      b.setAttribute('aria-label',entries[i][0]+(has(i)?', unlocked':', locked'));
    });
  }
  function renderFile(i) {
    cursor=i;
    const [title,hint,reward,story]=entries[i], found=has(i);
    const page=pageOf(i);
    tabs.forEach((tab,n)=>{
      tab.textContent=(n?'NIGHT':'DAY')+' '+pages[n].filter(has).length+'/'+pages[n].length;
      tab.setAttribute('aria-pressed',String(n===page));
    });
    stamps.forEach((stamp,n)=>stamp.hidden=pageOf(n)!==page);
    files.classList.toggle('dark',Boolean(page));
    $('fileState').textContent=(page?'NIGHT':'DAY')+' SHIFT  /  0'+(i+1)+'  /  '+(found?'FOUND':'LOCKED');
    $('fileTitle').textContent=found?reward:title;
    $('fileText').textContent=found?story:hint;
    $('photo').classList.toggle('found',found);
    $('photo').style.backgroundPosition=position(i);
    files.classList.remove('zoom');
  }
  function selectFile(i) {
    const stamp=stamps[i];
    if (document.activeElement===stamp) return renderFile(i);
    stamp.hidden=false;
    files.classList.remove('zoom');
    stamp.focus({preventScroll:true});
  }
  tabs.forEach((tab,n)=>tab.onclick=()=>selectFile(firstFile(n)));
  function zoom(){
    if (!has(cursor)) return;
    if (!files.classList.toggle('zoom')) stamps[cursor].focus({preventScroll:true});
  }
  $('photo').onclick=zoom;
  function back(panel) {
    if (panel===files && files.classList.contains('zoom')) return zoom();
    panel.close();
    selected.focus(still);
    if (panel.dataset.from==='settings') {
      settings.click();
      $(panel===tv?'tvMenu':'viewLog').focus();
    }
  }
  for (const panel of [tv,files]) {
    panel.querySelector('.exit').onclick=()=>back(panel);
    panel.oncancel=e=>{e.preventDefault();back(panel);};
  }
  function openTV() {
    tv.dataset.from='settings';
    tv.showModal();rows[0].focus();
  }
  function openFiles(i=firstFile(Number(nightShift())),from='settings') {
    files.dataset.from=from;
    refreshCount();
    files.showModal();
    selectFile(i);
  }
  function unlock(i,show=false) {
    if (!has(i)) {
      savePreference('file:'+i,'1');
      refreshCount();
      if (!show) {
        const toast=document.createElement('div');
        toast.className='foundToast';toast.setAttribute('role','status');
        toast.textContent='★  FILE 0'+(i+1)+' FOUND   •   '+entries[i][2];
        (document.querySelector('dialog[open]')||main).append(toast);
        setTimeout(()=>toast.remove(),3100);
      }
    }
    if (show) openFiles(i,'home');
  }
  $('visitor').onclick=()=>{if (!nightShift()) unlock(4,true);};
  $('door').onclick=()=>{if (nightShift()) unlock(6,true);};
  function inspect(n) {
    const caption=gallery.querySelector('p');
    const found=nightShift() ? (n===3 && has(4) && has(6) ? 7 : -1) : [ -1,3,-1,0 ][n];
    if (found>=0) {leaveTour();unlock(found,true);return;}
    if (nightShift() && n===3) caption.textContent=!has(4)
      ? 'Go back to Day Shift and look for the guard in the left doorway.'
      : 'Check the red service door in Night Shift, then come back.';
    else caption.textContent=(nightShift()?[
      'The guard works days. In Day Shift, move two steps right from YouTube, then two steps back.',
      'The shadow points to a phone. Stay in TV options until the line connects.',
      'The figure points at a red door. Try watching the HDMI feeds.'
    ]:[
      'The ticket says to wait at the FNAF cabinet in Arcade Extras.',
      '',
      'Two practice swings. Start at MLB and go left, right, left, right.'
    ])[n];
  }
  function key(e) {
    const c=e.keyCode;
    if (!tv.open && !files.open) {
      if (c===403 && !document.querySelector('dialog[open]') && !main.classList.contains('library')) {
        e.preventDefault();
        if (!e.repeat) openFiles(undefined,'home');
        return true;
      }
      return false;
    }
    const panel=tv.open?tv:files;
    if (![27,461,13,37,38,39,40].includes(c)) return true;
    e.preventDefault();
    if (e.repeat && [27,461,13].includes(c)) return true;
    if ([27,461].includes(c)) {back(panel);return true;}
    if (tv.open) {
      const i=rows.indexOf(document.activeElement);
      if (c===13 && i<0) back(tv);
      else if (i<0) rows[0].focus();
      else if (c===38 || c===40) rows[(i+(c===38?9:1))%10].focus();
      else change(i,c===37?-1:1);
    } else if (c===13) {
      if (document.activeElement===files.querySelector('.exit')) back(files);
      else zoom();
    } else if (!files.classList.contains('zoom')) {
      const page=pageOf(cursor), list=pages[page];
      if (c===38 || c===40) selectFile(firstFile(1-page));
      else selectFile(list[(list.indexOf(cursor)+(c===37?-1:1)+list.length)%list.length]);
    }
    return true;
  }
  function reset() {
    tv.close();files.close();trail='';confirmItem=null;
    wake();armDimmer();
  }
  function visibility() {if (!wake()) tick();armDimmer();armClues();}
  return {valid,sync,updateWall,inspect,openTV,openFiles,confirm,focused,key,reset,visibility};
})();
window.office=office;
office.updateWall();
office.sync(true);
try { storage?.all?.(loadPreferences); } catch {}
