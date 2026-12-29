/* flames.js — fire that burns where it stands: in the furnaces of the foundry, on chimneys, and, when somebody asks for it,
   on every lamp of every world and round the foot of the object. One flame is a flat piece that always faces the eye and
   stands where its lamp stands, so it bends with a curling city and turns with a big wheel. Its shape is worked out in the
   drawing: tongues that climb and part, in four bands from the core to the rim, like a print. It flows; nothing flashes. */
export const SPARKS = 7, ROWS = 8;
/* corners of the flame, in rows so that it can bend, then of its sparks. x, y: the corner, zone: 0 the flame, or which spark */
export const flameMesh = () => { const v = [], i = []; for (let r = 0; r <= ROWS; r++) { for (const x of [-1, 0, 1]) v.push(x, r / ROWS, 0, 0, 1, 0, 0, 0, 0); if (r) for (const c of [0, 1]) { const a = r * 3 + c, b = a - 3; i.push(b, b + 1, a, a, b + 1, a + 1); } } for (let k = 1; k <= SPARKS; k++) { const o = v.length / 9; for (const [x, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) v.push(x, y, 0, 0, 1, 0, 0, 0, k); i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } return { v: new Float32Array(v), i: new Uint32Array(i) }; };
const row = (p, up, w, h, seed, group) => [w, up[0] * h, 0, p[0], 0, up[1] * h, 0, p[1], 0, up[2] * h, w, p[2], seed, 0, 1, group, 0, 0, 0, 0];
/* the fires a piece of a world has of its own */
export const firesIn = g => new Float32Array((g.fires || []).flatMap((f, i) => row(f.p, [0, 1, 0], f.w, f.h, 100 + i * 37, 0)));
/* one flame for every lamp in it. A ball burns from its top, a lantern from within */
export function lampsIn(g) {
  const L = []; for (const q of g.parts) { if (q.name !== 'ball' && q.name !== 'lantern') continue; const D = q.data; for (let i = 0; i < q.n; i++) { const o = i * 20; if (D[o + 13] !== 3) continue; const y = [D[o + 1], D[o + 5], D[o + 9]], s = Math.hypot(...y), a = q.name === 'ball' ? .1 : -1.55, k = q.name === 'ball' ? 1 : .85, p = [D[o + 3] + y[0] * a, D[o + 7] + y[1] * a, D[o + 11] + y[2] * a]; L.push(...row(p, y.map(v => v / s), s * k * 1.9, s * k * 5.6, D[o + 12] % 4096, D[o + 15])); } } return new Float32Array(L);
}
/* round the foot of an object on its stand */
export const ringOf = (r, y, n) => new Float32Array(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, h = .42 + .16 * Math.sin(i * 2.4) + .08 * Math.sin(i * 5.1); return row([Math.sin(a) * r, y, Math.cos(a) * r], [0, 1, 0], .30, h, 60 + i * 53, 0); }).flat());
/* a beacon on the highest point in the middle of a building */
export function beaconOn(g) { const F = g.field; if (!F) return []; for (let y = 3.4; y > -1; y -= .04) if (F.sd([0, y, 0]) < .03) return new Float32Array(row([0, y - .04, 0], [0, 1, 0], .34, 1.05, 77, 0)); return []; }
/* V: takes the place of main() in the shader that draws everything else, whose bends and curls it needs */
export const FLAME_V = `
uniform vec3 uEye3, uRise1; uniform vec4 uFar; uniform float uTall, uFat; out vec2 fC; out vec4 vF; out float vKind;
vec3 stood(vec3 p){ if(uWarp.x+uWarp.y>0.) p=warp(p); vec3 w=(uM*vec4(p,1.)).xyz; if(uRing2.x>0.) w=ring(w); return w; }
void main(){
  mat4 G=uG[int(i3.w)]; vec3 t=vec3(i0.w,i1.w,i2.w), up=vec3(i0.y,i1.y,i2.y)*uTall; float wide=i0.x*uFat, tall=length(up); uint id=uint(i3.x)*7u+uTint*131u+uint(gl_InstanceID)*977u;
  vec3 a=(G*vec4(t,1.)).xyz, b=i3.w>.5?a+vec3(0.,tall,0.):(G*vec4(t+up,1.)).xyz; if(uGrow<1.) b=mix(a,b,uGrow); float k=length(mat3(uM)*vec3(0.,1.,0.)); a=stood(a); b=stood(b); if(i3.w>.5) b=a+vec3(0.,tall*k,0.);
  vec2 z; vec3 p=curl(a,z), q=curl(b,z), T=q-p; float H=length(T); T/=max(H,1e-5); vec3 V=uEye3-(p+q)*.5; float D=length(V); V/=max(D,1e-4); float shrunk=H/max(tall*k,1e-5); wide*=k*shrunk;
  float over=smoothstep(.75,.98,abs(dot(T,V))); T=normalize(mix(T,uRise1,over*.7)); vec3 S=normalize(cross(T,V)); fC=vec2(aP.x,aP.y); vKind=aZ; vF=vec4(h1(id,1u),wide/max(H,1e-4),(1.-smoothstep(uFar.x,uFar.y,D)*uFar.z)*smoothstep(max(.10,H*.30),max(.45,H*1.3),D),0.);
  if(aZ<.5) p+=S*aP.x*wide+T*H*(aP.y*1.26-.06);
  else { uint s=hsh(id+uint(aZ)*31u); float u=fract(uT*(.16+.12*h1(s,2u))+h1(s,3u)), r=max(H*.022,D*.0016)*(.6+.8*h1(s,4u)); p+=T*H*(.35+1.9*u)+S*wide*(.55*sin(uT*(.9+h1(s,5u))+h1(s,6u)*40.)*(.35+u)+(h1(s,7u)-.5)*.6); p+=(S*aP.x+T*(aP.y*2.-1.))*r; vF.w=u; fC.y=aP.y*2.-1.; vF.z*=smoothstep(0.,.12,u)*(1.-smoothstep(.55,1.,u)); }
  gl_Position=uVP*vec4(p,1.);
  if(uSmear.z>0.) for(int j=0;j<2;j++){ float d=clamp(uSmear.x+uSmear.y*gl_Position.y/max(gl_Position.w,.02),0.,1.)*9.; int i=int(min(d,8.)); d-=float(i); gl_Position=(uPast[i]*(1.-d)+uPast[i+1]*d)*vec4(p,1.); }
}`;
export const FLAME_F = `
in vec2 fC; in vec4 vF; in float vKind; uniform vec3 uHue[5]; uniform float uT, uPale, uGain; out vec4 o;
float nz(vec2 p){ ivec2 i=ivec2(floor(p))+4096; vec2 f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(hsh(uint(i.x)+hsh(uint(i.y))),3u),h1(hsh(uint(i.x+1)+hsh(uint(i.y))),3u),f.x),mix(h1(hsh(uint(i.x)+hsh(uint(i.y+1))),3u),h1(hsh(uint(i.x+1)+hsh(uint(i.y+1))),3u),f.x),f.y); }
void main(){
  vec3 c; float a, s=vF.x*40.;
  if(vKind>.5){ float l=length(fC); a=exp(-l*l*3.)*.6+smoothstep(.55,.3,l); a*=smoothstep(1.,.7,l); c=mix(uHue[1],uHue[3],vF.w); }
  else {
    float y=fC.y*1.26-.06, t=uT*1.05+s, x=fC.x*vF.y; x+=(.085*sin(y*5.2-t*2.9)+.045*sin(y*10.5-t*4.7+1.3))*max(y,0.)*(.6+vF.y*.6);
    float e=clamp(abs(x)/(vF.y*.74),0.,1.), n=.64*nz(vec2(x*4.2+s,y*2.5-t*1.55))+.36*nz(vec2(x*9.5-s,y*5.6-t*2.6));
    float H=(1.-pow(e,1.7))*(.52+.74*n), q=1.-max(y,0.)/max(H,.02); if(e>=1.) q=-1.; q=min(q,1.15-e*e*.75); float f=max(fwidth(q),.012);
    /* from the rim inward: four bands, with soft edges */
    c=mix(uHue[3],uHue[2],smoothstep(.10-f,.24+f,q)); c=mix(c,uHue[1],smoothstep(.34-f,.50+f,q)); c=mix(c,mix(uHue[0],vec3(1.,.99,.93),.45),smoothstep(.62-f,.84+f,q)); a=smoothstep(-f*.5,.07+f,q)*smoothstep(-.02,.07,y);
    vec2 g=vec2(fC.x,(y-.38)*1.55); float gl1=max(0.,1.-length(g)); gl1*=gl1*.34*(1.-uPale*.6); c=mix(uHue[2],c,a/(a+gl1+1e-4)); a=a+gl1*(1.-a); }
  a*=vF.z*uGain; if(a<.004) discard; o=vec4(c*a,clamp(a*mix(.80,1.,uPale),0.,1.)); }`;
