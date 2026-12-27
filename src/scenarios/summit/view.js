/*
 * 8 Animals, 1 Mountain · Bildprogramm: erweitert das der Burgen (castles/view.js) um den Berg mit acht Zonen, Wasserfall, Eis,
 * ferne Gipfel, Wolkenmeer nach Höhe und ein Schattenlicht, das mit der Kamera nach oben wandert.
 */
(function () {
'use strict';
const B = EBS.BuildOff, C = EBS.Castles, M = EBS.Summit;
const MAT = { ...C.MAT, rock: 30, falls: 31, ice: 32, far: 33, fog: 34, soul: 35 };
const f1 = (v) => (Math.round(v * 1000) / 1000).toFixed(3), v3 = (a) => `vec3(${a.map(f1).join(',')})`;
/** Je Zone: Fels, Bewuchs oben, Pfad. */
const PAL = [
  [[0.20, 0.165, 0.11], [0.10, 0.25, 0.040], [0.36, 0.235, 0.125]], [[0.17, 0.225, 0.27], [0.12, 0.27, 0.115], [0.31, 0.33, 0.33]], [[0.30, 0.34, 0.27], [0.23, 0.37, 0.075], [0.50, 0.41, 0.27]], [[0.32, 0.225, 0.155], [0.46, 0.26, 0.045], [0.38, 0.235, 0.12]],
  [[0.56, 0.205, 0.085], [0.64, 0.35, 0.16], [0.76, 0.48, 0.27]], [[0.125, 0.135, 0.185], [0.18, 0.20, 0.25], [0.29, 0.30, 0.35]], [[0.24, 0.43, 0.63], [0.62, 0.76, 0.92], [0.66, 0.78, 0.93]], [[0.27, 0.25, 0.33], [0.70, 0.78, 0.92], [0.70, 0.78, 0.92]],
];
const Y = M.ZONES.map((z) => M.LEDGES[z.first].y0), arr = (i) => `vec3[8](${PAL.map((p) => v3(p[i])).join(',')})`;
/** Schnee, Herbst und Blüte hängen von der Höhe ab. */
const HEIGHT = `uniform vec3 uFog;float gSnow,gFall,gSpring;const float ZY[8]=float[8](${Y.map(f1).join(',')});const vec3 ZR[8]=${arr(0)};const vec3 ZT[8]=${arr(1)};const vec3 ZP[8]=${arr(2)};
void heights(vec3 w){float y=w.y;gSnow=uSnow0<0.?0.:max(uSnow0,smoothstep(${f1(Y[6] - 7)},${f1(Y[6] + 3)},y));gFall=smoothstep(${f1(Y[3] - 2)},${f1(Y[3] + 2)},y)*(1.-smoothstep(${f1(Y[4] - 1)},${f1(Y[4] + 5)},y));gSpring=smoothstep(${f1(Y[2] - 2)},${f1(Y[2] + 1)},y)*(1.-smoothstep(${f1(Y[3] - 2)},${f1(Y[3])},y));}
`;
const SURF = `
 if(k==${MAT.rock}){
  float y=vW.y,far=smoothstep(120.,22.,length(uEye-vW)),up=smoothstep(.55,.80,n.y);vec2 uv=vec2(vW.x+vW.z*.6,y);float g=fbm(uv*vec2(.42,.55)),f=vn(uv*3.1)*.55+vn(uv*8.7)*.45,gx=fbm(vW.xz*.5);
  float yy=y+5.*(fbm(vW.xz*.22+y*.05)-.5);int z=0;for(int i=1;i<8;i++)if(yy>ZY[i])z=i;float m=z<7?smoothstep(ZY[z+1]-2.2,ZY[z+1],yy):0.;
  vec3 r=mix(ZR[z],z<7?ZR[z+1]:ZR[7],m),t=mix(ZT[z],z<7?ZT[z+1]:ZT[7],m),pa=mix(ZP[z],z<7?ZP[z+1]:ZP[7],m);
  float zi=float(z)+m;float red=smoothstep(3.4,4.2,zi)*(1.-smoothstep(4.9,5.3,zi)),wetz=smoothstep(.6,1.,zi)*(1.-smoothstep(1.8,2.2,zi)),icy=smoothstep(5.6,6.1,zi)*(1.-smoothstep(6.9,7.1,zi)),slate=smoothstep(4.7,5.1,zi)*(1.-smoothstep(5.8,6.2,zi));
  float st=sin(y*3.3+g*5.+vW.x*.09)*.5+.5,st2=sin(y*8.3+g*9.)*.5+.5;vec3 R=r*(.62+.62*g+.22*(f-.5)*far);R=mix(R,mix(r*.62,r*vec3(1.30,1.62,1.9),st)*(.74+.4*g)*(.9+.2*st2),red);R*=1.-.35*slate*smoothstep(.35,.6,sin(vW.x*1.7+y*2.6+g*6.));
  float cr=abs(fbm(uv*vec2(.50,.30)+9.)-.5);R*=1.-.20*smoothstep(.026,.0,cr)*(1.-icy*.6);R*=.80+.34*smoothstep(.2,.8,fract(yy*.62+.8*vn(uv*vec2(.5,.2)+3.)));R*=.78+.42*smoothstep(-.35,.55,n.y+.35*n.x);float mo=smoothstep(.50,.72,fbm(uv*.33+17.)+.22*n.y)*(1.-smoothstep(2.4,3.4,zi));R=mix(R,vec3(.075,.17,.035)*(.7+.7*f),mo*.85);
  R=mix(R,mix(vec3(.12,.30,.50),vec3(.46,.70,.88),smoothstep(.25,.75,g))*(.86+.3*f)+.25*smoothstep(.022,.0,cr),icy);
  vec3 T=t*(.68+.55*gx+.30*(f-.5)*far);float blade=vn(vW.xz*vec2(16.,7.));T*=1.+.32*(blade-.5)*far*(1.-smoothstep(3.8,4.4,zi));vec2 cell=floor(vW.xz*2.4),q=fract(vW.xz*2.4)-.5;float h=h21(cell),d=length((q-(vec2(h21(cell+3.3),h21(cell+8.1))-.5)*.6)*vec2(1.,1.5));float lf=step(.52,h)*smoothstep(.20,.15,d)*far;T=mix(T,mix(vec3(.80,.20,.035),vec3(.95,.58,.08),h21(cell+1.7)),lf*gFall*.9);T=mix(T,h>.9?vec3(1.,.80,.88):vec3(.95,.52,.66),lf*gSpring*.75*step(.62,h));T=mix(T,h>.93?vec3(1.,.35,.30):vec3(1.,.85,.25),step(.86,h)*smoothstep(.12,.08,d)*far*(1.-smoothstep(.7,1.1,zi)));
  float pm=smoothstep(.38,.64,clamp(vX,0.,1.)+.34*(vn(vW.xz*1.7)-.5)+.14*(f-.5));vec3 pc=pa*(.80+.30*gx+.24*(f-.5)*far);float pb=length(q-(vec2(h21(cell+5.),h21(cell+2.))-.5)*.4);pc=mix(pc,pa*1.35,smoothstep(.20,.14,pb)*step(.72,h)*far*.6);T=mix(T,pc,pm);
  c=mix(R,T,up);c*=vC.r;float wr=1.-up;n=normalize(n+vec3(f-vn(uv*3.1+vec2(.35,0.))*.55-vn(uv*8.7+vec2(.35,0.))*.45,0.,g-fbm(uv*vec2(.42,.55)+vec2(0.,.3)))*vec3(.9,0.,1.5)*(.35+.65*wr)*far);
  gloss=.03+.38*wetz*(1.-pm)+.42*icy*wr+.10*slate;pw=mix(22.,80.,max(wetz,icy));rim=.03+.14*icy;wrap=.16;
 }
 if(k==${MAT.ice}){float g=fbm(vW.xy*.9+vW.z*.7),cr=abs(vn(vW.xy*1.7+vW.z)-.5);c=mix(c*vec3(.45,.72,.95),c*vec3(1.05,1.15,1.2),smoothstep(.3,.7,g))+.30*smoothstep(.03,.0,cr);em+=c*(uUp*.35+vec3(.02,.06,.10));gloss=.75;pw=110.;rim=.55;wrap=.5;}
 if(k==${MAT.far}){float g=fbm(vW.xz*.05+vW.y*.04),g2=fbm(vW.xz*vec2(.16,.16)+vW.y*.09),sn=smoothstep(.36,.50,vX+.45*(g2-.5)+.30*(n.y-.5));n=normalize(n+vec3(g2-.5,0.,g-.5)*1.3);vec3 rk=mix(vec3(.16,.22,.34),vec3(.26,.28,.36),g);c=mix(mix(vec3(.10,.20,.20),rk,smoothstep(.05,.35,vX)),vec3(.86,.92,1.),sn);wrap=.25;rim=0.;gloss=0.;}
`;
/** Wasserfall: Schlieren laufen nach unten, Schaum an den Kanten. vX = Randabstand, vC.r = Laufweg. */
const FALLS = `
 if(k==${MAT.falls}){
  float s=vC.r,u=vO.x;float a=fbm(vec2(u*3.6,s*.20-uTime*.0+uTime*1.15)),b=fbm(vec2(u*11.+3.,s*.42+uTime*2.6)),w=a*.55+b*.45;float flat_=smoothstep(.4,.8,n.y);vec3 deep=mix(vec3(.05,.27,.36),vec3(.14,.50,.58),w);float foam=.72*smoothstep(.40,.78,w+.10*vC.g);
  vec3 col=deep*(uUp*.9+uSun*.5*lam*mix(.5,1.,sh))+sky(reflect(-V,n))*.16;vec3 wh=(uUp*1.05+uSun*.72*mix(.45,1.,sh)*(.5+.5*lam))*mix(.72,1.,b);col=mix(col,wh,clamp(foam*mix(1.,.55,flat_)+vC.g*.32,0.,.92));
  float e=smoothstep(.0,.16,vX+.12*(b-.5));alpha=e*mix(.93,.62,flat_)*vC.b;o=vec4(mix(col,uHaze,smoothstep(50.,230.,length(uEye-vW))*.72)*uFade*alpha,alpha);return;
 }
`;

class SummitView extends C.CastleView {
  _sources() {
    const S = super._sources(), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('8 Animals, 1 Mountain: Stelle im Bildprogramm fehlt: ' + a.slice(0, 60)); return s.replace(a, () => b); };
    let F = S.rigid[1]; F = swap(F, 'uniform float uSnow;uniform float uFall;uniform float uSpring;', 'uniform float uSnow0;uniform float uHz;' + HEIGHT + '\n#define uSnow gSnow\n#define uFall gFall\n#define uSpring gSpring\n');
    F = swap(F, 'int k=vK;', 'heights(vW);int k=vK;'); F = swap(F, ` if(k!=${C.MAT.grass}&&k!=${C.MAT.water}&&`, SURF + ` if(k!=${MAT.far}&&k!=${MAT.falls}&&k!=${MAT.ice}&&k!=${C.MAT.grass}&&k!=${C.MAT.water}&&`); F = swap(F, ` if(k==${C.MAT.water}){\n`, FALLS + ` if(k==${C.MAT.water}){\n`);
    F = swap(F, 'q=mix(q,uHaze,far*.72);o=vec4((q+em)*uFade,1.);', `q=mix(q,uHaze,(k==${MAT.far}?.10+.40*far:far*.72)*uHz);float fg=uFog.y*smoothstep(uFog.x,uFog.x-uFog.z,vW.y+9.*(fbm(vW.xz*.045+uTime*.03)-.5))*smoothstep(20.,55.,length(uEye-vW));q=mix(q,mix(uHaze,uCloudCol,.45),fg);o=vec4((q+em)*uFade,1.);`);
    // Der gerade erzeugte Leuchtpunkt der Figuren und die Schattenkarte brauchen keine Änderung; Wasserfall wirft keinen Schatten.
    const rs = swap(S.rigidS[0], `if(k==${C.MAT.grass}||`, `if(k==${MAT.falls}||k==${MAT.far}||k==${C.MAT.grass}||`), out = {}; for (const [n, [v, f]] of Object.entries(S)) out[n] = [n === 'rigidS' ? rs : v, f === S.rigid[1] ? F : f]; return out;
  }
  /** Schattenlicht um S.mid herum. */
  render(S) { this.mid = S.mid || [0, 2, 0]; return super.render(S); }
  _light(dir, box) {
    const m = this.mid, n = B.norm(dir), z = n, x = B.norm(B.cross([0, 1, 0], z)), y = B.cross(z, x), e = m.map((v, i) => v + n[i] * 90), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; let l = 1e9, r = -1e9, b = 1e9, t = -1e9; for (const X of [box[0], box[1]]) for (const Y of [box[4], box[5]]) for (const Z of [box[2], box[3]]) { const p = [X + m[0], Y + m[1], Z + m[2]]; const u = d(x, p), v = d(y, p); l = Math.min(l, u); r = Math.max(r, u); b = Math.min(b, v); t = Math.max(t, v); }
    // Auf ganze Schattenpunkte einrasten, damit die Kanten bei bewegter Kamera nicht flimmern
    const w = Math.max(r - l, t - b), px = w / 4096, cx = Math.round((l + r) / 2 / px) * px, cy = Math.round((b + t) / 2 / px) * px, N = 10, F = 190, k = 2 / w, ez = -d(z, e); return new Float32Array([k * x[0], k * y[0], -2 / (F - N) * z[0], 0, k * x[1], k * y[1], -2 / (F - N) * z[1], 0, k * x[2], k * y[2], -2 / (F - N) * z[2], 0, -k * cx, -k * cy, -2 / (F - N) * ez - (F + N) / (F - N), 1]);
  }
  _look(P, S) { super._look(P, S); const u = P.u, gl = this.gl, L = S.look; if (u.uSnow0) gl.uniform1f(u.uSnow0, P === this.P.char ? -1 : L.snow || 0); if (u.uHz) gl.uniform1f(u.uHz, L.hz === undefined ? 1 : L.hz); if (u.uFog) gl.uniform3f(u.uFog, L.fogY === undefined ? -50 : L.fogY, L.fogK || 0, L.fogH || 24); }
}
Object.assign(M, { MAT, SummitView });
})();
