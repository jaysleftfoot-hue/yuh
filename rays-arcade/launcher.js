const main = document.querySelector('main');
const nav = document.querySelector('nav');
const dock = Array.from(nav.children);
const label = document.querySelector('#label');
const message = document.querySelector('#message');
const pending = new Set();
let timeout, busy = false, selected = dock[0], library, lastRepeatMove = 0;
// The home row always fits the screen, so focusing one of its cabinets never needs
// the browser's scroll-into-view check (a forced layout on every remote press).
const still = {preventScroll:true};
const focusHome = item => item.focus(dock.includes(item) ? still : undefined);

function notice(text) {
  message.textContent = text;
  message.hidden = false;
  clearTimeout(timeout);
  timeout = setTimeout(() => message.hidden = true, 2800);
}
function request(method, payload) {
  return new Promise((resolve, reject) => {
    const bridge = new PalmServiceBridge();
    pending.add(bridge);
    const timer = setTimeout(() => finish(null), 4000);
    function finish(reply) {
      clearTimeout(timer);
      pending.delete(bridge);
      if (reply && reply.returnValue !== false) resolve(reply);
      else reject(new Error(method));
    }
    bridge.onservicecallback = raw => {
      try { finish(JSON.parse(raw)); } catch { finish(null); }
    };
    try { bridge.call('luna://com.webos.applicationManager/' + method, JSON.stringify(payload)); }
    catch { finish(null); }
  });
}
// Positions match the seven marquees in the room illustration.
const themes = [
  [/youtube|horror/i, '#631e22', '#ffede0'],
  [/gta|spotify/i, '#972377', '#fff2a3'],
  [/live tv|minecraft|kids/i, '#206256', '#d5ff95'],
  [/mlb|sports|espn|rays/i, '#15528a', '#ffffff'],
  [/prime video|amazon|disney/i, '#08605d', '#ffdc89'],
  [/hulu|fallout(?!.*vegas)/i, '#185325', '#9bff84'],
  [/netflix|skyrim|^max$/i, '#37394d', '#ffada4'],
  [/rocket league|xbox|racing|fubo/i, '#004aa1', '#ffec9c'],
  [/destiny(?!.*2)|apple tv/i, '#425a73', '#fff8db'],
  [/destiny.*2|paramount/i, '#7b1421', '#fff0d0'],
  [/vegas|peacock|pluto/i, '#69301d', '#ffda81'],
  [/fortnite|twitch|crunchyroll/i, '#572195', '#afffff'],
  [/black ops|call of duty|plex/i, '#49291d', '#ffae58'],
  [/battlefield|hardline|tubi|web browser/i, '#123657', '#ffecd8'],
  [/glasshouse iptv/i, '#124075', '#76ffff']
];
const signalTheme = 14;
const iptvId = 'com.tvweb.iptv';
function cabinet(app) {
  const item = document.createElement('button');
  item.dataset.id = app.id;
  if (glass) item.dataset.kind = app.kind || 'app';
  item.setAttribute('aria-label', app.title);
  let index = themes.findIndex(([pattern]) => pattern.test(app.title));
  if (index < 0) {
    index = 0;
    for (const char of app.id) index = (index * 31 + char.charCodeAt(0)) % signalTheme;
  }
  if (app.id === iptvId) index = signalTheme;
  const saved = preference('cabinet:' + app.id);
  if (saved != null && themes[Number(saved)]) index = Number(saved);
  const screen = document.createElement('span');
  screen.className = 'cab-name';

  const wordmark = document.createElement('span');
  wordmark.className = 'wordmark';
  const chars = Array.from(app.title.trim());
  const title = chars.length > 40 ? chars.slice(0,37).join('') + '…' : chars.join('');
  const words = title.split(/\s+/);
  if (title.length > 10 && words.length > 1) {
    // Balance two lines without splitting words in a brand name.
    let split = 1;
    const distance = i => Math.abs(words.slice(0,i).join(' ').length - title.length/2);
    for (let i=2; i<words.length; i++) if (distance(i) < distance(split)) split = i;
    wordmark.textContent = words.slice(0,split).join(' ') + '\n' + words.slice(split).join(' ');
  } else wordmark.textContent = title;
  screen.append(wordmark);
  item.append(screen);
  paintCabinet(item, index);
  return item;
}
// Pixel boundaries in the 2172px-wide second sheet.
const edges = [0,349,665,970,1282,1591,1892,2172];
function paintCabinet(item, index) {
  housing(item,index);
  const [, shade, ink] = themes[index];
  const n = index - 7;
  item.dataset.theme = index;
  item.classList.toggle('second', n >= 0 && index !== signalTheme);
  if (index === signalTheme) {
    item.style.setProperty('--scene', 'none');
    item.style.setProperty('--glass', shade);
    item.style.setProperty('--ink', ink);
    return;
  }
  let pos = index / 6;
  if (n >= 0) {
    const width = edges[n+1] - edges[n];
    item.style.setProperty('--sheet', (217200 / width) + '%');
    pos = edges[n] / (2172 - width);
  }
  item.style.setProperty('--pos', (pos * 100) + '%');
  item.style.setProperty('--glass', shade);
  item.style.setProperty('--ink', ink);
  item.style.setProperty('--scene', 'url(crt' + index + '.svg)');
}
// Measure all titles together after local fonts load, then write scales in one pass.
let waitingFonts=false, resizeFrame=0;
function fitTitles(items) {
  const marks = items.map(item => item.querySelector('.wordmark'));
  const scales = marks.map(mark => {
    const crt = mark.parentElement;
    return Math.min(1, crt.clientWidth * .87 / mark.offsetWidth, crt.clientHeight * .52 / mark.offsetHeight);
  });
  marks.forEach((mark,i) => {
    if (mark.style.getPropertyValue('--fit') !== String(scales[i])) mark.style.setProperty('--fit',scales[i]);
  });
  if (!waitingFonts && document.fonts.status === 'loading') {
    waitingFonts=true;
    document.fonts.ready.then(() => {
      waitingFonts=false;
      if (library && nav.contains(library[0])) fitTitles(library);
    });
  }
}
window.addEventListener('resize', () => {
  if (resizeFrame || !library || !nav.contains(library[0])) return;
  resizeFrame=requestAnimationFrame(()=>{
    resizeFrame=0;
    if (library && nav.contains(library[0])) fitTitles(library);
  });
});
const cycle = document.querySelector('#cycle');
let activeCabinet;
cycle.onclick = () => {
  if (!nav.contains(activeCabinet)) return;
  activeCabinet.focus();
  const index = (Number(activeCabinet.dataset.theme) + 1) % themes.length;
  paintCabinet(activeCabinet, index);
  fitTitles([activeCabinet]);
  scheduleAttract();
  savePreference('cabinet:' + activeCabinet.dataset.id, index);
};
function showLibrary() {
  main.classList.add('library');
  main.querySelector('h1').textContent = 'MY APPS';
  nav.setAttribute('aria-label','My Apps');
  nav.replaceChildren(...library);
  fitTitles(library);
  const last = tvValue('remember') === 'On' && preference('lastApp');
  (library.find(button => button.dataset.id === last) || library[0]).focus();
}
function restore() {
  window.office?.reset();
  window.tapeDeck?.reset();
  if (extras.open) closeExtras();
  if (options.open) options.close();
  if (gallery.open) gallery.close();
  revision++;
  busy=false;
  activeCabinet=null;
  message.hidden=true;
  clearTimeout(timeout);
  main.classList.remove('library','inputs');
  switcher.textContent = '▼ HDMI INPUTS';
  nav.setAttribute('aria-label','TV shortcuts');
  if (nav.firstElementChild!==dock[0]) nav.replaceChildren(...dock);
  selected.focus(still);
}
const glass = window.Glasshouse;
const lg = document.querySelector('#lg');
lg.onclick = () => activate(lg);
const homeId = 'com.webos.app.home';
function glassCall(method, ...args) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(method)), 6000);
    try { glass[method](...args, (error, result) => {
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(result);
    }); } catch (error) { clearTimeout(timer); reject(error); }
  });
}
// Share one catalogue request between quick successive launches, the HDMI screen
// and My Apps. Any change notice, relaunch, return to the launcher or failure drops it.
let catalogueCache = null, catalogueTime = 0;
function forgetCatalogue() { catalogueCache = null; }
function catalogue() {
  if (catalogueCache && Date.now() - catalogueTime < 15000) return catalogueCache;
  catalogueTime = Date.now();
  const job = catalogueCache = fetchCatalogue();
  job.catch(() => { if (catalogueCache === job) catalogueCache = null; });
  return job;
}
async function fetchCatalogue() {
  if (!glass) return (await request('listApps', {})).apps;
  const {apps = [], inputs = []} = await glassCall('catalogue');
  return [...apps, ...inputs.map(input => ({...input, kind:'input'}))]
    .filter(item => !item.hidden && item.id !== homeId);
}
async function launch(button) {
  const current = revision;
  const id = button.dataset.id;
  if (!glass && id === 'mlb' && dock.includes(button)) {
    const baseball = (await catalogue()).find(app => /^mlb(\b|tv)/i.test(app.title));
    if (current !== revision) return;
    if (!baseball) throw new Error('Unavailable');
    return request('launch', {id:baseball.id});
  }
  if (!glass) return request('launch', {id});
  if (id === homeId) return glassCall('lgHome');
  if (button.dataset.kind) return glassCall('open', button.dataset.kind, id);
  const items = await catalogue();
  if (current !== revision) return;
  const matches = {
    'com.webos.app.livetv': item => item.tuner,
    'youtube.leanback': item => /^youtube$/i.test(item.title),
    mlb: item => /^mlb(\b|tv)/i.test(item.title),
    netflix: item => /^netflix$/i.test(item.title),
    amazon: item => /^(amazon )?prime video$/i.test(item.title),
    [iptvId]: item => /^glasshouse iptv$/i.test((item.title || '').trim())
  };
  let target;
  if (id === 'com.webos.app.hdmi2') {
    const devices = items.filter(item => item.kind === 'input' && !item.tuner && portNumber(item) === 2);
    target = devices.find(item => item.id === id) || devices[0];
    if (!target) return notice('HDMI 2 unavailable • Check Glasshouse Inputs');
  } else {
    const candidates = items.filter(item => id === 'com.webos.app.livetv' ? item.tuner : item.kind !== 'input');
    target = candidates.find(item => item.id === id) || candidates.find(matches[id]);
    if (!target && id === iptvId) {
      return notice('In Glasshouse, open IPTV and enable the Glasshouse IPTV app. Check that its tile is visible.');
    }
  }
  if (!target) throw new Error('Unavailable');
  return glassCall('open', target.kind || 'app', target.id);
}
const switcher = document.querySelector('#switch');
let revision = 0;
function portNumber(input) {
  const match = String(input.port || '').match(/^(?:hdmi[ ._-]*)?(\d+)$/i)
    || (input.id + ' ' + input.title).match(/hdmi[ ._-]*(\d+)\b/i);
  return match ? Number(match[1]) : 0;
}
// One tiny backing canvas per slot. Clone pixels only when another port shares a slot.
const sprites = new Map();
function attachPortrait(tile,slot) {
  if (tile.querySelector('canvas')) return;
  let image=sprites.get(slot);
  if (!image) {
    image=playerPortrait(slot+1);
    sprites.set(slot,image);
  } else if (image.isConnected) {
    const copy=image.cloneNode();
    copy.getContext('2d').drawImage(image,0,0);
    image=copy;
  }
  tile.insertBefore(image,tile.querySelector('b'));
}
const dayInputNames = ['Mario','Luigi','Peach','Daisy'];
const nightInputNames = ['Show Stage','Prize Corner',"Fazbear’s Fright",'Bedroom'];
function updateInputTheme() {
  const night = main.classList.contains('night');
  main.querySelector('h1').textContent = night ? 'SECURITY FEEDS' : 'PLAYER SELECT';
  const names = night ? nightInputNames : dayInputNames;
  for (const tile of nav.children) {
    const slot=Number(tile.dataset.slot);
    if (!night) attachPortrait(tile,slot);
    tile.querySelector('b').textContent=names[slot];
  }
}
async function showInputs() {
  if (busy || main.classList.contains('library')) return;
  const current = ++revision;
  main.classList.add('library','inputs');
  switcher.textContent = '▲ HOME';
  nav.setAttribute('aria-label','HDMI inputs');
  nav.replaceChildren();
  updateInputTheme();
  label.textContent = 'Loading inputs…';
  message.hidden = true;
  try {
    // Standalone G6 uses four fixed webOS input IDs. Glasshouse supplies live IDs.
    const ports = glass ? (await catalogue()).filter(item =>
      item.kind === 'input' && !item.tuner && item.id && portNumber(item))
      : [1,2,3,4].map(port => ({port,id:'com.webos.app.hdmi'+port}));
    if (current !== revision) return;
    ports.sort((a,b) => portNumber(a)-portNumber(b));
    const fragment=document.createDocumentFragment();
    for (const port of ports) {
      const tile = document.createElement('button');
      tile.dataset.id = port.id;
      tile.dataset.kind = 'input';
      const title = 'HDMI ' + portNumber(port);
      const name = (port.title || '').replace(/^HDMI\s*\d+\s*[-:–]?\s*/i,'');
      const physical = portNumber(port);
      const slot = (physical - 1) % 4;
      tile.dataset.slot = slot;
      tile.dataset.port = physical;
      tile.style.setProperty('--offset', slot * 100 / 3 + '%');
      const number = document.createElement('strong');
      number.textContent = title;
      const character = document.createElement('b');
      const caption = document.createElement('span');
      caption.textContent = name || 'Input ' + physical;
      tile.append(number, character, caption);
      tile.setAttribute('aria-label',name ? title + ' • ' + name : title);
      fragment.append(tile);
    }
    nav.append(fragment);
    updateInputTheme();
    label.textContent = ports.length ? '← →  SELECT   •   OK TO CONNECT' : 'No visible HDMI inputs • Press Up or OK to return';
    const port = Number(tvValue('port').slice(-1));
    (nav.querySelector('[data-port="' + port + '"]') || nav.firstElementChild || switcher).focus();
  } catch {
    if (current !== revision) return;
    label.textContent = 'Inputs unavailable • Press Up or OK to return';
    // The old tiles are gone, so give OK something to answer: the Home control.
    switcher.focus();
  }
}
switcher.onclick = () => main.classList.contains('inputs') ? restore() : showInputs();
const gallery = document.querySelector('#gallery');
const tour = document.querySelector('#tour');
const landmarks = [
  ['The old Pier','The inverted pyramid opened in 1973. Its broad top held a viewing deck above Tampa Bay.', 'A figure waits at the end of the causeway.'],
  ['The Dalí Museum','The glass Enigma wraps around the museum on the downtown waterfront. Look for a melting clock.', 'A shadow fills the glass. The clock on the bench has stopped.'],
  ['The Vinoy','The pink hotel opened on New Year’s Eve in 1925, facing the marina on Beach Drive.', 'Only one guest has checked in. All the windows are lit.'],
  ['Sunken Gardens','Flamingos live among the palms in this former lake bed, below street level on Fourth Street North.', 'Two flamingos. Two more eyes behind the waterfall.'],
  ['Sunshine Skyway','The twin yellow cable fans mark the mouth of Tampa Bay. The current span opened in 1987.'],
  ['St. Pete Pier','The new Pier opened in 2020. Its approach follows the route of the old inverted pyramid pier.'],
  ['Tropicana Field','The Florida Suncoast Dome opened in 1990. The Devil Rays played their first game here on March 31, 1998.'],
  ['The Don CeSar','The Pink Palace opened on St. Pete Beach in 1928. It served as an Army hospital during World War II.']
];
let post = 0;
function displayPost(step) {
  post = (post + step + landmarks.length) % landmarks.length;
  const print = gallery.querySelector('#print');
  print.classList.toggle('mural',post < 4);
  print.style.backgroundPosition = (post % 4) * 100 / 3 + '% ' + (post >= 4 ? 50 : nightShift() ? 100 : 0) + '%';
  gallery.querySelector('h2').textContent = landmarks[post][0];
  gallery.querySelector('p').textContent = nightShift() && landmarks[post][2] || landmarks[post][1];
  gallery.querySelector('#edition').textContent = (post < 4 ? (nightShift() ? 'NIGHT' : 'DAY') + ' PRINT' : 'POSTCARD') + '  •  ' + (post+1) + ' / 8';
  gallery.querySelector('#inspect').textContent = post < 4 ? 'INSPECT' : 'CLOSE';
}
function leaveTour() {
  gallery.close();
  selected.focus(still);
}
function showPost(index) {
  if (busy || options.open || gallery.open || main.classList.contains('library')) return;
  post = index;
  displayPost(0);
  gallery.showModal();
  gallery.querySelector('#inspect').focus();
}
tour.onclick = () => showPost(Number(tour.dataset.print));
document.querySelector('#east').onclick = e => showPost(Number(e.currentTarget.dataset.print));
gallery.querySelectorAll('button').forEach((button,index) => {
  button.onclick = () => {
    if (index === 3 || (index === 1 && post >= 4)) return leaveTour();
    if (index === 1) return office.inspect(post);
    displayPost(index-1);
    gallery.querySelector('#inspect').focus();
  };
});
gallery.oncancel = event => { event.preventDefault(); leaveTour(); };
const options = document.querySelector('#options');
const settings = document.querySelector('#settings');
const choices = Array.from(options.querySelectorAll('button'));
function applyRoom(room) {
  main.classList.toggle('night', room === 'night');
  window.office?.updateWall();
  if (main.classList.contains('inputs')) updateInputTheme();
  for (const button of choices) {
    if (button.dataset.room) button.setAttribute('aria-pressed', String(room === button.dataset.room));
  }
}
// Glasshouse storage survives a cold boot even when webOS clears localStorage.
const preferences = new Map();
// Local reads must not mask late Glasshouse settings.
const localReads = new Map();
const storage = glass?.storage;
function preference(key) {
  if (preferences.has(key)) return preferences.get(key);
  if (!localReads.has(key)) {
    try { localReads.set(key,localStorage.getItem(key)); } catch { return null; }
  }
  return localReads.get(key);
}
// Focus-tracking keys change on every remote press. Hold them in memory and write
// once the cursor settles, so holding an arrow does not queue storage I/O and
// Glasshouse bridge calls on the TV's main thread.
const settledKeys = new Set(['lastApp','lastDock']);
const unsaved = new Map();
let settleTimer = 0;
function flushPreferences() {
  clearTimeout(settleTimer);
  settleTimer = 0;
  for (const [key,value] of unsaved) writePreference(key,value);
  unsaved.clear();
}
function savePreference(key, value) {
  if (preferences.get(key)===value) return;
  preferences.set(key, value);
  if (settledKeys.has(key)) {
    unsaved.set(key,value);
    clearTimeout(settleTimer);
    settleTimer = setTimeout(flushPreferences, 900);
    return;
  }
  writePreference(key,value);
}
function writePreference(key, value) {
  let cached = false;
  try { localStorage.setItem(key, value); cached = true; } catch {}
  const failed = () => notice(cached ? 'Saved locally only' : 'Saved for this session only');
  if (storage?.set) {
    try { storage.set(key, value, error => { if (error) failed(); }); }
    catch { failed(); }
  } else if (!cached) failed();
}
applyRoom(preference('arcadeRoom') === 'night' ? 'night' : 'classic');
function loadPreferences(error, values) {
  if (error || !values) return;
  const previousShift = nightShift(), previousSort = tvValue('sort');
  // Never undo a selection made while the bridge was starting.
  for (const [key,value] of Object.entries(values)) {
    if (preferences.has(key)) continue;
    if (key === 'arcadeRoom' && ['classic','night'].includes(value)) applyRoom(value);
    else if (office.valid(key,value)) { /* validated launcher settings and collectibles */ }
    else if (key === 'attract' && !['on','off'].includes(value)) continue;
    else if (/^prize:[dn]([0-9]|1[0-4]|secret)$/.test(key)) {
      if (value !== '1') continue;
    } else if (key !== 'attract' && (!key.startsWith('cabinet:') || !Number.isInteger(Number(value)) || !themes[Number(value)])) continue;
    preferences.set(key,value);
    try { localStorage.setItem(key,value); } catch {}
  }
  office.sync(true);
  syncMotion();
  if (extras.open) {
    if (previousShift !== nightShift() || progressPhase === 'browse') browse();
    else updateCollection();
  }
  // A late Glasshouse save can change the sort order of a list built in the background.
  if (previousSort !== tvValue('sort') && !main.classList.contains('library')) library = null;
  if (library?.length) {
    for (const item of library) {
      const saved = preferences.get('cabinet:' + item.dataset.id);
      if (saved != null) paintCabinet(item, Number(saved));
    }
    if (nav.contains(library[0])) fitTitles(library);
  }
  // Upgrade settings from 1.8 where local data is still available.
  try {
    for (const key of Object.keys(localStorage)) {
      if (preferences.has(key)) continue;
      const v = localStorage.getItem(key);
      if (key === 'arcadeRoom' && ['classic','night'].includes(v)) savePreference(key,v);
      if (key.startsWith('cabinet:') && themes[Number(v)]) savePreference(key,Number(v));
    }
  } catch {}
}

