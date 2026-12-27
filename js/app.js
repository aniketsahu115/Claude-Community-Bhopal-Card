import { EVENT_TYPES, typeByKey, eventLabel } from './events.js';
import { LAYOUTS, LAYOUT_ORDER } from './layouts.js';
import { drawCard, dragToPan } from './render.js';
import { loadIcons } from './icons.js';
import { PLATFORMS } from './platforms.js';

const $ = (id) => document.getElementById(id);
const canvas = $('card');
const ctx = canvas.getContext('2d');

const EVENT_FIELDS = ['city', 'title', 'subtitle', 'date', 'venue', 'partner', 'luma'];
const PERSON_FIELDS = ['name', 'platform', 'handle', 'role'];
const STORE_KEY = 'cc-attendee-card:person';

// host.html sets data-mode="host"; index.html is the attendee card.
const HOSTING = document.body.dataset.mode === 'host';

const state = {
  hosting: HOSTING,
  size: 'landscape',
  type: EVENT_TYPES[0],
  name: '', platform: '', handle: '', role: '',
  city: '', title: '', subtitle: '', date: '', venue: '', partner: '', luma: '',
  photo: null, photoId: 0, zoom: 1, panX: 0, panY: 0, mono: true,
};
let icons = {};
let ready = false;

// ---------- fonts & assets ----------

async function loadFonts() {
  const faces = [
    new FontFace('CC Serif', 'url(assets/fonts/AnthropicSerifDisplay-Light-Static.otf)'),
    new FontFace('CC Sans', 'url(assets/fonts/AnthropicSansDisplay-Semibold-Static.otf)'),
  ];
  await Promise.all(faces.map(async (f) => document.fonts.add(await f.load())));
}

// ---------- render ----------

let raf = 0;
function render() {
  if (!ready) return;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => {
    const L = LAYOUTS[state.size];
    if (canvas.width !== L.W || canvas.height !== L.H) { canvas.width = L.W; canvas.height = L.H; }
    drawCard(ctx, L, state, icons);
    updateHostLink();
  });
}

function renderTo(sizeKey) {
  const L = LAYOUTS[sizeKey];
  const c = document.createElement('canvas');
  c.width = L.W; c.height = L.H;
  drawCard(c.getContext('2d'), L, state, icons);
  return c;
}

// ---------- UI construction ----------

function buildSizes() {
  const wrap = $('sizes');
  for (const k of LAYOUT_ORDER) {
    const L = LAYOUTS[k];
    const b = document.createElement('button');
    b.type = 'button';
    b.role = 'tab';
    b.dataset.size = k;
    b.innerHTML = `${L.name} <small>${L.W}×${L.H}</small>`;
    b.title = L.hint;
    b.addEventListener('click', () => { state.size = k; syncSizes(); render(); });
    wrap.appendChild(b);
  }
  syncSizes();
}
function syncSizes() {
  for (const b of $('sizes').children) b.setAttribute('aria-selected', String(b.dataset.size === state.size));
}

function buildTypes() {
  const wrap = $('types');
  for (const t of EVENT_TYPES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'type';
    b.role = 'radio';
    b.dataset.type = t.key;
    const ic = document.createElement('canvas');
    ic.width = 108; ic.height = 108;
    const icon = icons[t.key];
    if (icon) {
      const s = 96 / Math.max(icon.width, icon.height);
      const g = ic.getContext('2d');
      g.drawImage(icon, (108 - icon.width * s) / 2, (108 - icon.height * s) / 2, icon.width * s, icon.height * s);
    }
    b.append(ic, document.createTextNode(t.name));
    b.addEventListener('click', () => { state.type = t; syncTypes(); render(); });
    wrap.appendChild(b);
  }
  syncTypes();
}
function syncTypes() {
  for (const b of $('types').children) b.setAttribute('aria-checked', String(b.dataset.type === state.type.key));
}

// ---------- form fields ----------

function bindFields() {
  for (const p of PLATFORMS) $('platform').add(new Option(p.name, p.key));
  for (const f of [...EVENT_FIELDS, ...PERSON_FIELDS]) {
    const el = $(f);
    el.value = state[f];
    el.addEventListener('input', () => {
      state[f] = el.value.trim();
      if (PERSON_FIELDS.includes(f)) savePerson();
      render();
    });
  }
}

function savePerson() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(PERSON_FIELDS.map((f) => [f, state[f]]))));
  } catch { /* private mode */ }
}
function loadPerson() {
  try {
    const p = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    for (const f of PERSON_FIELDS) if (typeof p[f] === 'string') state[f] = p[f];
  } catch { /* ignore */ }
}

// ---------- URL prefill (host links) ----------

const PARAM = { type: 'type', city: 'city', title: 'title', subtitle: 'sub', date: 'date', venue: 'venue', partner: 'partner', luma: 'luma' };

function readParams() {
  const q = new URLSearchParams(location.search);
  let any = false;
  if (q.has('type')) { state.type = typeByKey(q.get('type')); any = true; }
  for (const f of EVENT_FIELDS) {
    if (q.has(PARAM[f])) { state[f] = q.get(PARAM[f]).slice(0, 120); any = true; }
  }
  if (q.has('size') && LAYOUTS[q.get('size')]) state.size = q.get('size');
  return any && !HOSTING && q.get('lock') !== '0';
}

