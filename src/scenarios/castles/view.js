/*
 * Cats vs Dogs · Bildprogramm: erweitert das von „Beach vs Desert“ (buildoff/view.js) um Burgsteine mit freier Drehung,
 * Wiese, Laub und Fluss im Wechsel der Jahreszeiten, Schnee auf allem, was nach oben zeigt, Fell und Nordlicht.
 */
(function () {
'use strict';
const B = EBS.BuildOff, C = EBS.Castles;
/** Eigene Materialien, zusätzlich zu B.MAT. */
const MAT = { ...B.MAT, grass: 20, water: 21, brick: 22, fur: 23, tile: 24, foliage: 25, conifer: 26, scale: 27 };
const UNI = 'uniform float uSnow;uniform float uFall;uniform float uSpring;uniform float uFrost;';
/** Oberflächen: gleich nach dem Leuchten eingefügt. */
const SURF = `
 if(k==${MAT.grass}){
  vec2 p=vW.xz;float far=smoothstep(90.,18.,length(uEye-vW)),g=fbm(p*.33),f=vn(p*5.)*.5+vn(p*15.)*.5,mt=clamp(vC.g,0.,1.);
  vec3 gr=mix(vec3(.165,.290,.052),vec3(.140,.325,.075),uSpring);gr=mix(gr,gr*vec3(1.45,1.12,.80),smoothstep(.42,.70,fbm(p*.055+7.)));gr=mix(gr,gr*vec3(.62,.80,.95),smoothstep(.55,.78,fbm(p*.085+21.)));gr=mix(gr,vec3(.335,.255,.062),uFall);gr*=.72+.50*g+.22*(f-.5)*far;gr*=1.-.10*step(.5,fract(p.x*.18+p.y*.05))*far;
  vec2 cell=floor(p*2.6),q=fract(p*2.6)-.5;float r=h21(cell);vec2 off=(vec2(h21(cell+3.3),h21(cell+8.1))-.5)*.6;float d=length(q-off);
  float fl=step(.90,r)*smoothstep(.13,.09,d)*uSpring*far;vec3 fc=r>.975?vec3(1.,.85,.2):r>.945?vec3(1.,.52,.70):vec3(1.);gr=mix(gr,fc*.9,fl*(1.-mt));
  float lf=step(.70,r)*smoothstep(.17,.13,length((q-off)*vec2(1.,1.6)))*uFall*far;gr=mix(gr,mix(vec3(.80,.22,.04),vec3(.95,.55,.08),h21(cell+1.7)),lf*.9);
  float dirt=smoothstep(.35,.65,clamp(vX,0.,1.)+.28*(vn(p*1.9)-.5)+.14*(f-.5));vec3 br=mix(vec3(.30,.205,.115),vec3(.40,.29,.17),f);br*=.85+.3*g;c=mix(gr,br,dirt);
  float st=vC.r;c=mix(c,mix(vec3(.24,.25,.28),vec3(.42,.42,.44),fbm(p*.7+vW.y)),st);
  float sn=smoothstep(.30,.62,uSnow*1.25-.30*dirt-.16*(1.-g)+.10*f)*uSnow;sn=max(sn,smoothstep(.45,.62,mt+.25*(g-.5))*smoothstep(.35,.7,n.y));c=mix(c,vec3(.86,.91,1.)*(.93+.09*f),sn);
  n=normalize(n+vec3(f-vn(p*5.+vec2(.4,0.))*.5-vn(p*15.+vec2(.4,0.))*.5,0.,f-vn(p*5.+vec2(0.,.4))*.5-vn(p*15.+vec2(0.,.4))*.5)*.35*far);gloss=.02+.10*sn;rim=.03;wrap=.18;
 }
 if(k==${MAT.brick}){
  vec3 a=abs(vO)/vec3(.5,.4,.5);vec2 uv;float side=1.,front=0.;if(a.x>a.y&&a.x>a.z)uv=vec2(vO.z,vO.y);else if(a.z>a.y){uv=vec2(vO.x,vO.y);front=step(0.,vO.z);}else{uv=vO.xz;side=0.;}
  int code=int(vX+.5),team=code&1,face=code>>1;float g=vn(uv*5.+vR*31.)*.55+vn(uv*19.+vR*17.)*.45;c*=.76+.44*g;
  float e=side>.5?max(abs(uv.x)/.5,abs(uv.y)/.4):max(abs(uv.x),abs(uv.y))/.5;float ed=.05*(vn(uv*9.+vR*5.)-.5);c*=1.-.52*smoothstep(.86,1.,e+ed);c*=1.+.16*smoothstep(.80,.87,e+ed)*smoothstep(.93,.87,e+ed);
  float cr=abs(vn(uv*2.9+vR*77.)-.5);c*=1.-.42*smoothstep(.028,.0,cr)*step(.5,fract(vR*9.1))*side;
  if(face==1&&front>.5){float d=max(abs(uv.x)-.055,abs(uv.y)-.25);d=min(d,max(abs(uv.x)-.16,abs(uv.y-.03)-.05));float in_=smoothstep(.015,-.01,d);c=mix(c,vec3(.02,.018,.03),in_);em+=in_*vec3(1.5,.75,.22)*uNight*.8;c*=1.+.2*smoothstep(.05,.02,d)*(1.-in_);}
  if(face==2&&side>.5&&abs(vN.y)<.4){vec2 w=uv*vec2(1.,1.);float d=max(abs(w.x)-.17,max(-w.y-.24,w.y-.06));d=min(d,length(w-vec2(0.,.06))-.17);float in_=smoothstep(.012,-.012,d),bar=smoothstep(.022,.012,min(abs(w.x),abs(w.y+.04)));c=mix(c*(1.-.35*smoothstep(.06,.0,d)),mix(vec3(.05,.07,.12),vec3(.12,.07,.04),bar),in_);em+=in_*(1.-bar)*vec3(2.1,1.15,.36)*(.10+uNight);gloss=mix(gloss,.5,in_);}
  if(face>=3&&front>.5){
   if(face==3){float bl=step(.965,fract(uTime*.23+float(team)*.37));vec2 w=(uv-vec2(0.,.0))*vec2(1.,mix(1.,9.,bl));float r0=length(w*vec2(1.,1.12));float ew=smoothstep(.385,.365,r0);vec2 lk=vec2(.05*sin(uTime*.6),.02*sin(uTime*.9));vec3 ir=team==0?vec3(.20,.72,.16):vec3(.42,.20,.07);float ri=length(w-lk);vec3 ey=vec3(.95,.95,.92);ey=mix(ey,ir*(1.25-1.6*ri),smoothstep(.27,.25,ri));float pu=team==0?length((w-lk)*vec2(2.9,1.)):ri*1.65;ey=mix(ey,vec3(.012),smoothstep(.235,.215,pu));ey=mix(ey,vec3(1.),smoothstep(.07,.055,length(w-lk-vec2(.09,.10))));c=mix(c*.45,c,smoothstep(.36,.46,r0));c=mix(c,ey,ew);em+=ew*ey*(.10+.55*uNight);gloss=mix(gloss,.6,ew);pw=60.;}
   else{vec2 w=uv-vec2(0.,.08);float nz=max(abs(w.x)*(team==0?1.45:1.05)+w.y*(team==0?-1.:-.5)*-1.*.9-.17,-w.y-.12);if(team==1)nz=length(w*vec2(.72,1.))-.17;float in_=smoothstep(.012,-.012,nz);float m=min(abs(length(uv-vec2(-.13,-.13))-.13)+step(-.13,uv.y),abs(length(uv-vec2(.13,-.13))-.13)+step(-.13,uv.y));m=min(m,max(abs(uv.x)-.0,max(uv.y+.02,-uv.y-.13)));c=mix(c,vec3(.10,.05,.06),smoothstep(.034,.018,m));c=mix(c,team==0?vec3(.95,.36,.42):vec3(.03,.028,.035),in_);gloss=mix(gloss,.6,in_);}
  }
  float moss=smoothstep(2.2,.0,vW.y)*smoothstep(.52,.70,fbm(vW.xz*1.3+vW.y*1.7+vR))*(1.-uSnow);c=mix(c,vec3(.12,.20,.05),moss*.6);gloss=max(gloss,.045);wrap=.14;
 }
 if(k==${MAT.fur}){float g=vn(vec2(atan(vO.x,vO.z)*9.,vO.y*30.))*.6+vn(vec2(vO.x*46.,vO.y*22.+vO.z*30.))*.4;c*=.87+.26*g;wrap=.38;rim=.34;gloss=.04;}
 if(k==${MAT.tile}){float row=vO.y*7.,b=fract(row),an=atan(vO.x,vO.z)*3.18+step(1.,mod(row,2.))*.5;float gap=smoothstep(.10,.0,abs(fract(an)-.5)-.40);c*=.72+.42*b;c*=1.-.30*smoothstep(.42,.5,abs(fract(an)-.5));c*=.9+.2*h21(vec2(floor(an),floor(row)));gloss=.16;pw=30.;}
 if(k==${MAT.foliage}){
  float g=vn(vW.xz*3.1+vW.y*2.3)*.6+vn(vW.xz*8.3-vW.y*7.1)*.4,h=fract(vX*7.13);vec3 au=h<.38?vec3(.80,.20,.035):h<.70?vec3(.92,.46,.05):vec3(.88,.66,.10);vec3 gn=mix(c,h>.62?vec3(.95,.52,.66):c*vec3(1.05,1.2,1.),uSpring*.85);c=mix(gn,au,uFall);c=mix(c,vec3(.20,.14,.10),uSnow*.75);c*=.62+.72*g;
  n=normalize(n+vec3(g-.5,.25*(g-.5),vn(vW.zy*3.7)-.5)*1.1);wrap=.42;gloss=.03;
 }
 if(k==${MAT.conifer}){float g=vn(vW.xz*4.+vW.y*3.);c*=.65+.6*g;n=normalize(n+vec3(g-.5,.0,vn(vW.zy*5.)-.5)*.9);wrap=.3;}
 if(k==${MAT.scale}){vec2 q=vec2(atan(vO.x,vO.y)*6.,vO.z*9.);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;float d=length(f*vec2(1.,.8)+vec2(0.,.1));c*=.72+.45*smoothstep(.55,.15,d);gloss=.35;pw=34.;rim=.3;}
 if(k!=${MAT.grass}&&k!=${MAT.water}&&k!=${MAT.sea}&&k!=${MAT.cloth}){float sn=smoothstep(.42,.72,n.y+.18*(vn(vW.xz*6.)-.5))*smoothstep(.12,.6,uSnow);c=mix(c,vec3(.86,.91,1.),sn*.95);}
`;
/** Fluss: fließt nach vorn, spiegelt den Himmel, friert im Winter zu. vX = Abstand vom Ufer. */
const WATER = `
 if(k==${MAT.water}){
  vec2 p=vW.xz;float t=uTime*(1.-uFrost);vec2 q=vec2(p.x*1.5,p.y*.62-t*.75);float a=fbm(q),b=fbm(q+vec2(.22,0.)),d=fbm(q+vec2(0.,.22));vec3 wn=normalize(vec3((a-b)*2.4,1.,(a-d)*2.4)*vec3(1.-uFrost*.85,1.,1.-uFrost*.85));
  vec3 col=mix(vec3(.060,.36,.34),vec3(.010,.135,.20),smoothstep(.05,.9,vX));col*=uUp*.9+uSun*(.25+.55*max(uDir.y,0.))*mix(.4,1.,sh);float f=.05+.70*pow(1.-max(dot(wn,V),0.),3.6);col=mix(col,sky(reflect(-V,wn)),f);col+=uSun*pow(max(dot(wn,normalize(V+uSunDisc)),0.),150.)*1.2;
  float fm=smoothstep(.62,.72,fbm(vec2(p.x*2.4,p.y*1.1-t*1.5)))*smoothstep(.75,.1,vX);fm=max(fm,smoothstep(.16,.02,vX+.10*(vn(vec2(p.x*3.,p.y*3.-t*2.))-.5)));col=mix(col,(uUp*.95+uSun*.7*sh),fm*.8);
  float cr=min(abs(vn(p*1.1+3.)-.5),abs(vn(p*2.3+9.)-.5)*.8);vec3 ic=vec3(.42,.62,.78)*(.86+.25*fbm(p*1.6))+.32*smoothstep(.022,.0,cr);ic=mix(ic,vec3(.86,.91,1.),smoothstep(.50,.66,fbm(p*.9+4.)));ic=ic*(uUp*.95+uSun*.8*lam*sh)+sky(reflect(-V,n))*(.05+.5*fr)+uSun*pow(nh,60.)*.4;
  col=mix(col,ic,uFrost);o=vec4(col*uFade,1.);return;
 }
`;
const AURORA = `if(uAurora>.01&&d.y>.02){float az=atan(d.x,-d.z),y=d.y;vec3 au=vec3(0.);for(int i=0;i<3;i++){float fi=float(i),w=az*(2.6+fi)+fi*2.1+uTime*(.05+.02*fi);float base=.17+.10*fi+.055*sin(w*1.3)+.035*sin(w*2.9+uTime*.12);float rays=.45+.55*vn(vec2(az*30.+uTime*.35+fi*9.,fi));float v=smoothstep(base-.015,base+.02,y)*exp(-max(0.,y-base)*(11.-fi*2.));au+=v*rays*mix(vec3(.10,1.,.46),vec3(.55,.22,1.),clamp((y-base)*5.+fi*.18,0.,1.));}c+=au*uAurora*(.75+.25*sin(az*3.+uTime*.2));}`;
const QUAT = 'vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}\n';

class CastleView extends B.View {
  constructor(...a) { super(...a); this.stride = 16; }
  _sources() {
    const S = super._sources(), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('Burgkrieg: Stelle im Bildprogramm fehlt: ' + a.slice(0, 60)); return s.replace(a, () => b); }, G = `if(k==${B.MAT.glow}){o=vec4(c*uFade,1.);return;}`;
    let FS = S.rigid[1]; FS = swap(FS, 'void main(){\n', UNI + '\nvoid main(){\n'); FS = swap(FS, G, G + SURF); FS = swap(FS, ` if(k==${B.MAT.sea}){\n`, WATER + ` if(k==${B.MAT.sea}){\n`);
    const sky = swap(swap(S.sky[1], 'uniform vec3 uMoon;', 'uniform vec3 uMoon;uniform float uAurora;'), ' o=vec4(c*uFade,1.);}', AURORA + ' o=vec4(c*uFade,1.);}');
    // Steine: Ort und Kennzahl, Drehung, Größe und Kennung, Farbe und Ruß
    const block = (sh) => { let v = S[sh ? 'blockS' : 'block'][0]; const i = v.indexOf('void main(){'); v = v.slice(0, i).replace('layout(location=6)in vec4 iC;', 'layout(location=6)in vec4 iC;layout(location=7)in vec4 iD;'); return v + QUAT + `void main(){vec3 w=qr(iB,aP*iC.xyz)+iA.xyz;${sh ? 'gl_Position=uLight*vec4(w,1.);' : 'vN=qr(iB,aN);vK=int(floor(aM.x+.5));vC=(vK==' + MAT.wood + '||vK==' + MAT.gold + ')?aC:aC*iD.rgb;vO=aP;vX=iC.w;vR=iA.w;vW=w;vS=uLight*vec4(w,1.);gl_Position=uVP*vec4(w,1.);'}}`; };
    const rs = swap(S.rigidS[0], `if(k==${B.MAT.sea}||`, `if(k==${MAT.grass}||k==${B.MAT.sea}||`);
    return { ...S, rigid: [S.rigid[0], FS], char: [S.char[0], FS], block: [block(false), FS], blockS: [block(true), S.blockS[1]], rigidS: [rs, S.rigidS[1]], sky: [S.sky[0], sky] };
  }
  blocks(a) { const o = this.mesh(a), gl = this.gl; o.inst = gl.createBuffer(); gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ARRAY_BUFFER, o.inst); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(4 + i, 1); } gl.bindVertexArray(null); return o; }
  _look(P, S) { super._look(P, S); const u = P.u, gl = this.gl, L = S.look, f = (n, v) => { if (u[n]) gl.uniform1f(u[n], v); }; f('uSnow', P === this.P.char ? 0 : L.snow || 0); f('uFall', L.fall || 0); f('uSpring', L.spring || 0); f('uFrost', L.frost || 0); f('uAurora', L.aurora || 0); }
}
Object.assign(C, { MAT, CastleView });
})();
