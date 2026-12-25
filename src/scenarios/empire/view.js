/* 4 Kingdoms, 3 Wars, 1 Emperor · 3D-Bild eines Krieges (WebGL2, nur Darstellung).
 * Jedes Bild folgt allein aus dem Kriegszustand und der Zeit: Teilchen, Fahnen, Schritte und Farbwechsel werden aus Zeitpunkten
 * berechnet, nichts wird von Bild zu Bild mitgeführt. */
(function () {
'use strict';
const E = EBS.Empire, { Mesh, MAT, THEMES, TEAM, models: M, hash, lin } = E, { clamp } = EBS.util, TAU = Math.PI * 2, STRIDE = 48, SHADOW = 3072, FOCAL = 5.6;
const mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// ---------------------------------------------------------------- Matrizen (spaltenweise)
const matmul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lookAt = (e, c) => { const z = nrm(e.map((v, i) => v - c[i])), x = nrm(crs([0, 1, 0], z)), y = crs(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dt3(x, e), -dt3(y, e), -dt3(z, e), 1]); };
const ortho = (l, r, b, t, n, f) => new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]);
const persp = (sx, sy, ox, oy, n, f) => new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, -ox, -oy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
const apply = (m, p) => [0, 1, 2, 3].map((i) => m[i] * p[0] + m[i + 4] * p[1] + m[i + 8] * p[2] + m[i + 12]);
const IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const model = (x, y, z, s, sy, rot = 0, tilt = 0) => { const c = Math.cos(rot), n = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt); return new Float32Array([c * s, 0, -n * s, 0, n * st * sy, ct * sy, c * st * sy, 0, n * ct * s, -st * s, c * ct * s, 0, x, y, z, 1]); };

