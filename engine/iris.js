/* iris.js — a palette out of any gradient. Delirium paints by role (palette.js): darks, bodies, metals, lights, accents. A gradient has
   no roles, so each is given the piece of it that comes nearest, and then as much light or dark as its role needs. The hues stay
   the gradient's own; a gray one stays gray. How the bodies and accents are dealt out over the pieces is `deal`, any whole number. */
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function lab(h) { const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255)), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; }
function raw([L, a, b]) { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; }
/* the strongest color of this lightness and hue that a screen can show, up to chroma C */
function hex(L, C, h) { let lo = 0, hi = C; const at = c => raw([L, c * Math.cos(h), c * Math.sin(h)]), ok = q => q.every(v => v > -.0005 && v < 1.0005); if (!ok(at(C))) { for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (ok(at(m))) lo = m; else hi = m; } hi = lo; } return '#' + at(hi).map(v => Math.round(gam(clamp(v, 0, 1)) * 255).toString(16).padStart(2, '0')).join(''); }
const HEX = /^#[0-9a-f]{6}$/i;
/* a value somebody else may have written: is it a gradient? */
export const isIris = v => v === null || !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every(k => k === 'name' || k === 'stops') && typeof v.name === 'string' && v.name.length <= 120 && Array.isArray(v.stops) && v.stops.length > 0 && v.stops.length <= 24 && v.stops.every((s, i, l) => Array.isArray(s) && s.length === 2 && typeof s[0] === 'number' && s[0] >= 0 && s[0] <= 1 && (!i || s[0] >= l[i - 1][0]) && typeof s[1] === 'string' && HEX.test(s[1]));
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
function make(g, deal, go = 0) {
  const st = g.stops.map(([t, c]) => [t, lab(c)]), at = t => { let i = 0; while (i < st.length - 1 && st[i + 1][0] < t) i++; const a = st[i], b = st[Math.min(st.length - 1, i + 1)]; return mix(a[1], b[1], b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0]), 0, 1) : 0); };
  /* the pieces, evenly by how much the color changes, so that a long flat stretch does not take all the places */
  const F = Array.from({ length: 129 }, (_, i) => at(i / 128)), run = [0]; for (let i = 1; i < F.length; i++) run.push(run[i - 1] + Math.hypot(...F[i].map((v, k) => v - F[i - 1][k])) + .0015); const end = run.at(-1), seat = u => { const d = clamp(u, 0, 1) * end; let i = 1; while (i < 128 && run[i] < d) i++; return mix(F[i - 1], F[i], (d - run[i - 1]) / (run[i] - run[i - 1])); };
  /* forwards to the end of it, and back again */
  const there = u => 1 - Math.abs(1 - ((u % 2) + 2) % 2);
  const of = q => ({ L: q[0], C: Math.hypot(q[1], q[2]), h: Math.atan2(q[2], q[1]) }), all = Array.from({ length: 48 }, (_, i) => ({ ...of(seat(i / 47)), u: i / 47 })), by = f => all.slice().sort((a, b) => f(a) - f(b));
  /* n of them that score well and differ from one another */
  const far = (a, b) => Math.hypot((a.L - b.L) * .6, a.C * Math.cos(a.h) - b.C * Math.cos(b.h), a.C * Math.sin(a.h) - b.C * Math.sin(b.h)), pick = (n, f, k) => { const got = []; while (got.length < n) { let top = null; for (const q of all) { const s = f(q) + k * Math.min(.25, got.length ? Math.min(...got.map(p => far(p, q))) : .1); if (!top || s > top.s) top = { q, s }; } got.push(top.q); } return got; };
  const dark = pick(3, q => -q.L, 2.2).map((q, i) => hex([.24, .27, .30][i], clamp(q.C, 0, .09), q.h)), light = by(q => -q.L), pale = light[Math.min(9, light.length - 1)];
  const host = [hex(.90, clamp(light[0].C * .5, 0, .055), light[0].h), hex(.85, clamp(pale.C * .6, 0, .06), pale.h)], lights = [hex(.965, clamp(light[0].C * .3, 0, .025), light[0].h), hex(.945, clamp(pale.C * .4, 0, .03), pale.h)];
  /* bodies: right across it, in an order that keeps neighbors apart. Where it is all of one lightness, some are lifted and some lowered */
  const six = Array.from({ length: 6 }, (_, i) => of(seat(there((i + .5) / 6 + go)))), Ls = six.map(q => q.L), wide = Math.max(...Ls) - Math.min(...Ls), lift = clamp(1 - wide / .34, 0, 1), n = Math.abs(Math.floor(deal)) || 0, order = [0, 3, 1, 4, 2, 5].map((_, i, l) => l[(i * (n % 2 ? 5 : 1) + n) % 6]), wave = [-.02, .17, -.15, .08, -.09, .22];
  const body = order.map((k, i) => { const q = six[k], L = .60 + .26 * Math.tanh((q.L + (clamp(q.L, .53, .62) - q.L + wave[(i + (n >> 1)) % 6]) * lift - .60) / .30); return hex(L, Math.min(q.C * 1.05, .22), q.h); });
  const mid = by(q => Math.abs(q.L - .70) - q.C * .8), metal = [hex(.75, clamp(mid[0].C, 0, .125), mid[0].h), hex(.60, clamp(mid[0].C, 0, .105), mid[0].h)];
  /* accents are its strongest colors, lit up */
  const five = pick(5, q => q.C * 1.4 - Math.abs(q.L - .68) * .25, 2.4), accent = five.map((_, i) => { const w = go * 5, k = Math.floor(w), e = w - k, A = five[(i + n + k) % 5], B = five[(i + n + k + 1) % 5], q = e ? of(mix([A.L, A.C * Math.cos(A.h), A.C * Math.sin(A.h)], [B.L, B.C * Math.cos(B.h), B.C * Math.sin(B.h)], e * e * (3 - 2 * e))) : A; return hex(clamp(q.L + .06, .62, .88) + (lift > .5 ? [.0, .1, -.06, .14, .04][i] * lift : 0), Math.min(q.C * 1.25, .27), q.h); });
  const deep = by(q => q.L)[0]; return { name: g.name, void: hex(clamp(deep.L, .16, .25), clamp(deep.C, 0, .075), deep.h), glow: hex(.89, clamp(light[0].C, 0, .11), light[0].h), cols: [...dark, ...host, ...body, ...lights, ...metal, ...accent] };
}
/* the same object for the same gradient: the card is only told about new colors when there are some */
const kept = new Map(); export function paletteOf(g, deal = 0) { const k = deal + JSON.stringify(g.stops) + g.name; let p = kept.get(k); if (p) kept.delete(k); else p = make(g, deal); kept.set(k, p); if (kept.size > 24) kept.delete(kept.keys().next().value); return p; }

