/*
 * Beach vs Desert · Bildprogramm (WebGL2, nur Darstellung).
 *
 * Ablauf je Bild: Schattenkarte, Szene in hoher Farbtiefe (mit Kantenglättung), Umgebungsverdeckung, Leuchten, Farbabstimmung.
 * Nichts wird von Bild zu Bild mitgeführt; jedes Bild folgt allein aus den übergebenen Listen und der Zeit.
 */
(function () {
'use strict';
const B = EBS.BuildOff, { MAT, norm, cross } = B, STRIDE = 48, SHADOW = 4096;
// ---------------------------------------------------------------- Matrizen (spaltenweise)
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const matmul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const lookAt = (e, c) => { const z = norm(e.map((v, i) => v - c[i])), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot3(x, e), -dot3(y, e), -dot3(z, e), 1]); };
const ortho = (l, r, b, t, n, f) => new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]);
const apply = (m, p) => [0, 1, 2, 3].map((i) => m[i] * p[0] + m[i + 4] * p[1] + m[i + 8] * p[2] + m[i + 12]);
/** Lage eines Körpers: Ort, Drehung um die Hochachse, Neigung, Rollen, Größe (sx, sy, sz). */
function pose(x, y, z, yaw = 0, pitch = 0, roll = 0, sx = 1, sy = sx, sz = sx) {
  const cy = Math.cos(yaw), s1 = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const R = [cy * cr + s1 * sp * sr, cp * sr, -s1 * cr + cy * sp * sr, -cy * sr + s1 * sp * cr, cp * cr, s1 * sr + cy * sp * cr, s1 * cp, -sp, cy * cp];
  return new Float32Array([R[0] * sx, R[1] * sx, R[2] * sx, 0, R[3] * sy, R[4] * sy, R[5] * sy, 0, R[6] * sz, R[7] * sz, R[8] * sz, 0, x, y, z, 1]);
}
const IDENT = pose(0, 0, 0);

