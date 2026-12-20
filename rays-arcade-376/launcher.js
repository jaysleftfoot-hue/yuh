const main = document.querySelector('main');
// Three persistent rows: Home cabinets, My Apps and HDMI inputs. Only the row on screen is rendered;
// the others keep their style and layout under content-visibility, so changing screens re-styles nothing.
// `nav` is always the row on screen.
const dockRow = document.querySelector('nav.dock'), appsRow = document.querySelector('nav.apps'), inputsRow = document.querySelector('nav.inrow');
const navRows = [dockRow, appsRow, inputsRow];
let nav = dockRow;
function showRow(row) {
  if (nav === row) return;
  row.classList.remove('away');
  nav.classList.add('away');
  nav = row;
}
const dock = Array.from(dockRow.children);
const label = document.querySelector('#label');
const message = document.querySelector('#message');
const pending = new Set();
let timeout, busy = false, selected = dock[0], library, shownLibrary = null;
// The home row always fits the screen, so focusing one of its cabinets never needs
// the browser's scroll-into-view check (a forced layout on every remote press).
const still = {preventScroll:true};
// My Apps scrolls by the smallest step that shows the whole focused cabinet and its margin.
// focus() alone leaves a half-visible cabinet where it is, then jumps a whole screen.
// Cabinet bounds are read once per list or theme change, so a press reads no layout.
let shelf = null;
function forgetShelf() { shelf = null; }
function reveal(item, center) {
  if (!main.classList.contains('library') || main.classList.contains('inputs')) return;
  if (shelf && shelf.items[shelf.index(item)] !== item) shelf = null;
  if (!shelf) {
    const items = Array.from(nav.children);
    shelf = {items, index:b => items.indexOf(b), bounds:items.map(b => [b.offsetLeft, b.offsetLeft + b.offsetWidth]),
      width:nav.clientWidth, margin:window.innerWidth * .035};
  }
  const index = shelf.index(item);
  if (index < 0) return;
  const [left, right] = shelf.bounds[index];
  const view = nav.scrollLeft;
  let target = view;
  if (center && (left - shelf.margin < view || right + shelf.margin > view + shelf.width)) target = (left + right - shelf.width) / 2;
  else if (left - shelf.margin < view) target = left - shelf.margin;
  else if (right + shelf.margin > view + shelf.width) target = right + shelf.margin - shelf.width;
  if (target !== view) nav.scrollLeft = target;
}
window.addEventListener('resize', forgetShelf);
const focusHome = item => {
  reveal(item);
  item.focus(dock.includes(item) || main.classList.contains('library') && !main.classList.contains('inputs') ? still : undefined);
};

