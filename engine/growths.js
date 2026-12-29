/* growths.js — larger things that grow with the machinery, each only when asked for:
   serpents that wind round everything, mouths full of teeth with feelers, strings of pearls, and terraces for a crowd.
   Each has its own stream of chance, so that a picture without them stays as it was.
   K: what grow() hands over (accrete.js) */
import { rng, add, sub, mul, mad, dot, cross, norm, dist, lerp3, perp, tangent, rotAbout, clamp, mix } from './vec.js?v=2.30.0';
import { Z, zone } from './build.js?v=2.30.0';
import { route } from './coils.js?v=2.30.0';
const TAU = Math.PI * 2, UP = [0, 1, 0];

/* ── serpents ── a closed way round the object, clear of everything, that a long body follows. Two may be twisted into a braid */
export function serpents(K, n) {
  const { S, hf, floor, host, lanes, inLane, smoothMax } = K, R = rng(S.seed * 29 + 3), ways = [], out = [];
  for (let k = 0; k < n; k++) {
    const braid = k % 3 === 1, r = R.f(.095, .125) * (k ? .92 : 1.12), wide = braid ? r * 1.75 : r; let best = null;
    for (let i = 0; i < 70; i++) {
      const turns = R.pick([1, 2, 2]), q = turns === 1 ? R.pick([2, 3]) : R.pick([1, 3]), A = R.f(.35, .95), ph = R() * TAU, up0 = R.f(-.05, .3), lean = norm([R.f(-1, 1), 1, R.f(-1, 1) * .7]), u = perp(lean), v = cross(lean, u), N = 190 * turns, D = [], rr = [];
      for (let j = 0; j < N; j++) { const t = j / N * TAU, la = up0 + A * Math.sin(q * t + ph), a = t * turns, d = add(mul(add(mul(v, Math.cos(a)), mul(u, Math.sin(a))), Math.cos(la)), mul(lean, Math.sin(la))); D.push(d); const m = hf.march(mad([0, .05, 0], d, 2.6), mul(d, -1), 2.4, .02); rr.push(m == null ? .7 : 2.6 - m); }
      const s = smoothMax(rr, 10, true).map((x, j) => Math.min(2.25, Math.max(x, .8) + wide + .13 + .16 * (.5 + .5 * Math.sin(q * 2 * j / N * TAU + ph * 1.7)))), P = D.map((d, j) => mad([0, .05, 0], d, s[j])); let bad = 0;
      P.forEach((p, j) => { if (p[1] < floor + wide + .02) bad += 4; if (j % 3) return; if (p[2] > .1) for (const b of host.bare) if (Math.hypot(p[0] - b[0], p[1] - b[1]) < b[3] * S.bare * .85 + wide * .6) { bad += 5; break; } if (inLane(p, wide * .75)) bad += 1.6; for (const T of ways) for (let z = 0; z < T.length; z += 5) if (dist(T[z], p) < wide * 2.1) { bad += 1.8; break; } for (let z = 0; turns > 1 && z < N; z += 6) { const g = Math.min(Math.abs(z - j), N - Math.abs(z - j)); if (g > 40 && dist(P[z], p) < wide * 2.1) { bad += 2; break; } } }); bad = bad / N + (turns === 1 ? .25 : 0);
      if (!best || bad < best.bad) best = { bad, P, N, turns };
    }
    const { P, N } = best; if (R.ok(.5)) P.reverse(); ways.push(P); P.forEach((p, j) => { if (j % 4 === 0) lanes.push([...p, wide * 1.12 + .02]); });
    let L = 0; const at = [0]; for (let j = 0; j < N; j++) at.push(L += dist(P[j], P[(j + 1) % N])); const long = Math.min(.84, (R.f(5.5, 7.5)) / L), rate = R.f(.10, .16) * (R.ok(.5) ? 1 : .8); let s0 = 0, face = -9; P.forEach((p, j) => { const v = p[2] - Math.abs(p[0] - (k % 2 ? .7 : -.7)) * .6 - Math.abs(p[1] - .2) * .3; if (v > face) { face = v; s0 = at[j] / L; } });
    for (let b = 0; b < (braid ? 2 : 1); b++) out.push({ P, N, L, at, r: braid ? r * .74 : r, off: braid ? r * .84 : 0, ph: b * Math.PI, twist: Math.max(2, Math.round(L / (r * 9))), long: long * (b ? .97 : 1), s0: s0 - b * .02, rate, id: k * 7 + b * 3 });
  }
  return out;
}
const ROWS = 170, RND = 18, HEAD = 22;
/* bodies that glide along their ways. The scales belong to the body, so they travel with it */
export function serpentSkin(list) {
  const nb = (ROWS + 1) * (RND + 1), ball = 7 * 10, per = nb + ball * 4 + 6, v = new Float32Array(list.length * per * 9), idx = [];
  list.forEach((_, k) => { const o = k * per; for (let r = 0; r < ROWS; r++) for (let j = 0; j < RND; j++) { const a = o + r * (RND + 1) + j, b = a + 1, d = a + RND + 1; idx.push(a, d, b, b, d, d + 1); } for (let e = 0; e < 4; e++) for (let r = 0; r < 6; r++) for (let j = 0; j < 9; j++) { const a = o + nb + e * ball + r * 10 + j; idx.push(a, a + 10, a + 1, a + 1, a + 10, a + 11); } for (let q = 0; q < 6; q++) idx.push(o + per - 6 + q); });
  const on = (c, s) => { s = ((s % 1) + 1) % 1 * c.L; let lo = 0, hi = c.N; while (hi - lo > 1) { const m = lo + hi >> 1; c.at[m] <= s ? lo = m : hi = m; } const f = (s - c.at[lo]) / (c.at[hi] - c.at[lo] || 1), g = j => c.P[((lo + j) % c.N + c.N) % c.N], p = lerp3(g(0), g(1), f), T = norm(lerp3(sub(g(1), g(-1)), sub(g(2), g(0)), f)), N = tangent(T, p); return { p, T, N, B: cross(T, N) }; };
  const strand = (c, s) => { const a = on(c, s); if (!c.off) return a; const w = c.ph + s * c.twist * TAU, d = add(mul(a.N, Math.cos(w)), mul(a.B, Math.sin(w))), e = add(mul(a.N, -Math.sin(w)), mul(a.B, Math.cos(w))), T = norm(mad(a.T, e, c.twist * TAU / c.L * c.off)), N = tangent(T, d); return { p: mad(a.p, d, c.off), T, N, B: cross(T, N) }; };
  /* from the snout back: how wide and how high, as a share of the body */
  const shape = q => { const w = q < .10 ? Math.sqrt(q / .10) * .62 : q < .5 ? mix(.62, 1.42, (q - .10) / .4) : q < .8 ? 1.42 : q < 1.25 ? mix(1.42, .80, (q - .8) / .45) : q < 2.2 ? mix(.80, 1, (q - 1.25) / .95) : 1, h = q < .10 ? Math.sqrt(q / .10) * .36 : q < .7 ? mix(.36, .92, (q - .10) / .6) : q < 1.25 ? mix(.92, .74, (q - .7) / .55) : q < 2.2 ? mix(.74, 1, (q - 1.25) / .95) : 1; return [w, h]; };
  const update = (t, amount) => {
    list.forEach((c, k) => {
      let o = k * per * 9; const w = (p, n, a, b, z) => { v[o] = p[0]; v[o + 1] = p[1]; v[o + 2] = p[2]; v[o + 3] = n[0]; v[o + 4] = n[1]; v[o + 5] = n[2]; v[o + 6] = a; v[o + 7] = b; v[o + 8] = z; o += 9; };
      const s = c.s0 + t * c.rate * amount / c.L, all = c.long * c.L, headL = c.r * 3.2 * 2.2, r0 = c.r;
      for (let r = 0; r <= ROWS; r++) {
        const x = r <= HEAD ? r / HEAD * headL : headL + (all - headL) * (r - HEAD) / (ROWS - HEAD), q = strand(c, s - x / c.L), [a, h] = shape(x / (r0 * 3.2)), left = (all - x) / all, thin = left < .38 ? Math.pow(Math.max(0, left / .38), .72) : 1, W = r0 * a * thin, H = r0 * h * thin;
        for (let j = 0; j <= RND; j++) { const g = j / RND * TAU, cs = Math.cos(g), sn = Math.sin(g), n = norm(add(mul(q.N, cs * W), mul(q.B, sn * H))); w(add(mad(q.p, q.N, cs * H), mul(q.B, sn * W)), n, j / RND, x / r0 * .9, zone(Z.SCROLL, c.id + 40)); }
      }
      /* eyes with a slit, and a forked tongue */
      const e = strand(c, s - r0 * 3.2 * .58 / c.L), globe = (p, r, z, flat) => { for (let i = 0; i < 7; i++) for (let j = 0; j < 10; j++) { const a = i / 6 * Math.PI, b = j / 9 * TAU, n = add(add(mul(e.N, Math.cos(a)), mul(e.T, Math.sin(a) * Math.cos(b))), mul(e.B, Math.sin(a) * Math.sin(b))), m = add(add(mul(e.N, Math.cos(a)), mul(e.T, Math.sin(a) * Math.cos(b) * flat)), mul(e.B, Math.sin(a) * Math.sin(b))); w(mad(p, m, r), n, .5, .5, z); } };
      for (const d of [1, -1]) { const p = add(mad(e.p, e.B, d * r0 * .86), mul(e.N, r0 * .56)); globe(p, r0 * .36, zone(Z.METAL, c.id + 1), 1); globe(add(mad(p, e.B, d * r0 * .13), mul(e.N, r0 * .06)), r0 * .29, zone(Z.DARK, 2), .36); }
      const m = strand(c, s - r0 * .10 / c.L), out = r0 * (1.1 + .5 * Math.sin(t * 2.1 * Math.min(1, amount) + c.id)), z = zone(Z.PLAIN, c.id + 5), a = mad(m.p, m.N, -r0 * .06), tip = mad(a, m.T, out); for (const d of [1, -1]) { w(mad(a, m.B, d * r0 * .10), m.N, .5, .5, z); w(mad(tip, m.B, d * r0 * .34), m.N, .5, .5, z); w(mad(a, m.T, out * .5), m.N, .5, .5, z); }
    });
    return v;
  };
  update(0, 0); return { v, i: new Uint32Array(idx), update };
}
/* two skins that move, as one */
export function together(a, b) {
  if (!a || !b) return a || b || null; const v = new Float32Array(a.v.length + b.v.length), n = a.v.length / 9, i = new Uint32Array(a.i.length + b.i.length); i.set(a.i); for (let k = 0; k < b.i.length; k++) i[a.i.length + k] = b.i[k] + n;
  const update = (t, m) => { v.set(a.update(t, m)); v.set(b.update(t, m), a.v.length); return v; }; update(0, 0); return { v, i, update };
}