// ---------------------------------------------------------------- Bildprogramme
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler2D;\n';
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.9)*.08;}\n`;
const IN = 'layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec3 aM;\n';
const OUTS = 'out vec3 vW;out vec3 vN;out vec3 vC;out vec3 vO;out vec4 vS;out float vX;flat out int vK;flat out float vR;\n';
const SKYFN = `uniform vec3 uSkyTop;uniform vec3 uSkyLow;uniform vec3 uSkyGlow;uniform vec3 uSunDisc;uniform vec3 uDiscCol;uniform float uStars;uniform float uCloud;uniform vec3 uCloudCol;uniform vec3 uCloudDark;
vec3 skyBase(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uSkyLow,uSkyTop,1.-exp(-h*8.5));float s=max(dot(d,uSunDisc),0.);c+=uSkyGlow*(pow(s,6.)*.42+pow(s,48.)*.5)*(1.-.6*h);return c;}\n`;
const fin = (sh) => (sh ? 'gl_Position=uLight*vec4(w,1.);' : 'vW=w;vS=uLight*vec4(w,1.);gl_Position=uVP*vec4(w,1.);');
/** Feste Körper: Blätter, Fahnen und Meer bewegen sich hier. */
const vsRigid = (sh) => HEAD + IN + (sh ? '' : OUTS) + `uniform mat4 uVP;uniform mat4 uLight;uniform mat4 uModel;uniform float uTime;uniform vec3 uTint;
void main(){int k=int(floor(aM.x+.5));vec3 p=aP,n=aN;float x=aM.z;
 vec3 w=(uModel*vec4(p,1.)).xyz;
 if(k==${MAT.leaf}){w.y+=sin(uTime*1.5+w.x*.8+w.z)*.10*x*x;w.x+=sin(uTime*1.1+w.z*.7)*.09*x*x;}
 if(k==${MAT.cloth}){w.z+=sin(uTime*4.6-x*5.5+w.y*2.)*.13*x;w.y+=sin(uTime*3.1-x*4.)*.045*x;}
 vec3 nn=mat3(uModel)*n;
 if(k==${MAT.sea}){float d=clamp(x*.8,0.,1.);float a=w.x*.35+uTime*.9,b=w.z*.42-uTime*1.15,c=(w.x+w.z)*.8+uTime*1.7;w.y+=d*(sin(a)*.09+sin(b)*.10+sin(c)*.035);nn=normalize(vec3(-d*(cos(a)*.0315+cos(c)*.028),1.,-d*(cos(b)*.042+cos(c)*.028)));}
 ${sh ? `if(k==${MAT.sea}||k==${MAT.ground}||k==${MAT.wave}||k==${MAT.glow})w.y=-90.;` : 'vN=nn;vC=aC*uTint;vO=aP;vX=x;vK=k;vR=0.;'}${fin(sh)}}`;
/** Steine: je Stein Ort und Drehung, Größe, Höhe, Neigung, Kennzahl, Farbe. */
const vsBlock = (sh) => HEAD + IN + 'layout(location=4)in vec4 iA;layout(location=5)in vec4 iB;layout(location=6)in vec4 iC;\n' + (sh ? '' : OUTS) + `uniform mat4 uVP;uniform mat4 uLight;
void main(){vec3 p=aP*vec3(iB.x,iB.y,iB.x),n=aN;float ct=cos(iB.z),st=sin(iB.z);p=vec3(p.x,p.y*ct-p.z*st,p.y*st+p.z*ct);n=vec3(n.x,n.y*ct-n.z*st,n.y*st+n.z*ct);
 float c=cos(iA.w),s=sin(iA.w);vec3 w=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s)+iA.xyz;
 ${sh ? '' : 'vN=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);vC=iC.rgb*aC;vO=aP;vX=iC.w;vK=int(floor(aM.x+.5));vR=iB.w;'}${fin(sh)}}`;
/** Figuren: Beine, Arme, Kopf, Augen, Ohren, Mund und Schwanz bewegen sich um ihre Drehpunkte. */
const vsChar = (sh) => HEAD + IN + (sh ? '' : OUTS) + `uniform mat4 uVP;uniform mat4 uLight;uniform vec4 uA;uniform vec4 uB;uniform vec4 uCh;uniform vec4 uD;uniform vec4 uP1;uniform vec4 uP2;
void rx(inout vec3 p,inout vec3 n,vec3 o,float a){float c=cos(a),s=sin(a);p-=o;p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c)+o;n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);}
void rz(inout vec3 p,inout vec3 n,vec3 o,float a){float c=cos(a),s=sin(a);p-=o;p=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z)+o;n=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);}
void ry(inout vec3 p,inout vec3 n,float a){float c=cos(a),s=sin(a);p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);}
void main(){vec3 p=aP,n=aN;int q=int(floor(aM.y+.5));float st=uB.y,w=uB.z,carry=uCh.x,cheer=uCh.y,blink=uCh.z,open=uCh.w;float hip=uP1.x,ex=uP2.x;vec3 sho=vec3(uP1.y,uP1.z,uP1.w);
 if(q==10||q==11){float a=(q==10?-1.:1.)*sin(st)*.6*w;rx(p,n,vec3(0.,hip,-sho.z),a);}
 if(q==1||q==2){float a=(q==1?1.:-1.)*sin(st)*(sho.x<0.?.6:.95)*w;rx(p,n,vec3(0.,hip,sho.x<0.?sho.z:0.),a);p.y+=max(0.,(q==1?1.:-1.)*cos(st))*.09*w;}
 if(q==3||q==4){float sg=q==3?-1.:1.;vec3 o=vec3(sg*sho.x,sho.y,sho.z);float a=-(q==3?1.:-1.)*sin(st)*.75*w*(1.-carry);float up=max(carry,cheer);rx(p,n,o,a-up*2.55-uD.w*.9);rz(p,n,o,sg*(cheer*(.35+.35*sin(uB.w*0.+st*1.7+float(q)))-carry*.22));}
 if(q==9){rx(p,n,vec3(0.,.34,-.18),sin(st*1.+.6)*.16*w+.08*sin(st*.5));}
 if(q==6){p.y=ex+(p.y-ex)*(1.-.93*blink);}
 if(q==7){float sg=sign(p.x);rz(p,n,vec3(sg*.22,ex+.1,0.),-sg*(.10*sin(st*2.)*w+uD.w*.55));}
 if(q==8){vec3 o=vec3(0.,uP2.y,uP2.z);p=o+(p-o)*vec3(.55+.6*open,.10+1.25*open,1.);}
 if(q>=5&&q<=8){vec3 o=vec3(0.,uP2.w,0.);p-=o;ry(p,n,uD.x);p+=o;rx(p,n,o,.07*sin(st*2.)*w+uD.y-carry*.16);}
 float sq=1.+uD.z;p.y*=sq;p.xz*=1.-uD.z*.5;p.y+=abs(sin(st))*.085*w;rz(p,n,vec3(0.),sin(st)*.055*w);
 if(abs(uB.w)>.001)rx(p,n,vec3(0.,.6,0.),uB.w);
 p*=uB.x;ry(p,n,uA.w);vec3 wpos=p+uA.xyz;
 ${sh ? '' : 'vN=n;vC=aC;vO=aP;vX=aM.z;vK=int(floor(aM.x+.5));vR=0.;'}${fin(sh).replaceAll('vec4(w,1.)', 'vec4(wpos,1.)').replace('vW=w;', 'vW=wpos;')}}`;
const FS = HEAD + NOISE + SKYFN + `in vec3 vW;in vec3 vN;in vec3 vC;in vec3 vO;in vec4 vS;in float vX;flat in int vK;flat in float vR;layout(location=0)out vec4 o;
uniform sampler2DShadow uShadow;uniform float uTime;uniform vec3 uEye;uniform vec3 uDir;uniform vec3 uSun;uniform vec3 uUp;uniform vec3 uDown;uniform vec3 uHaze;uniform vec4 uLP[12];uniform vec3 uLC[12];uniform int uLN;uniform float uNight;uniform float uWet;uniform float uFade;
const vec2 PD[12]=vec2[12](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float shadow(float lam){vec3 s=vS.xyz*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;float b=.0007+.0018*(1.-lam),r=0.;for(int i=0;i<12;i++)r+=texture(uShadow,vec3(s.xy+PD[i]*(1.7/${SHADOW}.),s.z-b));return r/12.;}
vec3 sky(vec3 d){d.y=abs(d.y)+.02;return skyBase(normalize(d));}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
/** Eingemeißelte Zeichen der Wüste (Abstand zur Linie). */
float glyph(vec2 p,float s){float r=floor(s*7.);
 if(r<1.){float d=abs(length(p-vec2(0.,.10))-.085);d=min(d,seg(p,vec2(0.,.01),vec2(0.,-.2)));return min(d,seg(p,vec2(-.11,-.04),vec2(.11,-.04)));}
 if(r<2.){vec2 q=vec2(p.x,abs(p.y));float d=abs(length(q-vec2(0.,-.13))-.21);d=max(d,-(q.y+.0));return min(d,max(0.,length(p)-.05));}
 if(r<3.){float d=1.;for(int i=0;i<3;i++){float y=.1-float(i)*.1;float z=abs(fract(p.x*5.)-.5)*.1;d=min(d,max(abs(p.y-y-z+.025),abs(p.x)-.17));}return d;}
 if(r<4.){float a=atan(p.y,p.x),k=length(p);float d=abs(k-.075);return min(d,max(abs(sin(a*4.))*k*.25,max(.11-k,k-.18)));}
 if(r<5.){float d=seg(p,vec2(-.14,-.14),vec2(0.,.14));d=min(d,seg(p,vec2(0.,.14),vec2(.14,-.14)));return min(d,seg(p,vec2(-.14,-.14),vec2(.14,-.14)));}
 if(r<6.){float d=abs(length((p-vec2(0.,.0))*vec2(1.,.72))-.1);d=min(d,seg(p,vec2(0.,.13),vec2(0.,-.13)));return min(d,seg(p,vec2(-.17,.02),vec2(.17,.02)));}
 return 1.;}
/** Muschel und Seestern der Sandburgen. */
float shell(vec2 p,float s){float r=floor(s*7.);
 if(r<2.){vec2 q=p+vec2(0.,.12);float a=atan(q.x,q.y),k=length(q);float e=.26*cos(a*.95);if(k>e+.02||abs(a)>1.35)return 1.;return min(abs(k-e),abs(sin(a*6.))*k*.17+.004);}
 if(r<3.){float a=atan(p.y,p.x)+.3,k=length(p);float e=.10+.075*cos(a*5.);return abs(k-e);}
 if(r<4.){float a=atan(p.y,p.x),k=length(p);return k>.19?1.:abs(fract(k*7.-a/6.2832)-.5)*.13;}
 return 1.;}
void main(){
 int k=vK;vec3 V=normalize(uEye-vW),n=normalize(vN);if(dot(n,V)<0.&&k!=${MAT.sea}&&k!=${MAT.ground})n=-n;vec3 c=vC,em=vec3(0.);float gloss=.05,pw=18.,wrap=.22,ao=1.,rim=.16,alpha=1.;
 if(k==${MAT.glow}){o=vec4(c*uFade,1.);return;}
 if(k==${MAT.ground}){
  vec2 p=vW.xz;float des=clamp(vX,0.,1.),wet=(1.-des)*smoothstep(-.03,-.105,vW.y);float far=smoothstep(60.,14.,length(uEye-vW));
  float g=fbm(p*.55),f=vn(p*9.)*.5+vn(p*23.)*.5;c*=.88+.20*g+.10*(f-.5)*far;
  float rp=p.x*1.2+p.y*4.6+fbm(p*.5)*7.,rip=sin(rp)*.5+.5;float am=(.05+.13*des)*(1.-wet)*mix(.35,1.,far)*smoothstep(.25,.6,vn(p*.21+4.));c*=1.-am*.55*rip;n=normalize(n+vec3(-cos(rp)*.35*am*1.2,0.,-cos(rp)*am*2.2));
  float rush=uWet*(1.-des)*smoothstep(1.5,-1.,p.x);wet=max(wet,rush*.85);c=mix(c,c*vec3(.60,.56,.55),wet);gloss=mix(.02,.55,wet);pw=mix(12.,90.,wet);c+=step(.988,h21(floor(p*42.)))*.10*far*(1.-wet);rim=.02;wrap=.12;
 }
 if(k==${MAT.block}){
  vec3 q=vO/vec3(.5,.36,.5),a=abs(q);vec2 uv;float side=1.;if(a.x>a.y&&a.x>a.z){uv=vec2(vO.z*sign(vO.x),vO.y);}else if(a.z>a.y){uv=vec2(vO.x*-sign(vO.z),vO.y);}else{uv=vO.xz;side=0.;}
  float s=fract(vR*13.7);bool beach=vX<.5;float g=vn(uv*7.+vR*31.)*.6+vn(uv*27.+vR*17.)*.4;c*=.86+.26*g;
  float e=side>.5?max(abs(uv.x)/.5,abs(uv.y)/.36):max(abs(uv.x),abs(uv.y))/.5;c*=1.-.30*smoothstep(.86,1.,e);
  if(side>.5){vec2 z=uv+vec2(.012,-.014);float d,d2;if(beach){d=shell(uv*1.15,fract(vR*5.3)*1.15);d2=shell(z*1.15,fract(vR*5.3)*1.15);c*=1.-.10*smoothstep(.02,.0,abs(fract(uv.y*3.2+.12*sin(uv.x*5.+vR*9.))-.5)-.02);}else{d=glyph(uv,fract(vR*5.3)*1.5);d2=glyph(z,fract(vR*5.3)*1.5);float fr=abs(max(abs(uv.x)/.5,abs(uv.y)/.36)-.80);c*=1.-.16*smoothstep(.035,.0,fr);}
   float cut=smoothstep(.026,.010,d),lit=smoothstep(.026,.010,d2)*(1.-cut);c*=1.-(beach?.34:.44)*cut;c*=1.+.28*lit;}
  gloss=beach?.10:.05;pw=24.;wrap=.16;
 }
 if(k==${MAT.stone}){float g=fbm(vW.xz*1.4+vW.y*2.1);c*=.80+.42*g;wrap=.12;}
 if(k==${MAT.wood}){float g=vn(vec2(vO.x*5.+vO.z*5.,vO.y*26.));c*=.86+.22*g;}
 if(k==${MAT.leaf}){wrap=.45;c*=.9+.25*vX;gloss=.18;pw=30.;}
 if(k==${MAT.cloth}){wrap=.4;}
 if(k==${MAT.puff}){vec3 l=mix(uCloudDark,uCloudCol,smoothstep(-.55,.75,dot(n,normalize(uDir+vec3(0.,.35,0.)))));float hz=smoothstep(-.1,.5,n.y);o=vec4(mix(l,uSkyLow,.25*(1.-hz)),1.);return;}
 if(k==${MAT.shiny}){gloss=.55;pw=70.;rim=.2;}
 float lam=clamp((dot(n,uDir)+wrap)/(1.+wrap),0.,1.),sh=shadow(clamp(dot(n,uDir),0.,1.));
 vec3 amb=mix(uDown,uUp,n.y*.5+.5);vec3 H=normalize(V+uDir);float nh=max(dot(n,H),0.),fr=pow(1.-max(dot(n,V),0.),4.);
 if(k==${MAT.sea}){
  float dep=vX;vec2 p=vW.xz;vec2 r=vec2(fbm(p*.9+uTime*vec2(.22,.10))-fbm(p*.9+vec2(.35,0.)+uTime*vec2(.22,.10)),fbm(p*.9+uTime*vec2(-.12,.25)+5.)-fbm(p*.9+vec2(0.,.35)+uTime*vec2(-.12,.25)+5.));float fd=smoothstep(110.,20.,length(uEye-vW));n=normalize(n+vec3(r.x,0.,r.y)*1.5*mix(.25,1.,fd));
  vec3 shal=vec3(.10,.62,.62),mid=vec3(.015,.30,.42),deep=vec3(.006,.10,.23);vec3 b=mix(shal,mid,smoothstep(.15,1.5,dep));b=mix(b,deep,smoothstep(1.4,3.2,dep));b*=(uUp+uSun*(.30+.55*max(uDir.y,0.))*mix(.45,1.,sh));
  float f=.03+.75*pow(1.-max(dot(n,V),0.),4.5);vec3 rf=sky(reflect(-V,n));vec3 col=mix(b,rf,f);col+=uSun*pow(max(dot(n,normalize(V+uSunDisc)),0.),240.)*1.6;
  float t=uTime*.55,w1=dep+.10*fbm(p*1.3+uTime*.1),ln=sin(w1*9.-t*2.6),fm=smoothstep(.62,.95,ln)*smoothstep(1.0,.12,dep)*smoothstep(.35,.6,vn(p*2.6+uTime*.25));float lip=smoothstep(.13+.05*sin(t*2.),.02,dep+.05*vn(p*4.));fm=max(fm,lip);float cap=smoothstep(.74,.84,fbm(p*.5+uTime*vec2(.12,.07)))*smoothstep(1.,2.2,dep)*fd*.55;fm=max(fm,cap);
  col=mix(col,vec3(1.)*(uUp*.9+uSun*.75),clamp(fm,0.,1.)*.92);alpha=clamp(smoothstep(.0,.5,dep)*.55+.38+fm*.5,0.,1.);float hz=smoothstep(60.,240.,length(uEye-vW));col=mix(col,uHaze,hz*.72);o=vec4(col*uFade*alpha,alpha);return;
 }
 if(k==${MAT.wave}){
  // vC: Deckkraft, Lage auf der Fläche (0 Fuß, 1 Lippe, 2 hinten), Licht unter dem Kamm; vX: Schaum
  float v=vC.g,foam=clamp(vX,0.,1.);vec2 p=vec2(vO.x+.9*v*v,v*3.2-uTime*.75);vec2 q0=vec2(p.x*.85,p.y*.55);float a0=fbm(q0+vec2(0.,uTime*.1)),a1=fbm(q0*1.02+vec2(.12,0.)+vec2(0.,uTime*.1)),a2=fbm(q0*1.02+vec2(0.,.12)+vec2(0.,uTime*.1));
  vec3 wn=normalize(n+vec3((a0-a1)*2.6,(a0-a2)*1.6,.0));float thin=smoothstep(.30,1.02,v)*smoothstep(2.0,1.2,v);
  vec3 b=mix(vec3(.004,.075,.16),vec3(.010,.26,.36),smoothstep(.0,.5,v));b=mix(b,vec3(.055,.62,.60),thin*.9);b*=.80+.45*a0;
  float wl=clamp((dot(wn,uDir)+.35)/1.35,0.,1.);vec3 col=b*(uUp*.95+uSun*(.30+.75*wl*sh))+vec3(.03,.42,.36)*uSun*thin*thin*.42;
  float f=.04+.55*pow(1.-max(dot(wn,V),0.),3.5);col=mix(col,sky(reflect(-V,wn)),f)+uSun*pow(max(dot(wn,H),0.),90.)*.5;
  float lace=1.-abs(2.*fbm(vec2(vO.x*1.25+.5*a0,v*2.6-uTime*.55))-1.);lace=smoothstep(.86,.985,lace)*smoothstep(.12,.4,v)*smoothstep(1.02,.7,v)*.55;
  col*=vC.b;
  float fz=fbm(vec2(vO.x*2.1,v*5.-uTime*1.3))*.62+.38*vn(vec2(vO.x*6.5,v*17.-uTime*2.4)),ff=max(smoothstep(.80-.80*foam,.96-.62*foam,fz)*step(.02,foam),lace);
  float lump=fbm(vec2(vO.x*3.4,v*11.-uTime*1.3)+7.);lump=smoothstep(.28,.62,lump);vec3 fc=(uUp*mix(vec3(.62,.86,1.02),vec3(1.5,1.55,1.6),lump)+uSun*mix(.12,.62,lump)*mix(.5,1.,sh)*(.35+.65*wl))*mix(.5,1.,vC.b);
  col=mix(col,fc,clamp(ff,0.,1.));alpha=clamp(vC.r+foam*.35,0.,1.);o=vec4(col*uFade*alpha,alpha);return;
 }
 vec3 q=c*(amb+uSun*lam*sh);
 for(int i=0;i<uLN;i++){vec3 L=uLP[i].xyz-vW;float d=length(L);float a=max(0.,1.-d/uLP[i].w);q+=c*uLC[i]*a*a*(.35+.65*max(dot(n,L/d),0.));}
 if(k==${MAT.gold}){c*=vec3(1.,.80,.50);vec3 R=reflect(-V,n);vec3 e=sky(R);e=mix(vec3(dot(e,vec3(.35,.5,.15)))*vec3(1.12,1.,.86),e,.22)+uSun*(pow(max(dot(R,uDir),0.),14.)*1.5*sh+.12);e*=.72+.5*smoothstep(-.3,.6,R.y);q=c*e*1.25+c*amb*.35;em+=c*uNight*.25;}
 if(k==${MAT.pearl}){vec3 R=reflect(-V,n);vec3 iri=.5+.5*cos(6.2832*(dot(n,V)*1.1+vec3(0.,.33,.67)));q=mix(q,c*(sky(R)+iri*.35*(amb+uSun*.4)),.45)+uSun*pow(nh,60.)*.8*sh;em+=c*uNight*.22;}
 q+=uSun*pow(nh,pw)*gloss*sh+sky(reflect(-V,n))*fr*gloss*.8;q+=(uUp+uSun*.35)*fr*rim*(k==${MAT.ground}?0.:1.);
 float far=smoothstep(50.,230.,length(uEye-vW));q=mix(q,uHaze,far*.72);o=vec4((q+em)*uFade,1.);
}`;
const FSH = HEAD + 'void main(){}';
const VQ = HEAD + 'layout(location=0)in vec2 aP;out vec2 vQ;void main(){vQ=aP;gl_Position=vec4(aP,.99999,1.);}';
const FSKY = HEAD + NOISE + SKYFN + `in vec2 vQ;out vec4 o;uniform mat4 uInv;uniform vec3 uEye;uniform float uTime;uniform float uFade;uniform vec3 uMoon;
void main(){vec4 a=uInv*vec4(vQ,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);vec3 c=skyBase(d);float s=dot(d,uSunDisc);c+=uDiscCol*(smoothstep(.99935,.99975,s)*2.4);
 if(uStars>.01&&d.y>0.){vec2 g=vec2(atan(d.x,-d.z)*46.,asin(d.y)*46.);vec2 i=floor(g),f=fract(g)-.5;float r=h21(i);vec2 off=vec2(h21(i+3.1),h21(i+7.7))-.5;float t=.65+.35*sin(uTime*(1.+2.*r)+r*40.);c+=vec3(.9,.95,1.15)*smoothstep(.10+.05*r,.0,length(f-off*.7))*step(.72,r)*t*uStars*1.5;float m=dot(d,uMoon);c+=vec3(1.,.97,.86)*uStars*(smoothstep(.9990,.9993,m)*(1.5-.35*fbm(d.xy*90.))+pow(max(m,0.),220.)*.35);}
 if(d.y>.002){float az=atan(d.x,-d.z);vec2 p=vec2(az*7.+uTime*.010,d.y*17.);float n=fbm(p)*.72+fbm(p*2.7+3.)*.28,cover=mix(.60,.50,smoothstep(.02,.10,d.y))+.10*sin(az*3.+1.);float k=smoothstep(cover,cover+.055,n)*uCloud*smoothstep(.006,.035,d.y);vec2 e=vec2(clamp(uSunDisc.x*-.10,-.1,.1),.42);float m=fbm(p+e)*.72+fbm((p+e)*2.7+3.)*.28;float lit=clamp(.50+(n-m)*3.2,0.,1.);vec3 cc=mix(uCloudDark,uCloudCol,lit)+uSkyGlow*pow(max(s,0.),10.)*.4;c=mix(c,cc,k*.95);}
 o=vec4(c*uFade,1.);}`;
const VSP = HEAD + `layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iC;layout(location=3)in vec3 iK;uniform mat4 uVP;uniform vec3 uRight;uniform vec3 uTop;out vec2 vQ;out vec4 vC;flat out vec2 vK;
void main(){float c=cos(iK.y),s=sin(iK.y);vec2 q=vec2(aP.x*c-aP.y*s*iK.z,aP.x*s+aP.y*c*iK.z);vQ=aP;vC=iC;vK=iK.xy;gl_Position=uVP*vec4(iA.xyz+(uRight*q.x+uTop*q.y)*iA.w,1.);}`;
const FSP = HEAD + NOISE + `in vec2 vQ;in vec4 vC;flat in vec2 vK;out vec4 o;void main(){float r=length(vQ),a;if(vK.x<.5)a=smoothstep(1.,.1,r);else if(vK.x<1.5)a=smoothstep(1.,.72,r);else if(vK.x<2.5)a=pow(max(0.,1.-r),2.4);else if(vK.x<3.5)a=step(max(abs(vQ.x),abs(vQ.y)),.82);else if(vK.x<4.5){float n=fbm(vQ*1.6+vK.y*7.3);a=smoothstep(1.,.35,r+(n-.5)*.9);}else{float t=atan(vQ.y,vQ.x),e=.45+.55*pow(abs(cos(t*2.)),3.);a=smoothstep(e,e*.4,r);}if(a<.003)discard;o=vC*a;}`;
// Nachbearbeitung
const FAO = HEAD + `in vec2 vQ;out vec4 o;uniform sampler2D uDepth;uniform mat4 uInvP;uniform mat4 uProj;uniform vec2 uPx;
vec3 pos(vec2 u){vec4 p=uInvP*vec4(u*2.-1.,texture(uDepth,u).r*2.-1.,1.);return p.xyz/p.w;}
void main(){vec2 u=vQ*.5+.5;float z=texture(uDepth,u).r;if(z>.99999){o=vec4(1.);return;}vec3 p=pos(u),r=pos(u+vec2(uPx.x,0.))-p,l=p-pos(u-vec2(uPx.x,0.)),t=pos(u+vec2(0.,uPx.y))-p,b=p-pos(u-vec2(0.,uPx.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
 vec2 fc=floor(gl_FragCoord.xy);float a0=6.2832*fract(52.9829189*fract(dot(fc,vec2(.06711056,.00583715))));float s=0.;for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,a=a0+float(i)*2.39996,rr=sqrt(k),h=.15+.85*k;vec3 d=vec3(cos(a)*rr,sin(a)*rr,sqrt(max(0.,1.-rr*rr)));vec3 tx=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),ty=cross(n,tx);vec3 q=p+(tx*d.x+ty*d.y+n*d.z)*.95*h+n*.02;vec4 c=uProj*vec4(q,1.);vec2 v=c.xy/c.w*.5+.5;float dz=pos(v).z-q.z;s+=(dz>.03?1.:0.)*smoothstep(1.7,.35,dz);}
 o=vec4(vec3(1.-s/14.),1.);}`;
const FBLUR = HEAD + `in vec2 vQ;out vec4 o;uniform sampler2D uTex;uniform vec2 uStep;uniform float uCut;void main(){vec2 u=vQ*.5+.5;vec3 s=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec3 c=texture(uTex,u+uStep*float(i)).rgb;if(uCut>0.){float m=max(c.r,max(c.g,c.b));c=min(c,vec3(9.))*smoothstep(uCut,uCut*2.2,m);}s+=c*g;w+=g;}o=vec4(s/w,1.);}`;
const FMIX = HEAD + `in vec2 vQ;out vec4 o;uniform sampler2D uTex;uniform sampler2D uAo;uniform sampler2D uB1;uniform sampler2D uB2;uniform float uExp;uniform float uSat;uniform vec3 uGain;uniform vec2 uPx;uniform float uVig;uniform float uFlash;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=vQ*.5+.5;vec3 c=texture(uTex,u).rgb;float a=0.;for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++)a+=texture(uAo,u+(vec2(x,y)-.5)*uPx).r;a/=16.;c*=mix(vec3(.34,.30,.36),vec3(1.),smoothstep(.12,1.,a));c+=texture(uB1,u).rgb*.20+texture(uB2,u).rgb*.20;c*=uExp*uGain;c+=uFlash;c=aces(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uSat);c=mix(c,c*c*(3.-2.*c),.18);float v=dot(vQ*vec2(.82,.9),vQ*vec2(.82,.9));c*=1.-uVig*smoothstep(.55,1.6,v);c+=(fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))-.5)/255.;o=vec4(c,1.);}`;

class View {
  constructor(w = 1920, h = 1080, k = 1) {
    this.w = w; this.h = h; this.canvas = document.createElement('canvas'); this.W = this.canvas.width = Math.round(w * k); this.H = this.canvas.height = Math.round(h * k);
    const gl = (this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })); if (!gl) throw new Error('Beach vs Desert: Dieser Browser kann kein WebGL2.');
    this.hdr = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
    this.stride = 12; gl.getExtension('KHR_parallel_shader_compile'); this.P = Object.fromEntries(Object.entries(this._sources()).map(([k, [v, f]]) => [k, this._start(v, f)]).map(([k, w]) => [k, () => this._prog(w)]).map(([k, f]) => [k, f()]));
    this.quad = gl.createVertexArray(); const b = gl.createBuffer(); gl.bindVertexArray(this.quad); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.parts = this._particles(); this.dyn = this.mesh(new Float32Array(0), true); this._targets();
  }
  /** Quelltexte der Bildprogramme; andere Szenarien (castles) erweitern sie in einer Unterklasse. */
  _sources() { return { rigid: [vsRigid(false), FS], block: [vsBlock(false), FS], char: [vsChar(false), FS], rigidS: [vsRigid(true), FSH], blockS: [vsBlock(true), FSH], charS: [vsChar(true), FSH], sky: [VQ, FSKY], part: [VSP, FSP], ao: [VQ, FAO], blur: [VQ, FBLUR], mix: [VQ, FMIX] }; }
  /** Übersetzen nur anstoßen; geprüft wird erst danach, damit der Treiber alle Programme nebeneinander übersetzt. */
  _start(v, f) { const gl = this.gl, p = gl.createProgram(), s = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([type, src]) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(p, x); return [x, src]; }); gl.linkProgram(p); return { p, s }; }
  _prog({ p, s }) {
    const gl = this.gl; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { for (const [x, src] of s) if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) + '\n' + src.split('\n').map((l, i) => `${i + 1}: ${l.slice(0, 200)}`).join('\n').slice(0, 1500)); throw new Error(gl.getProgramInfoLog(p)); }
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u };
  }
  _tex(int, fmt, type, w, h, lin = true) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, null); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, lin ? gl.LINEAR : gl.NEAREST); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); return t; }
  _fbo(color, depth) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (color) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0); if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); if (!color) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); } return f; }
  _targets() {
    const gl = this.gl, { W, H } = this, int = this.hdr ? gl.RGBA16F : gl.RGBA8, type = this.hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    this.shadowTex = this._tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, SHADOW, SHADOW); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); this.fShadow = this._fbo(null, this.shadowTex);
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); this.rbC = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rbC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, int, W, H); this.rbD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rbD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H);
    this.fScene = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fScene); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.rbC); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rbD);
    this.tScene = this._tex(int, gl.RGBA, type, W, H); this.tDepth = this._tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, W, H, false); this.fFlat = this._fbo(this.tScene, this.tDepth);
    this.w2 = W >> 1; this.h2 = H >> 1; this.w4 = W >> 2; this.h4 = H >> 2; this.w8 = W >> 4; this.h8 = H >> 4; const mk = (w, h, i = int, t = type) => { const x = this._tex(i, gl.RGBA, t, w, h); return { x, f: this._fbo(x), w, h }; }; this.tAo = mk(this.w2, this.h2, gl.RGBA8, gl.UNSIGNED_BYTE); this.b1 = mk(this.w4, this.h4); this.b2 = mk(this.w4, this.h4); this.b3 = mk(this.w8, this.h8); this.b4 = mk(this.w8, this.h8);
  }
  _attribs() { const gl = this.gl; [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 3, 36]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE, off); }); }
  mesh(a, dynamic = false) { const gl = this.gl, vao = gl.createVertexArray(), buf = gl.createBuffer(), d = a instanceof Float32Array ? a : new Float32Array(a.a || a); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, d, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); this._attribs(); gl.bindVertexArray(null); return { vao, buf, n: d.length / 12 }; }
  blocks(a) { const o = this.mesh(a), gl = this.gl; o.inst = gl.createBuffer(); gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ARRAY_BUFFER, o.inst); [[4, 0], [5, 16], [6, 32]].forEach(([i, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, off); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null); return o; }
  _particles() {
    const gl = this.gl, vao = gl.createVertexArray(), q = gl.createBuffer(), inst = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, inst); [[1, 4, 0], [2, 4, 16], [3, 3, 32]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, off); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null); return { vao, inst };
  }
  /** Kamera: Auge, Blickpunkt, senkrechter Öffnungswinkel (Grad), senkrechte Verschiebung des Ausschnitts. */
  camera(eye, target, fov, shift = 0) { const V = lookAt(eye, target), f = 1 / Math.tan(fov * Math.PI / 360), n = 1, z = 420, P = new Float32Array([f * this.h / this.w, 0, 0, 0, 0, f, 0, 0, 0, shift, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); return { eye, V, P, vp: matmul(P, V), f }; }
  project(cam, x, y, z) { const p = apply(cam.vp, [x, y, z]); return { x: (p[0] / p[3] * 0.5 + 0.5) * this.w, y: (0.5 - p[1] / p[3] * 0.5) * this.h, s: this.h * cam.f * 0.5 / p[3] }; }
  _light(dir, box) { const L = lookAt(dir.map((v, i) => v * 60 + [0, 2, 0][i]), [0, 2, 0]); let l = 99, r = -99, b = 99, t = -99; for (const x of [box[0], box[1]]) for (const y of [-0.5, box[4]]) for (const z of [box[2], box[3]]) { const p = apply(L, [x, y, z]); l = Math.min(l, p[0]); r = Math.max(r, p[0]); b = Math.min(b, p[1]); t = Math.max(t, p[1]); } return matmul(ortho(l, r, b, t, 10, 120), L); }
  _look(P, S) { const gl = this.gl, u = P.u, L = S.look, v3 = (n, v) => { if (u[n]) gl.uniform3f(u[n], v[0], v[1], v[2]); }, f1 = (n, v) => { if (u[n]) gl.uniform1f(u[n], v); }; if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, S.cam.vp); if (u.uLight) gl.uniformMatrix4fv(u.uLight, false, this.lightM); if (u.uShadow) gl.uniform1i(u.uShadow, 1); v3('uEye', S.cam.eye); v3('uDir', L.dir); v3('uSun', L.sun); v3('uUp', L.up); v3('uDown', L.down); v3('uHaze', L.haze); v3('uSkyTop', L.top); v3('uSkyLow', L.low); v3('uSkyGlow', L.glow); v3('uSunDisc', L.disc); v3('uDiscCol', L.discCol); v3('uCloudCol', L.cloud); v3('uCloudDark', L.cloudDark); v3('uMoon', L.moon); f1('uStars', L.stars); f1('uCloud', L.clouds); f1('uNight', L.night); f1('uTime', S.time); f1('uWet', S.wet || 0); f1('uFade', 1);
    if (u.uLP) { const n = Math.min(12, S.lights.length), p = new Float32Array(48), c = new Float32Array(36); S.lights.slice(0, 12).forEach((l, i) => { p.set([l[0], l[1], l[2], l[3]], i * 4); c.set([l[4], l[5], l[6]], i * 3); }); gl.uniform4fv(u.uLP, p); gl.uniform3fv(u.uLC, c); gl.uniform1i(u.uLN, n); } }
  /**
   * S: cam, look, time, wet, lights, statics [[mesh, matrix, tint]], blocks [[mesh, Float32Array]], chars [[mesh, piv, A, B, C, D]],
   * water [[mesh, matrix]], dyn Float32Array (Welle, Wurm), dynWater, parts Float32Array, exposure, flash.
   */
  render(S) {
    const gl = this.gl, L = S.look; this.lightM = this._light(L.dir, S.box || [-21, 21, -13, 13, 10]); for (const [m, a] of S.blocks) { gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); }
    const solid = S.dyn && S.dyn.length ? S.dyn : null, wave = S.dynWater && S.dynWater.length ? S.dynWater : null, all = new Float32Array((solid ? solid.length : 0) + (wave ? wave.length : 0)); if (solid) all.set(solid, 0); if (wave) all.set(wave, solid ? solid.length : 0); const n1 = solid ? solid.length / 12 : 0, n2 = wave ? wave.length / 12 : 0; if (all.length) { gl.bindBuffer(gl.ARRAY_BUFFER, this.dyn.buf); gl.bufferData(gl.ARRAY_BUFFER, all, gl.DYNAMIC_DRAW); }
    const rigid = (P, shadow) => { gl.useProgram(P.p); this._look(P, S); for (const [m, mat, tint, light] of S.statics) { if (!m.n || (shadow && light)) continue; gl.uniformMatrix4fv(P.u.uModel, false, mat || IDENT); if (P.u.uTint) gl.uniform3f(P.u.uTint, ...(tint || [1, 1, 1])); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); } if (n1) { gl.uniformMatrix4fv(P.u.uModel, false, IDENT); if (P.u.uTint) gl.uniform3f(P.u.uTint, 1, 1, 1); gl.bindVertexArray(this.dyn.vao); gl.drawArrays(gl.TRIANGLES, 0, shadow ? n1 - (S.nocast || 0) : n1); } };
    const block = (P) => { gl.useProgram(P.p); this._look(P, S); for (const [m, a] of S.blocks) { if (!a.length) continue; gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, a.length / this.stride); } };
    const chars = (P) => { gl.useProgram(P.p); this._look(P, S); for (const [m, v, A, Q, C, D, E] of S.chars) { if (P.u.uE) gl.uniform4f(P.u.uE, ...(E || [0, 0, 0, 0])); gl.uniform4f(P.u.uP1, v.hip, v.shoulder[0], v.shoulder[1], v.shoulder[2]); gl.uniform4f(P.u.uP2, v.eye, v.mouth[0], v.mouth[1], v.neck); gl.uniform4f(P.u.uA, ...A); gl.uniform4f(P.u.uB, ...Q); gl.uniform4f(P.u.uCh, ...C); gl.uniform4f(P.u.uD, ...D); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); } };
    const pass = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); }, tex = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }, full = () => { gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    for (let i = 0; i < 4; i++) tex(i, null);
    // Schatten
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); pass(this.fShadow, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2.5); rigid(this.P.rigidS, true); block(this.P.blockS); chars(this.P.charS); gl.disable(gl.POLYGON_OFFSET_FILL);
    // Szene
    pass(this.fScene, this.W, this.H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); tex(1, this.shadowTex); gl.activeTexture(gl.TEXTURE0);
    rigid(this.P.rigid); block(this.P.block); chars(this.P.char);
    gl.depthMask(false); gl.useProgram(this.P.sky.p); this._look(this.P.sky, S); gl.uniformMatrix4fv(this.P.sky.u.uInv, false, invert(S.cam.vp)); full(); gl.depthMask(true);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const R = this.P.rigid; gl.useProgram(R.p); this._look(R, S); gl.uniform3f(R.u.uTint, 1, 1, 1); for (const [m, mat] of S.water) { gl.uniformMatrix4fv(R.u.uModel, false, mat || IDENT); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); } if (n2) { gl.uniformMatrix4fv(R.u.uModel, false, IDENT); gl.bindVertexArray(this.dyn.vao); gl.drawArrays(gl.TRIANGLES, n1, n2); }
    if (this.fur) this.fur(S);
    // Tiefe für die Verdeckung ohne Teilchen
    if (S.parts.length) { const P = this.P.part, V = S.cam.V; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, S.cam.vp); gl.uniform3f(P.u.uRight, V[0], V[4], V[8]); gl.uniform3f(P.u.uTop, V[1], V[5], V[9]); gl.depthMask(false); gl.bindVertexArray(this.parts.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.parts.inst); gl.bufferData(gl.ARRAY_BUFFER, S.parts, gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, S.parts.length / 11); gl.depthMask(true); }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fScene); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fFlat); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); tex(1, null);
    let P = this.P.ao; pass(this.tAo.f, this.w2, this.h2); gl.useProgram(P.p); tex(0, this.tDepth); gl.uniform1i(P.u.uDepth, 0); gl.uniformMatrix4fv(P.u.uInvP, false, invert(S.cam.P)); gl.uniformMatrix4fv(P.u.uProj, false, S.cam.P); gl.uniform2f(P.u.uPx, 1 / this.W, 1 / this.H); full();
    P = this.P.blur; gl.useProgram(P.p); gl.uniform1i(P.u.uTex, 0); const blur = (src, dst, x, y, cut) => { pass(dst.f, dst.w, dst.h); tex(0, src); gl.uniform2f(P.u.uStep, x, y); gl.uniform1f(P.u.uCut, cut); full(); }; blur(this.tScene, this.b1, 1 / this.w4 * 0.8, 0, L.cut || 1.25 / L.exposure); blur(this.b1.x, this.b2, 0, 0.8 / this.h4, 0); blur(this.b2.x, this.b3, 1.1 / this.w8, 0, 0); blur(this.b3.x, this.b4, 0, 1.1 / this.h8, 0);
    P = this.P.mix; pass(null, this.W, this.H); gl.useProgram(P.p); tex(0, this.tScene); tex(1, this.tAo.x); tex(2, this.b2.x); tex(3, this.b4.x); ['uTex', 'uAo', 'uB1', 'uB2'].forEach((n, i) => gl.uniform1i(P.u[n], i)); gl.uniform1f(P.u.uExp, L.exposure); gl.uniform1f(P.u.uSat, L.sat); gl.uniform3f(P.u.uGain, ...L.gain); gl.uniform2f(P.u.uPx, 1 / this.w2, 1 / this.h2); gl.uniform1f(P.u.uVig, L.vig); gl.uniform1f(P.u.uFlash, S.flash || 0); full(); for (let i = 0; i < 4; i++) tex(i, null); gl.bindVertexArray(null); return this.canvas;
  }
  destroy() { const e = this.gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); this.canvas.width = this.canvas.height = 1; }
}
function invert(m) {
  const a = [...m], o = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (let c = 0; c < 4; c++) { let p = c; for (let r = c + 1; r < 4; r++) if (Math.abs(a[c * 4 + r]) > Math.abs(a[c * 4 + p])) p = r; for (let k = 0; k < 4; k++) { let t = a[k * 4 + c]; a[k * 4 + c] = a[k * 4 + p]; a[k * 4 + p] = t; t = o[k * 4 + c]; o[k * 4 + c] = o[k * 4 + p]; o[k * 4 + p] = t; } const d = a[c * 4 + c]; for (let k = 0; k < 4; k++) { a[k * 4 + c] /= d; o[k * 4 + c] /= d; } for (let r = 0; r < 4; r++) if (r !== c) { const f = a[c * 4 + r]; if (f) for (let k = 0; k < 4; k++) { a[k * 4 + r] -= f * a[k * 4 + c]; o[k * 4 + r] -= f * o[k * 4 + c]; } } }
  return new Float32Array(o);
}
Object.assign(B, { View, pose, invert, apply });
})();
