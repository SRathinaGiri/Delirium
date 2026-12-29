/* lakeltest — mushrooms, plants, ornaments, ribbons, balloons, the totem, the glow, the new forms and backdrops.
   node tools/lakeltest.mjs grow|draw|forms|moods|cost [phone] */
import { open } from './shot.mjs'; const [what = 'grow', phone] = process.argv.slice(2); let bad = 0, n = 0; const is = (ok, t) => { n++; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };
const NEW = ['ape', 'mask', 'dragon', 'helter'], WORLDS = ['funnel', 'blocks', 'bones', 'forest', 'canyon', 'clouds', 'picture'];
if (what === 'grow') {
  const v = /VERSION = '([^']+)'/.exec((await import('node:fs')).readFileSync(new URL('../main.js', import.meta.url), 'utf8'))[1], { grow } = await import('../engine/accrete.js?v=' + v), { libraryHost } = await import('../engine/host.js?v=' + v);
  const S0 = { density: 1, depth: .5, size: 1, bare: 1, gears: 1, pipes: 1, greeble: 1, skulls: 3, gizmos: 1, fractals: 1, spirals: 1, ribs: 2, escher: .6, stairs: 2, stairW: 1, coils: 3, coilSize: 1, curl: 1, chains: 1, rings: 1, ringR: 1, spheres: 1, eyes: 8, people: 1, critters: 1, plinth: true, base: 'auto', seed: 7, shrooms: 0, plants: 0, hangs: 0, bands: 0, bandT: '', totem: false, balloons: 0 };
  const count = g => { const o = {}; for (const p of g.parts) o[p.name] = p.n; return o; }, finite = g => g.parts.every(p => p.data.every(Number.isFinite)) && g.baked.v.every(Number.isFinite);
  for (const id of ['head', 'knot', ...NEW]) {
    const h = libraryHost(id, 1.5), t0 = performance.now(), a = grow(h, { ...S0, host: id }), b = grow(h, { ...S0, host: id, shrooms: 1.5, plants: 1.5, hangs: 1.5, bands: 2, bandT: 'HELLO', balloons: 5, totem: true }), A = count(a), B = count(b), ms = performance.now() - t0, sum = (o, L) => L.reduce((s, k) => s + (o[k] || 0), 0);
    is(!sum(A, ['shroom', 'parasol', 'morel', 'shroomtown', 'agave', 'thistle', 'balloon', 'bauble', 'crescent']), id + ': nothing new grows unasked');
    is(finite(b) && sum(B, ['shroom', 'parasol', 'morel', 'shroomtown']) >= 6 && sum(B, ['agave', 'thistle']) >= 6 && sum(B, ['bauble', 'crescent']) >= 8 && B.balloon === 5, `${id}: ${sum(B, ['shroom', 'parasol', 'morel', 'shroomtown'])} mushrooms, ${sum(B, ['agave', 'thistle'])} plants, ${sum(B, ['bauble', 'crescent'])} ornaments, ${B.balloon} balloons (${ms.toFixed(0)} ms for both)`);
  }
  const most = grow(libraryHost('head', 1.5), { ...S0, rings: 5, balloons: 8, bands: 6, bandT: 'M'.repeat(24) }); is(most.rings.length + 1 <= 8 && finite(most), 'even with five rings there is room for the balloons (' + most.rings.length + ' groups)');
} else {
  const b = await open(phone ? { w: 390, h: 844 } : { w: 1000, h: 640, init: "for(const k of ['width','height'])Object.defineProperty(screen,k,{get:()=>1440})" }), wait = `const nap=t=>new Promise(r=>setTimeout(r,t));const D=delirium;const go=async v=>{D.kit.setAll(v);await nap(60);if(v.place&&v.place!=='stand')while(!D.city.b)await nap(50);D.travel(0)};const px=c=>{const q=document.createElement('canvas');q.width=c.width;q.height=c.height;const g=q.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0);return g.getImageData(0,0,q.width,q.height).data};const off=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length};`;
  const base = `await D.pic.app.pick('Lapis head');await go({host:'head',seed:7,rings:2});`;
  try {
    if (what === 'draw') {
      for (const [k, v, least] of [['glow', '{glow:.8}', 4], ['shrooms', '{shrooms:2}', .4], ['plants', '{plants:2}', .4], ['hangs', '{hangs:2}', .4], ['bands', '{bands:2}', 2], ['words', "{bands:2,bandT:'HI THERE'}", 2], ['balloons', '{balloons:6}', .3], ['totem', '{totem:true}', 4], ['vortex', "{bg:'vortex'}", 3], ['clouds', "{bg:'clouds'}", 3]]) { const d = await b.js(`(async()=>{${wait}${base}D.time=2;const a=px(await D.shot(300,300,4));await go(${v});D.time=2;return off(a,px(await D.shot(300,300,4)))})()`); is(d > least, k + ' changes the picture (' + d.toFixed(1) + ')'); }
      const m = await b.js(`(async()=>{${wait}${base}await go({totem:true,bg:'plain',halo:0,sunA:0,key:0,soft:0,vig:0,grain:0,sunCam:false,ink:0});Object.assign(D.cam,{yaw:0,pitch:.05,zoom:1,px:0,py:0});const W=300,a=px(await D.shot(W,W,8));let s=0,o=0,k=0;for(let y=20;y<W-20;y++)for(let x=0;x<W/2;x++)for(let c=0;c<3;c++){s+=Math.abs(a[(y*W+x)*4+c]-a[(y*W+W-1-x)*4+c]);o+=Math.abs(a[(y*W+x)*4+c]-a[(y*W+Math.min(W-1,x+37))*4+c]);k++}return [s/k,o/k]})()`); is(m[0] < m[1] * .35, `the totem is the same on both sides (off by ${m[0].toFixed(1)}, anywhere else ${m[1].toFixed(1)})`);
    }
    if (what === 'forms') for (const h of NEW) { const r = await b.js(`(async()=>{${wait}${base}await go({host:'${h}'});for(const x of [{morph:true,motion:true},{morph:false,nest:2},{nest:0,dive:true},{dive:false,lens:'kaleido'},{lens:'none',melt:.6},{melt:0}]){await go(x);await D.shot(160,120,2)}return D.kit.get('host')})()`); is(r === h, h + ': shape-shifts, copies itself, zooms and melts'); }
    if (what === 'moods') {
      for (const x of ['{mono:true}', '{night:1}', '{water:1}', '{echo:1,motion:true}', '{smear:.6,motion:true}', '{nest:2}', '{morph:true,motion:true}', '{dive:true,motion:true}', '{faces:1}', "{place:'mirrors'}"]) { const q = await b.js(`(async()=>{${wait}${base}await go({totem:true,glow:.6,bands:2,bandT:'HI',balloons:4});await go(${x});await nap(120);const a=px(await D.shot(200,140,2));let m=0,v=0;for(let i=0;i<a.length;i+=4)m+=a[i+1];m/=a.length/4;for(let i=0;i<a.length;i+=4)v+=Math.abs(a[i+1]-m);await go({mono:false,night:0,water:0,echo:0,smear:0,nest:0,morph:false,dive:false,faces:0,place:'stand'});return [m,v/a.length*4]})()`); is(q[0] > 10 && q[0] < 235 && q[1] > 10, 'the totem with ' + x + ' (bright ' + q[0].toFixed(0) + ', contrast ' + q[1].toFixed(0) + ')'); }
    }
    if (what === 'cost') {
      const r = await b.js(`(async()=>{${wait}await D.pic.app.pick('Lapis head');const L=[];for(const place of ['city','works',...${JSON.stringify(WORLDS)}]){await go({place,seed:3,motion:true,trip:'glide',tfov:80});let m=0;for(const s of [2,9,16,23]){D.trip.s=s;D.travel(0);D.redraw();await nap(150);m=Math.max(m,D.render.drawn)}L.push([place,m])}return L})()`);
      const usual = Math.max(r[0][1], r[1][1]); for (const [p, m] of r) is(m > 0 && m < usual * 1.25, `${p}: ${(m / 1e3).toFixed(0)}k triangles at most`);
    }
    is(!b.errors.length, 'no errors' + (b.errors.length ? ': ' + b.errors.slice(0, 2).join(' | ') : ''));
  } catch (e) { console.log(e.message, b.errors.slice(0, 2)); bad++; } finally { await b.close(); }
}
console.log(what + (phone ? ' phone' : '') + ': ' + (n - bad) + ' of ' + n); process.exitCode = bad ? 1 : 0;
