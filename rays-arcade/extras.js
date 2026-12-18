// Each entry follows the cabinet index in launcher.js.
const prizes = [
  ['FNAF', 'Smiley token', 'The last tooth', 'The claw came back full. Nobody was playing.'],
  ['GTA VI', 'Skyway sunset', 'Vanishing plates', 'The same car crossed the toll plaza twice. No driver on the return.'],
  ['Minecraft', 'Team Crafted badge', 'Buried skull', 'The basement plan shows four walls. Something is digging a fifth.'],
  ['MLB The Show', 'Game 162 ball', 'The red seam', 'The scoreboard reads thirteen innings. The field has been empty since midnight.'],
  ['BioShock', 'Gulf explorer', 'Below the pier', 'The dive bell came up sealed. There are bite marks on the inside.'],
  ['Fallout', 'Vault 101 pass', 'Sealed inside', 'The vault is sealed. Someone just knocked from the other side.'],
  ['Skyrim', 'Cloud glider', 'Blood moon', 'The wings circled the dome until the lights failed.'],
  ['Rocket League', 'Turbo striker', 'Bone trophy', 'Something inside the match ball is knocking to get out.'],
  ['Destiny', 'Lunar pilot', 'Dead orbit', 'An empty capsule keeps asking for permission to land.'],
  ['Destiny 2', 'Solar prism', 'Black sunrise', 'The sun went dark. Our shadows kept moving.'],
  ['New Vegas', 'Golden triple', 'House of bones', 'The machine paid out in teeth. The counter is still climbing.'],
  ['Fortnite', 'Sky parade', 'Ghost flight', 'The basket is dripping red. Nobody remembers launching it.'],
  ['Black Ops', 'Star tracker', 'Final contact', 'The last signal on the radar is coming from inside the cabinet.'],
  ['Hardline', 'Chase champion', 'Exit 275', 'The radio called in a crash at the bridge. The voice was mine.'],
  ['Hi-Fi Rush', 'Power chord', 'Dead air', 'The amps are unplugged. The encore starts anyway.']
];
const extras = document.querySelector('#extras');
const gameGrid = document.querySelector('#gameGrid');
const challenge = document.querySelector('#challenge');
const statusText = document.querySelector('#gameStatus');
const preview = document.createElement('img');
preview.id = 'preview';
preview.alt = '';
const bonusButton = document.querySelector('#bonus');
const greenKey = 404;
let covered = Boolean(glass?.isCovered?.());
let reelTimer;
let playing;
let gameIndex = 0;
let progressPhase = 'browse';
let returnButton;
const nightShift = () => main.classList.contains('night');
const shiftId = () => nightShift() ? 'n' : 'd';
const loopPath = index => shiftId() + index + '.gif';
const prizeKey = index => 'prize:' + shiftId() + index;
const won = index => preference(prizeKey(index)) === '1';
function themeFor(item) {
  if (item?.dataset.id === iptvId && dock.includes(item)) return signalTheme;
  return dock.includes(item) ? dock.indexOf(item) : Number(item?.dataset.theme);
}

