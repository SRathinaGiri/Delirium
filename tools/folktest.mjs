/* folktest — is everybody standing, walking and sitting on something, with whole legs?
   Builds every world without a browser, puts all of its triangles in a tree and feels for the ground under each person.
   node tools/folktest.mjs [stand|worlds] [-v] */
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return n(s.replace(/\\?v=.*$/,''),c)}
export async function load(u,c,n){return n(u,{...c,format:u.startsWith('file:')?'module':c.format})}`));
const { buildParts, PEOPLE } = await import('../engine/parts.js'), { HOSTS, libraryHost } = await import('../engine/host.js'), { grow } = await import('../engine/accrete.js'), { City } = await import('../engine/city.js'), { build, cast } = await import('../engine/bvh.js'), { SOLES } = await import('../engine/settle.js');
const what = process.argv.slice(2).filter(a => a[0] !== '-')[0] || 'stand', loud = process.argv.includes('-v'), lib = buildParts(), base = n => n.split('.')[0], isMan = n => PEOPLE.includes(base(n)); let bad = 0;
const S = { seed: 7, density: 1, depth: .5, size: 1, bare: 1, gears: 1, pipes: 1, greeble: 1, ribs: 3, stairs: 3, stairW: 1, chains: 1, rings: 2, ringR: 1, spheres: 1, skulls: 3, people: 1.5, gizmos: 1, fractals: 1, spirals: 1, critters: 0, plinth: true, coils: 3, coilSize: 1, curl: 1, escher: .6, base: 'auto', eyes: 6 };
/* where the feet are asked to be: two numbers in one, see people.js */
const foot = v => [Math.floor(v / 4096) / 1024 - 2, (v % 4096) / 1024 - 2];
export function check(g, host, times) {
  const P = [], tri = (m, D, i) => { for (const k of m.i) { const v = [m.v[k * 9], m.v[k * 9 + 1], m.v[k * 9 + 2]]; if (D) for (let r = 0; r < 3; r++) P.push(D[i + r * 4] * v[0] + D[i + r * 4 + 1] * v[1] + D[i + r * 4 + 2] * v[2] + D[i + r * 4 + 3]); else P.push(...v); } };
  if (host) tri(host.mesh); if (g.baked.i.length) tri(g.baked); for (const q of g.parts) if (!isMan(q.name) && lib[q.name] && !(q.data[18] || q.data[19])) for (let i = 0; i < q.n; i++) if (!q.data[i * 20 + 15]) tri(lib[q.name], q.data, i * 20);
  const n = P.length / 9, V = build(new Float32Array(P), new Uint32Array(n * 8), n), o = { walk: [0, 0, 0], still: [0, 0, 0], sit: [0, 0, 0], sites: {} };
  for (const t of times) { if (g.actors) g.pose(t, 1); for (const q of g.parts) if (isMan(q.name)) for (let i = 0; i < q.n; i++) {
    const D = q.data, k = i * 20; if (D[k + 15] || Math.hypot(D[k], D[k + 4], D[k + 8]) < 1e-3) continue; const col = c => [D[k + c], D[k + 4 + c], D[k + 8 + c]], X = col(0), Y = col(1), Z = col(2), T = col(3), s = Math.hypot(...Y), at = (x, y, z) => [0, 1, 2].map(j => T[j] + X[j] * x + Y[j] * y + Z[j] * z), dn = Y.map(v => -v / s);
    /* how far below a point the ground is, in heights of a person */
    const under = (p, far = 1) => { const d = cast(V, p, dn, far * s); return d < 0 ? 9 : d / s; }, clear = (a, b) => { const d = b.map((v, j) => v - a[j]), l = Math.hypot(...d); return cast(V, a, d.map(v => v / l), l * .97) < 0; };
    if (under(at(0, .3, 0), 3) > 5) { o.far = (o.far || 0) + 1; if (loud) console.log('    ground elsewhere', q.name, T.map(v => v.toFixed(2)).join()); continue; }          // its ground is another piece
    const pose = base(q.name); let kind, sunk = 0, off = 0; const note = []; let legs0 = null;
    if (pose === 'climb') continue; if (D[k + 19] !== 1 && t > times[0]) continue;
    if (pose === 'sit') { kind = 'sit'; for (const [x, z, y] of [[.07, .205, -.12], [-.08, .225, -.11]]) if (!clear(at(x, .10, z), at(x, y, z))) sunk = 1; if (under(at(0, .14, 0), .6) > .24) off = 1; }
    else if (D[k + 19] === 1) { kind = 'walk'; const legs = D[k + 16] ? [foot(D[k + 16]), foot(D[k + 17])] : (S1 => { const a = .42 * Math.sin(D[k + 18]); return [[.5 - .47 * Math.cos(a), .47 * Math.sin(a)], [.5 - .47 * Math.cos(a), -.47 * Math.sin(a)]]; })(); let least = 9; legs0 = legs; legs.forEach(([y, z], j) => { const x = j ? -.07 : .07, d = under(at(x, y + .22, z)) - (D[k + 16] ? .22 : .19); if (d < -.045) sunk = 1; least = Math.min(least, d); note.push(d.toFixed(2)); }); if (least > .07) off = 1; }
    else { kind = pose === 'rest' || pose === 'floor' ? 'sit' : 'still'; for (const [x, z] of SOLES[pose]) { const d = under(at(x, .22, z)) - .22; if (d < -.045) sunk = 1; if (d > .09) off = 1; note.push(d.toFixed(2)); } }
    if (sunk && kind === 'walk' && process.argv.includes('-w')) { const a = g.cast.find(a => a.part === q.name && a.i === i); console.log('     ', a.side ? 'side' : a.ups ? 'ups' : 'stroll', a.M ? 'M' : '', D[k + 18] / Math.PI, legs0.map(l => l.map(v => v.toFixed(2)).join('/')).join(' '), 's', s.toFixed(3)); }
    o[kind][0]++; o[kind][1] += sunk; o[kind][2] += off; if ((sunk || off) && loud) console.log('   ', q.name, i, 't=' + t, kind, note.join(' '), sunk ? 'sunk' : 'in the air', T.map(v => v.toFixed(2)).join());
  } } return o;
}
const say = (name, o) => { const pc = ([n, a, b]) => n ? `${n}: ${a} cut, ${b} in the air` : 'none'; const lim = ([n, a, b], k) => a > Math.max(1, n * k) || b > Math.max(1, n * k); const no = lim(o.walk, .06) || lim(o.still, .07) || lim(o.sit, .05); if (no) bad++; console.log((no ? 'FAIL ' : 'ok   ') + name.padEnd(12), 'walking', pc(o.walk).padEnd(32), 'standing', pc(o.still).padEnd(28), 'sitting', pc(o.sit), o.far ? '| ground elsewhere ' + o.far : ''); };
const T0 = [0, 1.37, 5.21, 9.83, 21.1];
if (what === 'stand') { const pick = process.argv.slice(3).filter(a => a[0] !== '-'); for (const k of pick.length ? pick : ['head', 'gateway', 'tower', 'triangle', 'tesseract', 'orb', 'terraces', 'knot']) { const h = libraryHost(k); say(k, check(grow(h, S), h, T0)); } }
else { const all = {}; let n = 0; const from = () => { const l = new Error().stack.split('\n').find(x => /engine\/(?!city)/.test(x)) || ''; return (/engine\/(\w+)/.exec(l) || [])[1] || 'city'; };
  const c = new City(), R = { upload(host, g, seed, own) { if (host) return { g }; const k = typeof own === 'string' ? own : from(); if (!g.parts.some(q => isMan(q.name))) return { g }; const o = check(g, g.host || null, T0); const a = all[k] ||= { walk: [0, 0, 0], still: [0, 0, 0], sit: [0, 0, 0] }; for (const j of ['walk', 'still', 'sit']) o[j].forEach((v, i) => a[j][i] += v); a.far = (a.far || 0) + (o.far || 0); if (loud && [...o.walk.slice(1), ...o.still.slice(1), ...o.sit.slice(1)].some(v => v)) console.log('  ^', k, n); n++; return { g }; } };
  await c.build(R, true, () => {}); const { rng } = await import('../engine/vec.js'); for (const [k, w] of Object.entries(c.own)) for (const seed of [3]) for (const s of [2, 9]) { const e = w.tour ? w.tour(s, seed) : null; try { c.scene ? 0 : 0; w.W ||= Object.fromEntries(Object.entries(w.parts(c.kitOf || (await import('../engine/city.js')).kit)).map(([q, g], i) => [q, Array.isArray(g) ? g.map((x, j) => R.upload(null, x, 300 + i * 9 + j, k)) : R.upload(null, g, 300 + i * 9, k)])); } catch (x) { console.log(k, x.message); bad++; } }
  for (const k in all) say(k, all[k]); }
console.log(bad ? bad + ' FAILED' : 'all good'); process.exitCode = bad ? 1 : 0;
