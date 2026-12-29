/* matter.js — what things are made of: painted, as ever, or metal, glass, or some of each. Every piece is then one clean
   material in one colour; as much of the ornament as is wanted can be engraved in the metal and stain the glass. Metal mirrors a room of soft light, and the pieces around it where the picture shows
   them. Glass is drawn after everything else and bends what is behind it.
   All of this is woven into the shaders of render.js as a second set of them, so the painted ones are never slowed down */
export const MATTER = { none: 'Painted', metal: 'Metal', glass: 'Glass', mix: 'Some of each' };
export const COATS = { gold: ['Gold', '#f2b84b'], silver: ['Silver', '#e4e7ec'], copper: ['Copper', '#e08a5c'], ruby: ['Ruby', '#c8203c'], emerald: ['Emerald', '#1f9d63'], sapphire: ['Sapphire', '#2f62d0'] };
export const oneOf = S => { const n = S.matCol === 'one' ? parseInt(S.matTint.slice(1), 16) : 0; return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, S.matCol === 'one' ? 1 : 0]; };
export const matterOf = S => S.mono ? 0 : ({ metal: 1, glass: 2, mix: 3 })[S.mat] || 0;

/* uMat: which of them, how much of the artwork shows, how polished, and which turn it is (1: only the glass).
   stuff(): 0 painted, 1 metal, 2 glass, 3 glazed like china. Openings, lights and windows stay what they are */
export const STUFF = `
uniform vec4 uMat, uOne;
int stuff(float id,int mode){ if(uMat.x<.5||mode==5||mode==9||mode>10) return 0; if(mode==6) return 4; if(mode==10) return 3; if(mode==2) return 1;
  float k=h1(uint(id*65535.),71u); if(uMat.x<1.5) return 1; if(uMat.x<2.5) return k<.80?2:3; return k<.42?1:k<.74?2:3; }
/* the one plain colour of a piece: its own out of the palette, or the same for all, a shade lighter here and darker there */
vec3 solid(float id){ uint q=uint(id*65535.); if(uOne.w>.5) return uOne.rgb*(.82+.18*h1(q,74u)); int k=int(h1(q,73u)*11.); vec3 c=uPal[k<6?5+k:9+k]; return clamp(mix(vec3(dot(c,vec3(.33))),c,1.25),.02,1.); }
/* gold, silver, copper, or metal in a colour; and as much of the artwork as is wanted, engraved in it */
vec3 metalOf(float id,int mode,vec3 col,float h){ float k=h1(uint(id*65535.),72u); vec3 m=uOne.w>.5?solid(id):mode==2||k<.22?mix(uPal[13],vec3(1.,.78,.40),.5):k<.42?vec3(.90,.91,.93):k<.56?vec3(.95,.62,.45):solid(id)*1.15+.10;
  return mix(m*mix(1.,mix(.62,1.,smoothstep(.1,.8,h)),uMat.y),col*1.10+.06,uMat.y); }
`;
/* the room that shines in everything: a floor, a dark horizon, a bright ceiling and tall windows all round */
const ROOM = `
vec3 room(vec3 r,float s){ vec3 dk=uPal[0]*.6+.04, lt=mix(uGlowC,vec3(.96,.98,1.),.80); float y=r.y;
  vec3 e=mix(dk,mix(uPal[6],uGlowC,.30)*.72,(1.-smoothstep(-.45,-.02,y))*(1.-.5*smoothstep(.6,1.,abs(y)))); e=mix(e,mix(uPal[6],lt,.35)*.72,smoothstep(.0,.12+s,y)); e=mix(e,lt*1.05,smoothstep(.45-s,.92,y));
  float a=atan(r.x,r.z)/6.2831853*5.+.2, x=abs(fract(a)-.5), w=(1.-smoothstep(.15-s*.5,.17+s*.6,x))*smoothstep(-.02-s*.5,.03+s*.5,y)*(1.-smoothstep(.55-s*.4,.60+s*.5,y)); w*=1.-.8*(1.-smoothstep(.0,.014+s*.2,x))*(1.-min(1.,s*4.));
  return (e+lt*w*1.15)*mix(1.,.36,uNight); }
`;
const put = (src, L) => { for (const [a, b] of L) { if (src.split(a).length !== 2) throw new Error('matter: ' + a.slice(0, 40)); src = src.replace(a, () => b); } return src; };

