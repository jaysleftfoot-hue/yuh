let covered = Boolean(glass?.isCovered?.());
let reelTimer;
let playing;
const nightShift = () => main.classList.contains('night');
const shiftId = () => nightShift() ? 'n' : 'd';
const loopPath = index => shiftId() + index + '.gif';
// Horizontal bounds of the painted front-row machines in the 1672px room.
const cabinetEdges = [0,249,486,715,953,1188,1424,1672];
dock.forEach((item, index) => {
  const slot = [2,1,0,3,4,5,6,7][index];
  if (slot < cabinetEdges.length - 1) {
    const width = cabinetEdges[slot+1] - cabinetEdges[slot];
    item.style.setProperty('--slice', 167200 / width + '%');
    item.style.setProperty('--origin', cabinetEdges[slot] * 100 / (1672-width) + '%');
  }
  const screen = document.createElement('i');
  screen.className = 'frontScreen';
  screen.setAttribute('aria-hidden','true');
  item.append(screen);
});
const screens=dock.map(item=>item.querySelector('.frontScreen'));
let screenShift='', frontIndex=-1, frontTimer, lastFrontMove=-1e9;
// One decode request per screen. A newer request for the same slot (a shift flip, the still,
// or a return to the same cabinet) supersedes the old one, which is released and never applied.
const loads=[], decodedLoops=new Map();
function setScreen(index,animated) {
  const screen=screens[index];
  const path='front-'+screenShift+index+(animated?'.gif':'.png');
  if (screen.dataset.file===path) return;
  screen.dataset.file=path;
  const old=loads[index];
  if (old) { loads[index]=null; old.src=''; }
  if (!animated) {
    screen.style.backgroundImage='url('+path+')';
    return;
  }
  // A loop decoded once is reused: focusing the same cabinet again is a style write, not a new decode.
  if (decodedLoops.has(path)) {
    if (focusedFront()===index) screen.style.backgroundImage='url('+path+')';
    return;
  }
  // Decode only the selected cabinet. Keep its still until decoding succeeds.
  const loop=new Image();
  loads[index]=loop;
  loop.src=path;
  loop.decode().then(()=>{
    if (loads[index]!==loop) return;
    loads[index]=null;
    decodedLoops.set(path,loop);
    if (screen.dataset.file===path && focusedFront()===index) screen.style.backgroundImage='url('+path+')';
  },()=>{
    if (loads[index]!==loop) return;
    loads[index]=null;
    if (screen.dataset.file===path) setScreen(index,false);
  });
}
function focusedFront() {
  if (covered || document.hidden || document.body.classList.contains('asleep') ||
      main.matches('.library,.inputs') || panels.some(panel=>panel.open) ||
      preference('attract')==='off') return -1;
  return dock.indexOf(document.activeElement);
}
function syncFrontRow() {
  const next=focusedFront();
  const shift=shiftId();
  if (screenShift===shift && next===frontIndex) return;
  clearTimeout(frontTimer);
  if (screenShift!==shift) {
    screenShift=shift;
    screens.forEach((_,i)=>setScreen(i,false));
  } else if (frontIndex>=0) setScreen(frontIndex,false);
  frontIndex=next;
  if (next<0) return;
  // A single press starts the screen at once. While a held button sweeps the row,
  // wait until it rests so passing cabinets cost nothing.
  const now=performance.now();
  const sweeping=now-lastFrontMove<150;
  lastFrontMove=now;
  if (!sweeping) return setScreen(next,true);
  frontTimer=setTimeout(()=>{
    if (next===focusedFront() && shift===shiftId()) setScreen(next,true);
  },150);
}
// Run after focus() returns, so the screen swap joins the frame's one style pass
// instead of dirtying the page between focus()'s own style and layout passes.
let frontQueued=false;
function queueFrontRow() {
  if (frontQueued) return;
  frontQueued=true;
  queueMicrotask(()=>{ frontQueued=false; syncFrontRow(); });
}
dockRow.addEventListener('focusin',queueFrontRow);
dockRow.addEventListener('focusout',queueFrontRow);
const roomObserver = new MutationObserver(syncFrontRow);
roomObserver.observe(main, {attributes:true, attributeFilter:['class']});
const panels=[...document.querySelectorAll('dialog')];
for (const panel of panels) {
  roomObserver.observe(panel, {attributes:true, attributeFilter:['open']});
}

function stopAttract() {
  clearTimeout(reelTimer);
  // A reel still loading is cancelled, so a passed-over cabinet costs no decode.
  if (playing?.isConnected) playing.remove();
  else playing?.removeAttribute('src');
  playing = null;
}
function scheduleAttract() {
  stopAttract();
  const item = document.activeElement;
  const index = Number(item?.dataset.theme);
  if (dock.includes(item) || !Number.isInteger(index) || !nav.contains(item) || covered || document.hidden ||
      main.classList.contains('inputs') || preference('attract') === 'off') return;
  reelTimer = setTimeout(() => {
    if (document.activeElement !== item || !nav.contains(item)) return;
    const reel = document.createElement('img');
    reel.alt = '';
    reel.className = 'attract';
    reel.src = loopPath(index);
    playing = reel;
    // Show the reel once it can paint, from its first frame, so it never pops in as an empty frame.
    reel.decode().then(() => {
      if (playing !== reel) return;
      (item.querySelector('.cab-name') || item).append(reel);
      // Let the Minecraft roster finish its eight 2.4-second turns.
      reelTimer = setTimeout(stopAttract, index === 2 ? 19200 : 6400);
    }, () => { if (playing === reel) playing = null; });
  }, 850);
}
const motion = document.querySelector('#motion');
function syncMotion() {
  syncFrontRow();
  motion.querySelector('span').textContent = preference('attract') === 'off' ? 'Off' : 'Focused only';
  scheduleAttract();
}
function toggleAttract() {
  savePreference('attract', preference('attract') === 'off' ? 'on' : 'off');
  syncMotion();
  // Turning previews back on queues the screen loops the idle warm-up skipped while they were off.
  scheduleWarm();
}
for (const row of navRows) {
  row.addEventListener('focusin', scheduleAttract);
  row.addEventListener('focusout', stopAttract);
}
let wasInactive=covered||document.hidden;
function checkVisibility() {
  const inactive=covered||document.hidden;
  if (inactive===wasInactive) return;
  wasInactive=inactive;
  syncFrontRow();
  if (inactive) stopAttract();
  else scheduleAttract();
}
document.addEventListener('visibilitychange', checkVisibility);
glass?.onCovered?.(value => {
  if (covered===value) return;
  covered = value;
  if (covered) flushPreferences();
  else {
    forgetCatalogue();
    if (!main.classList.contains('library')) library = null;
    scheduleWarm();
  }
  window.office?.visibility();
  checkVisibility();
});

syncMotion();
