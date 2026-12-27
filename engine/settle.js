/* settle.js — sets people down on what is really there. Growing works with a rough idea of the shape; when all is built,
   this looks at the triangles near everybody's feet, and moves, shortens a way, or sends somebody home. */
import { add, sub, mul, mad, dot } from './vec.js?v=2.19.0';
import { PEOPLE, known } from './people.js?v=2.19.0';
const to = (M, v) => M ? [0, 1, 2].map(i => M[0][i] * v[0] + M[1][i] * v[1] + M[2][i] * v[2]) : v;
const C = .1, key = (x, y, z) => (x + 64) * 16384 + (y + 64) * 128 + z + 64, cell = v => Math.floor(v / C), N = 80, inside = (x, y, z) => Math.abs(x) < N / 2 && Math.abs(y) < N / 2 && Math.abs(z) < N / 2, at = (x, y, z) => ((x + N / 2) * N + y + N / 2) * N + z + N / 2;
/* all triangles near these points, in boxes */
function nearby(points, meshes, parts) {
  const want = new Int32Array(N * N * N), lists = [null], rough = new Set(), R = .17, big = v => Math.floor(v / .4); for (const p of points) { for (let x = cell(p[0] - R); x <= cell(p[0] + R); x++) for (let y = cell(p[1] - R); y <= cell(p[1] + R); y++) for (let z = cell(p[2] - R); z <= cell(p[2] + R); z++) if (inside(x, y, z) && !want[at(x, y, z)]) { want[at(x, y, z)] = lists.length; lists.push([]); rough.add(key(x >> 2, y >> 2, z >> 2)); } }
  const T = [], H = N / 2 - 1, lo = (a, b, c) => Math.max(-H, Math.floor((a < b ? a < c ? a : c : b < c ? b : c) / C)), hi = (a, b, c) => Math.min(H, Math.floor((a > b ? a > c ? a : c : b > c ? b : c) / C)); const tri = (ax, ay, az, bx, by, bz, cx, cy, cz) => { let id = -1; const x1 = hi(ax, bx, cx), y0 = lo(ay, by, cy), y1 = hi(ay, by, cy), z0 = lo(az, bz, cz), z1 = hi(az, bz, cz); for (let x = lo(ax, bx, cx); x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const w = want[at(x, y, z)]; if (w) { const L = lists[w]; if (id < 0) { id = T.length; T.push(ax, ay, az, bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az); } L.push(id); } } };
  for (const m of meshes) { const v = m.v, I = m.i; for (let k = 0; k < I.length; k += 3) { const a = I[k] * 9, b = I[k + 1] * 9, c = I[k + 2] * 9; tri(v[a], v[a + 1], v[a + 2], v[b], v[b + 1], v[b + 2], v[c], v[c + 1], v[c + 2]); } }
  for (const [name, D] of parts) { const m = known.lib[name]; if (!m || PEOPLE.includes(name.split('.')[0])) continue; const v = m.v, I = m.i, n = v.length / 9, W = new Float32Array(n * 3); if (m.reach == null) { let r = 0; for (let i = 0; i < v.length; i += 9) r = Math.max(r, Math.hypot(v[i], v[i + 1], v[i + 2])); Object.defineProperty(m, 'reach', { value: r }); }
    for (let i = 0; i < D.length; i += 20) { if (D[i + 15]) continue; const r = m.reach * Math.max(Math.hypot(D[i], D[i + 4], D[i + 8]), Math.hypot(D[i + 1], D[i + 5], D[i + 9]), Math.hypot(D[i + 2], D[i + 6], D[i + 10])), px = D[i + 3], py = D[i + 7], pz = D[i + 11]; let hit = false;
      for (let x = big(px - r); x <= big(px + r) && !hit; x++) for (let y = big(py - r); y <= big(py + r) && !hit; y++) for (let z = big(pz - r); z <= big(pz + r) && !hit; z++) hit = rough.has(key(x, y, z)); if (!hit) continue;
      for (let k = 0; k < n; k++) { const a = v[k * 9], b = v[k * 9 + 1], c = v[k * 9 + 2]; W[k * 3] = D[i] * a + D[i + 1] * b + D[i + 2] * c + px; W[k * 3 + 1] = D[i + 4] * a + D[i + 5] * b + D[i + 6] * c + py; W[k * 3 + 2] = D[i + 8] * a + D[i + 9] * b + D[i + 10] * c + pz; }
      for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3; tri(W[a], W[a + 1], W[a + 2], W[b], W[b + 1], W[b + 2], W[c], W[c + 1], W[c + 2]); } } }
  /* how far from o along d until something is there, or null */
  return (o, d, far) => { let best = far; const seen = new Set(), n = Math.ceil(far / .04); for (let s = 0; s <= n; s++) { const t = s / n * far, x = cell(o[0] + d[0] * t), y = cell(o[1] + d[1] * t), z = cell(o[2] + d[2] * t), k = inside(x, y, z) ? want[at(x, y, z)] : 0; if (!k || seen.has(k)) continue; seen.add(k); for (const i of lists[k]) {
    const ex = T[i + 3], ey = T[i + 4], ez = T[i + 5], fx = T[i + 6], fy = T[i + 7], fz = T[i + 8], px = d[1] * fz - d[2] * fy, py = d[2] * fx - d[0] * fz, pz = d[0] * fy - d[1] * fx, q = ex * px + ey * py + ez * pz; if (Math.abs(q) < 1e-12) continue; const sx = o[0] - T[i], sy = o[1] - T[i + 1], sz = o[2] - T[i + 2], u = (sx * px + sy * py + sz * pz) / q; if (u < 0 || u > 1) continue; const rx = sy * ez - sz * ey, ry = sz * ex - sx * ez, rz = sx * ey - sy * ex, w = (d[0] * rx + d[1] * ry + d[2] * rz) / q; if (w < 0 || u + w > 1) continue; const h = (fx * rx + fy * ry + fz * rz) / q; if (h > 0 && h < best) best = h; } } return best < far ? best : null; };
}
export const SOLES = { stand: [[.075, .01], [-.075, .02]], point: [[.09, .01], [-.08, 0]], walk: [[.06, .08], [0, 0]], fever: [[.075, .01], [-.075, .02]], cheer: [[.075, .01], [-.075, .02]], groove: [[.075, .01], [-.075, .02]], rest: [[.07, .23], [-.08, .25], [0, 0]], floor: [[.07, .32], [-.08, .28], [0, 0]] };
export function settle(host, baked, inst, actors) {
  if (!known.lib) return 0; const still = [], ways = [], points = [], ROUTES = new Map(), byAt = new Map(actors.map(a => [a.part + '|' + a.i, a]));
  for (const [name, D] of inst) { const pose = name.split('.')[0]; if (!SOLES[pose] || !PEOPLE.includes(pose)) continue; for (let i = 0; i < D.length; i += 20) { if (D[i + 15]) continue; const a = byAt.get(name + '|' + i / 20); if (a && a.path) { if (!a.loop) { ways.push({ a, D, i }); ROUTES.set(a.path, null); points.push(...a.path.flatMap((p, j) => a.side ? [to(a.M, mad(p, a.side[j], -.2 * a.hw))] : [p])); } continue; } still.push({ D, i, pose, a }); points.push([D[i + 3], D[i + 7], D[i + 11]]); } }
  if (!points.length) return 0;
  const hit = nearby(points, [host.mesh, baked], inst); let gone = 0; const leave = (D, i, a) => { for (const c of [0, 1, 2]) for (const r of [0, 4, 8]) D[i + r + c] *= 1e-4; if (a) a.s *= 1e-4; gone++; };
  /* ways: every point down to the ground, and no further than where it jumps, or where something else comes across. Each keeps
     to the stretch they are on. Stairs are what they are: there it is only looked at, in both lanes */
  const runs = a => { const { path, ups, side, M, hw } = a, out = []; let run = null; path.forEach((p, j) => {
    const up = ups ? ups[j] : M ? M[1] : [0, 1, 0], down = mul(up, -1); let q = p, ok = true;
    if (side) for (const w of [-.52, .12]) { const o = to(M, mad(p, side[j], w * hw)), h = hit(mad(o, up, .04), down, .09); if (h == null || Math.abs(h - .04) > .012 || hit(mad(o, up, .02), up, .15) != null) ok = false; }
    else { const h = hit(mad(p, up, .05), down, .11), b = run && run.at(-1); q = h == null ? null : mad(p, up, .05 - h); ok = q && hit(mad(q, up, .03), up, .13) == null; if (ok && b && Math.abs(dot(sub(q, b.q), up)) > .034) run = null; }
    if (!ok) run = null; else { if (!run) out.push(run = []); run.push({ q, j }); } }); return out.filter(r => r.length >= 4); };
  for (const { a, D, i } of ways) {
    let L = ROUTES.get(a.path); if (!L) ROUTES.set(a.path, L = runs(a)); const off = r => Math.max(0, r[0].j - a.at, a.at - r.at(-1).j), r = L.reduce((b, r) => !b || off(r) < off(b) ? r : b, null); if (!r || off(r) > 3) { a.path = null; leave(D, i, a); continue; }
    const from = r[0].j, cut = v => v && r.map(b => v[b.j]); a.at = Math.max(0, Math.min(r.length - 2, a.at - from)); a.path = r.map(b => b.q); a.ups = cut(a.ups); a.side = cut(a.side); if (!a.side) [D[i + 3], D[i + 7], D[i + 11]] = to(a.M, a.path[a.at]);
  }
  const busy = actors.filter(a => a.path && !a.side).flatMap(a => a.path), taken = still.map(q => [q.D[q.i + 3], q.D[q.i + 7], q.D[q.i + 11]]), near = (p, L, me) => L.some(q => q !== me && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .088);
  for (const [n0, { D, i, pose, a }] of still.entries()) {
    const col = c => [D[i + c], D[i + 4 + c], D[i + 8 + c]], X = col(0), Y = col(1), Z = col(2), p = [D[i + 3], D[i + 7], D[i + 11]], s = Math.hypot(...Y), up = mul(Y, 1 / s), dn = mul(up, -1); let found = null;
    for (const [r, n] of [[0, 1], [.03, 6], [.055, 8]]) { for (let k = 0; k < n && !found; k++) { const e = k / n * Math.PI * 2 + r * 9, q = mad(mad(p, X, Math.cos(e) * r / s), Z, Math.sin(e) * r / s); let lo = 9, hi = -9; for (const [x, z] of SOLES[pose]) { const h = hit(add(mad(mad(q, X, x), Z, z), mul(up, .05)), dn, .12); if (h == null) { lo = -9; break; } lo = Math.min(lo, .05 - h); hi = Math.max(hi, .05 - h); } if (lo < -8 || hi - lo > .009 || hi > .042) continue; if (hit(mad(q, up, hi + .04), up, s * .9) != null) continue; const f = mad(q, up, hi - .001); if (near(f, busy) || r && near(f, taken, taken[n0])) continue; found = f; } if (found) break; }
    if (found) { [D[i + 3], D[i + 7], D[i + 11]] = found; taken[n0] = found; } else leave(D, i, a);
  }
  return gone;
}