/* ── mouths ── round, with rings of teeth, and feelers all about */
export function mouths(K, share, coils) {
  const { S, G, floor, put, frame, lanes, inLane, bare, spot, seat, room } = K, R = rng(S.seed * 31 + 13), n = Math.max(1, Math.round(share * 5));
  const front = norm([.33, .16, .93]);
  for (let k = 0; k < n; k++) {
    /* the best of many places: the first ones and most of the others where they are seen from the front */
    let q = null, r = 0, best = -9; for (let i = 0, m = 0; i < 420 && m < 24; i++) { const s = spot(.0), w = R.f(.17, .23) * (k ? 1 : 1.35) * S.size * (i < 200 ? 1 : .75); if (!s || s.p[1] < floor + w + .06 || inLane(mad(s.p, s.n, w * .5), w * .9) || bare(s.p, w * .8) < .12 || !room('big', s.p, w, 1.05)) continue; m++; const o = k % 3 === 2 ? R() : s.n[0] * front[0] + s.n[1] * front[1] + s.n[2] * front[2] + s.p[2] * .25; if (o > best) { best = o; q = s; r = w; } } if (!q) continue;
    room('big', q.p, r, 1.05)(); put('maw', seat(q.p, q.n, r), ...frame(q.n), r, { tile: 1 }); lanes.push([...mad(q.p, q.n, r * .6), r * 1.05]);
    const [X, , W] = frame(q.n), m = 3 + Math.round(share * 2), a0 = R() * TAU; for (let j = 0; j < m; j++) { const a = a0 + (j + R.f(-.2, .2)) / m * TAU, d = add(mul(X, Math.cos(a)), mul(W, Math.sin(a))), o = mad(mad(q.p, d, r * 1.35), q.n, .25), t = G.march(o, mul(q.n, -1), .6); if (t == null) continue; const p = mad(o, q.n, -t), g = G.grad(p, .1); if (inLane(mad(p, g, .06), .03) || p[1] < floor + .1) continue;
      const c = route({ p, n: g }, r * R.f(.17, .25), R, G, { run: R.f(.35, .8), arch: false, curl: 1.15, turns: R.f(.9, 1.5), hand: R.ok(.5) ? 1 : -1, spikes: true, toward: d }); if (!c) continue; let bad = 0; c.P.forEach((p, i) => { if (p[1] < floor + c.W[i] || inLane(p, c.W[i]) && i > 12 || bare(p, 0) < .2) bad++; }); if (bad > c.P.length * .2) continue; c.feeler = true; c.rate *= 1.3; coils.push(c); put('flange', mad(p, g, -.004), ...frame(g), c.r0 * 1.35); c.P.forEach((p, i) => { if (i % 3 === 0) lanes.push([...p, c.W[i] * 1.2]); }); }
  }
}

