/* Трёхмерная картинка для Moti Game: Fly. Правила игры здесь не считаются: файл только рисует то, что посчитала игра.
   Плоскость игры z = 0 совпадает с экраном пиксель в пиксель, поэтому столкновения ровно там, где их видно. */
window.Fly3D = function (canvas, onReady) {
'use strict';
var T = THREE, PI = Math.PI, R = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
R.debug.checkShaderErrors = Kit.dbg; Kit.tone(R, .80); R.autoClear = true;
var S = new T.Scene(), root = new T.Group(), C = new T.PerspectiveCamera(50, 1, .3, 140), D = 9, W = 1, H = 1, k = 1, wide = false; S.add(root);
S.environment = Kit.env(R); var uT = { value: 0 }, patch = Kit.patcher({ value: new T.Vector4(0, 0, 9999, 1) }, uT); S.fog = new T.Fog('#2a1740', 11, 52);
var key = new T.DirectionalLight('#fff0de', 2.0), rim = new T.DirectionalLight('#ff7a22', 2.3), cool = new T.DirectionalLight('#8d7bff', .9); key.position.set(-3, 6, 8); rim.position.set(5, 1.5, -5); cool.position.set(-7, 0, 1); root.add(key, rim, cool);
var L = new T.TextureLoader(), tex = function (f, srgb) { var t = L.load(f, function () { warm(); if (onReady) onReady(); }); if (srgb !== false) t.colorSpace = T.SRGBColorSpace; return t; };
var OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
var NOISE = 'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
var c = function (x) { return new T.Color(x); }, lerp = function (a, b, t) { return a + (b - a) * t; };

/* миры: после каждых 10 очков следующий */
var TH = [
  { top: '#080513', mid: '#24143c', hor: '#6a2f52', tint: [1, .97, 1], rim: '#ff7a22', cool: '#8d7bff', deep: '#0d0818' },
  { top: '#0a0304', mid: '#34100a', hor: '#8f3416', tint: [1.15, .86, .66], rim: '#ff5a1a', cool: '#ff9a5a', deep: '#160603' },
  { top: '#03060f', mid: '#0c1a3c', hor: '#24508c', tint: [.72, .9, 1.35], rim: '#ff8a3a', cool: '#5aa2ff', deep: '#050b1a' },
  { top: '#0d0812', mid: '#3a1a2c', hor: '#b86a34', tint: [1.18, 1.0, .72], rim: '#ffb040', cool: '#ff8fb0', deep: '#150a0c' } ].map(function (t) { return { top: c(t.top), mid: c(t.mid), hor: c(t.hor), tint: new T.Vector3().fromArray(t.tint), rim: c(t.rim), cool: c(t.cool), deep: c(t.deep) }; });
var cur = { top: TH[0].top.clone(), mid: TH[0].mid.clone(), hor: TH[0].hor.clone(), tint: TH[0].tint.clone(), rim: TH[0].rim.clone(), cool: TH[0].cool.clone(), deep: TH[0].deep.clone() };

/* ---------- небо и большой портал: чем ближе следующий мир, тем он больше ---------- */
var SK = ['f1', 'f2', 'f3', 'f4'].map(function (n) { var t = tex('g3-t-' + n + '.webp'); t.wrapS = T.MirroredRepeatWrapping; return t; }), HZ = [.302, .275, .347, .295];
var BZ = -42, sky = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ depthWrite: false, fog: false, toneMapped: false,
  uniforms: { A: { value: SK[0] }, B: { value: SK[0] }, hz: { value: new T.Vector2(HZ[0], HZ[0]) }, mx: { value: 0 }, top: { value: cur.top }, g: { value: -4.4 }, z: { value: 1 }, px: { value: 0 }, t: { value: 0 }, fl: { value: 0 }, sx: { value: 0 } },
  vertexShader: 'varying vec3 w;void main(){w=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),1.)+vec3(0.,22.,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 w;uniform sampler2D A,B;uniform vec2 hz;uniform vec3 top;uniform float g,z,px,t,fl,sx,mx;' + NOISE + 'vec3 pic(sampler2D m,float h){vec2 q=vec2(w.x-px,w.y-g)/vec2(96.,96./2.3326)*z;float v=h+q.y;vec3 c=texture2D(m,vec2(.5+q.x,clamp(v,h+.004,.985))).rgb,u=textureLod(m,vec2(.5+q.x*.6,.93),6.5).rgb;return mix(c,mix(u*1.15,top+u*.35,smoothstep(.95,1.75,v)),smoothstep(.70,.98,v));}'
    + 'void main(){vec3 c=pic(A,hz.x);if(mx>0.)c=mix(c,pic(B,hz.y),smoothstep(0.,1.,mx));float y=(w.y-g)/44.;vec2 sc=vec2(w.x+sx*.12,w.y)*1.15,si=floor(sc);float s=h1(si+3.1);vec2 so=fract(sc)-vec2(.5+.3*(h1(si+7.)-.5),.5+.3*(h1(si+9.)-.5));c+=vec3(1.,.9,.8)*step(.84,s)*smoothstep(.07,.0,length(so))*(.4+.5*sin(t*.05+s*90.))*smoothstep(.45,.75,y);'
    + 'vec2 q2=vec2(w.x-px,w.y-g-7.)/(11./z);c+=vec3(1.,.6,.3)*fl*.55*exp(-dot(q2,q2));c+=(h1(gl_FragCoord.xy)-.5)*.006;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); sky.position.z = BZ; sky.renderOrder = -10; root.add(sky);

/* ---------- вода с настоящим отражением ---------- */
var RT = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, samples: 0 }), mirror = true, rtK = .4, mirE = 1, mirN = 0;
var water = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ fog: false, uniforms: { M: { value: RT.texture }, res: { value: new T.Vector2(1, 1) }, t: { value: 0 }, sx: { value: 0 }, hor: { value: cur.hor }, deep: { value: cur.deep }, on: { value: 1 }, rp: { value: new T.Vector4(0, 0, 9, 0) } },
  vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader: 'varying vec3 w;uniform sampler2D M;uniform vec2 res;uniform float t,sx,on;uniform vec3 hor,deep;uniform vec4 rp;' + NOISE + 'void main(){vec2 uv=gl_FragCoord.xy/res;float d=length(w-cameraPosition);vec2 p=vec2(w.x+sx,w.z);float a=ns(p*vec2(1.1,2.6)+vec2(t*.5,t*.35)),b=ns(p*vec2(2.7,6.2)-vec2(t*.6,t*.2));float n=(a+b*.6-.8);'
    + 'float q=length(vec2(w.x-rp.x,(w.z-rp.y)*1.6));float rip=sin((q-rp.z)*9.)*exp(-abs(q-rp.z)*2.2)*rp.w;n+=rip*1.6;float am=.11/(1.+d*.16);vec3 r=vec3(0.);if(on>.5){r=texture2D(M,uv+vec2(n*am*.28,n*am)).rgb*.5+texture2D(M,uv+vec2(n*am*.3,n*am+am*.35)).rgb*.25+texture2D(M,uv+vec2(n*am*.3,n*am-am*.35)).rgb*.25;r=min(r,vec3(3.));}else r=hor*(.55+.4*n);'
    + 'float f=mix(.42,.92,smoothstep(2.,26.,d));vec3 c=deep*.55+r*f;c+=hor*pow(max(0.,a*b*1.9),5.)*.5*smoothstep(40.,6.,d);c*=mix(.5,1.,smoothstep(2.6,7.5,d));gl_FragColor=vec4(c,1.);' + OUT + '}' })); water.rotation.x = -PI / 2; S.add(water);

