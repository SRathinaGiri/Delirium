/* movies.js — movies made in one go, waiting to be watched. They stay in this browser until each one is kept or deleted, so a
   closed tab or a crash loses none of them. Nothing is ever sent anywhere. MIT, Brad Stefanov */
export const MOST = 5, SEEDS = 99999;
export const VARY = { all: 'Everything: a new look', any: 'Only the seed: random', up: 'Only the seed: one up', down: 'Only the seed: one down' };
/* seeds run in a ring: after the last comes the first */
export const seedAt = (s, i) => ((s - 1 + i) % SEEDS + SEEDS) % SEEDS + 1;
export const seedsOf = (how, s, n) => how === 'up' || how === 'down' ? Array.from({ length: n }, (_, i) => seedAt(s, how === 'up' ? i : -i)) : null;

const BASE = 'DeliriumMovies', SHELF = 'movies';
const base = () => new Promise((ok, no) => { const q = indexedDB.open(BASE, 1); q.onupgradeneeded = () => q.result.createObjectStore(SHELF, { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('busy')); });
const ask = async (how, fn) => { const db = await base(); try { return await new Promise((ok, no) => { const t = db.transaction(SHELF, how), q = fn(t.objectStore(SHELF)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error || new Error('no room')); }); } finally { db.close(); } };
const put = async m => { try { await ask('readwrite', s => s.put(m)); m.loose = false; } catch { m.loose = true; } };      // loose: it is there, but only while the page is open
const out = m => ask('readwrite', s => s.delete(m.id)).catch(() => {});

export class Reel {
  constructor() { this.list = []; this.bin = null; }
  get waiting() { return this.list.filter(m => !m.kept).length; }
  get room() { return MOST - this.waiting; }
  /* numbers go on from the movies that are still here */
  get next() { return Math.max(0, ...this.list.map(m => parseInt(m.name.slice(6)) || 0)) + 1; }
  get loose() { return this.list.some(m => m.loose && !m.kept); }
  async restore() { try { const L = await ask('readonly', s => s.getAll()); this.list = [...L.filter(m => m && m.blob && !this.list.some(x => x.id === m.id)).sort((a, b) => a.id - b.id), ...this.list]; } catch { /* nothing to be had here */ } return this.waiting; }
  async add(m) { m.id = Math.max(Date.now(), ...this.list.map(x => x.id + 1)); this.list.push(m); await put(m); }
  /* saved as a file: it stays in the window until it is closed, and needs no other home */
  kept(m) { m.kept = true; return out(m); }
  drop(m) { const i = this.list.indexOf(m); if (i < 0) return; this.list.splice(i, 1); this.bin = { m, i }; return out(m); }
  back() { const b = this.bin; if (!b) return null; this.bin = null; this.list.splice(b.i, 0, b.m); if (!b.m.kept) put(b.m); return b.m; }
  tidy() { this.list = this.list.filter(m => !m.kept); this.bin = null; }
}