// Let the native dialog focus the intended control in its first layout pass.
function showDialog(panel, target) {
  target.autofocus = true;
  panel.showModal();
  target.autofocus = false;
  if (document.activeElement !== target) target.focus(still);
}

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
      if (!pending.delete(bridge)) return;
      try { bridge.cancel?.(); } catch {}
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
  [/paramount|horror/i, '#631e22', '#ffede0'],
  [/gta|spotify/i, '#972377', '#fff2a3'],
  [/youtube|live tv|minecraft|kids/i, '#206256', '#d5ff95'],
  [/mlb|sports|espn|rays/i, '#15528a', '#ffffff'],
  [/prime video|amazon|disney/i, '#08605d', '#ffdc89'],
  [/hulu|fallout(?!.*vegas)/i, '#185325', '#9bff84'],
  [/netflix|skyrim|^max$/i, '#37394d', '#ffada4'],
  [/rocket league|xbox|racing|fubo/i, '#004aa1', '#ffec9c'],
  [/destiny(?!.*2)|apple tv/i, '#425a73', '#fff8db'],
  [/destiny.*2/i, '#7b1421', '#fff0d0'],
  [/vegas|peacock|pluto/i, '#69301d', '#ffda81'],
  [/fortnite|twitch|crunchyroll/i, '#572195', '#afffff'],
  [/black ops|call of duty|plex/i, '#49291d', '#ffae58'],
  [/battlefield|hardline|tubi|web browser/i, '#123657', '#ffecd8'],
  [/glasshouse iptv/i, '#124075', '#76ffff']
];
const signalTheme = 14;
const iptvId = 'com.tvweb.iptv';
const nxeId = 'com.rays.nxe.dashboard';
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
  forgetShelf();
  housing(item,index);
  measuredTitles.delete(item);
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
const measuredTitles = new WeakMap();
// Title scales by cabinet theme, title and screen width, measured once the fonts are in. A list
// rebuilt after an app returns, a catalogue refresh or a theme cycled back reuses them with no layout.
const titleScales = new Map();
const titleKey = (item, width) => item.dataset.theme + '|' + width + '|' + item.querySelector('.wordmark').textContent;
function fitTitles(items) {
  const width = window.innerWidth;
  const fontsLoaded = document.fonts.status === 'loaded';
  const pending = items.filter(item => {
    if (measuredTitles.get(item) === width) return false;
    const known = fontsLoaded && titleScales.get(titleKey(item, width));
    if (known == null || known === false) return true;
    const mark = item.querySelector('.wordmark');
    if (mark.style.getPropertyValue('--fit') !== known) mark.style.setProperty('--fit', known);
    measuredTitles.set(item, width);
    return false;
  });
  if (!pending.length) return;
  const marks = pending.map(item => item.querySelector('.wordmark'));
  const scales = marks.map(mark => {
    const crt = mark.parentElement;
    return Math.min(1, crt.clientWidth * .87 / mark.offsetWidth, crt.clientHeight * .52 / mark.offsetHeight);
  });
  const fontsReady = document.fonts.status === 'loaded';
  marks.forEach((mark,i) => {
    if (mark.style.getPropertyValue('--fit') !== String(scales[i])) mark.style.setProperty('--fit',scales[i]);
    if (fontsReady) {
      measuredTitles.set(pending[i], width);
      titleScales.set(titleKey(pending[i], width), String(scales[i]));
    }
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
  activeCabinet.focus(still);
  const index = (Number(activeCabinet.dataset.theme) + 1) % themes.length;
  paintCabinet(activeCabinet, index);
  fitTitles([activeCabinet]);
  reveal(activeCabinet);
  scheduleAttract();
  savePreference('cabinet:' + activeCabinet.dataset.id, index);
};
function showLibrary() {
  main.classList.add('library');
  main.querySelector('h1').textContent = 'MY APPS';
  if (shownLibrary !== library) {
    appsRow.replaceChildren(...library);
    shownLibrary = library;
  }
  showRow(appsRow);
  forgetShelf();
  const last = tvValue('remember') === 'On' && preference('lastApp');
  const first = library.find(button => button.dataset.id === last) || library[0];
  first.focus(still);
  fitTitles(library);
  reveal(first, true);
}
function restore() {
  flushPreferences();
  window.office?.reset();
  if (options.open) options.close();
  if (gallery.open) gallery.close();
  revision++;
  busy=false;
  activeCabinet=null;
  message.hidden=true;
  clearTimeout(timeout);
  main.classList.remove('library','inputs');
  switcher.textContent = '▼ HDMI INPUTS';
  showRow(dockRow);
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
let catalogueCache = null, catalogueTime = 0, libraryRetryAt = 0;
function forgetCatalogue() { catalogueCache = null; libraryRetryAt = 0; }
function catalogue() {
  if (catalogueCache && performance.now() - catalogueTime < 15000) return catalogueCache;
  catalogueTime = performance.now();
  const job = catalogueCache = fetchCatalogue();
  job.catch(() => { if (catalogueCache === job) catalogueCache = null; });
  return job;
}
async function fetchCatalogue() {
  const result = glass ? await glassCall('catalogue') : await request('listApps', {});
  if (!result || typeof result !== 'object') throw new Error('Catalogue unavailable');
  const apps = Array.isArray(result.apps) ? result.apps : [];
  const inputs = Array.isArray(result.inputs) ? result.inputs : [];
  return [...apps, ...inputs.filter(Boolean).map(input => ({...input, kind:'input'}))]
    .filter(item => typeof item?.id === 'string' && item.id && !item.hidden && item.id !== homeId);
}
// One rule for every regular app, shared by the shortcuts and My Apps: a shortcut opens only an app
// that My Apps would also show. HDMI, tuner, Rays NXE and IPTV keep their own routing below.
const ownId = 'com.rays.arcade.home';
function eligibleApp(app) {
  return !!app && app.kind !== 'input' && typeof app.id === 'string' && !!app.id && typeof app.title === 'string' && !!app.title.trim() &&
    !app.hidden && app.visible !== false && app.launchable !== false && app.id !== ownId && app.id !== homeId;
}
async function launch(button) {
  const current = revision;
  const id = button.dataset.id;
  // App IDs vary by region. Resolve Paramount+ from the installed TV apps.
  if (id === 'paramount-plus') {
    const apps = await catalogue();
    if (current !== revision) return false;
    const target = apps.find(app => eligibleApp(app) && /^paramount\s*(?:\+|plus)?$/i.test(app.title.trim()));
    if (!target) {
      forgetCatalogue();
      notice('Paramount+ unavailable • Check that the app is installed and visible');
      return false;
    }
    return glass ? glassCall('open',target.kind || 'app',target.id) : request('launch',{id:target.id});
  }
  if (!glass) return request('launch', {id});
  if (id === homeId) return glassCall('lgHome');
  if (button.dataset.kind) return glassCall('open', button.dataset.kind, id);
  if (id === nxeId) return glassCall('open', 'app', nxeId);
  const items = await catalogue();
  if (current !== revision) return false;
  const matches = {
    'com.webos.app.livetv': item => item.tuner,
    'youtube.leanback': item => /^youtube$/i.test(item.title),
    netflix: item => /^netflix$/i.test(item.title),
    amazon: item => /^(amazon )?prime video$/i.test(item.title),
    [iptvId]: item => /^glasshouse iptv$/i.test(String(item.title || '').trim())
  };
  let target;
  if (id === 'com.webos.app.hdmi2') {
    const devices = items.filter(item => item.kind === 'input' && !item.tuner && portNumber(item) === 2);
    target = devices.find(item => item.id === id) || devices[0];
    if (!target) { notice('HDMI 2 unavailable • Check Glasshouse Inputs'); return false; }
  } else {
    const candidates = items.filter(item => id === 'com.webos.app.livetv' ? item.tuner : eligibleApp(item));
    target = candidates.find(item => item.id === id) || (matches[id] && candidates.find(matches[id]));
    if (!target && id === iptvId) {
      notice('In Glasshouse, open IPTV and enable the Glasshouse IPTV app. Check that its tile is visible.');
      return false;
    }
  }
  if (!target) throw new Error('Unavailable');
  return glassCall('open', target.kind || 'app', target.id);
}
const switcher = document.querySelector('#switch');
let revision = 0, lastInput = null, inputsKey = '';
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
  for (const tile of inputsRow.children) {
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
  // Standalone ports are fixed and a cached catalogue answers before the next frame, so the tiles
  // already in the row stay (with their style and layout) unless the list changes. Only a real
  // request clears the row, so stale tiles are never reachable while it loads.
  const waits = glass && !(catalogueCache && performance.now() - catalogueTime < 15000);
  if (waits) { inputsRow.replaceChildren(); inputsKey = ''; }
  showRow(inputsRow);
  // The focused cabinet just left the page. Give OK, Up and Back a target while the list loads:
  // the Home control, which returns home.
  if (waits) switcher.focus(still);
  lastInput = null;
  updateInputTheme();
  label.textContent = 'Loading inputs…';
  message.hidden = true;
  try {
    // Standalone G6 uses four fixed webOS input IDs. Glasshouse supplies live IDs.
    const ports = glass ? (await catalogue()).filter(item =>
      item.kind === 'input' && !item.tuner && item.id && portNumber(item) > 0 && portNumber(item) <= 4)
      : [1,2,3,4].map(port => ({port,id:'com.webos.app.hdmi'+port}));
    if (current !== revision) return;
    ports.sort((a,b) => portNumber(a)-portNumber(b));
    const key = ports.map(port => port.id + '|' + portNumber(port) + '|' + (port.title || '')).join('\n');
    if (key !== inputsKey || inputsRow.children.length !== ports.length) {
      inputsKey = key;
      const fragment=document.createDocumentFragment();
      for (const port of ports) {
        const tile = document.createElement('button');
        tile.dataset.id = port.id;
        tile.dataset.kind = 'input';
        const title = 'HDMI ' + portNumber(port);
        const name = String(port.title || '').replace(/^HDMI\s*\d+\s*[-:–]?\s*/i,'');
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
      inputsRow.replaceChildren(fragment);
    }
    if (!ports.length) forgetCatalogue();
    updateInputTheme();
    label.textContent = ports.length ? '← →  SELECT   •   OK TO CONNECT' : 'No visible HDMI inputs • Press Up or OK to return';
    const port = Number(tvValue('port').slice(-1));
    // Move to the preferred input only if the remote has not gone somewhere else meanwhile.
    const waiting = document.activeElement;
    if (!waits || waiting === switcher || waiting === document.body || !waiting)
      (inputsRow.querySelector('[data-port="' + port + '"]') || inputsRow.firstElementChild || switcher).focus();
  } catch {
    if (current !== revision) return;
    inputsRow.replaceChildren();
    inputsKey = '';
    label.textContent = 'Inputs unavailable • Press Up or OK to return';
    // The old tiles are gone, so give OK something to answer: the Home control.
    switcher.focus();
  }
}
switcher.onclick = () => main.classList.contains('inputs') ? restore() : showInputs();

// Last Seen on Camera: the last four things opened from the launcher, listed under the clock, newest on CAM 1.
// Each sighting keeps the id, kind and name of the button that opened it, so a row reopens it
// through the same routing (Paramount+ resolver, HDMI 2 port lookup, live inputs).
const seenBox = document.querySelector('#seen'), upHint = document.querySelector('#cams');
const recentKey = 'recent', recentMax = 4;
let seenKey = null;
function validSighting(entry) {
  return !!entry && typeof entry.id === 'string' && !!entry.id && entry.id.length < 200 &&
    typeof entry.title === 'string' && !!entry.title.trim() && Number.isFinite(entry.at) &&
    (entry.kind === undefined || entry.kind === 'app' || entry.kind === 'input');
}
function sightings(value = preference(recentKey)) {
  try {
    const list = JSON.parse(value || '[]');
    return Array.isArray(list) ? list.filter(validSighting).slice(0, recentMax) : [];
  } catch { return []; }
}
function noteSighting(button) {
  const id = button.dataset.id;
  if (!id || id === 'library' || id === 'back' || id === homeId || id === ownId) return;
  const title = String(button.dataset.title || button.getAttribute('aria-label') || button.textContent || '').trim().slice(0, 60);
  if (!title) return;
  const entry = {id, title, at:Date.now()};
  if (button.dataset.kind === 'app' || button.dataset.kind === 'input') entry.kind = button.dataset.kind;
  savePreference(recentKey, JSON.stringify([entry, ...sightings().filter(item => item.id !== id)].slice(0, recentMax)));
  renderSeen();
}
function sightingTime(at) {
  const when = new Date(at), now = new Date();
  const twelve = tvValue('clock') !== '24 hour';
  const h = when.getHours(), min = String(when.getMinutes()).padStart(2, '0');
  const time = twelve ? (h % 12 || 12) + ':' + min + (h < 12 ? ' AM' : ' PM') : String(h).padStart(2, '0') + ':' + min;
  if (when.toDateString() === now.toDateString()) return time;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (when.toDateString() === yesterday.toDateString()) return 'YESTERDAY';
  return ['SUN','MON','TUE','WED','THU','FRI','SAT'][when.getDay()] + ' ' + (when.getMonth() + 1) + '/' + when.getDate();
}
function seenRows() { return Array.from(seenBox.querySelectorAll('button')); }
// Rebuilds the rows only when the list, the shift or one of the times changes.
function renderSeen() {
  const list = sightings().map(entry => ({...entry, seen:sightingTime(entry.at)}));
  const night = main.classList.contains('night');
  const key = night + JSON.stringify(list.map(({id, kind, title, seen}) => [id, kind, title, seen]));
  if (key === seenKey) return;
  seenKey = key;
  const focused = seenBox.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  const rows = list.map((entry, slot) => {
    const row = document.createElement('button');
    row.tabIndex = -1;
    row.dataset.id = entry.id;
    if (entry.kind) row.dataset.kind = entry.kind;
    row.dataset.title = entry.title;
    const cam = document.createElement('i');
    cam.textContent = 'CAM ' + (slot + 1);
    const name = document.createElement('b');
    name.textContent = entry.title;
    const seen = document.createElement('span');
    seen.textContent = entry.seen;
    row.append(cam, name, seen);
    row.setAttribute('aria-label', 'Camera ' + (slot + 1) + ' • ' + entry.title + ' • last seen ' + entry.seen);
    row.onclick = () => activate(row);
    row.onpointermove = () => { if (document.activeElement !== row) row.focus(still); };
    return row;
  });
  const heading = document.createElement('small');
  heading.textContent = night ? 'LAST SEEN ON CAMERA' : 'CAMERA REPLAY';
  seenBox.replaceChildren(heading, ...rows);
  seenBox.hidden = !rows.length;
  main.classList.toggle('seen', rows.length > 0);
  upHint.textContent = rows.length ? '▲ CAMERAS' : '▲ SETTINGS';
  if (focused) (rows.find(row => row.dataset.id === focused) || rows[0] || selected).focus(still);
}
seenBox.addEventListener('focusin', event => {
  const row = event.target.closest('button');
  if (row) label.textContent = row.dataset.title;
  if (!message.hidden) message.hidden = true;
});
// Up from the cabinets: into the list when it has rows, else straight to Settings.
function enterSeen() {
  const rows = seenRows();
  if (rows.length) rows[0].focus(still);
  else settings.click();
}
upHint.onclick = () => enterSeen();
document.addEventListener('DOMContentLoaded', renderSeen, {once:true});
const gallery = document.querySelector('#gallery');
const tour = document.querySelector('#tour');
const nextPrint = document.querySelector('#nextPrint');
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
}
function leaveTour() {
  gallery.close();
  selected.focus(still);
}
function showPost(index) {
  if (busy || options.open || gallery.open || main.classList.contains('library')) return;
  post = index;
  displayPost(0);
  showDialog(gallery, nextPrint);
}
tour.onclick = () => showPost(Number(tour.dataset.print));
document.querySelector('#east').onclick = e => showPost(Number(e.currentTarget.dataset.print));
document.querySelector('#previousPrint').onclick = () => displayPost(-1);
nextPrint.onclick = () => displayPost(1);
document.querySelector('#closeGallery').onclick = leaveTour;
gallery.oncancel = event => { event.preventDefault(); leaveTour(); };
const options = document.querySelector('#options');
const settings = document.querySelector('#settings');
const choices = Array.from(options.querySelectorAll('button'));
function applyRoom(room) {
  main.classList.toggle('night', room === 'night');
  window.office?.updateWall();
  if (main.classList.contains('inputs')) updateInputTheme();
  if (seenKey !== null) renderSeen();
  for (const button of choices) {
    if (button.dataset.room) button.setAttribute('aria-pressed', String(room === button.dataset.room));
  }
}
// Glasshouse storage survives a cold boot even when webOS clears localStorage.
const preferences = new Map();
// Local reads must not mask late Glasshouse settings.
const localReads = new Map();
const storage = glass?.storage;
function currentPreference(key, value) {
  if (key === 'lastDock' && value === 'com.webos.app.livetv') return 'paramount-plus';
  if (key === 'tv:start' && value === 'Live TV') return 'Paramount+';
  if (key === 'lastDock' && value === 'mlb') return nxeId;
  if (key === 'tv:start' && value === 'MLB') return 'Rays NXE';
  return value;
}
function preference(key) {
  if (preferences.has(key)) return preferences.get(key);
  if (!localReads.has(key)) {
    try { localReads.set(key,currentPreference(key,localStorage.getItem(key))); } catch { return null; }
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
    settleTimer = setTimeout(flushPreferences, 250);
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
  const previousSort = tvValue('sort');
  // Never undo a selection made while the bridge was starting.
  for (const [key,storedValue] of Object.entries(values)) {
    if (preferences.has(key)) continue;
    const value = currentPreference(key,storedValue);
    if (key === 'arcadeRoom' && ['classic','night'].includes(value)) applyRoom(value);
    else if (office.valid(key,value)) { /* validated TV preferences */ }
    else if (key === 'attract' && !['on','off'].includes(value)) continue;
    else if (key === recentKey) { if (typeof value !== 'string' || !sightings(value).length) continue; }
    else if (key !== 'attract' && (!key.startsWith('cabinet:') || !Number.isInteger(Number(value)) || !themes[Number(value)])) continue;
    preferences.set(key,value);
    try { localStorage.setItem(key,value); } catch {}
  }
  office.sync(true);
  syncMotion();
  renderSeen();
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

function openSettings(target) {
  if (busy || options.open || main.classList.contains('library')) return;
  message.hidden = true;
  showDialog(options, target || options.querySelector('[aria-pressed=true]'));
  // The shift can only be changed in here: let the idle warm-up prepare the other shift's art now.
  if (!otherShiftWanted) { otherShiftWanted = true; scheduleWarm(); }
}
settings.onclick = () => openSettings();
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
const titleOrder = new Intl.Collator();
function buildLibrary(apps) {
  const visible = apps.filter(eligibleApp);
  const sort = tvValue('sort');
  // One shared collator: the same order as localeCompare without rebuilding it for every comparison.
  if (sort !== 'Default' || !glass) visible.sort((a,b) => titleOrder.compare(a.title, b.title) * (sort === 'Z–A' ? -1 : 1));
  return visible.length ? visible.map(cabinet) : null;
}
// Prepare menus while the TV is idle: the app list and its cabinets, then fonts and art, one item at a time.
// Each item waits until the remote has been quiet for warmIdleMs and the browser reports an idle
// period, and the check repeats before every item, so preparation never sits in front of a key press.
// The focused cabinet's screen loop goes first. A cold first open otherwise waits for the system
// service, then lays the row out twice as fonts and screens arrive.
const cabinetFonts = ['Scratch','Street','Block','Race','Deco','Nord','Boost','Orbit','Eclipse','Battle','Ops','Hardline'];
const menuFonts = ['Orbitron','Rajdhani','Creepster','Nosifer','Pixel','Score'];
const warmArt = [];
const warmed = new Set();
const warmIdleMs = 700;
let warmTimer = 0, warming = false;
let lastMenuInput = -Infinity;
function noteMenuInput() {
  lastMenuInput = performance.now();
}
function scheduleWarm(delay = 1500) {
  clearTimeout(warmTimer);
  warmTimer = setTimeout(() => {
    if (window.requestIdleCallback) requestIdleCallback(warm, {timeout:2000});
    else warm();
  }, delay);
}
function decodeArt(file) {
  const image = new Image();
  image.src = file;
  warmArt.push(image);
  return image.decode();
}
function wantsLibrary() {
  return !library && performance.now() >= libraryRetryAt && !busy && !main.classList.contains('library') && !panels.some(panel=>panel.open) &&
    (glass || window.PalmServiceBridge);
}
function nextWarmJob() {
  const shift = main.classList.contains('night') ? 'n' : 'd', other = shift === 'n' ? 'd' : 'n';
  const focus = dock.indexOf(selected);
  const art = [];
  // Screen loops play only with Attract on. With it off they are never shown, so skip their decodes.
  const loops = preference('attract') !== 'off';
  if (focus >= 0 && loops) art.push('front-' + shift + focus + '.gif');
  art.push('#library');
  for (const family of cabinetFonts) art.push('font:' + family);
  // Every web font that finishes loading restyles the whole document, hidden rows included, which
  // discards the rehearsal below. Load the (small) menu fonts first so the rehearsal survives.
  for (const family of menuFonts) art.push('font:' + family);
  art.push('#rehearse');
  art.push('party-room.webp', ...themes.map((_, i) => 'app-' + (shift === 'n' && i < 7 && i !== 3 ? 'n' : 'd') + i + '.webp'));
  if (matchMedia('(aspect-ratio:16/9)').matches) {
    art.push('hall-' + shift + '.webp', ...dock.map((_,i) => 'ring-' + i + '.webp'));
  } else art.push('room.webp','night.webp','mlb.webp','signal.webp');
  art.push(shift === 'n' ? 'blackout.webp' : 'diamond.webp', shift === 'n' ? 'feeds.webp' : '#portraits');
  if (loops) for (let i = 0; i < 8; i++) art.push('front-' + shift + i + '.gif');
  art.push('postcards.webp');
  // The other shift's art waits until Settings, the only place the shift changes, has been opened:
  // about 17 MiB of decoded images a session does not hold unless a flip is possible.
  if (otherShiftWanted) {
    art.push('hall-' + other + '.webp', ...[0,1,2,4,5,6].map(i => 'app-' + other + i + '.webp'));
    for (let i = 0; i < 8; i++) art.push('front-' + other + i + '.png');
    art.push(shift === 'n' ? 'diamond.webp' : 'blackout.webp', shift === 'n' ? '#portraits' : 'feeds.webp');
  }
  for (const key of art) {
    if (key === '#library') { if (wantsLibrary() && !warmed.has('#library-busy')) return key; continue; }
    if (key === '#rehearse') { if (library && rehearsed !== library && nav !== appsRow && !busy && !panels.some(panel=>panel.open)) return key; continue; }
    if (!warmed.has(key)) return key;
  }
  return null;
}
// Lay My Apps out once while it is still invisible, so its first open costs what later opens cost.
// The row's style does not depend on the screen shown, and content-visibility keeps the result.
let rehearsed = null, otherShiftWanted = false;
// A font that loads some other way later (first use in a dialog) also discards the rehearsal: lay the row out again at idle.
document.fonts.addEventListener('loadingdone', () => {
  if (rehearsed && nav !== appsRow) { rehearsed = null; scheduleWarm(); }
});
function rehearseLibrary() {
  rehearsed = library;
  if (shownLibrary !== library) {
    appsRow.replaceChildren(...library);
    shownLibrary = library;
  }
  appsRow.style.contentVisibility = 'visible';
  fitTitles(library);
  void appsRow.scrollWidth; // forces the style and layout pass that content-visibility then keeps
  appsRow.style.contentVisibility = '';
}
function runWarmJob(key) {
  if (key === '#rehearse') { rehearseLibrary(); return Promise.resolve(); }
  if (key === '#library') {
    warmed.add('#library-busy');
    const job = catalogue();
    // An empty or failed list is not asked for again until it expires or the TV reports a change.
    const later = () => { libraryRetryAt = performance.now() + 15000; };
    return job.then(apps => {
      if (job !== catalogueCache) return;
      if (!covered && !document.hidden && wantsLibrary()) library = buildLibrary(apps);
      if (!library) later();
    }, later).finally(() => warmed.delete('#library-busy'));
  }
  warmed.add(key);
  if (key === '#portraits') {
    for (let slot = 0; slot < 4; slot++) if (!sprites.has(slot)) sprites.set(slot, playerPortrait(slot + 1));
    return Promise.resolve();
  }
  if (key.startsWith('font:')) return document.fonts.load('1em ' + key.slice(5));
  return decodeArt(key);
}
function warm() {
  if (warming || document.hidden || covered) return;
  const remaining = warmIdleMs - (performance.now() - lastMenuInput);
  if (remaining > 0 || navigator.scheduling?.isInputPending?.()) {
    scheduleWarm(Math.max(remaining, 50));
    return;
  }
  const key = nextWarmJob();
  if (!key) return;
  warming = true;
  runWarmJob(key).catch(() => {}).finally(() => {
    warming = false;
    scheduleWarm(0);
  });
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
      notice('Loading apps…');
      const apps = await catalogue();
      if (current !== revision) return;
      library = buildLibrary(apps);
      if (!library) { forgetCatalogue(); return notice('No visible apps'); }
      showLibrary();
    } else if (await launch(button) !== false && current === revision) noteSighting(button);
  } catch {
    if (current!==revision) return;
    forgetCatalogue();
    if (id === nxeId) return notice('Could not open Rays NXE • Check that the dashboard app is installed');
    if (id === iptvId) return notice('Could not open Glasshouse IPTV • Check the IPTV app and channel lineup');
    notice(id === 'library' ? 'App list unavailable. Try LG Home.' : 'Could not launch ' + (button.getAttribute('aria-label') || button.textContent));
  } finally { if (current===revision) busy = false; }
}
const onRowFocus = event => {
  const item = event.target;
  if (item.dataset.theme) {
    activeCabinet = item;
    if (tvValue('remember') === 'On') savePreference('lastApp', item.dataset.id);
  }
  window.office?.focused(item);
  if (dock.includes(item)) selected = item;
  else if (item.dataset.kind === 'input') lastInput = item;
  if (!main.classList.contains('inputs')) label.textContent = item.getAttribute('aria-label') || item.textContent;
  if (!message.hidden) message.hidden = true;
};
const onRowPointer = event => {
  const item=event.target.closest('button');
  if (item && item!==document.activeElement) focusHome(item);
};
const onRowClick = event => {
  const item = event.target.closest('button');
  if (item) activate(item);
};
for (const row of navRows) {
  row.addEventListener('focusin', onRowFocus);
  row.onpointermove = onRowPointer;
  row.onclick = onRowClick;
}
document.onkeydown = event => {
  const code = event.keyCode;
  if (event.repeat && (code === 27 || code === 461)) {
    event.preventDefault();
    return;
  }
  if (office.key(event)) return;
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
  // The camera list under the clock: Up and Down move through it, Up past the top opens Settings
  // above the clock; Down past the bottom, Left, Right and Back return to the cabinet.
  if (seenBox.contains(document.activeElement) && !main.classList.contains('library')) {
    if ([37,38,39,40,27,461].includes(code)) {
      event.preventDefault();
      const rows = seenRows(), index = rows.indexOf(document.activeElement);
      if (code === 38) { if (index > 0) rows[index - 1].focus(still); else if (!event.repeat) settings.click(); }
      else if (code === 40 && index < rows.length - 1) rows[index + 1].focus(still);
      else if (!event.repeat) selected.focus(still); // a held key stops at the edge rather than running on into the row
      return;
    }
    if (code === 405 && !event.repeat) { event.preventDefault(); settings.click(); return; }
    if (code === 13 && event.repeat) { event.preventDefault(); return; }
    if (code !== 406) return;
  }
  // Home: Up enters the camera list (or opens Settings when it is empty), Yellow opens Settings.
  if ((code === 38 || code === 405) && !main.classList.contains('library')) {
    event.preventDefault();
    if (!event.repeat) code === 38 ? enterSeen() : settings.click();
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
  const items = nav.children;
  const index = Array.prototype.indexOf.call(items,document.activeElement);
  if (index < 0) {
    // Focus is outside the row (Settings shortcut, Home control, or the pointer left it).
    // The first arrow returns to the last selection in this row, else to the end it points from.
    const last = main.classList.contains('inputs') ? lastInput : main.classList.contains('library') ? activeCabinet : selected;
    return focusHome(last && last.parentNode === nav ? last : items[delta > 0 ? 0 : items.length - 1]);
  }
  const next = index + delta;
  focusHome(items[tvValue('wrap') === 'On' ? (next+items.length)%items.length : Math.max(0,Math.min(items.length-1,next))]);
};
document.addEventListener('webOSRelaunch', () => { library = null; forgetCatalogue(); restore(); scheduleWarm(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushPreferences();
  else { forgetCatalogue(); renderSeen(); } // "9:42 PM" becomes "YESTERDAY" overnight
  if (!document.hidden && !main.classList.contains('library')) {
    library = null;
    scheduleWarm();
  }
});
window.addEventListener('pagehide', flushPreferences);
// Ask the TV for the app list at launch: the request costs the page nothing while it waits,
// so an early My Apps press does not wait for the system service. Building cabinets stays idle work.
window.addEventListener('load', () => {
  if (glass || window.PalmServiceBridge) catalogue().catch(() => {});
  scheduleWarm(600);
}, {once:true});
