/* ribbons.js — swirling ribbons of light.
   Each is a loop that closes on itself: a twisting sheet of fine streaks with a few bright strands beside it. On the stand
   they circle the object, behind it and in front of it. In a world they hang in the air around whoever travels there, each
   in a place of its own, so one passes by them. They are drawn into the picture of what is in the air (as rain and snow
   are), so whatever stands in front hides them, and videos, both eyes in 3D and the Darkroom have them too.
   Brightness runs slowly along a ribbon and never jumps. */
export const LIGHTS5 = { palette: 'From the palette', neon: 'Neon', gold: 'Liquid gold', ice: 'Ice and violet' };
const SETS = { neon: ['#ff2fa8', '#28e0ff', '#35f0a0', '#b25cff', '#ffc24a'], gold: ['#ffb43c', '#ffd98a', '#ff8f2a', '#fff0c0', '#ffa94d'], ice: ['#8fe6ff', '#c9b2ff', '#6fb4ff', '#f1a8ff', '#e6f6ff'] };
/* palette colors as light: full, and none of them darker than the others */
const bright = c => { const m = Math.max(...c, .05), g = c.reduce((a, b) => a + b) / 3; return c.map(v => Math.max(.06, Math.min(1, (g + (v - g) * 1.5) / m))); };
export function lightsOf(kind, cols, rgb) { return (SETS[kind] || cols.slice(-5)).map(c => bright(rgb(c))); }
/* how many loops, how many strips each has, and how many steps a strip takes */
export const STRIPS = 6;
/* tight: a narrow place. Small loops, on every side and also above and below */
export const plan = (amt, city, light, tight) => ({ loops: tight ? light ? 27 : 54 : city ? 9 * (light ? 2 : 3) : Math.round(3 + 5 * amt), steps: light ? 96 : 180 });

