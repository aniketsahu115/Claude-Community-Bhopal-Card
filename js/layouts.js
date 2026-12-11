// One design adapted to four sizes. All values are in output pixels.
// badge: the attendee badge is designed at 500x700 and placed by its
//        top-centre (cx, top), with a scale and a tilt in degrees.
// deco:  a large copy of the event icon, decorative, allowed to bleed off the edge.

export const LAYOUTS = {
  landscape: {
    key: 'landscape', name: 'Landscape', hint: 'LinkedIn · X', W: 1200, H: 630,
    pad: 64, grid: 30,
    label: { y: 84, size: 17 },
    headline: { y: [206, 302], size: 100, maxW: 560 },
    info: { y: 360, maxW: 540, eyebrow: 16, title: 22, city: 54, meta: 19 },
    badge: { cx: 885, top: 46, scale: 0.8, rot: -3 },
    deco: null,
    footer: null,
  },
  portrait: {
    key: 'portrait', name: 'Portrait', hint: 'Instagram · LinkedIn feed', W: 1080, H: 1350,
    pad: 72, grid: 36,
    label: { y: 104, size: 20 },
    headline: { y: [250, 372], size: 124, maxW: 540 },
    info: { y: 470, maxW: 330, eyebrow: 17, title: 22, city: 58, meta: 20 },
    badge: { cx: 712, top: 440, scale: 0.98, rot: -3 },
    deco: { x: -30, y: 1010, size: 380 },
    footer: { y: 1290, size: 17 },
  },
  story: {
    key: 'story', name: 'Story', hint: 'Instagram · WhatsApp stories', W: 1080, H: 1920,
    pad: 72, grid: 40,
    label: { y: 200, size: 22 },
    headline: { y: [380, 532], size: 150, maxW: 560 },
    info: { y: 1500, maxW: 936, eyebrow: 22, title: 30, city: 92, meta: 28 },
    badge: { cx: 745, top: 620, scale: 1.12, rot: -3 },
    deco: { x: 30, y: 760, size: 330 },
    footer: { y: 1800, size: 20 },
  },
  square: {
    key: 'square', name: 'Square', hint: 'Any feed', W: 1080, H: 1080,
    pad: 64, grid: 36,
    label: { y: 86, size: 18 },
    headline: { y: [200, 296], size: 98, maxW: 520 },
    info: { y: 380, maxW: 430, eyebrow: 16, title: 21, city: 56, meta: 19 },
    badge: { cx: 775, top: 360, scale: 0.88, rot: -3 },
    deco: { x: -20, y: 790, size: 300 },
    footer: null,
  },
};

export const LAYOUT_ORDER = ['landscape', 'portrait', 'story', 'square'];
