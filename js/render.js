import { BRAND, eventLabel } from './events.js';
import { sparkCanvas } from "./spark.js";
import { formatHandle } from './platforms.js';

const SERIF = '"CC Serif"';
const SANS = '"CC Sans"';
const BADGE_W = 500, BADGE_H = 700;
const PHOTO = { x: 28, y: 176, w: 196, h: 236 };

// ---------- text helpers ----------

function setFont(ctx, family, size) { ctx.font = `${size}px ${family}`; }

// Width of text with letter-spacing (tracking is in em).
function measure(ctx, text, size, tracking = 0) {
  if (!tracking) return ctx.measureText(text).width;
  let w = 0;
  for (const ch of text) w += ctx.measureText(ch).width;
  return w + tracking * size * (Array.from(text).length - 1);
}

// Draws text at baseline y. align: left | center | right.
function text(ctx, str, x, y, { family = SANS, size = 16, tracking = 0, align = 'left', color = BRAND.ink } = {}) {
  setFont(ctx, family, size);
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  const w = measure(ctx, str, size, tracking);
  let sx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  if (!tracking) { ctx.textAlign = 'left'; ctx.fillText(str, sx, y); return w; }
  ctx.textAlign = 'left';
  for (const ch of str) {
    ctx.fillText(ch, sx, y);
    sx += ctx.measureText(ch).width + tracking * size;
  }
  return w;
}

// Largest size <= max (and >= min) at which a single line fits maxW.
function fitSize(ctx, str, family, max, min, maxW, tracking = 0) {
  let s = max;
  while (s > min) {
    setFont(ctx, family, s);
    if (measure(ctx, str, s, tracking) <= maxW) break;
    s -= 1;
  }
  return s;
}

function wrap(ctx, str, maxW, size, tracking = 0) {
  const words = str.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (measure(ctx, t, size, tracking) <= maxW || !line) line = t;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
}

// Wraps to at most maxLines, shrinking from max toward min until it fits.
// Single words too long for the box also shrink the size.
function fitWrap(ctx, str, family, max, min, maxW, maxLines, tracking = 0) {
  for (let s = max; s >= min; s -= 1) {
    setFont(ctx, family, s);
    const lines = wrap(ctx, str, maxW, s, tracking);
    const widest = Math.max(...lines.map((l) => measure(ctx, l, s, tracking)));
    if (lines.length <= maxLines && widest <= maxW) return { size: s, lines };
  }
  setFont(ctx, family, min);
  return { size: min, lines: wrap(ctx, str, maxW, min, tracking).slice(0, maxLines) };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawIcon(ctx, icon, cx, cy, box) {
  if (!icon) return;
  const s = box / Math.max(icon.width, icon.height);
  const w = icon.width * s, h = icon.height * s;
  ctx.drawImage(icon, cx - w / 2, cy - h / 2, w, h);
}

// Claude spark + "CLAUDE COMMUNITY" lockup. The spark is sized to the cap height
// and sits before the text. Returns nothing; align is left or center.
const sparks = {};
const spark = (color) => (sparks[color] ||= sparkCanvas(color));
function lockup(ctx, str, x, y, { size, color, align = "left", maxW }) {
  const s = fitSize(ctx, str, SANS, size, 8, maxW - size * 2.5, 0.22);
  const mark = spark(color);
  const mh = s * 1.85, mw = (mark.width / mark.height) * mh, gap = s * 0.6;
  setFont(ctx, SANS, s);
  const total = mw + gap + measure(ctx, str, s, 0.22);
  const x0 = align === "center" ? x - total / 2 : x;
  ctx.drawImage(mark, x0, y - s * 0.36 - mh / 2, mw, mh);
  text(ctx, str, x0 + mw + gap, y, { size: s, tracking: 0.22, color });
}

function communityLabel(partner) {
  return partner ? `CLAUDE COMMUNITY x ${partner.toUpperCase()}` : 'CLAUDE COMMUNITY';
}

// ---------- photo ----------

// Cover-fits the photo into the window, applies zoom and pan, and converts to
// grayscale like the Speaker Spotlight template. Cached by its inputs.
const photoCache = new Map();
function photoCanvas(d, scale) {
  const pxW = Math.round(PHOTO.w * scale * 2), pxH = Math.round(PHOTO.h * scale * 2);
  const key = [d.photoId, d.zoom, d.panX, d.panY, d.mono, pxW, pxH].join('|');
  if (photoCache.has(key)) return photoCache.get(key);
  const img = d.photo;
  const c = document.createElement('canvas');
  c.width = pxW; c.height = pxH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const s = Math.max(pxW / img.naturalWidth, pxH / img.naturalHeight) * d.zoom;
  const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
  const sx = dw - pxW, sy = dh - pxH;
  const x = -(sx / 2) * (1 - d.panX), y = -(sy / 2) * (1 - d.panY);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x, y, dw, dh);
  if (d.mono) {
    const id = ctx.getImageData(0, 0, pxW, pxH);
    const p = id.data;
    for (let i = 0; i < p.length; i += 4) {
      // Luminance, with a gentle contrast lift so faces stay crisp.
      let v = 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
      v = Math.max(0, Math.min(255, (v - 128) * 1.08 + 128));
      p[i] = p[i + 1] = p[i + 2] = v;
    }
    ctx.putImageData(id, 0, 0);
  }
  if (photoCache.size > 24) photoCache.clear();
  photoCache.set(key, c);
  return c;
}