function setLocked(locked) {
  $('lockedNote').hidden = !locked;
  for (const f of EVENT_FIELDS) $(f).disabled = locked;
  for (const b of $('types').children) b.disabled = locked;
}

function updateHostLink() {
  const q = new URLSearchParams();
  q.set('type', state.type.key);
  for (const f of EVENT_FIELDS) if (state[f]) q.set(PARAM[f], state[f]);
  // Always points at the attendee page, also when copied from host.html.
  $('hostLink').value = `${new URL('./', location.href).href}?${q.toString()}`;
}

// ---------- photo ----------

function setPhoto(file) {
  if (!file || !file.type.startsWith('image/')) { toast('Please choose an image file.'); return; }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    state.photo = img;
    state.photoId++;
    state.zoom = 1; state.panX = 0; state.panY = 0;
    $('zoom').value = 1;
    $('photoTools').hidden = false;
    $('dragHint').hidden = false;
    canvas.classList.add('can-drag');
    render();
  };
  img.onerror = () => toast('That image could not be read. Try a JPG or PNG.');
  img.src = url;
}

function bindPhoto() {
  $('photo').addEventListener('change', (e) => setPhoto(e.target.files[0]));
  const drop = $('photoDrop');
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => setPhoto(e.dataTransfer.files[0]));

  $('zoom').addEventListener('input', (e) => { state.zoom = +e.target.value; clampPan(); render(); });
  $('mono').addEventListener('change', (e) => { state.mono = e.target.checked; render(); });
  $('removePhoto').addEventListener('click', () => {
    state.photo = null;
    $('photo').value = '';
    $('photoTools').hidden = true;
    $('dragHint').hidden = true;
    canvas.classList.remove('can-drag');
    render();
  });

  // Drag on the preview pans the photo inside its frame.
  let last = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.photo) return;
    last = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!last) return;
    const k = canvas.width / canvas.getBoundingClientRect().width;
    const d = dragToPan(LAYOUTS[state.size], state, (e.clientX - last.x) * k, (e.clientY - last.y) * k);
    state.panX += d.panX; state.panY += d.panY;
    clampPan();
    last = { x: e.clientX, y: e.clientY };
    render();
  });
  const end = () => { last = null; canvas.classList.remove('dragging'); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}
function clampPan() {
  state.panX = Math.max(-1, Math.min(1, state.panX));
  state.panY = Math.max(-1, Math.min(1, state.panY));
}

// ---------- export & share ----------

const slug = (s) => (s || 'attendee').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').slice(0, 40) || 'attendee';
const fileName = (size) => `claude-community-${HOSTING ? 'host-' : ''}${state.type.key}-${slug(state.name)}-${size}.png`;
const toBlob = (c) => new Promise((res) => c.toBlob(res, 'image/png'));

function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function caption() {
  const what = state.title || `Claude Community ${eventLabel(state.type, state.city).toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}`;
  const where = state.city ? ` in ${state.city}` : '';
  const when = state.date ? ` on ${state.date}` : '';
  const host = state.partner ? ` (Claude Community x ${state.partner})` : '';
  const link = state.luma ? `\n\nJoin me: ${state.luma}` : '';
  return `I’m ${HOSTING ? 'hosting' : 'attending'} ${what}${host}${where}${when}!${link}\n\n#ClaudeCommunity #Claude`;
}

async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
}

let toastTimer;
function toast(msg) {
  $('toast').textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 4000);
}

function bindActions() {
  $('download').addEventListener('click', async () => {
    downloadBlob(await toBlob(renderTo(state.size)), fileName(state.size));
  });
  $('downloadAll').addEventListener('click', async (e) => {
    e.target.disabled = true;
    for (const k of LAYOUT_ORDER) {
      downloadBlob(await toBlob(renderTo(k)), fileName(k));
      await new Promise((r) => setTimeout(r, 400));
    }
    e.target.disabled = false;
    toast('Downloaded 4 sizes.');
  });
  $('share').addEventListener('click', async () => {
    const blob = await toBlob(renderTo(state.size));
    const file = new File([blob], fileName(state.size), { type: 'image/png' });
    const text = caption();
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text }); } catch { /* cancelled */ }
      return;
    }
    downloadBlob(blob, file.name);
    toast((await copyText(text)) ? 'Card downloaded and caption copied. Paste it with your post.' : 'Card downloaded.');
  });
  $('copyCaption').addEventListener('click', async () => {
    toast((await copyText(caption())) ? 'Caption copied.' : caption());
  });
  $('copyLink').addEventListener('click', async () => {
    toast((await copyText($('hostLink').value)) ? 'Link copied.' : 'Select the link and copy it.');
  });
  $('unlock').addEventListener('click', () => setLocked(false));
}

// ---------- boot ----------

async function boot() {
  loadPerson();
  const locked = readParams();
  buildSizes();
  bindFields();
  bindPhoto();
  bindActions();
  try {
    [icons] = await Promise.all([loadIcons(EVENT_TYPES), loadFonts()]);
  } catch (err) {
    $('loading').textContent = 'Could not load the brand assets. Open this site over http(s), not as a local file.';
    console.error(err);
    return;
  }
  buildTypes();
  setLocked(locked);
  $('loading').remove();
  ready = true;
  render();
}

boot();