export const RIB_V = `
uniform mat4 uVP; uniform vec3 uEye3, uHue[5]; uniform vec4 uCell; uniform float uT, uWide1, uAmt, uPx; uniform float uTight; uniform int uSteps, uTown;
out vec2 vC; out vec3 vCol; out float vA1, vKind, vS1;
const float TAU2=6.2831853;
/* one loop. s: once round. Whole numbers of waves, so that the end meets the beginning */
vec3 loop(uint id,float s,float t,out float R){
  float a=s*TAU2, d=h1(id,3u)<.5?-1.:1., v=t*(.055+.065*h1(id,4u))*d, p=h1(id,5u)*TAU2, q=h1(id,6u)*TAU2; float n1=2.+floor(h1(id,7u)*2.), n2=3.+floor(h1(id,8u)*3.);
  R=uTight>0.?uTight*(.75+.8*h1(id,9u)):uTown==1?.9+.9*h1(id,9u):1.42+.62*h1(id,9u); float r=R*(1.+.13*sin(n1*a+p+t*.20)+.07*sin(n2*a-q-t*.27)); a+=v;
  vec3 c=vec3(cos(a)*r,R*(.17*sin(n1*a+q-t*.18)+.10*sin(n2*a+p+t*.23)),sin(a)*r);
  /* each leans its own way, and the way it leans goes slowly round */
  float k=uTown==1?h1(id,10u)*1.5:(.10+1.35*h1(id,10u)), w=h1(id,11u)*TAU2+t*.045*d; c=vec3(c.x,c.y*cos(k)-c.z*sin(k),c.y*sin(k)+c.z*cos(k)); return vec3(c.x*cos(w)+c.z*sin(w),c.y,c.z*cos(w)-c.x*sin(w)); }
void main(){
  int L=gl_InstanceID/${STRIPS}, B=gl_InstanceID%${STRIPS}; float s=float(gl_VertexID/2)/float(uSteps), e=float(gl_VertexID&1)*2.-1.; uint id=hsh(uint(L)*131u+977u); vec3 mid=vec3(0.,.12,0.); float seen=1.;
  if(uTight>0.){ vec3 a=uEye3+vec3(uCell.z,0.,uCell.w), c=floor(a/uCell.x)+vec3(L%3-1,L/3%3-1,L/9%3-1); id=hsh(uint(int(c.x)+4096)+hsh(uint(int(c.y)+4096)+hsh(uint(int(c.z)+4096)+uint(L/27)*577u)));
    mid=(c+.2+.6*vec3(h1(id,12u),h1(id,13u),h1(id,14u)))*uCell.x-vec3(uCell.z,0.,uCell.w); seen=1.-smoothstep(uCell.x*.80,uCell.x*1.16,distance(mid,uEye3)); if(h1(id,15u)>.45+.75*uAmt) seen=0.; seen*=1.5; }
  else if(uTown==1){ int g=L%9; vec2 c=floor(uEye3.xz/uCell.x+uCell.zw/uCell.x)+vec2(g%3-1,g/3-1); id=hsh(uint(int(c.x)+4096)+hsh(uint(int(c.y)+4096)+uint(L/9)*577u));
    mid=vec3((c.x+.2+.6*h1(id,12u))*uCell.x-uCell.z,uCell.y+(h1(id,13u)-.35)*1.7,(c.y+.2+.6*h1(id,14u))*uCell.x-uCell.w); seen=1.-smoothstep(uCell.x*.72,uCell.x*1.12,distance(mid.xz,uEye3.xz)); if(h1(id,15u)>.35+.65*uAmt) seen=0.; }
  /* strips: 0 the sheet, the others strands that keep it company, now near and now further off */
  float R, k=float(B), t=uT; vec3 p=loop(id,s,t,R), pn=loop(id,s+.004,t,R), T=normalize(pn-p), O=normalize(p), S1=normalize(cross(T,O)), U=cross(S1,T); float a=s*TAU2, ph=h1(id,16u+uint(B))*TAU2, tw=a*(2.+floor(h1(id,30u)*2.))+t*.25+ph*.0;
  vec3 N=S1*cos(tw)+U*sin(tw); if(B>0){ float m=1.+mod(k,3.), away1=(.05+.17*(.5+.5*sin(a*m+ph+t*.2)))*R*.62; float g=ph+a*m+t*(.10+.03*k); p+=(S1*cos(g)+U*sin(g))*away1*(.6+.4*uWide1); }
  p+=mid; vec3 V=uEye3-p; float dist=length(V); V/=max(dist,1e-4); vec3 X=B==0?N:normalize(cross(T,V)); float slim=uTight>0.?.72:1., w=B==0?.135*slim*uWide1*(.45+.55*sin(a*2.+ph+t*.2)*sin(a*2.+ph+t*.2)):max((B<3?.050:.032)*slim*uWide1,uPx>0.?dist/uPx*2.2:0.);
  gl_Position=uVP*vec4(p+X*w*e,1.);
  /* light that runs along it: long and soft */
  float run=.5+.5*sin(a*(1.+mod(k,2.))-t*(.5+.2*h1(id,40u))+ph); vA1=seen*smoothstep(.10,uTight>0.?.26:.60,dist)*(B==0?.55:B<3?1.:.62)*(.30+.70*run*run); if(B>0&&uTown==0&&float(B)>2.+4.*uAmt) vA1=0.;
  int h0=int(h1(id,50u)*5.); vec3 c0=uHue[(h0+(B>2?1:0))%5], c1=uHue[(h0+2)%5]; vCol=mix(c0,c1,smoothstep(.2,.8,.5+.5*sin(a+ph*.5+t*.11))); vC=vec2(s,e); vKind=float(B); vS1=h1(id,60u); }`;
export const RIB_F = `
in vec2 vC; in vec3 vCol; in float vA1, vKind, vS1; uniform float uPale, uT, uGain; out vec4 o;
void main(){ float x=abs(vC.y), a, w;
  if(vKind<.5){ /* silk: streaks along it, brighter at one hem */ float v=vC.y*.5+.5, f=0.; for(int i=0;i<4;i++){ float k=float(i); f+=pow(.5+.5*sin(v*(9.+k*8.)+vS1*30.+k*2.1+sin(vC.x*6.2831853*(1.+k)+uT*.2+k)*1.5),5.); } a=(.16+.30*f+.7*pow(v,14.))*smoothstep(1.,.80,x); w=.25*pow(v,14.); }
  else { float g=exp(-x*x*9.)-.0001; a=g*.42+.95*exp(-x*x*85.); w=exp(-x*x*150.)*.85; }
  a*=vA1*uGain; if(a<.003) discard; vec3 c=mix(vCol,vec3(1.),clamp(w,0.,1.));
  /* on a dark sky light is added; on a pale one it has to cover a little to be seen */
  o=vec4(c*min(a,1.35),clamp(a*mix(.22,.92,uPale),0.,1.)); }`;