// Slack (in badge units) available for panning. app.js uses it to turn a drag into pan values.
export function photoSlack(d) {
  if (!d.photo) return { x: 0, y: 0 };
  const img = d.photo;
  const s = Math.max(PHOTO.w / img.naturalWidth, PHOTO.h / img.naturalHeight) * d.zoom;
  return { x: img.naturalWidth * s - PHOTO.w, y: img.naturalHeight * s - PHOTO.h };
}

function initials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

// ---------- badge ----------

function drawBadge(ctx, d, icon, scale) {
  const label = eventLabel(d.type, d.city);

  // Card
  ctx.save();
  roundRect(ctx, 0, 0, BADGE_W, BADGE_H, 24);
  ctx.fillStyle = BRAND.cream;
  ctx.fill();
  ctx.clip();

  // Header: community label + city
  const head = communityLabel(d.partner);
  lockup(ctx, head, 250, 80, { size: 15, color: BRAND.ink, align: "center", maxW: 440 });
  const city = d.city || 'Your City';
  const cs = fitSize(ctx, city, SERIF, 40, 22, 440);
  text(ctx, city, 250, 128, { family: SERIF, size: cs, align: 'center' });

  ctx.fillStyle = BRAND.ink;
  ctx.fillRect(28, 150, 444, 1.5);

  // Photo window
  if (d.photo) {
    ctx.drawImage(photoCanvas(d, scale), PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
  } else {
    ctx.fillStyle = BRAND.terracotta;
    ctx.fillRect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
    text(ctx, initials(d.name), PHOTO.x + PHOTO.w / 2, PHOTO.y + PHOTO.h / 2 + 30,
      { family: SERIF, size: 84, align: 'center', color: BRAND.cream });
  }
  ctx.strokeStyle = BRAND.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);

  // Name, handle, role
  const nx = 246, nw = 228;
  const nm = fitWrap(ctx, d.name || 'Your Name', SERIF, 44, 22, nw, 3);
  let y = PHOTO.y + nm.size * 0.86;
  for (const l of nm.lines) { text(ctx, l, nx, y, { family: SERIF, size: nm.size }); y += nm.size * 1.06; }
  y += 6;
  const { platform, handle } = formatHandle(d.platform, d.handle);
  if (handle) {
    // "LinkedIn · name" on one line, or on two when that would get too small.
    const one = platform ? `${platform} · ${handle}` : handle;
    setFont(ctx, SANS, 14);
    const split = platform && measure(ctx, one, 14) > nw;
    for (const l of split ? [platform, handle] : [one]) {
      const s = fitSize(ctx, l, SANS, 17, 9, nw);
      text(ctx, l, nx, y, { size: s });
      y += split && l === platform ? 21 : 26;
    }
  }
  if (d.role) {
    const r = fitWrap(ctx, d.role.toUpperCase(), SANS, 12, 10, nw, 3, 0.12);
    for (const l of r.lines) {
      if (y > PHOTO.y + PHOTO.h) break;
      text(ctx, l, nx, y, { size: r.size, tracking: 0.12 });
      y += r.size * 1.5;
    }
  }

  // ATTENDEE / HOST band
  const band = d.hosting ? 'HOST' : 'ATTENDEE';
  ctx.fillStyle = BRAND.ink;
  ctx.fillRect(0, 440, BADGE_W, 116);
  const as = fitSize(ctx, band, SANS, 84, 40, 440, 0.06);
  text(ctx, band, 250, 498 + as * 0.36, { size: as, tracking: 0.06, align: 'center', color: BRAND.cream });

  // Footer: icon tile, event label, subtitle/date
  roundRect(ctx, 28, 580, 96, 96, 14);
  ctx.fillStyle = BRAND.terracotta;
  ctx.fill();
  drawIcon(ctx, icon, 76, 628, 74);
  const fx = 146, fw = 326;
  const ls = fitSize(ctx, label, SANS, 22, 12, fw, 0.16);
  text(ctx, label, fx, 618, { size: ls, tracking: 0.16 });
  const sub = [d.subtitle, d.date].filter(Boolean).join(' · ');
  if (sub) {
    const ss = fitSize(ctx, sub, SANS, 17, 11, fw);
    text(ctx, sub, fx, 652, { size: ss });
  }
  ctx.restore();

  // Card outline
  roundRect(ctx, 0, 0, BADGE_W, BADGE_H, 24);
  ctx.strokeStyle = BRAND.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Lanyard slot
  roundRect(ctx, 205, 22, 90, 16, 8);
  ctx.fillStyle = BRAND.terracotta;
  ctx.fill();
  ctx.stroke();
}

