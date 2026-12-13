// Shared drawing kit for the pixel pages: a 280-wide logical screen drawn at 3x, with the portfolio palette.
const S = 3;
const PAL = { BG: '#0f1012', PANEL: '#17191c', LINE: '#26282c', INK: '#ecedea', INK2: '#a4a7ad', GREEN: '#4cc38a' };
const F8 = '24px Silk', FT = '24px PS2P', FB = '30px Tiny';
function setup(W, H, opts = {}) {
  const pos = opts.pos || 'mid', sides = opts.sides || ['l', 'r'];
  const stage = document.getElementById('stage');
  stage.width = W * S; stage.height = H * S;
  const c = stage.getContext('2d');
  c.imageSmoothingEnabled = false;
  const api = {
    c, W, H,
    R(x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x) * S, Math.round(y) * S, w * S, h * S); },
    TX(str, x, y, font, col) { c.font = font; c.fillStyle = col; c.textBaseline = 'top'; c.fillText(str, Math.round(x) * S, Math.round(y) * S); },
    MW(str, font) { c.font = font; return c.measureText(str).width / S; },
    box(x, y, w, h, fill, edge) { api.R(x, y, w, h, fill); api.R(x + 1, y, w - 2, 1, edge); api.R(x + 1, y + h - 1, w - 2, 1, edge); api.R(x, y + 1, 1, h - 2, edge); api.R(x + w - 1, y + 1, 1, h - 2, edge); },
    // The outer frame of a strip that is one slice of a joined card: a line on top (the card's top edge, or the divider
    // above this section), side lines where asked, and a bottom line only on the last strip.
    frame() {
      api.R(0, 0, W, 1, PAL.LINE);
      if (sides.includes('l')) api.R(0, 0, 1, H, PAL.LINE);
      if (sides.includes('r')) api.R(W - 1, 0, 1, H, PAL.LINE);
      if (pos === 'last' || pos === 'only') api.R(0, H - 1, W, 1, PAL.LINE);
      c.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 2; y < H * S; y += 3) c.fillRect(0, y, W * S, 1);
    },
  };
  return api;
}
async function whenReady(fn) {
  await Promise.all([document.fonts.load('24px Silk'), document.fonts.load('24px PS2P'), document.fonts.load('30px Tiny')]);
  await document.fonts.ready;
  fn();
  window.ready = true;
}
const mirror = r => r + r.split('').reverse().join('');
const SPR = {
  ovat: { pal: { o: '#1b2a4e', b: '#5b8def', s: '#3e6bc4', h: '#a9c6ff', a: '#7cf5c4', d: '#16223f' },
    rows: ['.......a', '.......o', '..oooooo', '.obhhbbb', '.obbbbbb', 'oobddddd', 'oobdaadd', 'oobdaadd', '.obddddd', '.osbbbbb', '..oooooo', '.oobbbbb', 'obobhbbb', 'oo.obbbb', '...ossss', '...ooo.o'], blink: { 6: 'oobddddd' } },
  ovasearch: { pal: { o: '#2a1b52', b: '#8e6be8', s: '#6a49c2', h: '#c4b0fa', a: '#ffb23e', w: '#ffffff', p: '#1c1233' },
    rows: ['........', '.oo.....', '.obooooo', '.obbbbbb', '.oooooob', '.owwwwob', '.owppwoa', '.owppwoa', '.owwwwob', '.oooooob', '.obbhbhb', '.obhbhbh', '.osbhbhb', '..osssss', '...ooooo', '....aa..'], blink: { 5: '.ohhhhob', 6: '.ohhhhoa', 7: '.ooooooa', 8: '.ohhhhob' } },
  lisper: { pal: { o: '#0e3b36', b: '#2fbfa5', s: '#1e9482', h: '#8de8d4', a: '#ff8fa3', w: '#ffffff', p: '#0b2b27' },
    rows: ['..oo....', '.obbo...', '.obao...', '.obao...', '.obao...', '.obboooo', '.obhbbbb', '.obbbbbb', '.obwwbbb', '.obwpbbb', '.obbbbba', '.oabbbbo', '.obbbbbb', '..osbbbb', '...ossss', '....oooo'], blink: { 8: '.obbbbbb', 9: '.oboobbb' } },
};
function drawSprite(g, key, x0, y0, cell, { blink = false } = {}) {
  const d = SPR[key];
  d.rows.forEach((row, ry) => {
    if (blink && d.blink[ry]) row = d.blink[ry];
    const full = mirror(row);
    for (let x = 0; x < 16; x++) { const ch = full[x]; if (ch === '.') continue; g.R(x0 + x * cell, y0 + ry * cell, cell, cell, d.pal[ch]); }
  });
}