/* ---------- общие детали ---------- */
var halo = (function () { var v = document.createElement('canvas'); v.width = v.height = 128; var x = v.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.5)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(v); })();
function glowS(col, op, size) { var s = new T.Sprite(new T.SpriteMaterial({ map: halo, color: col, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); s.scale.setScalar(size); return s; }
function std(col, m, r, e, ei) { return new T.MeshStandardMaterial({ color: col, metalness: m, roughness: r, emissive: e || '#000', emissiveIntensity: ei === undefined ? 1 : ei }); }
function hot(col, kf) { return new T.MeshBasicMaterial({ color: c(col).multiplyScalar(kf || 1), fog: false }); }
var fres = function (col, pow, base, add) { return new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: add === false ? T.NormalBlending : T.AdditiveBlending, uniforms: { c: { value: c(col) }, a: { value: 1 }, t: { value: 0 } }, vertexShader: 'varying vec3 n,v,o;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);o=position;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,v,o;uniform vec3 c;uniform float a,t;void main(){float f=pow(1.-abs(dot(n,v)),' + pow.toFixed(2) + ');float g=pow(max(0.,dot(n,normalize(vec3(-.45,.7,.6)))),40.);gl_FragColor=vec4(c*(f*1.6+' + base.toFixed(3) + ')+vec3(g)*.9,(f+' + base.toFixed(3) + '+g)*a);' + OUT + '}' }); };