export const surfaceOf = FS => put(FS, [
  ['layout(location=1) out vec4 oN;', 'layout(location=1) out vec4 oN; layout(location=2) out vec4 oM; uniform sampler2D uBeh, uBehD; uniform float uMatPx;'],
  ['void main(){\n', STUFF + ROOM + 'void main(){\n'],
  ['n=bump(n,h,bk*uRelief);', '{ int s0=stuff(id,vK.w==1&&met>.5?2:mode); float k=s0>0&&s0<4?.2*uMat.y:1.; if(k>0.) n=bump(n,h,bk*uRelief*k); }'],
  ['  /* light: a key with a real shadow', '  int st=snow>.4||gem>0.?0:stuff(id,vK.w==1&&met>.5?2:mode); if((uMat.w>.5)!=(st==2)) discard; oM=vec4(0.);\n  /* light: a key with a real shadow'],
  ['  oC=vec4(o,al);', `  if(st>0){
    bool trim=mode==2||(vK.w==1&&met>.5); vec3 own=solid(id), g0=normalize(vN); if(dot(g0,V)<0.) g0=-g0; if(dot(g0,n)<0.) g0=n; n=normalize(mix(g0,n,st==2?0.:st==4?.10:uMat.y)); nv=clamp(dot(n,V),0.,1.); H=normalize(uSun+V);
    float s=.02+.30*(1.-uMat.z), f5=pow(1.-nv,5.); vec3 E=room(reflect(-V,n),s), hot=vec3(1.,.95,.85)*sh*(pow(clamp(dot(n,H),0.,1.),mix(24.,220.,uMat.z))*(.5+.9*uMat.z)); float lv=mix(.80,1.,sh)*(.72+.42*clamp(dot(L,vec3(.33)),0.,1.3)), on=em*sh1;
    if(st==1){ vec3 F=metalOf(id,trim?2:mode,col,h); F+=(1.-F)*f5*.7; o=mix(F*(E*lv+L*.26+hot),lit,on); oM=vec4(clamp(F,0.,1.),.25); }
    else if(st>2){ float F=(.05+(st==4?.35:.95)*f5)*(.4+.6*uMat.z); if(st==3&&mode!=10) o=mix(mix(own,col,uMat.y)*L,lit,on); o=mix(o,E*lv,F)+hot*.6; oM=vec4(vec3(F),.25); }
    else { /* glass: what is behind it, moved aside by the way it is turned, and stained; the thicker it looks, the deeper */
      vec3 T=pow(mix(mix(vec3(.93,.97,.97),own*1.1+.06,uOne.w>.5?.62:.55),clamp(mix(vec3(dot(col,vec3(.33))),col,1.35)*1.25+.12,0.,1.),uMat.y),vec3(.40+1.1*(1.-nv))), m=normalize(uVR*curled(n)); float F=(.05+.75*f5)*(.45+.55*uMat.z), z=1./gl_FragCoord.w; ivec2 top=textureSize(uBeh,0)-1, q0=ivec2(gl_FragCoord.xy), q1=clamp(ivec2(gl_FragCoord.xy-m.xy*.16*uMatPx/max(z,4.)*smoothstep(.3,3.,z)),ivec2(0),top); if(texelFetch(uBehD,q1,0).r<gl_FragCoord.z) q1=q0;
      bool open=texelFetch(uBehD,q1,0).r>=1.; o=E*F*lv+hot+mix(own,col,uMat.y)*L*(.06+.12*uMat.y); T*=1.-F; if(!open) o+=min(texelFetch(uBeh,q1,0).rgb*1.15+.01,1.05)*T; o=mix(o,lit,on*.6); oM=vec4(T,open?1.:.6); }
    float t1=max(o.r,max(o.g,o.b)); if(t1>1.) o=mix(o/t1,vec3(1.),.5*(1.-1./t1));
  }
  oC=vec4(o,al);`]
]);
export const finishOf = FIN => put(FIN, [
  ['void main(){\n', `uniform sampler2D uM;
/* what a polished thing, or a puddle, shows of the picture itself: the colour, and how sure that is. One search for both, for it is long to prepare */
vec4 around(vec2 px,float z,vec3 n){ vec3 P=vec3(along(px)*z,-z), r=reflect(normalize(P),n); P+=n*.012; float t=.02, was=0., k=uWn>12?1.26:1.55, a=0., b=0.; vec2 S=vec2(textureSize(uD,0)), e; vec4 c=vec4(0.); bool front=true, met=false;
  for(int i=0;i<uWn;i++){ float g; e=seenAt(P+r*t,g); if(e.x<0.) break; if(g>0.&&front){ a=was; b=t; met=true; break; } front=g<=0.; was=t; t*=k; }
  if(met){ float g=1., h; for(int j=0;j<6;j++){ float m=(a+b)*.5; vec2 y=seenAt(P+r*m,h); if(y.x>=0.&&h>0.){ b=m; e=y; g=h; } else a=m; }
    ivec2 i=ivec2(e*S); if(g<.02+b*.12&&nn(i).a>.5){ vec2 m=min(e,1.-e); c=vec4(texelFetch(uC,i,0).rgb,smoothstep(0.,.06,min(m.x,m.y))*(1.-smoothstep(1.2,2.6,b))); } }
  return c; }
void main(){
`],
  ['vec3 bg=back(uvs);', 'vec4 M=texelFetch(uM,q,0); if(M.a>.8) uvs-=dec(N).xy*.14; vec3 bg=back(uvs);'],
  ['col*=tint;', `if(M.a>.1) tint=mix(tint,vec3(1.),.6); col*=tint; if(M.a>.8) col+=bg*M.rgb;
    if(M.a>.1||pool){ vec4 A=around(gl_FragCoord.xy,z,n0); if(pool){ float v=1.-max(0.,dot(n0,-normalize(vec3(along(gl_FragCoord.xy),-1.)))); col=mix(col,mix(mix(uVoid*1.7+.05,mix(uGlow,vec3(.72,.80,.92),.7),.34+.30*v)*(1.-.62*uNight),A.rgb,A.a),mix(.34,.94,pow(v,2.5))); } else if(A.a>0.){ /* what is mirrored back toward us turns its far side to the mirror, which the picture does not know: there only the room shines */ A.a*=smoothstep(.15,.55,-reflect(normalize(vec3(along(gl_FragCoord.xy),-1.)),n0).z); vec3 F=M.a<.5?M.rgb:vec3(.05+.75*pow(1.-max(0.,dot(n0,-normalize(vec3(along(gl_FragCoord.xy),-1.)))),5.)); float k=A.a*max(F.r,max(F.g,F.b)); col=col*(1.-k*.88)+A.rgb*F*A.a; } }`],
  ['if(pool) col=mirror(gl_FragCoord.xy,z,n0,col);', ''],
  ['col=mix(col,uPal[0]*.42,clamp(ink*uInk,0.,1.));', 'col=mix(col,uPal[0]*.42,clamp(ink*uInk,0.,1.)*(geo&&M.a>.1?.62:1.));']
]);
