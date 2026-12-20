// Each TV preference is saved independently.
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
// Several of these are read on every remote press: look the choices up by key instead of searching the table.
const tvChoiceMap = new Map(tvChoices.map(([key,,choices])=>[key,choices]));
function tvValue(key) {
  const choices = tvChoiceMap.get(key);
  const value = preference('tv:'+key);
  return choices.includes(value) ? value : choices[0];
}
const office = (() => {
  const $ = id=>document.getElementById(id);
  const tv=$('tv'), paintings=[tour,$('east')];
  let clockTimer, dimTimer, confirmUntil=0, confirmItem;
  let startup=true, lastPointer=0;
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
    if (key==='clock') {tick();renderSeen();}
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
    const twelve=mode==='12 hour';
    clock.dateTime=String(h).padStart(2,'0')+':'+min;
    clock.firstElementChild.textContent=twelve ? (h%12||12)+':'+min : clock.dateTime;
    clock.lastElementChild.textContent=twelve ? (h<12?' AM':' PM') : '';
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
  }
  let wallPair=0;
  try {
    wallPair=Number(localStorage.getItem('wallPair')==='1');
    localStorage.setItem('wallPair',String(1-wallPair));
  } catch {}
  function sync(boot) {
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
    if (gallery.open) displayPost(0);
  }
  // Every input re-arms the dimmer. It moves the due time only; the one pending timer checks it when it fires,
  // so a held arrow does not cancel and recreate a timer on each repeat.
  let dimAt=0, dimFire=0;
  function armDimmer() {
    const minutes = parseInt(tvValue('dim'), 10);
    if (!minutes || covered || document.hidden) {
      clearTimeout(dimTimer);
      dimTimer = 0;
      return;
    }
    dimAt = performance.now() + minutes * 60000;
    if (dimTimer && dimFire <= dimAt) return;
    clearTimeout(dimTimer);
    dimFire = dimAt;
    dimTimer = setTimeout(dimCheck, dimAt - performance.now());
  }
  function dimCheck() {
    dimTimer = 0;
    if (document.hidden || covered) return;
    const left = dimAt - performance.now();
    if (left > 20) {
      dimFire = dimAt;
      dimTimer = setTimeout(dimCheck, left);
      return;
    }
    document.body.classList.add('asleep');
    syncFrontRow();
    clearTimeout(clockTimer);
    stopAttract();
  }
  function wake() {
    if (!document.body.classList.contains('asleep')) return false;
    document.body.classList.remove('asleep');
    tick();
    syncFrontRow();
    scheduleAttract();
    return true;
  }
  let blockClick=false;
  function interact(e) {
    noteMenuInput();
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
    // Inputs only: the HDMI 2 cabinet, HDMI tiles and camera tiles that reopen an input.
    const input=button===dock[1] || button.dataset.kind==='input' || button.dataset.id==='com.webos.app.hdmi2';
    if (tvValue('confirm')!=='On' || !input) return true;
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
    if (dock.includes(item) && !startup && tvValue('start')==='Last used') {
      savePreference('lastDock',item.dataset.id);
    }
  }
  function back() {
    tv.close();
    openSettings($('tvMenu'));
  }
  tv.querySelector('.exit').onclick=back;
  tv.oncancel=e=>{e.preventDefault();back();};
  function openTV() {
    showDialog(tv, rows[0]);
  }
  function key(e) {
    if (!tv.open) return false;
    const c=e.keyCode;
    if (![27,461,13,37,38,39,40].includes(c)) return true;
    e.preventDefault();
    if (e.repeat && [27,461,13].includes(c)) return true;
    if ([27,461].includes(c)) {back();return true;}
    const i=rows.indexOf(document.activeElement);
    if (c===13 && i<0) back();
    else if (i<0) rows[0].focus();
    else if (c===38 || c===40) {
      const step=c===38?-1:1;
      rows[(i+step+rows.length)%rows.length].focus();
    } else change(i,c===37?-1:1);
    return true;
  }
  function reset() {
    tv.close();
    confirmItem=null;
    wake();
    armDimmer();
  }
  function visibility() {
    if (covered || document.hidden || !wake()) tick();
    armDimmer();
  }
  return {valid,sync,updateWall,openTV,confirm,focused,key,reset,visibility};
})();
window.office=office;
office.updateWall();
office.sync(true);
try { storage?.all?.(loadPreferences); } catch {}