/* ── colors that drift ── u: how far, in steps of one palette. Through a gradient the bodies and accents wander along it, there and
   back; without one a palette turns into the next. Light ones only turn into light ones and dark into dark, so nothing ever flashes */
const between = (a, b, e) => { const [L, x, y] = mix(lab(a), lab(b), e); return hex(clamp(L, 0, 1), Math.hypot(x, y), Math.atan2(y, x)); }, bright = p => lab(p.void)[0] > .6, ORDER = new Map(); let now = null;
export function drifting(q, u, PALETTES) {
  const s = Math.round(Math.max(0, u) * 900) / 900, base = q.iris ? paletteOf(q.iris, q.deal) : PALETTES[q.palette]; if (!s) return base; const key = (q.iris ? JSON.stringify(q.iris.stops) + q.deal : q.palette) + '|' + s; if (now && now.key === key) return now.p; let p;
  if (q.iris) p = make(q.iris, q.deal, s / 4 % 10);
  else {
    let L = ORDER.get(q.palette); if (!L) { const all = Object.keys(PALETTES), i = all.indexOf(q.palette); ORDER.set(q.palette, L = all.map((_, k) => all[(i + k * 5) % all.length]).filter((k, j, l) => l.indexOf(k) === j && (j === 0 || k !== 'mono' && bright(PALETTES[k]) === bright(base)))); }
    const i = Math.floor(s), e = s - i, w = e * e * (3 - 2 * e), a = PALETTES[L[i % L.length]], b = PALETTES[L[(i + 1) % L.length]]; p = { name: base.name, void: between(a.void, b.void, w), glow: between(a.glow, b.glow, w), cols: a.cols.map((c, k) => between(c, b.cols[k], w)) };
  }
  now = { key, p }; return p;
}