// ---------- page-level blocks ----------

function drawGrid(ctx, L) {
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = BRAND.ink;
  for (let x = L.grid; x < L.W; x += L.grid) ctx.fillRect(x, 0, 1, L.H);
  for (let y = L.grid; y < L.H; y += L.grid) ctx.fillRect(0, y, L.W, 1);
  ctx.restore();
}

function drawInfo(ctx, L, d) {
  const { x = L.pad } = L.info;
  const I = L.info;
  let y = I.y;
  const label = eventLabel(d.type, d.city);
  const eyebrow = [label, d.subtitle && d.subtitle.toUpperCase()].filter(Boolean).join(' · ');
  const es = fitSize(ctx, eyebrow, SANS, I.eyebrow, 10, I.maxW, 0.2);
  text(ctx, eyebrow, x, y, { size: es, tracking: 0.2, color: BRAND.cream });
  y += I.eyebrow * 1.2;

  if (d.title) {
    const t = fitWrap(ctx, d.title.toUpperCase(), SANS, I.title, Math.round(I.title * 0.6), I.maxW, 2, 0.04);
    y += t.size * 0.9;
    for (const l of t.lines) { text(ctx, l, x, y, { size: t.size, tracking: 0.04 }); y += t.size * 1.25; }
    y -= t.size * 0.25;
  }

  const city = d.city || 'Your City';
  const c = fitWrap(ctx, city, SERIF, I.city, Math.round(I.city * 0.5), I.maxW, 2);
  y += c.size * 0.95;
  for (const l of c.lines) { text(ctx, l, x, y, { family: SERIF, size: c.size }); y += c.size * 1.02; }

  y += I.meta * 0.5;
  for (const m of [d.date, d.venue].filter(Boolean)) {
    const w = fitWrap(ctx, m, SANS, I.meta, Math.round(I.meta * 0.7), I.maxW, 2);
    for (const l of w.lines) { text(ctx, l, x, y, { size: w.size }); y += w.size * 1.35; }
  }
}

// ---------- main ----------

export function drawCard(ctx, L, d, icons) {
  const icon = icons[d.type.key];
  ctx.save();
  ctx.fillStyle = BRAND.terracotta;
  ctx.fillRect(0, 0, L.W, L.H);
  drawGrid(ctx, L);

  // Decorative icon, bleeding off the edge like the paisley in the reference card
  if (L.deco && icon) {
    const { x, y, size } = L.deco;
    drawIcon(ctx, icon, x + size / 2, y + size / 2, size);
  }

  // Top label
  const head = communityLabel(d.partner);
  lockup(ctx, head, L.pad, L.label.y, { size: L.label.size, color: BRAND.cream, maxW: L.W / 2 - L.pad + 60 });

  // Headline
  const lines = ['I’m', d.hosting ? 'hosting' : 'attending'];
  const hsz = Math.min(L.headline.size, fitSize(ctx, lines[1], SERIF, L.headline.size, 40, L.headline.maxW));
  lines.forEach((l, i) => text(ctx, l, L.pad - hsz * 0.04, L.headline.y[i], { family: SERIF, size: hsz }));

  drawInfo(ctx, L, d);

  // Footer link
  if (L.footer && d.luma) {
    const f = d.luma.replace(/^https?:\/\//, '').replace(/\/$/, '').toUpperCase();
    text(ctx, f, L.W - L.pad, L.footer.y, { size: L.footer.size, tracking: 0.2, align: 'right', color: BRAND.cream });
  }

  // Badge
  const { cx, top, scale, rot } = L.badge;
  ctx.save();
  ctx.translate(cx, top);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.translate(-BADGE_W / 2, 0);
  drawBadge(ctx, d, icon, scale);
  ctx.restore();
  // Lanyard strap and clip on top, holding the tilted badge
  drawClipOnly(ctx, L);

  ctx.restore();
}

function drawClipOnly(ctx, L) {
  const { cx, top, scale } = L.badge;
  const sw = 44 * scale;
  ctx.fillStyle = BRAND.ink;
  ctx.fillRect(cx - sw / 2, -10, sw, top + 14 * scale + 10);
  const cw = 64 * scale, ch = 40 * scale;
  roundRect(ctx, cx - cw / 2, top + 6 * scale, cw, ch, 10 * scale);
  ctx.fillStyle = BRAND.cream;
  ctx.fill();
  ctx.lineWidth = 2.5 * scale;
  ctx.strokeStyle = BRAND.ink;
  ctx.stroke();
  ctx.fillStyle = BRAND.ink;
  ctx.fillRect(cx - cw / 2 + 12 * scale, top + 22 * scale, cw - 24 * scale, 6 * scale);
}

// Maps a drag in output pixels to a pan delta for the photo.
export function dragToPan(L, d, dx, dy) {
  const slack = photoSlack(d);
  const s = L.badge.scale;
  return {
    panX: slack.x > 0.5 ? (2 * dx) / (slack.x * s) : 0,
    panY: slack.y > 0.5 ? (2 * dy) / (slack.y * s) : 0,
  };
}