/* ---------- ворота: колонны и кольцо коннектора, внутри кольца свет портала ---------- */
var LEN = 8.6, mod = function (n, f) { Kit.when(n, function (e) { var m = e.mat.clone(); m.envMapIntensity = .8; patch(m, { noise: false, vhead: 'uniform mat4 uN;', u: { uN: { value: e.mesh.matrixWorld.clone() }, uG: f.g || { value: .22 } }, head: 'uniform float uG;', emi: 'totalEmissiveRadiance+=diffuseColor.rgb*uG+vec3(1.,.5,.2)*pow(1.-ndv,2.6)*.35;' }); var g = new T.Group(), q = new T.Mesh(e.mesh.geometry, m); q.matrixAutoUpdate = false; q.matrix.copy(e.mesh.matrixWorld); g.add(q); g.mat = m; f(g, e); }); };
/* крылья капители уже, чтобы колонна не казалась шире, чем она есть в правилах */
function slim(g) { var q = g.children[0], o = q.geometry, p = o.attributes.position, n = o.attributes.normal, u = o.attributes.uv, N = new T.BufferGeometry(), P = new Float32Array(p.count * 3), Q = new Float32Array(p.count * 3), U = new Float32Array(p.count * 2), v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(q.matrix), i; for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(q.matrix); var a = Math.abs(v.x); if (a > .09) v.x = Math.sign(v.x) * (.09 + (a - .09) * .42); P[i * 3] = v.x; P[i * 3 + 1] = v.y - 1; P[i * 3 + 2] = v.z * 1.5; v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); Q[i * 3] = v.x; Q[i * 3 + 1] = v.y; Q[i * 3 + 2] = v.z; U[i * 2] = u.getX(i); U[i * 2 + 1] = u.getY(i); } N.setAttribute('position', new T.BufferAttribute(P, 3)); N.setAttribute('normal', new T.BufferAttribute(Q, 3)); N.setAttribute('uv', new T.BufferAttribute(U, 2)); N.setIndex(o.index); return N; }
var gDisc = new T.CircleGeometry(1, 48), tU = { value: 0 };
function Gate() {
  var g = new T.Group(), self = { g: g, f: 0, gl: { value: .22 } }; self.top = new T.Group(); self.bot = new T.Group(); self.top.rotation.z = PI; g.add(self.top, self.bot);
  self.ring = new T.Group(); self.disc = new T.Mesh(gDisc, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false, uniforms: { t: tU, f: { value: 0 }, c: { value: cur.rim } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float t,f;uniform vec3 c;' + NOISE + 'void main(){float r=length(p),a=atan(p.y,p.x);float n=ns(vec2(a*2.+r*4.-t*.03,r*3.-t*.02));float e=smoothstep(.35,1.,r);gl_FragColor=vec4(c*(e*e*(.30+n*.5)+f*(1.-r*.5)*.85),1.);' + OUT + '}' })); self.disc.scale.setScalar(.86);
  self.ring.add(self.disc); self.ring.rotation.y = PI / 2 - .46; g.add(self.ring); self.h1 = glowS('#ff7a1c', .4, 2.2); self.h2 = glowS('#ff7a1c', .4, 2.2); g.add(self.h1, self.h2); g.visible = false; root.add(g);
  var fp = function (m) { var geo = Gate.geo = Gate.geo || slim(m); [self.top, self.bot].forEach(function (p) { var q = new T.Mesh(geo, m.mat); p.add(q); }); }; fp.g = self.gl; mod('pillar', fp); var fr = function (m, e) { m.scale.setScalar(2); m.position.y = -1; self.ring.add(m); }; fr.g = self.gl; mod('ring', fr); return self;
}
var gates = []; for (var i = 0; i < 7; i++) gates.push(Gate());

/* ---------- булочки-монеты ---------- */
var buns = []; for (i = 0; i < 22; i++) { var b = new T.Group(), sp = new T.Group(); b.add(sp, glowS('#ff9a3c', .42, 3.6)); b.sp = sp; b.visible = false; root.add(b); buns.push(b); }
mod('bun', function (m) { m.scale.setScalar(1.75); m.position.set(0, -.55, -.75); m.rotation.x = .95; buns.forEach(function (b) { b.sp.add(m.clone()); }); });

/* ---------- бонусы: объёмные предметы в стеклянных шарах ---------- */
var gS = new T.SphereGeometry(1, 26, 18), me = function (g, m, x, yy, z, sx, sy, sz) { var q = new T.Mesh(g, m); q.position.set(x || 0, yy || 0, z || 0); q.scale.set(sx || 1, sy || sx || 1, sz || sx || 1); return q; };
var ICON = { shield: 'shield', slow: 'turtle', clear: 'rainbow', magnet: 'magnet', tiny: 'tiny', x2: 'money', pepper: 'chili', cake: 'cake' }, icoC = {}, items = [], gPl = new T.PlaneGeometry(1.36, 1.36);
function icon(n) { if (!icoC[n]) { var q = icoC[n] = new T.Group(), m = new T.MeshBasicMaterial({ map: tex('g3-i-' + ICON[n] + '.webp'), alphaTest: .5, side: T.DoubleSide, fog: false, toneMapped: false }); for (var i = 0; i < 5; i++) q.add(me(gPl, m, 0, 0, (i - 2) * .035)); } return icoC[n].clone(); }

/* ---------- дальний план: блоки сети, монеты, башни ---------- */
var tC1 = tex('g3-t-cube.webp'), tC2 = tex('g3-t-cube2.webp'), tN = tex('g3-t-nets.webp'), far = [], rnd = Math.random;
for (i = 0; i < 15; i++) { var coin = i % 5 === 4, t0 = coin ? tN.clone() : i % 2 ? tC1 : tC2; if (coin) { t0.repeat.set(1 / 6, 1); t0.offset.x = ((i / 5 | 0) * 2 % 6) / 6; t0.needsUpdate = true; } var q = new T.Sprite(new T.SpriteMaterial({ map: t0, transparent: true, depthWrite: false, fog: false, blending: coin ? T.NormalBlending : T.AdditiveBlending, color: coin ? '#b7a8c6' : '#ffffff', opacity: coin ? .8 : .95 })); q.z0 = -5 - rnd() * 20; if (coin) q.z0 = -14 - rnd() * 8; q.sz = coin ? 2.1 : 1.3 + rnd() * 1.2; q.y0 = -1.5 + rnd() * 9; q.ph = rnd() * 6; q.position.set((rnd() - .5) * 30, q.y0, q.z0); q.scale.setScalar(q.sz); q.renderOrder = -5; root.add(q); far.push(q); }
var tow = []; for (i = 0; i < 6; i++) { var tw = new T.Group(); tw.hh = -2.6 + rnd() * 3.4; tw.position.set((i - 3) * 9 + rnd() * 4, 0, -13 - rnd() * 12); root.add(tw); tow.push(tw); }
(function () { var f = function (m) { var geo = slim(m); m.mat.color.set('#7a6a90'); tow.forEach(function (w) { var q = new T.Mesh(geo, m.mat); q.scale.set(7 + rnd() * 5, 12, 8); w.add(q); }); }; f.g = { value: .05 }; mod('pillar', f); })();
/* радуга «чистой дороги» */
var bow = new T.Group(); ['#ff4b4b', '#ff9a2a', '#ffe04a', '#5fe07a', '#4aa8ff', '#a07bff'].forEach(function (z, j) { var m = new T.Mesh(new T.TorusGeometry(9 - j * .55, .24, 8, 60, PI), new T.MeshBasicMaterial({ color: z, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false })); bow.add(m); }); bow.position.set(2, -4.6, -11); bow.visible = false; root.add(bow);

/* ---------- искры ---------- */
function pts(n, size) { var g = new T.BufferGeometry(), p = new Float32Array(n * 3), cl = new Float32Array(n * 3), s = new Float32Array(n); g.setAttribute('position', new T.BufferAttribute(p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('cl', new T.BufferAttribute(cl, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('s', new T.BufferAttribute(s, 1).setUsage(T.DynamicDrawUsage));
  var m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec3 cl;attribute float s;varying vec3 c;uniform float h;void main(){c=cl;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(90.,s*h/max(.5,-m.z));gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(c*(a*a+smoothstep(.45,.0,d)),1.);' + OUT + '}' })); m.frustumCulled = false; m.p = p; m.c = cl; m.s = s; m.n = n; root.add(m); return m; }
var dust = pts(130), boom = pts(260), cc = {}; for (i = 0; i < dust.n; i++) { dust.p[i * 3] = (rnd() - .5) * 26; dust.p[i * 3 + 1] = -4.2 + rnd() * 10; dust.p[i * 3 + 2] = 4 - rnd() * 16; var br = .25 + rnd() * .9; dust.c.set([1.0 * br, .5 * br, .2 * br], i * 3); dust.s[i] = .05 + rnd() * .07; }

/* ---------- Моти ---------- */
var mo = Kit.moti(patch, { dk: '1.' }), rig = new T.Group(), spin = new T.Group(); spin.add(mo.root); rig.add(spin); root.add(rig);
var bub = new T.Mesh(new T.SphereGeometry(1, 40, 28), fres('#6cc6ff', 2.2, .05)); rig.add(bub); var aura = glowS('#ff8a3c', .5, 5); aura.position.z = -1.4; rig.add(aura);
var mag = [0, 1, 2].map(function () { var m = new T.Mesh(new T.TorusGeometry(1, .012, 6, 70), new T.MeshBasicMaterial({ color: '#ff5f8f', transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.visible = false; root.add(m); return m; });
/* карамельный шлейф */
var TN = 30, tg = new T.BufferGeometry(), tp = new Float32Array(TN * 6), tu = new Float32Array(TN * 4), ti = []; for (i = 0; i < TN; i++) { tu.set([i / (TN - 1), 0, i / (TN - 1), 1], i * 4); if (i < TN - 1) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } tg.setAttribute('position', new T.BufferAttribute(tp, 3).setUsage(T.DynamicDrawUsage)); tg.setAttribute('uv', new T.BufferAttribute(tu, 2)); tg.setIndex(ti);
var trail = new T.Mesh(tg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: c('#ff8a1c') }, a: { value: 1 }, rb: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float a,rb,t;void main(){float v=abs(u.y-.5)*2.;float f=(1.-u.x);vec3 k=mix(c,.55+.55*cos(6.28*(u.y+vec3(0.,.33,.67))),rb);float s=smoothstep(1.,.1,v)*f*f;float w=smoothstep(.35,.0,abs(v-.35+.2*sin(u.x*9.-t*.2)))*f;gl_FragColor=vec4(k*(s*.8+w*.5*f),1.)*a;' + OUT + '}' })); trail.frustumCulled = false; root.add(trail); var hist = [];

/* ---------- размер экрана ---------- */
function resize(w, h, dpr) { W = w; H = h; k = H / 10; wide = W > H * 1.05; R.setPixelRatio(dpr); R.setSize(W, H, false); RT.setSize(Math.max(2, Math.round(W * dpr * rtK)), Math.max(2, Math.round(H * dpr * rtK))); water.material.uniforms.res.value.set(W * dpr, H * dpr); dust.material.uniforms.h.value = boom.material.uniforms.h.value = H * dpr * .9;
  var as = W / H; sky.scale.set(57 * as * 1.35 + 14, 74, 1); sky.position.y = 22; water.scale.set(60 * as + 40, 66, 1); water.position.z = -28; }
var X = function (x) { return (x - W / 2) / k; }, Y = function (y) { return (H / 2 - y) / k; };
var cx = 0, cy = -1.9, hero = 1, hap = 0, lastB = 0, blinkT = 90, lt = 0, sx = 0, flash = 0, lastStage = 0, rip = { x: 0, r: 9, a: 0 }, lookX = 0, lookY = 0;
addEventListener('pointermove', function (e) { lookX = e.clientX / innerWidth - .5; lookY = e.clientY / innerHeight - .5; }, { passive: true });
function cam(x, yv) { C.position.set(x, yv, D); var n = .4, f = 130, s = n / D, hw = 5 * W / H; C.projectionMatrix.makePerspective((-hw - x) * s, (hw - x) * s, (5 - yv) * s, (-5 - yv) * s, n, f); C.projectionMatrixInverse.copy(C.projectionMatrix).invert(); }

/* ---------- кадр ---------- */
function frame(o) {
  var dt = o.dt, t = o.t, sp = o.spd / k * dt, g = Y(o.groundY), play = o.state === 'play', dead = o.state === 'dead', i, j, e, th = Math.floor(o.score / 10) % TH.length, A = TH[th], z = Math.min(1, .03 * dt);
  ['top', 'mid', 'hor', 'rim', 'cool', 'deep'].forEach(function (q) { cur[q].lerp(A[q], z); }); cur.tint.lerp(A.tint, z); rim.color.copy(cur.rim); cool.color.copy(cur.cool); S.fog.color.copy(cur.mid).lerp(cur.hor, .4);
  if (o.state === 'menu') sp = 1.6 / 60 * dt; sx += sp; var st = Math.floor(o.score / 10); if (st !== lastStage) { if (st > lastStage) flash = 1; lastStage = st; } flash *= Math.pow(.95, dt);
  var us = sky.material.uniforms; us.t.value = t; us.sx.value = sx; us.g.value = g - .4; us.fl.value = flash; if (us.mx.value > 0) { us.mx.value += .016 * dt; if (us.mx.value >= 1) { us.A.value = us.B.value; us.hz.value.x = us.hz.value.y; us.mx.value = 0; } } else if (us.A.value !== SK[th]) { us.B.value = SK[th]; us.hz.value.y = HZ[th]; us.mx.value = .001; }
  var hw = 5 * W / H * 51 / 9, goal = o.state === 'menu' ? 1 : lerp(1.45, .92, (o.score % 10) / 10); us.z.value += (goal - us.z.value) * Math.min(1, .03 * dt); us.px.value = wide ? lerp(hw * .28, -hw * .46, hero) : hw * .12 * (1 - hero);
  uT.value = t / 60; tU.value = t;  water.position.y = g; water.material.uniforms.t.value = t * .045; water.material.uniforms.sx.value = sx;
  /* ворота */
  for (i = 0; i < gates.length; i++) { var G = gates[i], pp = o.pipes[i]; G.g.visible = false; }
  o.pipes.forEach(function (pp) { if (pp.G === undefined || gates[pp.G].own !== pp) { for (var q = 0; q < gates.length; q++) if (!gates[q].own || o.pipes.indexOf(gates[q].own) < 0) { gates[q].own = pp; gates[q].f = 0; gates[q].was = pp.passed; pp.G = q; break; } } if (pp.G === undefined) return; var G = gates[pp.G], w = pp.w / 2 / k, gp = pp.gap / 2 / k; G.g.visible = true; G.g.position.set(X(pp.x + pp.w / 2), Y(pp.top + pp.gap / 2), 0);
    if (pp.passed && !G.was) { G.f = 1; G.was = true; } G.f *= Math.pow(.94, dt); G.top.position.y = gp; G.bot.position.y = -gp; var sw = w / .088; G.top.scale.set(sw, LEN, sw); G.bot.scale.set(sw, LEN, sw); G.ring.scale.setScalar(gp); G.disc.material.uniforms.f.value = G.f; G.gl.value = .22 + G.f * .9; G.h1.position.set(0, gp + .5, w); G.h2.position.set(0, -gp - .5, w); G.h1.material.opacity = G.h2.material.opacity = .42 + G.f * .5; });
  /* монеты и бонусы */
  for (i = 0; i < buns.length; i++) { var bb = buns[i], cn = o.coins[i]; bb.visible = !!cn; if (cn) { var br = o.R0 * .62 / k; bb.position.set(X(cn.x), Y(cn.y), 0); bb.scale.setScalar(br); bb.sp.rotation.y = Math.sin(cn.a * 1.1) * .5; bb.sp.rotation.z = Math.sin(cn.a) * .12; } }
  items = items.filter(function (it) { if (o.items.indexOf(it) >= 0) return true; root.remove(it.o3); it.o3 = null; return false; });
  o.items.forEach(function (it) { if (!it.o3) { var q = it.o3 = new T.Group(), ic = icon(it.k), good = it.good; q.ic = ic; ic.scale.setScalar(.92); q.add(ic, new T.Mesh(gS, fres(good ? '#6fd0ff' : '#ff4f6a', 2.0, .07)), glowS(good ? '#5ab8ff' : '#ff3b55', .38, 4)); root.add(q); items.push(it); } it.o3.position.set(X(it.x), Y(it.y + Math.sin(it.a) * 6), 0); it.o3.scale.setScalar(o.R0 * .88 / k); it.o3.ic.rotation.y = Math.sin(it.a * .7) * .7; });
  /* дальний план едет с той же скоростью, глубину даёт перспектива */
  var lim; far.forEach(function (q) { lim = (5 * W / H) * (D - q.z0) / D + 4; q.position.x -= sp * .8; if (q.position.x < -lim) { q.position.x += lim * 2; q.y0 = -1.5 + rnd() * (5 + (-q.z0) * .35); } q.position.y = q.y0 + Math.sin(t * .018 + q.ph) * .35; q.material.rotation = Math.sin(t * .01 + q.ph) * .18; });
  tow.forEach(function (q) { lim = (5 * W / H) * (D - q.position.z) / D + 3; lim = Math.max(lim, 22); q.position.x -= sp; if (q.position.x < -lim) { q.position.x += lim * 2; q.hh = -2.6 + rnd() * 3.4; } q.position.y = q.hh; });
  var dl = 5 * W / H * 1.6 + 2; for (i = 0; i < dust.n; i++) { j = i * 3; dust.p[j] -= sp * 1.1 + .004 * dt; dust.p[j + 1] += Math.sin(t * .02 + i) * .0035 * dt; if (dust.p[j] < -dl) dust.p[j] += dl * 2; else if (dust.p[j] > dl) dust.p[j] -= dl * 2; } dust.geometry.attributes.position.needsUpdate = true;
  for (i = 0; i < boom.n; i++) { var q = o.parts[i]; j = i * 3; if (!q) { boom.s[i] = 0; continue; } if (q.z === undefined) { q.z = 0; q.vz = (rnd() - .4) * .07; } q.z += q.vz * dt; var kc = cc[q.c] || (cc[q.c] = q.c === '#1f2230' ? c('#7a3cff') : c(q.c)), l = Math.max(0, q.l / 30) * 1.5; boom.p[j] = X(q.x); boom.p[j + 1] = Y(q.y); boom.p[j + 2] = q.z + .5; boom.c[j] = kc.r * l; boom.c[j + 1] = kc.g * l; boom.c[j + 2] = kc.b * l; boom.s[i] = q.r / k * 3.4; } ['position', 'cl', 's'].forEach(function (a) { boom.geometry.attributes[a].needsUpdate = true; });
  /* Моти */
  var big = o.state === 'menu' || o.over; hero += ((big ? 1 : 0) - hero) * Math.min(1, (big ? .09 : .16) * dt); if (hero < .002) hero = 0; if (o.buns !== lastB) { if (o.buns > lastB) hap = 34; lastB = o.buns; } if (flash > .6) hap = 60; hap -= dt;
  var gx = X(o.p.x), gy = Y(o.p.y), gs = o.r * 1.18 / k / 1.22, hs = Math.min(1.35, 5 * W / H * .46), hx = wide ? -5 * W / H * .46 : 0, hy = wide ? -.2 : 2.35; if (wide) hs = 1.75; else if (o.free > 60) { var av = (o.free - 14) / k; hs = Math.min(hs, av / 2.35); hy = Y(10 + (o.free - 14) * .5) - hs * .34; }
  var ps = lerp(gs, hs, hero), qx = lerp(gx, hx, hero), qy = lerp(gy, hy + Math.sin(t * .04) * .10, hero); rig.position.set(qx, qy, lerp(0, .4, hero)); rig.scale.setScalar(ps); rig.rotation.z = -o.p.rot * (1 - hero * (dead ? 1 : .7)) + (dead ? Math.sin(t * .05) * .12 * hero : 0);
  var sq = o.p.sq; spin.scale.set(1 / sq * .98 + .02, sq, 1 / sq * .98 + .02); var tl = play ? Math.max(-.35, Math.min(.35, o.p.vy / H * 22)) : 0; mo.root.rotation.y = lerp(.86, lookX * 1.1 + Math.sin(t * .013) * .22, hero); mo.root.rotation.x = Math.atan((qy - cy) / D) + lerp(.14 + tl * .5, .13 + lookY * .35, hero); mo.mood(dead ? 'dead' : hap > 0 ? 'happy' : 'open'); blinkT -= dt; if (blinkT < -9) blinkT = 120 + rnd() * 200; mo.blink(blinkT < 0 ? Math.abs(blinkT + 4.5) / 4.5 : 1);
  mo.root.visible = !(o.inv > 0 && Math.floor(o.inv / 5) % 2); bub.visible = o.shield; if (o.shield) { bub.scale.setScalar(1.62 + Math.sin(t * .12) * .04); bub.material.uniforms.a.value = .85; } aura.material.opacity = .30 + (hap > 0 ? .3 : 0); aura.material.color.set(o.fx.pepper > 0 ? '#ff3b1c' : o.fx.slow > 0 ? '#5ab8ff' : '#ff8a3c');
  mag.forEach(function (m, n) { m.visible = o.fx.magnet > 0; if (m.visible) { var f = 1 - ((t * .012 + n / 3) % 1); m.position.set(qx, qy, 0); m.scale.setScalar(o.R0 * 3.2 / k * f); m.material.opacity = (1 - f) * .9 + .1; } });
  var bo = Math.min(1, (o.fx.clear || 0) / 60); bow.visible = bo > 0; if (bow.visible) bow.children.forEach(function (m) { m.material.opacity = bo * .34; }); bow.position.y = g;
  /* шлейф */
  for (i = 0; i < hist.length; i++) hist[i][0] -= sp; if (play) { hist.unshift([gx - ps * .55, gy - ps * .05]); if (hist.length > TN) hist.length = TN; } else if (hist.length) hist.pop(); trail.visible = hist.length > 3 && hero < .3;
  if (trail.visible) { for (i = 0; i < TN; i++) { e = hist[Math.min(i, hist.length - 1)]; var wd = ps * .62 * Math.pow(1 - i / TN, .7) * (o.fx.pepper > 0 ? 1.5 : 1); tp.set([e[0], e[1] + wd, -.35, e[0], e[1] - wd, -.35], i * 6); } tg.attributes.position.needsUpdate = true; var tu2 = trail.material.uniforms; tu2.rb.value += ((o.fx.clear > 0 ? 1 : 0) - tu2.rb.value) * .1; tu2.c.value.lerp(c(o.fx.pepper > 0 ? '#ff3412' : o.fx.slow > 0 ? '#49a6ff' : '#ff8218'), .1); tu2.t.value = t; }
  /* круги на воде под Моти */
  if (play && gy - g < 1.6 && rip.a < .12) { rip.x = gx; rip.r = .1; rip.a = .9 * (1 - (gy - g) / 1.6); } rip.r += .035 * dt; rip.x -= sp; rip.a *= Math.pow(.972, dt); water.material.uniforms.rp.value.set(rip.x, 0, rip.r, rip.a);
  /* камера: лёгкий объём за счёт сдвига, плоскость игры остаётся на месте */
  var tx = hero * lookX * 1.6 + Math.sin(t * .008) * .35 + (play ? .35 : 0), ty = -1.9 + (1 - hero) * gy * .10 + hero * lookY * -.5; cx += (tx - cx) * .04 * dt; cy += (ty - cy) * .04 * dt; var sh = o.shake > 0 ? o.shake / k * .5 : 0; cam(cx, cy); root.position.x = (rnd() - .5) * sh; var ry = (rnd() - .5) * sh;
  if (mirror && (mirE === 1 || ++mirN % mirE === 0)) { water.visible = false; root.scale.y = -1; root.position.y = 2 * g; R.setRenderTarget(RT); R.render(S, C); R.setRenderTarget(null); water.visible = true; root.scale.y = 1; } root.position.y = ry; R.render(S, C);
}
/* заранее: значки всех бонусов и стеклянный шар, чтобы первый бонус в игре не вызывал заминку */
var warmG = new T.Group(); warmG.visible = false; Object.keys(ICON).forEach(function (n) { warmG.add(icon(n)); }); warmG.add(new T.Mesh(gS, fres('#6fd0ff', 2.0, .07))); root.add(warmG);
var wq = 0; function warm() { if (!wq) wq = requestAnimationFrame(function () { wq = 0; Kit.prewarm(R, S, C); }); } Kit.onModel.push(warm); warm();
/* качество отражения в воде: 0 — полное, 1 — мельче, 2 — обновляется через кадр, 3 — без отражения */
function quality(q) { rtK = q >= 1 ? .3 : .4; mirE = q >= 2 ? 2 : 1; mirror = q < 3; water.material.uniforms.on.value = mirror ? 1 : 0; }
return { frame: frame, resize: resize, quality: quality, low: function () { mirror = false; water.material.uniforms.on.value = 0; }, R: R, S: S };
};
