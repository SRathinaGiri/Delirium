/* mattertest — metal and glass: does each look different, do the settings do something, and do tiles and two eyes fit together?
   node tools/mattertest.mjs looks | worlds | app [folder for pictures] */
import fs from 'node:fs'; import { open } from './shot.mjs';
const [, , what = 'looks', out] = process.argv; let bad = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FAIL  ') + t); if (!c) bad++; };
const b = await open({ w: 1100, h: 700 }), { js, sleep } = b;
const TOOLS = `window.scene=async(v,s=9)=>{const e=delirium;e.kit.setAll({...e.first,confirm:false,motion:false,host:'head',seed:1204,...v});if(e.kit.get('place')!=='stand'){while(!e.city.b)await new Promise(r=>setTimeout(r,50));e.travel(0);e.trip.reset();e.trip.s=s;e.travel(0)}e.time=3};
window.P={};window.px=async(n,w=480,h=360,k=8)=>{const c=await delirium.shot(w,h,k);P[n]=c.getContext('2d').getImageData(0,0,w,h).data;return c.toDataURL('image/png').slice(22)};
window.apart=(a,b)=>{let s=0;const A=P[a],B=P[b];for(let i=0;i<A.length;i++)s+=Math.abs(A[i]-B[i]);return s/A.length/.75};
window.sd=a=>{let s=0,q=0,n=0;const A=P[a];for(let i=0;i<A.length;i+=4){const l=A[i]*.3+A[i+1]*.59+A[i+2]*.11;s+=l;q+=l*l;n++}return [s/n,Math.sqrt(q/n-s*s/n/n)]};0`;
const shot = async (n, v, w, h, k, s) => { const p = await js(`(async()=>{await scene(${JSON.stringify(v)},${s || 9});return px('${n}',${w || 480},${h || 360},${k || 8})})()`); if (out) fs.writeFileSync(`${out}/mt-${n}.png`, Buffer.from(p, 'base64')); };
try {
  await js(TOOLS);
  if (what === 'looks') {
    await shot('painted', {}); for (const m of ['metal', 'glass', 'mix']) { await shot(m, { mat: m }); const d = await js(`apart('painted','${m}')`); ok(d > 6, `${m} is not paint (${d.toFixed(1)})`); }
    ok(await js(`apart('metal','glass')`) > 5, 'and glass is not metal'); await shot('back', {}); ok(await js(`apart('painted','back')`) === 0, 'painted again is just what it was');
    await shot('one', { mat: 'metal', matCol: 'one' }); ok(await js(`apart('one','metal')`) > 4, 'all of one color is something else'); await shot('plain', { mat: 'metal', matArt: 0 }); await shot('full', { mat: 'metal', matArt: 1 }); await shot('dull', { mat: 'metal', polish: 0 }); ok(await js(`apart('plain','full')`) > 4, 'the artwork can show more or less'); ok(await js(`apart('dull','metal')`) > 2, 'polish does something');
    await shot('ink', { mono: true }); await shot('inkm', { mono: true, mat: 'glass' }); ok(await js(`apart('ink','inkm')`) === 0, 'an ink drawing stays one');
    /* a big picture is drawn in tiles: what is on both sides of a joint must fit as well as anywhere else */
    await js(`(async()=>{await scene({mat:'glass'});const c=await delirium.shot(2000,1400,3),d=c.getContext('2d').getImageData(0,0,2000,1400).data,s=x=>{let t=0;for(let y=0;y<1400;y++)for(let k=0;k<3;k++)t+=Math.abs(d[(y*2000+x)*4+k]-d[(y*2000+x-1)*4+k]);return t/4200};window.J=[s(1000),[...Array(40)].map((_,i)=>s(980+i)).sort((a,b)=>a-b)[36]]})().then(()=>0)`); const J = await js('J'); ok(J[0] <= J[1] * 1.25, `no seam between tiles (${J[0].toFixed(1)}, and next to it up to ${J[1].toFixed(1)})`);
  }
  if (what === 'worlds') {
    for (const [n, v] of [['city', { place: 'city', mat: 'metal' }], ['night', { place: 'city', mat: 'mix', night: 1 }], ['rain', { place: 'city', mat: 'glass', weather: 'rain', wamt: .8 }], ['snow', { mat: 'metal', weather: 'snow' }], ['hall', { place: 'hall', mat: 'mix' }], ['sea', { mat: 'glass', water: 1 }], ['nave', { place: 'nave', mat: 'mix' }], ['disco', { place: 'disco', mat: 'metal' }], ['glow', { mat: 'glass', glow: 1 }], ['paper', { mat: 'metal', palette: 'paper' }]]) { await shot(n, v, 480, 300, 6); const [m, s] = await js(`sd('${n}')`); ok(m > 18 && m < 225 && s > 14, `${n}: neither dark, nor blank, nor flat (${m.toFixed(0)}, ${s.toFixed(0)})`); }
  }
  if (what === 'app') {
    const press = k => js(`document.querySelector('.sb-side [data-key="${k}"]').click()`), get = k => js(`delirium.kit.get('${k}')`); await js(`delirium.pic.btn.looks.click()`); await sleep(400); await js(`[...document.querySelectorAll('.sb-tab')].find(x=>x.textContent==='Colors').click()`); await sleep(400);
    await press('m-metal'); ok(await get('mat') === 'metal', 'Metal is one click in Colors'); if (out) { await sleep(20000); await b.png(`${out}/mt-app.png`); } await press('mono'); await press('m-glass'); ok(await get('mat') === 'glass' && !(await get('mono')), 'glass takes the pen away'); await press('m-none'); ok(await get('mat') === 'none', 'and back to paint');
    await js(`(()=>{const k=delirium.kit;k.set('polish',.3);delirium.edited('polish',.3,.85,false)})()`); ok(await get('mat') === 'metal', 'Polish brings metal with it');
    /* the artwork behind it: one at a time, all of it, none of it */
    const look = () => js(`(()=>{const k=delirium.kit;return ['bg','halo','bgMed','bgNet','bgDust'].map(q=>k.get(q)).join()})()`), lit = () => js(`[...document.querySelectorAll('.sb-side [data-key^="b-"].cur')].map(x=>x.dataset.key.slice(2)).join()`), snap = n => js(`px('${n}').then(()=>0)`);
    await js(`delirium.kit.setAll({...delirium.first,mat:'metal',motion:false,confirm:false});delirium.time=3;0`); await sleep(300); ok(await lit() === 'halo,bgMed,bgNet,bgDust', 'all four layers are lit: ' + await lit()); await snap('all');
    for (const k of ['bgMed', 'bgNet', 'bgDust', 'halo']) { await press('b-' + k); await snap('no' + k); const d = await js(`apart('all','no${k}')`); ok(d > .02 && !(await lit()).split(',').includes(k), `without ${k} (${d.toFixed(2)})`); if (k !== 'halo') { await press('b-' + k); await snap('again'); ok(await js(`apart('all','again')`) === 0, 'and back again'); } }
    for (const k of ['bgMed', 'bgNet', 'bgDust']) await press('b-' + k); ok(await look() === 'plain,0.8,true,true,true' && await lit() === 'none', 'without the last one it is plain: ' + await look()); await snap('none'); await press('b-halo'); ok(await lit() === 'halo', 'the wheel alone, on plain color'); await snap('wheel'); ok(await js(`apart('none','wheel')`) > 1, 'and it is there');
    await press('b-none'); await press('b-vortex'); ok(await lit() === 'vortex', 'a sky without the wheel: ' + await lit()); await press('b-bgMed'); ok(await lit() === 'bgMed', 'only medallions: ' + await lit()); await press('b-none'); await js(`delirium.pic.btn.surprise.click()`); await sleep(1500); ok(await lit() === 'none' && await get('mat') === 'metal', 'Surprise me leaves a cleared backdrop alone'); await press('b-none'); ok(await lit() === 'halo,bgMed,bgNet,bgDust', 'None again brings it all back');
    const l = await js(`(()=>{delirium.kit.setAll({mat:'glass',matArt:.8});return delirium.linkNow()})()`); await js(`delirium.kit.setAll({mat:'none',matArt:0})`); await js(`location.hash=${JSON.stringify(l)}.split('#')[1];0`); await sleep(500); ok(await get('mat') === 'glass' && Math.abs(await get('matArt') - .8) < .01, 'a link remembers what it is made of');
    await js(`(async()=>{await scene({mat:'metal',s3d:'parallel'});const c=await delirium.shot(1000,500,6),d=c.getContext('2d').getImageData(0,0,1000,500).data;let s=0,n=0,l=0;for(let y=0;y<500;y+=2)for(let x=0;x<500;x+=2){const a=(y*1000+x)*4;s+=Math.abs(d[a]-d[a+2000]);l+=d[a];n++}window.E=[s/n,l/n]})().then(()=>0)`); const E = await js('E'); ok(E[0] > 3 && E[1] > 15, `each eye has its own reflections (${E.map(v => v.toFixed(1))})`);
  }
  ok(!b.errors.length, 'no console errors ' + b.errors.join(' ').slice(0, 300));
} catch (e) { ok(false, e.message); } finally { await b.close(); }
console.log(bad ? bad + ' bad' : 'all good'); process.exitCode = bad ? 1 : 0;
