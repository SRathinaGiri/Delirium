/* curls.js — two kinds of ornament that are not tiles, so they never repeat and follow whatever shape they are on.
   Curls: every one is a disc lying on the surface around a point in space. The large ones lie on top, smaller ones fill what is left, and
   the ground runs round them in rings, down to loose beads. A curl is a band that winds inward and shrinks by the same share with every turn:
   a gold rim, figures, a row of pearls. Marble: paint poured into paint, its colors in layers with a thin line of gold between. */
export const CURLS = `
uniform vec3 uFlo;   /* how much has curls, how much is marbled, how large the curls are */
vec3 pearl(vec2 e,vec3 a,vec3 b,float f,inout float h){ float l=length(e), k=1.-smoothstep(1.-f,1.+f,l); h=mix(h,.35+.95*sqrt(max(0.,1.-l*l)),k); return mix(b,mix(mix(a,b,.35*smoothstep(.55,1.,l)),vec3(1.),.6*(1.-smoothstep(.08,.34,length(e-vec2(-.26,.28))))),k); }
vec3 curls(vec3 p,vec3 n,float S,uint sd,Set c,float px,out float h,out float met,out float id){
  h=.10; met=0.; id=h1(sd,21u); float ring=9., sc=S, R=1., g=0., f=0.; int lv=-1; uint who=0u; vec2 at=vec2(0.);
  /* first: which curl lies here */
  for(int j=0;j<32;j++){
    int L=j>>3, k=j&7; if(k==0){ if(lv>=0||L>0&&ring<.034) break; sc=S*(L==0?1.:L==1?.55:L==2?.30:.125); f=px/sc; if(f>.24){ lv=-2; break; } }
    vec3 q=p/sc+float(L)*vec3(7.31,3.17,5.73)+31.7; ivec3 e=ivec3(floor(q-.5))+ivec3(k&1,k>>1&1,k>>2); uint s=hsh(uint(e.x+512)+hsh(uint(e.y+512)+hsh(uint(e.z+512)+sd%61u+uint(L)*97u))); vec3 r=q-(vec3(e)+.5+(vec3(h1(s,1u),h1(s,2u),h1(s,3u))-.5)*.6); float y=dot(r,n), R0=mix(.36,.50,h1(s,4u)), w=R0*R0-y*y;
    vec3 t=r-n*y; float l=length(t);
    if(w>R0*R0*.16&&l<sqrt(w)+.14){ w=sqrt(w); vec3 X=normalize(cross(n,normalize(vec3(h1(s,5u),h1(s,6u),h1(s,7u))-.503))); vec2 u=vec2(dot(t,X),dot(t,cross(n,X))); bool curl=L<3&&h1(s,8u)<.74; float g0=mix(.42,.78,h1(s,9u)), o=w; if(h1(s,10u)<.5) u.y=-u.y;
      { float a=uLiveT*uLive*(.2+.3*h1(s,19u)), ca=cos(a), sa=sin(a); u=vec2(ca*u.x-sa*u.y,sa*u.x+ca*u.y); } if(curl) o=w*exp(-g0*(.5+atan(u.y,u.x)/6.2831853));
      float d=l-o; if(d<0.){ if(lv<0||h1(s,11u)>h1(who,11u)){ lv=L; who=s; at=u; R=w; g=curl?g0:0.; } } else ring=min(ring,d*sc/S); } }
  if(ring<.034&&lv!=0) lv=-3;
  /* then: what is drawn on it */
  Set k=pick(who,h1(who,12u)<.5?2:0); float l=length(at), a=atan(at.y,at.x)/6.2831853, lod=0., go=0.; vec3 o, light=uPal[11], under=k.deep, tu=vec3(0.); vec2 e=vec2(9.); float ef=.1;
  if(lv==-3){ float v=ring/.034, fv=px/S/.034; h=.95*smoothstep(0.,.3,v)*(1.-smoothstep(.62,.9,v))+.1; met=.7; o=mix(mix(c.deep,uPal[13],smoothstep(.12-fv,.12+fv,v)),c.mid*.55,smoothstep(.62-fv,.62+fv,v)); }
  else if(lv<0) o=lv==-2?mix(c.mid,uPal[13],.18):c.mid;
  else { h=.12; under=mix(k.mid*.62,k.deep,.35); o=under;
    if(lv==3){ e=at/R/.92; ef=min(.5,f/R*1.2); under=c.mid; if(h1(who,14u)>.62) light=uPal[15+int(h1(who,15u)*5.)]; }
    else if(g>0.){
      float z=-log(max(l,1e-4)/R)/g-(.5+a), tr=floor(z), v=z-tr, ph=tr+.5+a, w=max(l*(1.-exp(-g)),1e-4), fv=min(.45,f/w), N=floor(6.2831853/(1.-exp(-g))*(1.05+.5*h1(who,16u))), x=(v-.12)/.58, kind=h1(who,17u), round1=sqrt(max(0.,1.-(2.*x-1.)*(2.*x-1.))), ex=abs(fract(ph*N)-.5)*2.;
      if(tr>3.5){ met=.6; light=uPal[13]; e=at/R/exp(-g*4.); ef=min(.5,f/R*8.); }
      else if(v<.12){ h=1.; met=.9; o=mix(mix(uPal[0],uPal[13],.35),uPal[13],smoothstep(.02,.02+fv,v)); }
      else if(v>.74){ float M=floor(N*2.1); e=vec2((fract(ph*M)-.5)*2.,((v-.74)/.26-.5)*2.)*1.06; ef=min(.6,fv*5.); }
      else if(v<.70){
        if(kind<.55){ tu=vec3(ph*N,x,frac(BANDS[int(h1(who,18u)*11.)],who,2)); lod=log2(max(1.,fv*300.)); h=round1*.9; go=.5; }
        else if(kind<.78){ float t=smoothstep(-fv*1.7,fv*1.7,1.-x-ex*.95); o=mix(k.deep,mix(k.ivory,k.a1,step(.5,fract(ph*N*.125))),t); h=.2+.8*t; }                    // saw teeth
        else { float t=smoothstep(.5-fv*1.7,.5+fv*1.7,ex); o=mix(mix(k.mid,k.ivory,t),k.deep,.55*x); h=.3+round1*.8+.2*t; } } }                                           // ribs
    else { /* or a medal, with pearls about it */
      float v=l/R, fv=f/R; if(v>.93){ h=1.15; met=.9; o=mix(uPal[13],mix(uPal[0],uPal[13],.35),smoothstep(1.-fv,1.,v)); }
      else if(v>.72){ e=vec2((fract(a*26.)-.5)*1.9,((v-.72)/.21-.5)*2.1); ef=min(.6,fv*9.); }
      else { tu=vec3(at/R/.70*.47+.5,frac(MEDS[int(h1(who,18u)*17.)],who,1)); lod=log2(max(1.,fv*170.)); h=.6*sqrt(max(0.,1.-v*v*2.)); go=1.; } }
    if(go>0.){ float h2; o=paint(textureLod(uAtl,tu,lod).rgb,textureLod(uAtl,vec3(tu.xy,acc(int(tu.z))),lod).rg,k,h2); h+=h2*go; }
    if(e.x<8.) o=pearl(e,light,under,ef,h); }
  return o; }
vec3 marble(vec3 p,out float h,out float id){
  vec3 q=p*.80+7.; float t=uT2*.05*min(1.,uLive*2.); for(int i=1;i<6;i++){ float k=float(i)*1.17; q+=vec3(.62,.50,.62)/k*sin(k*(q.yzx*1.25+q.zxy*.55)+vec3(1.7,4.1,2.9)*k+t*k); }
  float v=(q.x+q.y*.7+q.z*.9)*2.4, fw=max(fwidth(v),1e-4), i=floor(v), f=v-i; uint s=hsh(uint(int(i)+4096)); float w=.5+.5*sin(i*2.4+q.z*1.3); int k1=int(h1(s,1u)*8.); vec3 a=k1<3?uPal[5+int(h1(s,2u)*6.)]:k1<5?uPal[11+int(h1(s,3u)*2.)]:k1<7?uPal[15+int(h1(s,4u)*5.)]:uPal[int(h1(s,5u)*3.)];
  vec3 o=mix(a,mix(a,uPal[11],.35),smoothstep(.2,.8,f)*w); /* thin veins inside a layer */ float r=abs(fract(f*3.+.35*sin(q.y*5.))-.5)*2., rw=fw*3.; o=mix(o,mix(a*.55,uPal[0],.3),(1.-smoothstep(.10,.10+rw,r))*.65*(1.-smoothstep(.3,.9,rw)));
  float e=min(f,1.-f), g=(1.-smoothstep(.045,.045+fw,e))*(1.-smoothstep(.4,1.,fw)); o=mix(o,uPal[13],g); h=.15+.8*g; id=fract(h1(s,9u)); return mix(o,mix(uPal[5],uPal[11],.35),smoothstep(.8,2.5,fw)); }
/* does this piece have some of it? 1 curls, 2 marble */
int flows(uint s,float up){ float a=h1(s,41u); if(uFlo.x>0.&&a<uFlo.x&&!(uFlo.y>0.&&up>.6)) return 1; return uFlo.y>0.&&h1(s,42u)<uFlo.y*(up>.6?2.:1.)?2:uFlo.x>0.&&a<uFlo.x?1:0; }
`;