/* ── pearls ── nets of them, hung round the form in swags, with a drop where three strings meet */
export function pearls(K, share, light) {
  const { S, hf, G, floor, put, bare, inLane, host } = K, R = rng(S.seed * 37 + 17), sd = Math.floor(R() * 60000), rows = 3 + Math.round(share * 2.4), top = (host.top || 1.25) - .1, low = Math.max(floor + .35, top - .42 * rows), n = 11 + Math.round(share * 2) * 2, step = light ? 1.7 : 1.12; let count = 0; const most = light ? 700 : 2400;
  /* out from the axis at this height, to just above whatever is there */
  const skin = (a, y) => { const d = [Math.sin(a), 0, Math.cos(a)], m = G.march([d[0] * 2.45, y, d[2] * 2.45], mul(d, -1), 2.3, .018); return m == null || 2.45 - m < .16 ? null : [d[0] * (2.45 - m), y, d[2] * (2.45 - m)]; };
  const H = Array.from({ length: rows }, (_, k) => mix(top, low, k / Math.max(1, rows - 1))), knot = (k, i) => skin((i + (k & 1) * .5) / n * TAU, H[k]);
  const bead = (p, r, z) => { if (count >= most || bare(p, 0) < .12 || inLane(p, 0) || p[1] < floor + r) return; count++; put('bead', p, [1, 0, 0], UP, [0, 0, 1], r, { seed: sd + z, tile: 1 }); };
  /* one string from here to there. It hangs, and lies on what is under it */
  const string = (a, b, y0, y1, dip, r) => { const m = 30, L = []; let gone = 0; for (let j = 0; j <= m; j++) { const t = j / m, p = skin(mix(a, b, t), mix(y0, y1, t) - dip * 4 * t * (1 - t)); if (!p) gone++; L.push(p); } if (gone > 6) return; const Q = L.filter(Boolean); let acc = 0, last = null; for (let j = 1; j < Q.length; j++) { const d = dist(Q[j], Q[j - 1]); if (d > .3) { last = null; continue; } while (acc < d) { const p = lerp3(Q[j - 1], Q[j], acc / d); bead(p, r * (count % 5 ? 1 : 1.3), count % 5 ? 0 : 1); acc += r * 2 * step; } acc -= d; } };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) {
    const w = TAU / n, a = (i + (k & 1) * .5) * w, r = .0145; if (k === 0) string(a, a + w, H[0], H[0], .06, r * 1.15);
    if (k + 1 < rows) for (const s of [-.5, .5]) string(a, a + s * w, H[k], H[k + 1], .035, r); else string(a, a + w, H[k], H[k], .16, r * 1.1);
    const p = knot(k, i); if (p) { const o = mad(p, norm([p[0], 0, p[2]]), .012); bead(o, .032, 2); if (R.ok(k === rows - 1 ? 1 : .4)) { for (let j = 0; j < 3; j++) bead(mad(o, UP, -.045 - j * .024), .011, 0); bead(mad(o, UP, -.125), .026, 3); } }
  }
  return count;
}