// ---------------------------------------------------------------- Bildprogramme
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.03+7.1)*.29+vn(p*4.1+3.7)*.16;}
vec2 cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h21(i+g),h21(i+g+31.7));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}`;
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
const OUTS = 'out vec3 vN;out vec3 vC;out vec3 vW;out vec4 vS;flat out ivec2 vI;out float vX;\n';
const vsMesh = (sh) => HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec3 aM;
uniform mat4 uVP;uniform mat4 uLight;uniform mat4 uModel;uniform sampler2D uTiles;uniform float uTime;
${sh ? '' : OUTS}
void main(){
 vec3 q=aP;int k=int(floor(aM.x+.5)),t=int(floor(aM.y+.5));vec3 c=aC;float x=aM.z;
 if(k==10){q.z+=sin(uTime*5.2-aM.z*6.+aP.x*2.)*.09*aM.z;q.y+=sin(uTime*3.1-aM.z*4.)*.03*aM.z;}
 vec3 p=(uModel*vec4(q,1.)).xyz;
 if(t>=0&&(k==4||k==8)){vec4 s=texelFetch(uTiles,ivec2(t,2),0);p.y+=sin(uTime*46.+float(t))*.022*s.w*(1.-s.z);if(k==4)p.y-=s.z*.34;}
 if(k==7){int bits=int(texelFetch(uTiles,ivec2(t,3),0).x+.5);if(((bits>>int(aM.z+.5))&1)==0)p=vec3(0.,-60.,0.);c=texelFetch(uTiles,ivec2(t,0),0).rgb;}
 ${sh ? 'if(k==6||k==7||k==2||k==3)p.y=-60.;gl_Position=uLight*vec4(p,1.);' : 'vN=mat3(uModel)*aN;vC=c;vW=p;vS=uLight*vec4(p,1.);vI=ivec2(k,t);vX=x;gl_Position=uVP*vec4(p,1.);'}
}`;
const vsInst = (sh) => HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec3 aM;
layout(location=4)in vec4 iA;layout(location=5)in vec4 iB;
uniform mat4 uVP;uniform mat4 uLight;uniform vec3 uLeg;
${sh ? '' : OUTS}
void main(){
 vec3 p=aP,n=aN;float part=floor(aM.z+.5),st=iB.y,w=iB.z;
 float a=part<.5?0.:part<1.5?sin(st)*uLeg.y*w:part<2.5?-sin(st)*uLeg.y*w:(sin(st)*.35*w+iB.w*0.);
 float py=part>2.5?.3:uLeg.x;if(part>.5){float c=cos(a),s=sin(a);vec2 q=vec2(p.y-py,p.z);p.y=py+q.x*c-q.y*s;p.z=q.x*s+q.y*c;}
 p.y+=abs(sin(st))*uLeg.z*w;p.x+=sin(st)*.02*w*p.y;
 float tc=cos(iB.w),ts=sin(iB.w);vec2 yz=vec2(p.y-.3,p.z);if(abs(iB.w)>.001){p.y=.3+yz.x*tc-yz.y*ts;p.z=yz.x*ts+yz.y*tc;}
 float c=cos(iA.w),s=sin(iA.w);p*=iB.x;vec3 g=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s)+iA.xyz;
 ${sh ? 'gl_Position=uLight*vec4(g,1.);' : 'vN=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);vC=aC;vW=g;vS=uLight*vec4(g,1.);vI=ivec2(0,-1);vX=0.;gl_Position=uVP*vec4(g,1.);'}
}`;
const FS = HEAD + `in vec3 vN;in vec3 vC;in vec3 vW;in vec4 vS;flat in ivec2 vI;in float vX;out vec4 o;
uniform sampler2D uTiles;uniform sampler2DShadow uShadow;uniform float uTime;uniform float uCrack;uniform float uMap;uniform vec3 uEye;uniform vec3 uDir;uniform vec3 uSun;uniform vec3 uUp;uniform vec3 uDown;uniform vec3 uSeaA;uniform vec3 uSeaB;uniform vec3 uFoam;uniform vec3 uHaze;uniform vec4 uIsle;uniform vec2 uFlash;
${NOISE}
vec3 lavaCol(vec2 p){float n=fbm(p*1.15+vec2(uTime*.10,uTime*.06)),m=fbm(p*2.6-vec2(uTime*.07,-uTime*.09)+n);float k=smoothstep(.40,.60,n*.55+m*.45);return mix(vec3(2.1,.50,.05)+vec3(1.2,.75,.2)*smoothstep(.36,.20,m),vec3(.16,.035,.03),k);}
vec3 waterCol(vec2 p,vec3 a,vec3 b,float s){float n=fbm(p*s+vec2(uTime*.12,uTime*.05)),m=fbm(p*s*1.9-vec2(uTime*.10,uTime*.16)+n);vec3 c=mix(a,b,smoothstep(.25,.75,n*.5+m*.5));return c+vec3(.30)*smoothstep(.70,.80,m*.6+n*.42)*step(1.,s);}
void main(){
 int k=vI.x,t=vI.y;vec3 eye=normalize(uEye-vW),n=normalize(vN);if(dot(n,eye)<0.)n=-n;
 float lam=max(dot(n,uDir),0.);vec3 sp=vS.xyz/vS.w*.5+.5;float sh=0.;float e=1./${SHADOW}.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)sh+=texture(uShadow,vec3(sp.xy+vec2(x,y)*e*1.2,sp.z-.0011-.0016*(1.-lam)));sh/=9.;
 if(sp.x<0.||sp.x>1.||sp.y<0.||sp.y>1.)sh=1.;
 float cloud=1.;if(uMap<.5)cloud=1.-.30*smoothstep(.50,.66,fbm(vW.xz*.11+vec2(uTime*.045,uTime*.02)));
 vec3 amb=mix(uDown,uUp,n.y*.5+.5),sun=uSun*lam*mix(.12,1.,sh)*cloud,c=vC,emit=vec3(0.);float gloss=.06,power=30.;
 if(k==1||k==4){
  vec4 a=texelFetch(uTiles,ivec2(t,0),0),b=texelFetch(uTiles,ivec2(t,1),0),s=texelFetch(uTiles,ivec2(t,2),0),d=texelFetch(uTiles,ivec2(t,4),0);
  vec2 l=vW.xz-d.xy;float r=length(l),hexd=max(abs(l.x),max(abs(l.x*.5+l.y*.866),abs(l.x*.5-l.y*.866)));
  float front=s.x*1.35,isNew=step(r,front);vec4 own=mix(b,a,isNew);float g=fbm(vW.xz*2.3)*.6+vn(vW.xz*7.)*.4;
  if(k==1){c*=.86+.26*g;vec3 tint=own.rgb*(.80+.34*g);c=mix(c,tint,own.a*.80);c*=1.-.10*smoothstep(.80,.86,hexd);}
  else{
   vec2 v=cell(vW.xz*.9);float line=smoothstep(.05,.0,v.y-v.x);vec3 ice=vC*(.86+.22*g)+vec3(.22)*line;c=mix(ice,own.rgb*(.92+.2*g)+vec3(.2)*line,own.a*.74);gloss=.5;power=70.;
   vec2 w=cell(vW.xz*2.1+3.);float crack=smoothstep(.02+.10*s.w,.0,w.y-w.x)*s.w;c=mix(c,vec3(.02,.09,.17),crack);c=mix(c,vec3(.95,.25,.45),.32*s.w*(.5+.5*sin(uTime*11.))*(1.-s.z));
   if(s.z>0.){vec3 w2=waterCol(vW.xz,vec3(.006,.04,.09),vec3(.02,.15,.24),1.5);c=mix(c,w2,smoothstep(.0,.5,s.z));}
  }
  if(s.x<1.&&s.x>0.)emit+=a.rgb*1.6*smoothstep(.16,.0,abs(r-front));
  if(d.w>0.){float q=vn(vW.xz*5.+uTime*.3);c=mix(c,vec3(.045,.03,.03),min(1.,d.w*1.25)*.86);emit+=vec3(2.4,.62,.08)*smoothstep(.62,.80,q)*d.w;}
 }
 else if(k==2){c=waterCol(vW.xz,vec3(.03,.28,.44),vec3(.10,.52,.62),1.3);gloss=.35;power=60.;}
 else if(k==3){vec3 q=lavaCol(vW.xz);o=vec4(pow(q/(1.+q*.22),vec3(1./2.2)),1.);return;}
 else if(k==5){vec3 q=vC*(1.+.10*sin(uTime*7.+vW.x*5.));o=vec4(pow(q/(1.+q*.20),vec3(1./2.2)),1.);return;}
 else if(k==6){
  float co=cos(.16),si=sin(.16);vec2 uv=vec2(vW.x*co-vW.z*si,vW.x*si+vW.z*co);vec2 q=abs(uv)/uIsle.xy;float edge=pow(pow(q.x,uIsle.z)+pow(q.y,uIsle.z),1./uIsle.z);
  float near=(edge-1.)*uIsle.y,wob=fbm(vW.xz*.9+uTime*.08)*.9;c=waterCol(vW.xz,uSeaA,uSeaB,.42);c=mix(c,uSeaB*1.15,.55*smoothstep(4.2,.6,near));
  float ring=smoothstep(.20,.0,abs(near-.55-wob*.7-.18*sin(uTime*.9)))+.6*smoothstep(.14,.0,abs(near-1.75-wob-.25*sin(uTime*.7+1.)));vec3 foam=uFoam*(uMap>1.5?1.2:.9);
  if(uMap>1.5)emit+=foam*ring*.9;else c=mix(c,foam,clamp(ring,0.,1.)*.85);gloss=.25;power=50.;n=vec3(0.,1.,0.);
 }
 else if(k==7){o=vec4(pow(min(vC*1.7+.10,vec3(1.6))/(1.+vC*.1),vec3(1./2.2)),1.);return;}
 else if(k==10){sun*=1.1;}
 if(uCrack>0.&&k==0){vec2 w=cell(vec2(vW.x+vW.z*.7,vW.y*1.3)*3.1);float cr=smoothstep(.09*uCrack,.0,w.y-w.x);c=mix(c*(1.-.22*uCrack),vec3(.03,.025,.03),cr*.85);}
 vec3 hv=normalize(eye+uDir);float spec=pow(max(dot(n,hv),0.),power)*gloss*sh*cloud;
 vec3 q=c*(amb+sun)+spec*uSun+emit;float rim=pow(1.-max(dot(n,eye),0.),3.)*.10;q+=rim*uHaze*float(k==0||k==10);
 float far=smoothstep(17.,46.,length(vW.xz));q=mix(q,uHaze*.72,far*.9);
 q=q/(1.+q*.16);o=vec4(pow(max(q,0.),vec3(1./2.2)),1.);
}`;
const FSH = HEAD + 'void main(){}';
const VSP = HEAD + `layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iC;layout(location=3)in vec2 iK;uniform mat4 uVP;uniform vec3 uRight;uniform vec3 uTop;out vec2 vQ;out vec4 vC;flat out float vK;
void main(){float c=cos(iK.y),s=sin(iK.y);vec2 q=vec2(aP.x*c-aP.y*s,aP.x*s+aP.y*c);vQ=aP;vC=iC;vK=iK.x;gl_Position=uVP*vec4(iA.xyz+(uRight*q.x+uTop*q.y)*iA.w,1.);}`;
const FSP = HEAD + `in vec2 vQ;in vec4 vC;flat in float vK;out vec4 o;void main(){float r=length(vQ);float a=vK<.5?smoothstep(1.,.15,r):vK<1.5?smoothstep(1.,.75,r):vK<2.5?pow(max(0.,1.-r),2.2):step(max(abs(vQ.x),abs(vQ.y)*1.6),.8);if(a<.004)discard;o=vC*a;}`;

/** Ausschnitt der festen Kamera: Bildpunkt (x, y) rückt nach (960, 500), Maßstab k. */
const zoomed = (cam, z) => { const cx = z.x / 960 - 1, cy = 1 - z.y / 540, T = new Float32Array([z.k, 0, 0, 0, 0, z.k, 0, 0, 0, 0, 1, 0, -cx * z.k, -cy * z.k + (1 - 500 / 540), 0, 1]); return { ...cam, vp: matmul(T, cam.vp) }; };

class View {
  constructor(w = 1920, h = 1080, k = 1) {
    this.w = w; this.h = h; this.canvas = document.createElement('canvas'); this.canvas.width = Math.round(w * k); this.canvas.height = Math.round(h * k);
    const gl = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('4 Kingdoms: Dieser Browser kann kein WebGL2.');
    this.pMesh = this._program(vsMesh(false), FS); this.pInst = this._program(vsInst(false), FS); this.sMesh = this._program(vsMesh(true), FSH); this.sInst = this._program(vsInst(true), FSH); this.pPart = this._program(VSP, FSP);
    this.boards = new Map(); this.castles = M.CASTLES.map((f) => { const m = new Mesh(); f(m); return this._static(m); }); this.ruins = [0, 1, 2, 3].map((i) => { const m = new Mesh(); M.ruin(m, i); return this._static(m); });
    this.soldiers = M.SOLDIERS.map((f) => this._instanced(f())); this.herd = this._instanced(M.mammoth()); this.dyn = this._static(new Mesh(), true); this.parts = this._particles();
    this.tileTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tileTex); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    this.depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.depth); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  _program(v, f) {
    const gl = this.gl, sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
  }
  _attribs() { const gl = this.gl; [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 3, 36]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE, off); }); }
  _static(m, dynamic = false) { const gl = this.gl, vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.a), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); this._attribs(); gl.bindVertexArray(null); return { vao, buf, n: m.count }; }
  _instanced(m) { const o = this._static(m), gl = this.gl; o.inst = gl.createBuffer(); gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ARRAY_BUFFER, o.inst); [[4, 0], [5, 16]].forEach(([i, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, off); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null); o.list = []; return o; }
  _particles() {
    const gl = this.gl, vao = gl.createVertexArray(), q = gl.createBuffer(), inst = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, inst); [[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, off); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null); return { vao, inst, list: [] };
  }
  /** Teilchen: Ort, Größe, Farbe (linear egal, hier Bildschirmfarbe 0 bis 1), Deckkraft, Art (0 weich, 1 Punkt, 2 Glut, 3 Schnipsel), additiv. */
  puff(x, y, z, s, c, a, kind = 0, add = false, rot = 0) { if (a > 0.004 && s > 0) this.parts.list.push(x, y, z, s, c[0] * a, c[1] * a, c[2] * a, add ? 0 : a, kind, rot); }
  /** Feste Übersicht: Die ganze Karte liegt im Rahmen (Bildschirmmaße 1920 × 1080). */
  _camera(w, box) {
    const elev = 0.83, az = 0.16, dir = [Math.sin(az) * Math.cos(elev), Math.sin(elev), Math.cos(az) * Math.cos(elev)], pts = [];
    for (const t of w.tiles) { const top = t.hq0 ? 3 : t.terrain === 'mountain' ? 2 : t.terrain === 'forest' ? 1.2 : t.terrain === 'volcano' ? 2.6 : 0.6; for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pts.push([t.x + dx, t.height + (dz < 0 || dx ? top : 0), t.z + dz], [t.x + dx, -0.6, t.z + dz]); }
    const focal = FOCAL, bw = (box[2] - box[0]) / 1920, bh = (box[3] - box[1]) / 1080; let lo = 20, hi = 260, best = null;
    for (let i = 0; i < 26; i++) {
      const d = (lo + hi) / 2, eye = dir.map((v) => v * d), V = lookAt(eye, [0, 0, 0]); let l = 9, r = -9, b = 9, t = -9;
      for (const p of pts) { const q = apply(V, p), x = focal * q[0] / -q[2] * (9 / 16), y = focal * q[1] / -q[2]; l = Math.min(l, x); r = Math.max(r, x); b = Math.min(b, y); t = Math.max(t, y); }
      if ((r - l) / 2 <= bw && (t - b) / 2 <= bh) { hi = d; best = { V, eye, l, r, b, t, d }; } else lo = d;
    }
    const cx = ((box[0] + box[2]) / 1920) - 1, cy = 1 - (box[1] + box[3]) / 1080, ox = cx - (best.l + best.r) / 2, oy = cy - (best.b + best.t) / 2;
    return { eye: best.eye, V: best.V, vp: matmul(persp(focal * 9 / 16, focal, ox, oy, 10, 420), best.V) };
  }
  _board(w) {
    const key = `${w.map.id}:${w.seed}`; let b = this.boards.get(key); if (b) return b;
    if (this.boards.size > 3) { const [k, old] = this.boards.entries().next().value; this.gl.deleteBuffer(old.mesh.buf); this.gl.deleteVertexArray(old.mesh.vao); this.boards.delete(k); }
    for (const f of w.factions) w.tiles[f.hq].hq0 = true;
    const th = THEMES[w.map.id], dir = nrm(th.dir), L = lookAt(dir.map((v) => v * 50), [0, 0, 0]); let l = 99, r = -99, bo = 99, t = -99; for (const q of w.tiles) for (const y of [-1, 4]) { const p = apply(L, [q.x, y, q.z]); l = Math.min(l, p[0]); r = Math.max(r, p[0]); bo = Math.min(bo, p[1]); t = Math.max(t, p[1]); }
    b = { mesh: this._static(M.board(w)), cam: this._camera(w, E.FRAME || [30, 168, 1890, 1052]), th, dir, light: matmul(ortho(l - 1.5, r + 1.5, bo - 1.5, t + 1.5, 5, 95), L), liquid: w.tiles.filter((q) => q.terrain === 'lava'), castles: w.factions.map((f) => f.hq) }; this.boards.set(key, b); return b;
  }
  project(x, y, z) { const p = apply(this.cam.vp, [x, y, z]); return { x: (p[0] / p[3] * 0.5 + 0.5) * this.w, y: (0.5 - p[1] / p[3] * 0.5) * this.h, s: this.h * FOCAL * 0.5 / p[3] }; }
  // ---------------------------------------------------------------- Feldtabelle
  _tiles(w, now) {
    const n = 512, d = new Float32Array(n * 5 * 4), put = (row, i, a, b, c, e) => { const k = (row * n + i) * 4; d[k] = a; d[k + 1] = b; d[k + 2] = c; d[k + 3] = e; }, hole = new Map(w.holes.map((h) => [h.tile, h]));
    for (const t of w.tiles) {
      const c = t.shown >= 0 ? TEAM[t.shown] : [0, 0, 0], p = t.prev >= 0 ? TEAM[t.prev] : [0, 0, 0], h = hole.get(t.id), age = now - t.burnAt, prog = clamp((now - t.flipAt) / 0.55, 0, 1); let open = 0, warn = 0, bits = 0;
      if (h) { warn = h.closed ? 1 : clamp((now - h.start) / (h.breakAt - h.start), 0, 1); open = h.closed ? Math.min(smooth((now - h.breakAt) / 0.35), smooth((h.until - now) / 0.8)) : 0; }
      if (t.owner >= 0 && prog > 0.5) E.EDGE.forEach(([q, r], i) => { const o = w.lookup.get(`${t.q + q},${t.r + r}`); if (o === undefined || w.tiles[o].owner !== t.owner) bits |= 1 << i; });
      put(0, t.id, c[0], c[1], c[2], t.shown >= 0 ? 1 : 0); put(1, t.id, p[0], p[1], p[2], t.prev >= 0 ? 1 : 0); put(2, t.id, prog, 0, open, warn); put(3, t.id, bits, 0, 0, 0); put(4, t.id, t.x, t.z, t.height, age >= 0 && age < 9 ? Math.min(clamp(age / 0.3, 0, 1), clamp((9 - age) / 3, 0, 1)) : 0);
    }
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tileTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, 5, 0, gl.RGBA, gl.FLOAT, d);
  }
  // ---------------------------------------------------------------- Krieger, Herde, Effekte
  _units(w, now) {
    const S = 1.18, put = (team, x, y, z, rot, step, walk, tilt = 0, s = S) => this.soldiers[team].list.push(x, y, z, rot, s, step, walk, tilt), level = (t) => (t.terrain === 'bridge' ? 0.36 : t.height);
    for (const t of w.tiles) {
      if (t.owner < 0 || t.hq >= 0 || t.units < 3) continue; const n = Math.min(5, 1 + Math.floor(t.units / 5)), front = t.neighbors.map((i) => w.tiles[i]).find((o) => o.owner >= 0 && o.owner !== t.owner), face = front ? Math.atan2(front.x - t.x, front.z - t.z) : 0.16;
      const spot = [[0, 0.3], [-0.38, 0.1], [0.38, 0.1], [-0.2, -0.3], [0.22, -0.3]]; for (let i = 0; i < n; i++) { const [a, b] = spot[i], hop = front ? Math.max(0, Math.sin(now * 6 + t.id + i * 2)) * 0.05 : 0; put(t.owner, t.x + a + 0.06 * (hash(t.id + i * 3) - 0.5), level(t) + hop, t.z + b, face + 0.3 * (hash(t.id * 3 + i) - 0.5), 0, 0); }
    }
    for (const m of w.moves) {
      const a = w.tiles[m.from], b = w.tiles[m.to]; if (!a || !b) continue; const p = clamp((now - m.start) / m.duration, 0, 1), dx = b.x - a.x, dz = b.z - a.z, ang = Math.atan2(dx, dz), n = Math.min(10, Math.max(1, Math.ceil(m.amount / 3.5))), rows = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) { const row = Math.floor(i / 2), u = clamp(p * 1.0 - (row - (rows - 1) / 2) * 0.15, 0, 1), side = n > 1 ? (i % 2 ? 1 : -1) * 0.19 : 0, go = u > 0 && u < 1 ? 1 : 0, step = now * 10 + i * 1.9 + m.id; put(m.owner, mix(a.x, b.x, u) + Math.cos(ang) * side, mix(level(a), level(b), u), mix(a.z, b.z, u) - Math.sin(ang) * side, ang, step, go); }
      if (m.amount > 9 && p > 0.05 && p < 0.97) for (let i = 0; i < 3; i++) { const q = (now * 2.2 + i / 3 + m.id * 0.37) % 1; this.puff(mix(a.x, b.x, p) - dx * (0.12 + 0.2 * q), mix(level(a), level(b), p) + 0.05 + 0.18 * q, mix(a.z, b.z, p) - dz * (0.12 + 0.2 * q), 0.1 + 0.16 * q, w.map.id === 'sea' ? [0.95, 0.97, 1] : w.map.id === 'volcano' ? [0.45, 0.36, 0.36] : [0.86, 0.80, 0.64], 0.3 * (1 - q)); }
    }
    for (const t of w.tiles) {
      const age = now - t.lastBattle; if (age < 0 || age > 0.75) continue; const c = t.lastAttacker >= 0 ? E.TEAMS[t.lastAttacker] : E.TEAMS[0], rgb = hex(c.col), f = 1 - age / 0.75;
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t.id, r = 0.2 + age * 1.1; this.puff(t.x + Math.cos(a) * r, t.height + 0.18 + age * 0.4, t.z + Math.sin(a) * r, 0.2 + age * 0.35, [0.96, 0.94, 0.88], 0.42 * f); }
      for (let i = 0; i < 7; i++) { const a = i * 2.4 + t.id * 1.3, v = 1.2 + hash(i + t.id) * 1.4; this.puff(t.x + Math.cos(a) * v * age, t.height + 0.3 + 2.6 * age * (0.6 + hash(i * 3 + t.id)) - 4.4 * age * age, t.z + Math.sin(a) * v * age, 0.07, i % 2 ? rgb : [1, 0.93, 0.6], f, 1); }
    }
    for (const f of w.fx) {
      const t = w.tiles[f.tile], age = now - f.t; if (age < 0) continue;
      if ((f.k === 'trample' || f.k === 'burn' || f.k === 'ice') && f.team >= 0 && age < 1.5) for (let i = 0; i < f.n; i++) { const a = hash(t.id + i * 5) * TAU, v = 1.1 + hash(i * 3 + t.id) * 1.2, y = 3.9 * age - 4.6 * age * age; if (y < -0.3) continue; put(f.team, t.x + Math.cos(a) * v * age, t.height + 0.1 + y, t.z + Math.sin(a) * v * age, a, 0, 0, age * (6 + i)); }
      if (f.k === 'trample' && age < 0.9) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t.id; this.puff(t.x + Math.cos(a) * (0.3 + age), t.height + 0.12 + 0.3 * age, t.z + Math.sin(a) * (0.3 + age), 0.3 + 0.5 * age, [0.80, 0.70, 0.52], 0.5 * (1 - age / 0.9)); }
      if (f.k === 'ice' && age < 1.2) { for (let i = 0; i < 16; i++) { const a = i * 2.4 + t.id, v = 0.6 + 1.5 * hash(i + t.id), y = (3.2 + 2 * hash(i * 7)) * age - 5.2 * age * age; if (y > -0.2) this.puff(t.x + Math.cos(a) * v * age * 1.2, t.height + y, t.z + Math.sin(a) * v * age * 1.2, 0.09 + 0.09 * hash(i), i % 2 ? [0.86, 0.97, 1] : [0.62, 0.86, 0.97], 0.95, i % 3 ? 1 : 3, false, age * 5 + i); } for (let i = 0; i < 8; i++) { const a = i * TAU / 8; this.puff(t.x + Math.cos(a) * (0.4 + age), t.height + 0.15 + 0.2 * age, t.z + Math.sin(a) * (0.4 + age), 0.35 + 0.4 * age, [0.92, 0.98, 1], 0.5 * (1 - age / 1.2)); } }
      if (f.k === 'burn' && age < 7) { const k = Math.min(1, age / 0.25) * clamp((7 - age) / 2.5, 0, 1); for (let i = 0; i < 7; i++) { const q = (now * 1.5 + hash(i + t.id)) % 1, a = i * 2.4 + t.id, r = 0.52 * hash(i * 5 + t.id); this.puff(t.x + Math.cos(a) * r, t.height + 0.1 + q * 0.95, t.z + Math.sin(a) * r, (0.32 - 0.2 * q) * k, q < 0.45 ? [1, 0.78, 0.28] : [1, 0.38, 0.10], 0.72 * k * (1 - q), 0, true); } this.puff(t.x, t.height + 0.3, t.z, 1.5, [1, 0.42, 0.12], 0.25 * k, 2, true); if (age > 0.3) for (let i = 0; i < 2; i++) { const q = (now * 0.42 + i / 2 + hash(t.id)) % 1; this.puff(t.x + q * 0.5, t.height + 0.7 + q * 1.8, t.z, 0.3 + q * 0.5, [0.16, 0.13, 0.15], 0.34 * k * (1 - q)); } }
      if (f.k === 'fall' && age < 4.5) {
        const c = hex(E.TEAMS[f.team].col); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.5 + 0.95 * smooth(age / 1.6) * (0.7 + 0.6 * hash(i)); this.puff(t.x + Math.cos(a) * r, t.height + 0.25 + (0.5 + 1.5 * hash(i * 3)) * smooth(age / 2.6), t.z + Math.sin(a) * r * 0.8, 0.45 + 0.55 * smooth(age / 2), i % 3 ? [0.78, 0.74, 0.70] : [0.58, 0.54, 0.54], 0.62 * clamp((3.4 - age) / 2, 0, 1) * Math.min(1, age / 0.15)); }
        for (let i = 0; i < 22; i++) { const a = i * 2.39, v = 1.2 + 2.2 * hash(i * 9), y = (4 + 3.4 * hash(i * 4)) * age - 4.9 * age * age; if (y > -0.4) this.puff(t.x + Math.cos(a) * v * age, t.height + 0.5 + y, t.z + Math.sin(a) * v * age, 0.12 + 0.1 * hash(i), i % 2 ? c : [0.7, 0.7, 0.72], 1, 3, false, age * 6 + i); }
        if (age < 0.5) this.puff(t.x, t.height + 1, t.z, 3.4 * age / 0.5 + 0.6, [1, 0.94, 0.75], 0.8 * (1 - age / 0.5), 0, true);
      }
    }
  }
  _beasts(w, now, m) {
    const H = E.RULES.herd;
    if (w.herdPlan && !w.herd && w.nextBeast - now < H.warn) { const land = w.tiles[w.herdPlan.from.land], cave = w.tiles[w.herdPlan.from.cave], k = clamp(1 - (w.nextBeast - now) / H.warn, 0, 1); for (let i = 0; i < 10; i++) { const q = (now * 0.9 + i / 10) % 1; this.puff(mix(cave.x, land.x, 0.45 + q * 0.6) + 0.7 * (hash(i) - 0.5), 0.4 + q * 0.5, mix(cave.z, land.z, 0.45 + q * 0.6) + 0.7 * (hash(i * 3) - 0.5), 0.22 + 0.45 * q, [0.82, 0.72, 0.54], 0.6 * k * (1 - q)); } }
    if (w.herd) {
      const h = w.herd, last = h.route.length - 1, at = (u) => { const i = Math.min(last - 1, Math.max(0, Math.floor(u))), f = clamp(u - i, 0, 1), a = w.tiles[h.route[i]], b = w.tiles[h.route[i + 1]], y = (t) => (t.terrain === 'mountain' ? 0.2 : t.terrain === 'bridge' ? 0.36 : t.height); return [mix(a.x, b.x, f), mix(y(a), y(b), f), mix(a.z, b.z, f)]; };
      for (let i = 0; i < H.size; i++) {
        const u = (now - h.start) / h.stride - i * H.gap; if (u < 0 || u > last) continue; const p = at(u), q = at(Math.min(last, u + 0.35)), r = at(Math.max(0, u - 0.35)), rot = Math.atan2(q[0] - r[0], q[2] - r[2]), side = (i % 2 ? 0.2 : -0.2) * (i ? 1 : 0), s = (i ? 0.92 - 0.05 * (i % 3) : 1.18);
        const inCave = Math.min(smooth(u / 0.7), smooth((last - u) / 0.7)); this.herd.list.push(p[0] + Math.cos(rot) * side, p[1], p[2] - Math.sin(rot) * side, rot, s * (0.6 + 0.4 * inCave), u * 5.2 + i, 1, 0);
        for (let j = 0; j < 4; j++) { const k = (now * 1.7 + j / 4 + i * 0.13) % 1; this.puff(p[0] - Math.sin(rot) * (0.6 + 0.6 * k), p[1] + 0.12 + 0.35 * k, p[2] - Math.cos(rot) * (0.6 + 0.6 * k), 0.2 + 0.38 * k, [0.84, 0.75, 0.56], 0.42 * (1 - k) * inCave); }
      }
    }
    for (const h of w.holes) if (h.closed) { const t = w.tiles[h.tile], g = Math.min(smooth((now - h.breakAt) / 0.9), smooth((h.until - now) / 1.1)); if (g <= 0.01) continue; if (h.lead) { M.krakenHead(m, { x: t.x, y: t.height, z: t.z }, g, now); for (let i = 0; i < 3; i++) M.tentacle(m, { x: t.x + Math.cos(i * 2.1 + 0.5) * 0.75, y: t.height - 0.1, z: t.z + Math.sin(i * 2.1 + 0.5) * 0.65 }, g, now, h.tile + i * 0.87, 0.62); } else M.tentacle(m, { x: t.x, y: t.height, z: t.z }, g, now, h.tile, 1.28); }
    const f = w.flight;
    if (f) {
      const c = w.center, age = now - f.start, peak = f.wake + f.reach / E.RULES.dragon.speed, out = f.reach * 2 + 3; let d = age < f.wake ? 0 : (age - f.wake) * E.RULES.dragon.speed; d = Math.min(d, out + 8);
      const up = smooth(age / f.wake), y = age < f.wake ? mix(1.2, 3.5, up) : 3.5 + Math.max(0, d - out + 4) * 0.5 + 0.2 * Math.sin(age * 1.6), rot = Math.atan2(f.dx, f.dz), s = mix(0.25, 1.02, up); M.dragon(m, [c.x + f.dx * d, y, c.z + f.dz * d], rot, now, 0, s); void peak;
      const next = f.hits.find((h) => now < h.at + 0.05), prev = [...f.hits].reverse().find((h) => now >= h.at - 0.05), target = next && next.at - now < 0.7 ? next : prev && now - prev.at < 0.35 ? prev : null;
      if (target) { const t = w.tiles[target.tile], hx = c.x + f.dx * (d + 2.6 * s), hz = c.z + f.dz * (d + 2.6 * s), hy = y + 0.55; for (let i = 0; i < 46; i++) { const q = (now * 3.1 + i / 46) % 1, sp = 0.5 * q * q; this.puff(mix(hx, t.x, q) + sp * (hash(i) - 0.5) * 2, mix(hy, t.height + 0.2, q), mix(hz, t.z, q) + sp * (hash(i * 3) - 0.5) * 2, 0.13 + 0.5 * q, q < 0.35 ? [1, 0.9, 0.5] : q < 0.7 ? [1, 0.58, 0.16] : [1, 0.30, 0.08], 0.55 * (1 - q * 0.55), 0, true); } this.puff(hx, hy, hz, 0.8, [1, 0.7, 0.3], 0.5, 2, true); }
      if (age < f.wake) for (let i = 0; i < 26; i++) { const a = i * 2.4, q = (age * 1.3 + hash(i)) % 1; this.puff(c.x + Math.cos(a) * 0.5 * (1 + q), 2.5 + q * 2.4, c.z + Math.sin(a) * 0.5 * (1 + q), 0.16, i % 2 ? [1, 0.7, 0.2] : [1, 0.4, 0.1], 1 - q, 1, true); }
    }
  }
  _ambient(w, now, b) {
    if (w.map.id === 'sea') for (let i = 0; i < 420; i++) { const y = 9 - ((now * (0.9 + 0.5 * hash(i)) + hash(i * 3) * 10) % 10), x = (hash(i * 7) - 0.5) * 38 + Math.sin(now * 0.7 + i) * 0.4, z = (hash(i * 11) - 0.5) * 28; this.puff(x, y, z, 0.045 + 0.05 * hash(i * 13), [1, 1, 1], 0.85, 1); }
    if (w.map.id === 'valley') for (let i = 0; i < 46; i++) { const x = (hash(i * 7) - 0.5) * 32 + Math.sin(now * 0.4 + i) * 1.4, z = (hash(i * 11) - 0.5) * 21 + Math.cos(now * 0.33 + i * 2) * 1.1; this.puff(x, 1.3 + Math.sin(now * 0.8 + i) * 0.5, z, 0.05, [1, 0.97, 0.7], 0.75, 1, true); }
    if (w.map.id === 'volcano') {
      const c = w.center; for (let i = 0; i < 16; i++) { const q = (now * 0.10 + i / 16) % 1; this.puff(c.x + q * 2.6 + 0.5 * (hash(i) - 0.5), 2.5 + q * 4.6, c.z - q * 1.2, 0.45 + 1.35 * q, [0.17 + 0.1 * (1 - q), 0.11, 0.14], 0.5 * Math.min(1, q * 6) * (1 - q)); } this.puff(c.x, 2.5, c.z, 2.6, [1, 0.42, 0.12], 0.42 + 0.08 * Math.sin(now * 3), 2, true);
      for (let i = 0; i < 90; i++) { const t = b.liquid[Math.floor(hash(i * 5) * b.liquid.length)], q = (now * (0.16 + 0.12 * hash(i)) + hash(i * 3)) % 1; this.puff(t.x + (hash(i * 7) - 0.5) * 1.4 + Math.sin(now + i) * 0.25 * q, 0.15 + q * 3.2, t.z + (hash(i * 11) - 0.5) * 1.4, 0.055, [1, 0.62, 0.2], (1 - q) * 0.95, 1, true); }
      b.liquid.forEach((t, i) => { if (i % 2 === 0) this.puff(t.x, 0.35, t.z, 1.7, [1, 0.34, 0.08], 0.16, 2, true); });
    }
    const hall = w.falls.map((f) => f.tile); w.factions.forEach((f, i) => { if (hall.includes(f.hq)) return; const t = w.tiles[f.hq], y = t.height; if (i === 1) for (let j = 0; j < 9; j++) { const q = (now * 1.3 + j / 9) % 1; this.puff(t.x + 0.2 * (hash(j) - 0.5), y + 2.3 + q * 0.95, t.z + 0.2 * (hash(j * 3) - 0.5), 0.36 - 0.26 * q, q < 0.4 ? [1, 0.8, 0.3] : [1, 0.36, 0.1], 0.7 * (1 - q), 0, true); } else if (i === 3) this.puff(t.x, y + 3.05, t.z, 1.25, [1, 0.82, 0.35], 0.34 + 0.06 * Math.sin(now * 2), 2, true); });
  }
  render(w, now, o = {}) {
    const gl = this.gl, b = this._board(w), time = now, th = b.th; this.cam = o.zoom ? zoomed(b.cam, o.zoom) : b.cam; this.parts.list = []; for (const s of [...this.soldiers, this.herd]) s.list = [];
    this._tiles(w, now); const dyn = new Mesh(); this._units(w, now); this._beasts(w, now, dyn); this._ambient(w, now, b);
    gl.bindVertexArray(this.dyn.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.dyn.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dyn.a), gl.DYNAMIC_DRAW); this.dyn.n = dyn.count; for (const s of [...this.soldiers, this.herd]) { gl.bindBuffer(gl.ARRAY_BUFFER, s.inst); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(s.list), gl.DYNAMIC_DRAW); }
    // Burgen: stehen, wackeln beim Angriff, sacken beim Fall in sich zusammen
    const things = [], crumble = w.crumble ? w.crumble(now) : 0, rise = o.rise === undefined ? 1 : o.rise;
    w.factions.forEach((f, i) => {
      const t = w.tiles[b.castles[i]], fall = w.falls.find((x) => x.id === i), age = fall ? now - fall.time : -1, hit = now - t.lastBattle, shake = !fall && hit >= 0 && hit < 0.4 ? 0.05 * Math.sin(now * 60) * (1 - hit / 0.4) : 0, S = 1.12, g = clamp(rise * 1.6 - i * 0.2, 0, 1), up = g < 1 ? 1 - Math.pow(1 - g, 3) * (1 + 1.6 * g) : 1;
      if (age < 1.5) { const q = age > 0 ? smooth(age / 1.5) : 0; things.push({ o: this.castles[i], m: model(t.x + shake, t.height - 2.6 * q * q - (1 - up) * 3, t.z, S, S * (1 - 0.35 * q), 0.16, 0.22 * q), crack: Math.max(0.0, crumble * 0.9, q) }); } if (age >= 0.7) things.push({ o: this.ruins[fall.by], m: model(t.x, t.height, t.z, S, S * smooth((age - 0.7) / 0.8), 0.16), crack: 0 });
    });
    const meshPass = (P, shadow) => { gl.useProgram(P.p); gl.uniform1i(P.u.uTiles, 0); gl.uniform1f(P.u.uTime, time); gl.uniformMatrix4fv(P.u.uLight, false, b.light); if (!shadow) this._look(P, b, w); const draw = (x, mat, crack) => { if (!x.n) return; gl.uniformMatrix4fv(P.u.uModel, false, mat); if (!shadow) gl.uniform1f(P.u.uCrack, crack); gl.bindVertexArray(x.vao); gl.drawArrays(gl.TRIANGLES, 0, x.n); }; draw(b.mesh, IDENT, 0); draw(this.dyn, IDENT, 0); for (const x of things) draw(x.o, x.m, x.crack); };
    const instPass = (P, shadow) => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uLight, false, b.light); if (!shadow) { gl.uniform1i(P.u.uTiles, 0); gl.uniform1f(P.u.uTime, time); this._look(P, b, w); gl.uniform1f(P.u.uCrack, 0); } for (const s of [...this.soldiers, this.herd]) { if (!s.list.length) continue; const big = s === this.herd; gl.uniform3f(P.u.uLeg, big ? 0.5 : 0.16, big ? 0.6 : 0.75, big ? 0.09 : 0.045); gl.bindVertexArray(s.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, s.n, s.list.length / 8); } };
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tileTex);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); meshPass(this.sMesh, true); instPass(this.sInst, true); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.depth); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); const hz = th.haze.map((v) => Math.pow(v * 0.72, 1 / 2.2)); gl.clearColor(hz[0], hz[1], hz[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); meshPass(this.pMesh, false); instPass(this.pInst, false);
    if (this.parts.list.length) { const P = this.pPart, V = b.cam.V; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, this.cam.vp); gl.uniform3f(P.u.uRight, V[0], V[4], V[8]); gl.uniform3f(P.u.uTop, V[1], V[5], V[9]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(this.parts.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.parts.inst); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.parts.list), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.parts.list.length / 10); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null); return this.canvas;
  }
  _look(P, b, w) { const gl = this.gl, u = P.u, th = b.th, v3 = (n, v) => { if (u[n]) gl.uniform3f(u[n], v[0], v[1], v[2]); }; gl.uniformMatrix4fv(u.uVP, false, this.cam.vp); gl.uniform1i(u.uShadow, 1); v3('uEye', b.cam.eye); v3('uDir', b.dir); v3('uSun', th.sun); v3('uUp', th.up); v3('uDown', th.down); v3('uSeaA', th.seaA); v3('uSeaB', th.seaB); v3('uFoam', th.foam); v3('uHaze', th.haze); gl.uniform1f(u.uMap, E.MAPS.indexOf(w.map)); gl.uniform4f(u.uIsle, w.map.halfU + 0.7, w.map.halfV + 0.7, w.map.corner, 0); }
  destroy() { const gl = this.gl; for (const b of this.boards.values()) gl.deleteBuffer(b.mesh.buf); for (const s of [...this.castles, ...this.ruins, ...this.soldiers, this.herd, this.dyn]) { gl.deleteBuffer(s.buf); if (s.inst) gl.deleteBuffer(s.inst); } gl.deleteTexture(this.tileTex); gl.deleteTexture(this.depth); gl.deleteFramebuffer(this.fbo); this.canvas.width = this.canvas.height = 1; }
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
void lin; Object.assign(E, { View, smooth, mix, hex });
})();