// Horizontal bounds of the painted front-row machines in the 1672px room.
const cabinetEdges = [0,249,486,715,953,1188,1424,1672];
dock.forEach((item, index) => {
  if (index < cabinetEdges.length - 1) {
    const width = cabinetEdges[index+1] - cabinetEdges[index];
    item.style.setProperty('--slice', 167200 / width + '%');
    item.style.setProperty('--origin', cabinetEdges[index] * 100 / (1672-width) + '%');
  }
  const screen = document.createElement('i');
  screen.className = 'frontScreen';
  screen.setAttribute('aria-hidden','true');
  item.append(screen);
});
const screens=dock.map(item=>item.querySelector('.frontScreen'));
let screenShift='', frontIndex=-1, frontTimer, lastFrontMove=-1e9;
// A fresh copy of a loop starts on its first frame, which is the still; local files cost nothing to reopen.
const freshLoops=location.protocol==='file:';
let screenLoad=0;
// Each screen keeps one decoded, never-shown copy of its loop waiting, so landing on a
// cabinet starts its screen in the same frame instead of after a fetch and a decode.
const primed=[];
let primeTimer;
function prime(index) {
  const path='front-'+screenShift+index+'.gif';
  if (primed[index]?.path===path) return;
  const entry={path,url:freshLoops ? path+'?'+(++screenLoad) : path,ready:false};
  primed[index]=entry;
  const img=new Image();
  img.src=entry.url;
  entry.img=img;
  img.decode().then(()=>{ entry.ready=true; },()=>{ if (primed[index]===entry) primed[index]=null; });
}
function primeSoon() {
  clearTimeout(primeTimer);
  primeTimer=setTimeout(()=>{ if (screenShift) screens.forEach((_,i)=>prime(i)); },300);
}
function setScreen(index,animated) {
  const screen=screens[index];
  const path='front-'+screenShift+index+(animated?'.gif':'.png');
  if (screen.dataset.file===path) return;
  screen.dataset.file=path;
  if (!animated) {
    screen.style.backgroundImage='url('+path+')';
    return;
  }
  // A primed copy is decoded and has never been painted, so it starts on frame 0 at once.
  const ready=primed[index];
  if (ready?.path===path && ready.ready) {
    primed[index]=null;
    screen.dataset.loop=ready.url;
    screen.style.backgroundImage='url('+ready.url+')';
    primeSoon();
    return;
  }
  // Keep the still up until the loop is decoded, so the screen never flashes empty.
  const url=freshLoops ? path+'?'+(++screenLoad) : path;
  const loop=new Image();
  loop.src=url;
  screen.dataset.loop=url;
  loop.decode().then(()=>{
    if (screen.dataset.loop===url && screen.dataset.file===path) screen.style.backgroundImage='url('+url+')';
  },()=>{});
}
function focusedFront() {
  if (covered || document.hidden || document.body.classList.contains('asleep') ||
      main.matches('.library,.inputs,.hunting') || panels.some(panel=>panel.open) ||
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
    primeSoon();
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
nav.addEventListener('focusin',queueFrontRow);
nav.addEventListener('focusout',queueFrontRow);
const roomObserver = new MutationObserver(syncFrontRow);
roomObserver.observe(main, {attributes:true, attributeFilter:['class']});
const panels=[...document.querySelectorAll('dialog')];
for (const panel of panels) {
  roomObserver.observe(panel, {attributes:true, attributeFilter:['open']});
}

function stopAttract() {
  clearTimeout(reelTimer);
  playing?.remove();
  playing = null;
}
function scheduleAttract() {
  stopAttract();
  const item = document.activeElement;
  const index = themeFor(item);
  if (dock.includes(item) || !Number.isInteger(index) || !nav.contains(item) || covered || document.hidden ||
      main.classList.contains('inputs') || preference('attract') === 'off') return;
  reelTimer = setTimeout(() => {
    if (document.activeElement !== item || !nav.contains(item)) return;
    const reel = document.createElement('img');
    reel.alt = '';
    reel.className = 'attract';
    reel.src = loopPath(index) + (freshLoops ? '?' + (++screenLoad) : '');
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
}
nav.addEventListener('focusin', scheduleAttract);
nav.addEventListener('focusout', stopAttract);
let wasInactive=covered||document.hidden;
function checkVisibility() {
  const inactive=covered||document.hidden;
  if (inactive===wasInactive) return;
  wasInactive=inactive;
  syncFrontRow();
  if (covered || document.hidden) {
    stopAttract();
    if (extras.open) {
      stopChallenge();
      setPreview(null);
    }
  } else if (extras.open) browse();
  else scheduleAttract();
}
document.addEventListener('visibilitychange', checkVisibility);
glass?.onCovered?.(value => {
  if (covered===value) return;
  covered = value;
  window.office?.visibility();
  checkVisibility();
});

const secret = document.querySelector('#secret');
const secretCode = () => nightShift() ? '←↑→↓↓→↑←' : '↑↑↓↓←→←→';
let entered = '';
function revealSecret() {
  if (progressPhase !== 'browse') return;
  if (!won('secret')) savePreference(prizeKey('secret'), '1');
  updateCollection();
  progressPhase = 'secret';
  extras.classList.add('reveal');
  setPreview(loopPath('-secret'));
  document.querySelector('#gameName').textContent = 'Bonus reel';
  document.querySelector('#prize').textContent = nightShift() ? 'The last show' : 'Skyway surfer';
  document.querySelector('#challengeName').textContent = 'Secret unlocked';
  statusText.textContent = nightShift() ? 'At 3:16 the stage lights died. Something under the floor started singing.' : 'The ray cleared the bridge! Press OK to return to the collection.';
}
secret.onclick = () => {
  if (progressPhase === 'secret') browse();
  else if (won('secret')) revealSecret();
  else gameGrid.children[gameIndex].focus();
};
function updateCollection() {
  secret.textContent = (won('secret') ? '★ BONUS REEL   ' : 'SECRET   ') + secretCode();
  secret.setAttribute('aria-pressed', String(won('secret')));
  let total = 0;
  Array.from(gameGrid.children).forEach((tile,index) => {
    const earned = won(index);
    if (earned) total++;
    tile.classList.toggle('earned', earned);
    tile.setAttribute('aria-label', prizes[index][0] + (earned ? ' collected' : ' locked'));
    tile.querySelector('small').textContent = earned ? '★' : '◇';
  });
  document.querySelector('#count').textContent = total + ' / ' + prizes.length;
}
// Only decode the last reel requested during a burst of remote events.
let previewFrame=0;
function setPreview(path) {
  cancelAnimationFrame(previewFrame);
  if (!path) { preview.removeAttribute('src');return; }
  if (preview.getAttribute('src')===path) return;
  previewFrame=requestAnimationFrame(()=>{
    if (extras.open && !covered && !document.hidden && !document.body.classList.contains('asleep')) preview.src=path;
  });
}
function selectGame(index) {
  gameIndex = index;
  const data = prizes[index];
  const collected=won(index);
  const [name,help]=tapeDeck.details(index);
  document.querySelector('#challengeName').textContent = collected?'OK • PLAY '+name.toUpperCase():'OK • PLAY FOR A PRIZE';
  const title = collected ? data[nightShift() ? 2 : 1] : name;
  document.querySelector('#prize').textContent = title;
  document.querySelector('#gameName').textContent = data[0];
  if (!preview.isConnected) document.querySelector('#monitor').append(preview);
  setPreview(loopPath(index));
  statusText.textContent = help;
}
function stopChallenge() {
  progressPhase = 'browse';
  extras.classList.remove('reveal');
  entered = '';
  secret.hidden = false;
  challenge.hidden = true;
  gameGrid.hidden = false;
}
function browse() {
  stopChallenge();
  extras.classList.toggle('afterhours', nightShift());
  document.querySelector('#shiftName').textContent = nightShift() ? 'NIGHT SHIFT' : 'DAY SHIFT';
  Array.from(gameGrid.children).forEach((b,i)=>b.firstChild.style.backgroundImage='url(reel'+tapeDeck.gameFor(i)+'.png)');
  updateCollection();
  selectGame(gameIndex);
  gameGrid.children[gameIndex].focus();
}
function openExtras() {
  if (busy || extras.open || gallery.open || options.open || main.classList.contains('inputs')) return;
  returnButton = nav.contains(document.activeElement) ? document.activeElement : activeCabinet;
  if (!returnButton || !nav.contains(returnButton)) returnButton = selected;
  gameIndex = themeFor(returnButton);
  stopAttract();
  extras.showModal();
  browse();
}
function closeExtras() {
  stopChallenge();
  preview.remove();
  setPreview(null);
  extras.close();
  if (nav.contains(returnButton)) focusHome(returnButton);
}
function extrasBack() {
  if (progressPhase === 'browse') closeExtras();
  else browse();
}
document.querySelector('#leave').onclick = extrasBack;
bonusButton.onmousedown = event => event.preventDefault();
bonusButton.onclick = openExtras;
extras.oncancel = event => { event.preventDefault(); extrasBack(); };

prizes.forEach(([title],index) => {
  const button = document.createElement('button');
  const art = document.createElement('i');
  const caption = document.createElement('b');
  const star = document.createElement('small');
  caption.textContent = title;
  button.append(art,caption,star);
  button.onfocus = () => {
    if (progressPhase === 'secret') stopChallenge();
    if (gameIndex !== index || preview.src.endsWith('-secret.gif')) selectGame(index);
  };
  button.onclick = () => { selectGame(index); playChallenge(); };
  gameGrid.append(button);
});

const directionCodes=[37,38,40,39];
function playChallenge(){
  setPreview(null);extras.close();
  tapeDeck.arcade(gameIndex);
}
function extrasKey(event) {
  const code = event.keyCode;
  event.preventDefault();
  if (event.repeat && progressPhase !== 'browse') return;
  if ([27,461].includes(code)) return extrasBack();
  if (progressPhase === 'secret') {
    if (code === 13) browse();
    return;
  }
  if (progressPhase === 'browse') {
    if (directionCodes.includes(code) && !event.repeat) {
      entered = (entered + '←↑↓→'[directionCodes.indexOf(code)]).slice(-8);
      if (entered === secretCode()) return revealSecret();
    }
    let next = gameIndex;
    if (code === 37) next--;
    if (code === 39) next++;
    if (code === 38 || code === 40) {
      next = gameIndex < 8 ? Math.min(gameIndex + 8, prizes.length - 1) : gameIndex - 8;
    }
    if (code === 13 && !event.repeat) return playChallenge();
    gameGrid.children[(next + prizes.length) % prizes.length].focus();
  }
}
syncMotion();