settings.onclick = () => {
  if (busy || options.open || main.classList.contains('library')) return;
  message.hidden = true;
  options.showModal();
  options.querySelector('[aria-pressed=true]').focus();
};
function closeSettings() {
  options.close();
  selected.focus(still);
}
for (const button of choices) {
  button.onpointermove = () => { if (document.activeElement!==button) button.focus(); };
  button.onclick = () => {
    if (button.id === 'motion') return toggleAttract();
    const room = button.dataset.room;
    closeSettings();
    if (button.id === 'tvMenu') return office.openTV();
    if (button.id === 'tapeMenu') return tapeDeck.open();
    if (button.id === 'viewLog') return office.openFiles();
    if (button.id === 'viewExtras') return openExtras();
    if (button.id === 'viewCards') return showPost(0);
    if (!room) return;
    applyRoom(room);
    savePreference('arcadeRoom',room);
  };
}
options.oncancel = event => { event.preventDefault(); closeSettings(); };
if (glass) {
  glass.onHome(() => { library = null; forgetCatalogue(); restore(); scheduleWarm(); });
  glass.onChanged(() => {
    library = null;
    forgetCatalogue();
    scheduleWarm();
    if (main.classList.contains('library') || busy) restore();
  });
}
function buildLibrary(apps) {
  const visible = apps.filter(app => app.kind !== "input" && app.id && app.title && app.visible !== false &&
    app.launchable !== false && app.id !== 'com.rays.arcade.home');
  const sort = tvValue('sort');
  if (sort !== 'Default' || !glass) visible.sort((a,b) => a.title.localeCompare(b.title) * (sort === 'Z–A' ? -1 : 1));
  return visible.length ? visible.map(cabinet) : null;
}
// Warm My Apps while the TV is idle on the home screen: the app list, its cabinets,
// and the cabinet fonts and art. A cold first open otherwise waits for the system
// service, then lays the row out twice as fourteen fonts and screens arrive.
const cabinetFonts = ['Scratch','Street','Block','Race','Deco','Nord','Boost','Orbit','Eclipse','Battle','Ops','Hardline'];
const warmArt = [];
let warmTimer = 0;
function scheduleWarm(delay = 1500) {
  clearTimeout(warmTimer);
  warmTimer = setTimeout(() => {
    if (window.requestIdleCallback) requestIdleCallback(warm, {timeout:2000});
    else warm();
  }, delay);
}
function warm() {
  if (document.hidden || covered || busy || library || main.classList.contains('library')) return;
  if (!glass && !window.PalmServiceBridge) return;
  if (!warmArt.length) {
    for (const family of cabinetFonts) document.fonts.load('1em ' + family).catch(() => {});
    // Decode the big walls ahead of time too: My Apps and the other shift then paint without a decode stall.
    const fronts = [0,1,2,3,4,5,6,7].flatMap(i => ['front-d' + i + '.png', 'front-n' + i + '.png']);
    for (const file of ['room.webp', 'night.webp', 'second.webp', ...fronts,
      ...themes.slice(0, signalTheme).map((_, i) => 'crt' + i + '.svg')]) {
      const image = new Image();
      image.src = file;
      image.decode().catch(() => {});
      warmArt.push(image);
    }
  }
  catalogue().then(apps => {
    if (!library && !busy && !main.classList.contains('library')) library = buildLibrary(apps);
  }, () => {});
}
async function activate(button) {
  if (busy) return;
  const id = button.dataset.id;
  if (!office.confirm(button)) return;
  if (id === 'back') return restore();
  if (id === 'library' && library) return showLibrary();
  if (!glass && !window.PalmServiceBridge) return notice('Open on your LG TV to launch apps');
  const current=revision;
  busy = true;
  flushPreferences();
  try {
    if (id === 'library') {
      const apps = await catalogue();
      if (current !== revision) return;
      library = buildLibrary(apps);
      if (!library) return notice('No visible apps');
      showLibrary();
    } else {
      await launch(button);
    }
  } catch {
    forgetCatalogue();
    if (current!==revision) return;
    if (id === iptvId) return notice('Could not open Glasshouse IPTV • Check the IPTV app and channel lineup');
    notice(id === 'library' ? 'App list unavailable. Try LG Home.' : 'Could not launch ' + (button.getAttribute('aria-label') || button.textContent));
  } finally { if (current===revision) busy = false; }
}
nav.addEventListener('focusin', event => {
  const item = event.target;
  if (item.dataset.theme) {
    activeCabinet = item;
    if (tvValue('remember') === 'On') savePreference('lastApp',item.dataset.id);
  }
  window.office?.focused(item);
  if (dock.includes(item)) selected = item;
  else {
    const bounds=item.getBoundingClientRect();
    const viewport=nav.getBoundingClientRect();
    if (bounds.left<viewport.left || bounds.right>viewport.right) item.scrollIntoView({inline:'nearest',block:'nearest'});
  }
  if (!main.classList.contains('inputs')) label.textContent = item.getAttribute('aria-label') || item.textContent;
  if (!message.hidden) message.hidden = true;
});
nav.onpointermove = event => {
  const item=event.target.closest('button');
  if (item && item!==document.activeElement) focusHome(item);
};
nav.onclick = event => {
  const item = event.target.closest('button');
  if (item) activate(item);
};
document.onkeydown = event => {
  const code = event.keyCode;
  if (window.tapeDeck?.key(event)) return;
  if (office.key(event)) return;
  if (extras.open) return extrasKey(event);
  if (code === greenKey && !options.open && !gallery.open && !event.repeat) {
    event.preventDefault();
    return openExtras();
  }
  if (gallery.open) {
    if (code === 37 || code === 39) {
      event.preventDefault();
      displayPost(code - 38);
    } else if (code === 27 || code === 461) {
      event.preventDefault();
      if (!event.repeat) leaveTour();
    } else if (code === 13 && event.repeat) {
      event.preventDefault();
    }
    return;
  }
  if (code === 406 && !event.repeat && !options.open) {
    event.preventDefault();
    tour.click();
    return;
  }
  if (options.open) {
    if (code === 461 || code === 27) {
      event.preventDefault();
      closeSettings();
    } else if ([37,38,39,40].includes(code)) {
      event.preventDefault();
      const next = choices.indexOf(document.activeElement) + (code < 39 ? -1 : 1);
      choices[Math.max(0, Math.min(choices.length-1, next))].focus();
    } else if (code === 13 && event.repeat) event.preventDefault();
    return;
  }
  if (code === 38 && !main.classList.contains('library')) {
    event.preventDefault();
    if (!event.repeat) settings.click();
    return;
  }
  if (code === 461 || code === 27) {
    event.preventDefault();
    if (main.classList.contains('library') || busy) restore();
    else activate(lg);
    return;
  }
  if (code === 13 && event.repeat) event.preventDefault();
  if (code === 40 && !main.classList.contains('library')) {
    event.preventDefault();
    return showInputs();
  }
  if (main.classList.contains('inputs') && (code === 38 || code === 40)) {
    event.preventDefault();
    if (code === 38) restore();
    return;
  }
  if ((code === 38 || code === 405) && main.classList.contains('library') && !main.classList.contains('inputs')) {
    event.preventDefault();
    if (!event.repeat) cycle.click();
    return;
  }
  if (!nav.children.length) return;
  const delta = {37:-1,39:1,38:-1,40:1}[code];
  if (!delta) return;
  event.preventDefault();
  if ((code === 38 || code === 40) && !main.classList.contains('library')) return;
  // A held remote button repeats faster than a TV can restyle a large cabinet row.
  // Pace repeats to the display so focus never trails behind the button.
  const now = performance.now();
  if (event.repeat && now - lastRepeatMove < 60) return;
  lastRepeatMove = now;
  const items = nav.children;
  const index = Array.prototype.indexOf.call(items,document.activeElement);
  const next = index + delta;
  focusHome(items[tvValue('wrap') === 'On' ? (next+items.length)%items.length : Math.max(0,Math.min(items.length-1,next))]);
};
document.addEventListener('webOSRelaunch', () => { library = null; forgetCatalogue(); restore(); scheduleWarm(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushPreferences();
  else forgetCatalogue();
  if (!document.hidden && !main.classList.contains('library')) {
    library = null;
    scheduleWarm();
  }
});
window.addEventListener('pagehide', flushPreferences);
window.addEventListener('load', () => scheduleWarm(), {once:true});
