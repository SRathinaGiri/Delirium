/* poster.js — a picture, a border and a title, at the size of a sheet of paper.
   compose() only counts in shares of the short side, so a small preview looks just like the print. */
const TAU = Math.PI * 2;
/* inches, the short side first */
export const SHEETS = { a4: ['A4', 8.27, 11.69], a3: ['A3', 11.69, 16.54], letter: ['Letter, 8.5 × 11 in', 8.5, 11], tabloid: ['Tabloid, 11 × 17 in', 11, 17], p1824: ['Poster, 18 × 24 in', 18, 24], square: ['Square, 12 × 12 in', 12, 12] };
export const FRAMES = { ornament: 'Ornament', gallery: 'White mat', night: 'Dark', none: 'No border' };
/* how many pixels a sheet gets, and how finely that prints */
export function sheet(id, wide, max, dpi = 300) { const [, a, b] = SHEETS[id] || SHEETS.a4, d = Math.min(dpi, Math.floor(max / b)), s = Math.round(a * d), l = Math.round(b * d); return { w: wide ? l : s, h: wide ? s : l, dpi: d }; }
/* where the picture goes on it */
export function layout(w, h, frame, title) {
  const u = Math.min(w, h), m = Math.round(u * ({ ornament: .085, gallery: .10, night: .06, none: 0 }[frame])), foot = title ? Math.round(u * ({ none: .11, ornament: .19 }[frame] || .125)) : m; return { u, m, foot, x: m, y: m, w: w - 2 * m, h: h - m - foot };
}
const mixed = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * k)).join() + ')'; };
/* o: { picture, frame, title, line, cols: the twenty colors of a palette, dark: its backdrop } */
export function compose(cv, o) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, { frame, cols } = o, L = layout(W, H, frame, o.title), { u, m } = L, light = frame === 'gallery', paper = light ? '#fbf8f1' : o.dark, gold = cols[13], ink = light ? '#1c1a18' : cols[11];
  g.fillStyle = paper; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(o.picture, L.x, L.y, L.w, L.h);
  const box = (d, w, c) => { g.strokeStyle = c; g.lineWidth = w * u; const k = d * u; g.strokeRect(L.x - k, L.y - k, L.w + 2 * k, L.h + 2 * k); }, dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  if (light) { box(.004, .0016, '#1c1a18'); box(.012, .0008, mixed('#1c1a18', '#fbf8f1', .45)); }
  if (frame === 'night') { box(.004, .002, gold); box(.011, .001, gold); }
  if (frame === 'ornament') {
    /* a flower: petals round a middle, ring by ring */
    const rose = (x, y, r, k, turn = 0) => { const c = i => cols[[5, 15, 7, 17, 9, 16, 6, 18, 8, 19][(k + i) % 10]]; dot(x, y, r, gold); dot(x, y, r * .93, c(0)); for (const [n, a, b, col, t] of [[12, .70, .20, c(1), 0], [12, .70, .10, cols[11], 0], [8, .40, .17, gold, .5], [8, .40, .10, c(3), .5]]) for (let i = 0; i < n; i++) { const q = turn + (i + t) / n * TAU; dot(x + Math.cos(q) * r * a, y + Math.sin(q) * r * a, r * b, col); } dot(x, y, r * .22, gold); dot(x, y, r * .15, c(2)); dot(x, y, r * .06, cols[11]); };
    const e = m * .16, band = m * .62; g.fillStyle = cols[0]; g.fillRect(e, e, W - 2 * e, H - 2 * e); g.fillStyle = paper; const i0 = e + band; g.fillRect(i0, i0, W - 2 * i0, H - 2 * i0); g.drawImage(o.picture, L.x, L.y, L.w, L.h);
    const run = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(l / (m * .62))) & ~1, dx = (x1 - x0) / n, dy = (y1 - y0) / n; for (let i = 1; i < n; i++) { const x = x0 + dx * i, y = y0 + dy * i; if (i % 2) { for (const s of [-1, 1]) { const px = dy / Math.hypot(dx, dy) * m * .14 * s, py = -dx / Math.hypot(dx, dy) * m * .14 * s; dot(x + px, y + py, m * .055, cols[11]); } dot(x, y, m * .125, gold); dot(x, y, m * .085, cols[15 + (i >> 1) % 5]); } else rose(x, y, m * .235, i / 2, i); } };
    const c = e + band / 2; run(c, c, W - c, c); run(c, H - c, W - c, H - c); run(c, c, c, H - c); run(W - c, c, W - c, H - c); for (const [x, y] of [[c, c], [W - c, c], [c, H - c], [W - c, H - c]]) { dot(x, y, m * .40, gold); rose(x, y, m * .37, 3, .26); }
    g.strokeStyle = gold; g.lineWidth = m * .035; g.strokeRect(e, e, W - 2 * e, H - 2 * e); g.strokeRect(i0, i0, W - 2 * i0, H - 2 * i0); box(.003, .0024, gold);
  }
  if (o.title) {
    const top = L.y + L.h, low = frame === 'ornament' ? H - m * .80 : H, mid = top + (low - top) * (o.line ? .43 : .52), space = L.w * .9; let z = u * .040; const say = (t, y, z, font, gap, c) => { g.font = font.replace('$', Math.round(z * 100) / 100 + 'px'); if ('letterSpacing' in g) g.letterSpacing = (z * gap).toFixed(2) + 'px'; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; return y == null ? g.measureText(t).width : g.fillText(t, W / 2 + z * gap / 2, y); };
    const F = '600 $ Georgia, "Times New Roman", serif', t = o.title.toUpperCase(), wide = say(t, null, z, F, .16, ink); if (wide > space) z *= space / wide; say(t, mid, z, F, .16, ink); if (o.line) { const y = mid + u * .034; let q = u * .0155; const f = 'italic $ Georgia, "Times New Roman", serif', k = say(o.line, null, q, f, .05, ink); if (k > space) q *= space / k; say(o.line, y, q, f, .05, light ? mixed('#1c1a18', '#fbf8f1', .35) : gold); }
    if ('letterSpacing' in g) g.letterSpacing = '0px';
  }
  return cv;
}
/* how large it is on paper is written into the file, so that it prints at that size */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n; });
export async function printable(blob, dpi) {
  const a = new Uint8Array(await blob.arrayBuffer()), v = new DataView(new ArrayBuffer(21)), n = Math.round(dpi / .0254); v.setUint32(0, 9); v.setUint32(4, 0x70485973); v.setUint32(8, n); v.setUint32(12, n); v.setUint8(16, 1); let c = ~0; for (let i = 4; i < 17; i++) c = TABLE[(c ^ v.getUint8(i)) & 255] ^ c >>> 8; v.setUint32(17, ~c >>> 0);
  return new Blob([a.subarray(0, 33), v.buffer, a.subarray(33)], { type: 'image/png' });      // right behind the first chunk, which is always 25 bytes long
}