// OVAT's aura: a dithered purple glow that breathes, with four sparks orbiting it
const AURA = { deep: '#6a49c2', mid: '#a37bff', light: '#e0d4ff' };
function drawAuraOn(R, cx, cy, rx, ry, t, T) {
  const pulse = [1, 1.06, 1.12, 1.06][Math.floor(t / 0.5) % 4];
  const bay = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const ax = rx * pulse, ay = ry * pulse;
  for (let y = Math.floor(cy - ay); y <= Math.ceil(cy + ay); y++) for (let x = Math.floor(cx - ax); x <= Math.ceil(cx + ax); x++) {
    const d = Math.sqrt(Math.pow((x - cx) / ax, 2) + Math.pow((y - cy) / ay, 2)); if (d >= 1) continue;
    const lvl = 1 - d, th = bay[((y & 3) * 4) + (x & 3)] / 16;
    if (lvl > th * 0.9) R(x, y, 1, 1, lvl > 0.62 ? 'rgba(163,123,255,0.42)' : (lvl > 0.3 ? 'rgba(106,73,194,0.38)' : 'rgba(106,73,194,0.22)'));
  }
  for (let i = 0; i < 4; i++) {
    const a = 2 * Math.PI * (2 * t / T + i / 4);
    const px = cx + Math.cos(a) * (rx * 0.95), py = cy + Math.sin(a) * (ry * 0.55);
    R(px, py, 1, 1, AURA.light); R(px - Math.cos(a) * 2, py - Math.sin(a) * 1.2, 1, 1, AURA.mid);
  }
}

// ---- purple / dark blue glow used behind the text sections ----
const GLOW = ['#090c20', '#0c1232', '#111a52', '#182778', '#2a2c97', '#4a35b8', '#6a49d6'];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function glowBG(g, t, T, { fade = 7, amp = 1 } = {}) {
  const { W, H } = g;
  const blobs = [[0, 0.42, 0.30, 0.55, 1, 60], [0.33, 0.62, 0.35, 0.70, 2, 48], [0.66, 0.30, 0.28, 0.45, 1, 70]].map(([ph, ax, ay, a, k, r], i) => ({
    cx: W * (0.5 + ax * Math.cos(2 * Math.PI * (k * t / T + ph + i * 0.2))), cy: H * (0.5 + ay * Math.sin(2 * Math.PI * (k * t / T + ph * 1.7))), r: r + 10 * Math.sin(2 * Math.PI * (t / T + i / 3)), a }));
  for (let y = 0; y < H; y++) {
    const ef = Math.min(1, y / fade, (H - 1 - y) / fade);
    for (let x = 0; x < W; x++) {
      let v = 0.10; for (const b of blobs) { const d = Math.hypot((x - b.cx) * 0.8, (y - b.cy) * 1.5) / b.r; if (d < 1) v += b.a * (1 - d) * (1 - d); }
      const lvl = Math.min(GLOW.length - 1, Math.max(0, v * amp * ef * (GLOW.length - 1)) + BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5);
      g.R(x, y, 1, 1, GLOW[Math.max(0, Math.round(lvl))]);
    }
  }
}
function sparkles(g, t, T, n = 16, seed = 3) {
  let s = seed; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < n; i++) {
    const x = Math.floor(rnd() * g.W), y = 8 + Math.floor(rnd() * (g.H - 16)), k = 1 + Math.floor(rnd() * 3), p = rnd();
    const b = 0.5 + 0.5 * Math.sin(2 * Math.PI * (k * t / T + p));
    if (b > 0.72) g.R(x, y, 1, 1, '#e0d4ff'); else if (b > 0.45) g.R(x, y, 1, 1, '#7b6bd6');
  }
}
// wrap coloured text into lines; parts are [text, colour] pairs, returns lines of [text, colour, x] runs
function wrapRuns(g, parts, font, maxW) {
  const words = []; parts.forEach(([txt, col]) => txt.split(/(\s+)/).forEach(w => { if (w) words.push([w, col]); }));
  const lines = [[]]; let x = 0;
  for (const [w, col] of words) {
    const wd = g.MW(w, font);
    if (/^\s+$/.test(w)) { if (x > 0) { x += wd; lines[lines.length - 1].push([w, col, x - wd]); } continue; }
    if (x + wd > maxW && x > 0) { lines.push([]); x = 0; }
    lines[lines.length - 1].push([w, col, x]); x += wd;
  }
  return lines;
}
function drawRuns(g, lines, x0, y0, lh, font, shadow = '#070a1c') {
  lines.forEach((ln, i) => ln.forEach(([w, col, x]) => { g.TX(w, x0 + x + 1, y0 + i * lh + 1, font, shadow); g.TX(w, x0 + x, y0 + i * lh, font, col); }));
}
function emblem(g, x, y, shape, col) {
  const sh = { 0: ['..oooo..', '.oHHHHo.', 'oHHccHHo', 'oHcccHHo', 'oHcccHHo', 'oHHccHHo', '.oHHHHo.', '..oooo..'],
    1: ['...oo...', '..oHHo..', '.oHccHo.', 'oHcccHHo', 'oHcccHHo', '.oHccHo.', '..oHHo..', '...oo...'],
    2: ['..oooo..', '.oHHHHo.', 'oHcHHcHo', 'oHHccHHo', 'oHcHHcHo', 'oHHccHHo', '.oHHHHo.', '..oooo..'],
    3: ['oooooooo', 'oHHHHHHo', 'oHccccHo', 'oHcHHcHo', 'oHcHHcHo', '.oHccHo.', '..oHHo..', '...oo...'] }[shape];
  sh.forEach((row, ry) => [...row].forEach((ch, rx) => { if (ch === '.') return; g.R(x + rx, y + ry, 1, 1, ch === 'o' ? '#0f1012' : (ch === 'c' ? '#ffffff' : col)); }));
}
