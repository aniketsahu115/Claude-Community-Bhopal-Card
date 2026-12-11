// Pull the hand-drawn event icon out of each official brand plate, so the art
// is the kit's own and never redrawn.
//
// The plate is terracotta with a cream "CLAUDE COMMUNITY" arch, the ink icon
// and a cream label. Only the icon contains ink, so we keep every connected
// non-background region that touches an ink pixel. That keeps the icon and its
// cream fills, and drops the arch and the label. The terracotta inside the
// icon becomes transparent, with antialiased edges unmixed against the
// background.

const BG = [217, 119, 87];
const INK = [20, 20, 19];
const CREAM = [250, 249, 245];

const dist = (r, g, b, c) => Math.hypot(r - c[0], g - c[1], b - c[2]);
const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Could not load ' + src));
    img.src = src;
  });
}

export async function extractIcon(src) {
  const img = await loadImage(src);
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, W, H);

  const N = W * H;
  const fg = new Uint8Array(N);     // differs from the background
  const keep = new Uint8Array(N);   // part of an ink-bearing component
  const queue = new Int32Array(N);
  let qh = 0, qt = 0;

  for (let i = 0; i < N; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    if (dist(r, g, b, BG) > 36) fg[i] = 1;
    if (lum(r, g, b) < 70) { keep[i] = 1; queue[qt++] = i; } // ink seeds
  }
  // Flood-fill from the ink pixels through foreground pixels (8-connected).
  while (qh < qt) {
    const i = queue[qh++];
    const x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      const yy = y + dy;
      if (yy < 0 || yy >= H) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        if (xx < 0 || xx >= W) continue;
        const j = yy * W + xx;
        if (fg[j] && !keep[j]) { keep[j] = 1; queue[qt++] = j; }
      }
    }
  }
  // Grow by 2px to catch the soft antialiased edge, and find the bounding box.
  const grown = new Uint8Array(N);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!keep[y * W + x]) continue;
      for (let dy = -2; dy <= 2; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= H) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx;
          if (xx >= 0 && xx < W) grown[yy * W + xx] = 1;
        }
      }
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3);
  x1 = Math.min(W - 1, x1 + 3); y1 = Math.min(H - 1, y1 + 3);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;

  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const octx = out.getContext('2d');
  const od = octx.createImageData(w, h);
  const dInk = dist(...INK, BG), dCream = dist(...CREAM, BG), lBG = lum(...BG);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y + y0) * W + (x + x0);
      const o = (y * w + x) * 4;
      if (!grown[i]) continue;
      const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
      const d = dist(r, g, b, BG);
      const towardInk = lum(r, g, b) < lBG;
      let a = Math.min(1, d / (towardInk ? dInk : dCream));
      let col = [r, g, b];
      if (a < 0.92) { col = towardInk ? INK : CREAM; } else { a = 1; }
      if (a < 0.08) continue;
      od.data[o] = col[0]; od.data[o + 1] = col[1]; od.data[o + 2] = col[2];
      od.data[o + 3] = Math.round(a * 255);
    }
  }
  octx.putImageData(od, 0, 0);
  return out;
}

export async function loadIcons(types) {
  const entries = await Promise.all(types.map(async (t) => [t.key, await extractIcon(t.plate)]));
  return Object.fromEntries(entries);
}
