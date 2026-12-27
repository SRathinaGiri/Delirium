/* skytest — the backdrop moves slowly, without a jump, and stands still when it is told to. node tools/skytest.mjs [phone] */
import { open } from './shot.mjs'; const mob = process.argv[2] === 'phone', b = await open(mob ? { w: 390, h: 844, mobile: true } : { w: 1000, h: 700 }); let bad = 0; const ok = (t, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + t, x); if (!c) bad++; };
try {
  /* only the sky: a corner strip of the picture that nothing else reaches */
  const run = (set, ts, on = true) => b.js(`(async()=>{const e=delirium;e.kit.setAll({motion:false,grain:0,skyMove:${on},${set}});const L=[];let p=null;for(const t of ${JSON.stringify(ts)}){e.time=t;const c=await e.shot(600,400,4),d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,110,300).data;if(p){let s=0,m=0;for(let i=0;i<d.length;i+=4){const v=Math.abs(d[i]-p[i])+Math.abs(d[i+1]-p[i+1])+Math.abs(d[i+2]-p[i+2]);s+=v/3;if(v>150)m++}L.push([s/(d.length/4),m/(d.length/4)])}p=d}return L})()`);
  for (const bg of ['cosmos', 'print', 'sun', 'fractal']) {
    const near = await run(`bg:'${bg}'`, [3, 3 + 1 / 30, 21, 21 + 1 / 30, 77, 77 + 1 / 30, 400, 400 + 1 / 30]), step = near.filter((_, i) => i % 2 === 0), far = await run(`bg:'${bg}'`, [0, 6]), off = await run(`bg:'${bg}'`, [0, 6, 300], false);
    if (bg !== 'sun') ok(bg + ' moves within six seconds', far[0][0] > 1.5, far[0][0].toFixed(1)); ok(bg + ' never jumps from one frame to the next', step.every(s => s[0] < 2.5 && s[1] < .01), step.map(s => s.map(v => v.toFixed(3)).join('/')).join(' ')); ok(bg + ' stands still when switched off', off.every(s => s[0] === 0), off.map(s => s[0].toFixed(2)).join(' '));
  }
  ok('a look keeps the switch as it is', await b.js("(async()=>{delirium.kit.set('skyMove',false);await delirium.pic.app.pick('Lapis head');return delirium.kit.get('skyMove')===false})()"));
  ok('the switch is in Backdrop and in a link', await b.js("(async()=>{const u=delirium.linkNow().split('#p=')[1];return atob(u.replace(/-/g,'+').replace(/_/g,'/')).includes('\"skyMove\":false')})()")); ok('no errors', !b.errors.length, b.errors.slice(0, 2).join());
} catch (e) { ok('the test ran to its end', false, e.message); } finally { await b.close(); } console.log(bad ? bad + ' FAILED' : 'all good'); process.exitCode = bad ? 1 : 0;
