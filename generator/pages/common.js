// Shared drawing kit for the pixel pages: a 280-wide logical screen drawn at 3x, with the portfolio palette.
const S = 3;
const PAL = { BG: '#0f1012', PANEL: '#17191c', LINE: '#26282c', INK: '#ecedea', INK2: '#a4a7ad', GREEN: '#4cc38a' };
const F8 = '24px Silk', FT = '24px PS2P';
function setup(W, H) {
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
    frame() {
      api.R(0, 0, W, 1, PAL.LINE); api.R(0, H - 1, W, 1, PAL.LINE); api.R(0, 0, 1, H, PAL.LINE); api.R(W - 1, 0, 1, H, PAL.LINE);
      c.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 2; y < H * S; y += 3) c.fillRect(0, y, W * S, 1);
    },
  };
  return api;
}
async function whenReady(fn) {
  await Promise.all([document.fonts.load('24px Silk'), document.fonts.load('24px PS2P')]);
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
