/* picture.js — a picture of your own: read, made a fitting size, and kept in this browser only, so that it is still there
   next time. Nothing is ever sent anywhere. Until there is one, a flower with an eye in it stands in. */
const BASE = 'Delirium', SHELF = 'picture', KEY = 'mine';
const base = () => new Promise((ok, no) => { const q = indexedDB.open(BASE, 1); q.onupgradeneeded = () => q.result.createObjectStore(SHELF); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('busy')); });
const ask = async (how, fn) => { const db = await base(); try { return await new Promise((ok, no) => { const t = db.transaction(SHELF, how), q = fn(t.objectStore(SHELF)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error || new Error('no room')); }); } finally { db.close(); } };
const board = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
let count = 0;
export class Picture {
  /* most: the longest side that is kept */
  constructor(most) { this.most = most; this.mine = null; this.name = ''; this.id = 0; this.stand = null; }
  get own() { return !!this.mine; }
  get canvas() { return this.mine || (this.stand ||= flower(this.most > 1500 ? 1024 : 768)); }
  /* a file: whatever this browser can show */
  async load(file) {
    if (file.size > 80e6) throw new Error('That picture is bigger than 80 MB'); let c; try { c = await this.read(file); } catch { throw new Error('This browser cannot open that picture. Try a JPG or a PNG'); }
    this.mine = c; this.name = file.name || 'Your picture'; this.id = ++count;
    try { const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); await ask('readwrite', s => s.put({ blob, name: this.name }, KEY)); return true; } catch { return false; }      // false: it is there, but only for now
  }
  async read(blob) {
    const url = URL.createObjectURL(blob); try { const im = new Image(); im.src = url; await im.decode(); let w = im.naturalWidth || 1024, h = im.naturalHeight || 1024; const k = Math.min(1, this.most / Math.max(w, h)); w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k));
      const c = board(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#17131f'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); return c; } finally { URL.revokeObjectURL(url); }
  }
  /* the one from last time */
  async restore() { try { const q = await ask('readonly', s => s.get(KEY)); if (!q || !q.blob || this.mine) return false; const c = await this.read(q.blob); if (this.mine) return false; this.mine = c; this.name = q.name || ''; this.id = ++count; return true; } catch { return false; } }
  async forget() { this.mine = null; this.name = ''; this.id = ++count; try { await ask('readwrite', s => s.delete(KEY)); } catch { /* it was never kept */ } }
}
/* petals over petals, each shaded like a shell, round an eye */
function flower(n) {
  const c = board(n, n), g = c.getContext('2d', { willReadFrequently: true }), TAU = Math.PI * 2, m = n / 2; let f = g.createRadialGradient(m, m, 0, m, m, n * .75); f.addColorStop(0, '#24507e'); f.addColorStop(1, '#0c1a3a'); g.fillStyle = f; g.fillRect(0, 0, n, n);
  const petal = (r0, r1, w, a, A, B, C) => { g.save(); g.translate(m, m); g.rotate(a); const p = new Path2D(); p.moveTo(r0, 0); p.bezierCurveTo(r0 + (r1 - r0) * .3, -w, r1 - (r1 - r0) * .1, -w * .9, r1, 0); p.bezierCurveTo(r1 - (r1 - r0) * .1, w * .9, r0 + (r1 - r0) * .3, w, r0, 0); const q = g.createLinearGradient(r0, 0, r1, 0); q.addColorStop(0, A); q.addColorStop(.62, B); q.addColorStop(1, C); g.fillStyle = q; g.shadowColor = 'rgba(5,6,20,.8)'; g.shadowBlur = n * .018; g.fill(p); g.shadowBlur = 0; g.clip(p); g.lineWidth = n * .0035; for (let i = -4; i <= 4; i++) { g.strokeStyle = i % 2 ? 'rgba(255,244,214,.55)' : 'rgba(20,10,40,.45)'; g.beginPath(); g.moveTo(r0, 0); g.quadraticCurveTo((r0 + r1) / 2, w * i * .28, r1, 0); g.stroke(); } g.restore(); };
  /* small ones in the corners, so that four of them make a flower where the copies meet */
  const corner = (x, y) => { for (let k = 5; k > 0; k--) { g.beginPath(); g.arc(x, y, n * .052 * k, 0, TAU); g.fillStyle = ['#f6e7c0', '#d9483b', '#f0b440', '#1f8f8a', '#7a3b8f'][5 - k]; g.fill(); } }; for (const x of [0, n]) for (const y of [0, n]) corner(x, y);
  for (const [N, r0, r1, w, A, B, C, o] of [[18, .20, .52, .070, '#4a1c5c', '#b23a6e', '#f3a6a0', 0], [18, .16, .43, .062, '#7c2a18', '#e2662e', '#ffd58a', .5], [14, .13, .34, .060, '#0f4a52', '#1f9c94', '#d5f3df', 0], [12, .10, .25, .052, '#6a4310', '#e8b23a', '#fff6d2', .5]]) for (let i = 0; i < N; i++) petal(r0 * n, r1 * n, w * n, (i + o) / N * TAU, A, B, C);
  const disc = (r, col) => { g.beginPath(); g.arc(m, m, r * n, 0, TAU); g.fillStyle = col; g.fill(); }; f = g.createRadialGradient(m, m, n * .03, m, m, n * .13); f.addColorStop(0, '#ffe9a8'); f.addColorStop(.5, '#2f8fc0'); f.addColorStop(1, '#0d2c58'); disc(.142, '#fff7e2'); disc(.115, f); g.lineWidth = n * .003; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; g.strokeStyle = i % 2 ? 'rgba(255,255,255,.4)' : 'rgba(5,10,40,.4)'; g.beginPath(); g.moveTo(m + Math.cos(a) * n * .055, m + Math.sin(a) * n * .055); g.lineTo(m + Math.cos(a) * n * .108, m + Math.sin(a) * n * .108); g.stroke(); } disc(.052, '#080611'); g.beginPath(); g.arc(m - n * .03, m - n * .035, n * .018, 0, TAU); g.fillStyle = '#fff'; g.fill(); return c;
}