/* ── terraces ── one ledge that climbs round and round the form, for a great crowd. Stairs and machinery come after it and find it there */
export function terraces(K, share) {
  const { S, G, floor, B, kk, host, smoothMax } = K, R = rng(S.seed * 41 + 19), top = (host.top || 1.45) - .12, turns = 2 + Math.round(share * 3), per = 130, N = per * turns, w = .085, hand = R.ok(.5) ? 1 : -1, a0 = R() * TAU, rr = [], line = [];
  const H = j => floor + .24 + (top - floor - .24) * j / N; for (let j = 0; j <= N; j++) { const a = a0 + hand * j / per * TAU, d = [Math.sin(a), 0, Math.cos(a)]; let r = .25; for (const h of [-.03, .09, .2]) { const m = G.march([d[0] * 2.4, H(j) + h, d[2] * 2.4], mul(d, -1), 2.2, .01); if (m != null) r = Math.max(r, 2.4 - m); } rr.push(r); }
  const sm = smoothMax(rr, 5); for (let j = 0; j <= N; j++) { const a = a0 + hand * j / per * TAU, r = Math.min(1.98, sm[j] + w); line.push([Math.sin(a) * r, H(j), Math.cos(a) * r]); }
  const out = line.map(p => norm([p[0], 0, p[2]])), z = [zone(Z.ORN, kk()), zone(Z.BAND, kk()), zone(Z.ORN, kk()), zone(Z.METAL, kk())], h = .026; B.strap(line, line.map(() => UP), out, w * 1.15, h, z); B.tube(line.map((p, j) => mad(mad(p, out[j], w * 1.13), UP, .012)), .012, 6, zone(Z.METAL, kk()), { tu: 1 });
  B.tube(line.map((p, j) => mad(mad(p, out[j], w * 1.02), UP, .092)), .0055, 5, zone(Z.METAL, kk()), { tu: 1 }); const rail = zone(Z.PLAIN, kk()); for (let j = 0; j <= N; j += 3) { const p = mad(line[j], out[j], w * 1.02); B.tube([mad(p, UP, .02), mad(p, UP, .092)], .0045, 5, rail, { tu: 1 }); }
  line.forEach((p, j) => { if (j % 2 === 0) G.stampBox(p, cross(UP, out[j]), UP, out[j], [.05, h, w * 1.1]); }); return { line, out, w, h, per };
}
/* and those who stand on it, in rows, once everything else is in its place */
export function crowd(K, T, share, light, who) {
  const { S, G, floor, inLane } = K, R = rng(S.seed * 43 + 23), step = light ? .15 : .085; let n = 0; const most = light ? 110 : 420; for (const row of [.45, -.30]) { let acc = 0; for (let j = 1; j < T.line.length && n < most; j++) { acc += dist(T.line[j], T.line[j - 1]); if (acc < step) continue; acc = R.f(-.03, .02); if (R() > .55 + .4 * share) continue; const p = mad(mad(T.line[j], T.out[j], row * T.w), UP, T.h); if (inLane(mad(p, UP, .08), 0) || G.sd(mad(p, UP, .12)) < .035 || p[1] < floor) continue; const a = R.f(-.7, .7) + (R.ok(.12) ? Math.PI : 0), f = rotAbout(T.out[j], UP, a), pose = R(); who(pose < .62 ? 'stand' : pose < .84 ? 'point' : 'cheer', p, f, R.ok(.35) ? { [pose >= .62 && pose < .84 ? 'wave' : 'idle']: 1 } : null); n++; } }
  return n;
}
