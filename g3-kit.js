/* Общий набор для объёмных игр Moti Game: рендер, свет, модели, блики, надписи.
   Правила игр здесь не считаются: набор только рисует то, что посчитала игра. */
window.Kit = function (canvas, o) {
'use strict'; o = o || {};
var T = THREE, PI = Math.PI, BASE = 'g3/';
var R = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
R.debug.checkShaderErrors = Kit.dbg; Kit.tone(R, o.exp || 1, o.sat); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = true;
var S = new T.Scene(), C = new T.PerspectiveCamera(o.fov || 36, 1, .5, 90), K = { T: T, R: R, S: S, C: C, W: 1, H: 1, t: 0 };
S.environment = Kit.env(R); var c = K.c = function (x) { return new T.Color(x); };
K.rnd = function (a, b) { return a + Math.random() * (b - a); }; K.lerp = function (a, b, t) { return a + (b - a) * t; }; K.clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
K.NO = Kit.NO;
/* плавный поворот по короткой стороне; tilt — наклон модели к камере и вперёд по ходу движения */
K.turn = function (y, a, k) { var d = (a - y) % (PI * 2); if (d > PI) d -= PI * 2; else if (d < -PI) d += PI * 2; return y + d * k; };
K.tilt = function (g, yaw, a, p, roll) { var c = Math.cos(yaw), s = Math.sin(yaw); g.rotation.set(-a * (c > 0 ? 1 : 1 + .62 * c) + p * c + roll * s, 0, -p * s + roll * c); };
/* темнота вокруг лампы: то же правило, что в игре, только мягче */
K.uT = { value: 0 }; K.dark = { value: new T.Vector4(0, 0, 999, 1) }; K.patch = Kit.patcher(K.dark, K.uT);
K.std = function (col, m, r, e, ei) { return K.patch(new T.MeshStandardMaterial({ color: col, metalness: m || 0, roughness: r === undefined ? .5 : r, emissive: e || '#000', emissiveIntensity: ei === undefined ? 1 : ei, envMapIntensity: .8 })); };
K.hot = function (col, k) { return new T.MeshBasicMaterial({ color: c(col).multiplyScalar(k || 1), fog: false }); };
K.me = function (g, m, x, y, z, sx, sy, sz) { var q = new T.Mesh(g, m); q.position.set(x || 0, y || 0, z || 0); if (sx !== undefined) q.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); return q; };
K.sh = function (q, cast, rec) { q.traverse(function (m) { if (m.isMesh) { m.castShadow = cast !== false; m.receiveShadow = rec !== false; } }); return q; };
K.gs = new T.SphereGeometry(1, 28, 20);

/* мягкие блики и искры: все одним вызовом рисования */
var halo = K.halo = (function () { var v = document.createElement('canvas'); v.width = v.height = 128; var x = v.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.16, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(v); })();
K.glow = function (col, op, s, x, y, z) { var q = new T.Sprite(new T.SpriteMaterial({ map: halo, color: col, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); q.scale.setScalar(s); q.position.set(x || 0, y || 0, z || 0); return q; };
K.sparks = function (n) { var g = new T.BufferGeometry(), P = new Float32Array(n * 3), Q = new Float32Array(n * 4), i = 0, col = new T.Color(); g.setAttribute('position', new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('q', new T.BufferAttribute(Q, 4).setUsage(T.DynamicDrawUsage));
  var m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { m: { value: halo }, k: K.pk }, vertexShader: 'attribute vec4 q;varying vec3 c;uniform float k;void main(){c=q.rgb;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=q.a*k/-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 c;uniform sampler2D m;void main(){gl_FragColor=vec4(c*texture2D(m,gl_PointCoord).a,1.);}' })); m.frustumCulled = false; m.renderOrder = 20; S.add(m);
  return { o: m, begin: function () { i = 0; }, add: function (x, y, z, cc, size, k) { if (i >= n) return; col.set(cc); k = k === undefined ? 1 : k; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; Q[i * 4] = col.r * k; Q[i * 4 + 1] = col.g * k; Q[i * 4 + 2] = col.b * k; Q[i * 4 + 3] = size; i++; }, end: function () { g.setDrawRange(0, i); g.attributes.position.needsUpdate = g.attributes.q.needsUpdate = true; } }; };
K.pk = { value: 1 };

/* модели: сначала простая заготовка, потом настоящая модель, когда загрузится */
var RIM = 'totalEmissiveRadiance+=uRim*pow(1.-ndv,2.6);', rims = { value: c(o.rim || '#ff9a4a').multiplyScalar(.55) }; K.rim = rims;
K.load = Kit.load;
K.when = Kit.when;
/* экземпляр модели высотой h; hit — вспышка при ударе */
K.model = function (name, h, o2) { o2 = o2 || {}; var g = new T.Group(), inner = new T.Group(); g.add(inner); g.name = name; g.inner = inner; inner.scale.setScalar(h); g.hit = { value: 0 }; var fb = o2.fallback && o2.fallback(); if (fb) inner.add(fb);
  K.when(name, function (e) { if (fb) inner.remove(fb); var s = e.s.clone(), m = e.mat.clone(); var gw = Kit.glw(o2.glow, '.10'); K.patch(m, { noise: false, dk: o2.dk, u: { uRim: o2.rim || rims, uHit: g.hit, uGlw: gw.u }, head: 'uniform vec3 uRim;uniform float uHit;uniform float uGlw;', col: o2.col || '', emi: RIM + 'totalEmissiveRadiance+=diffuseColor.rgb*' + gw.s + ';totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(1.3,.10,.04),uHit);' }); if (o2.tint) m.color.set(o2.tint); if (o2.op) { m.transparent = true; m.opacity = o2.op; } s.traverse(function (q) { if (q.isMesh) { q.material = m; q.castShadow = o2.cast !== false; q.receiveShadow = true; } }); g.mat = m; g.w = e.w * h; g.e = e; inner.add(s); if (o2.on) o2.on(g); }); return g; };
/* много одинаковых предметов (деревья, дома) одним вызовом */
K.many = function (name, max, o2) { o2 = o2 || {}; var self = { n: 0, list: [], set: function (l) { self.list = l; if (self.o) fill(); }, o: null }, O = new T.Object3D(), cc = new T.Color(), M = new T.Matrix4(); O.rotation.order = 'YXZ';
  function fill() { var i = 0, l = self.list, q; for (; i < l.length && i < max; i++) { q = l[i]; O.position.set(q.x, q.y || 0, q.z || 0); O.rotation.set(q.rx || 0, q.r || 0, q.rz || 0); if (q.sx) O.scale.set(q.sx, q.sy, q.sz); else O.scale.setScalar(q.s || 1); O.updateMatrix(); self.o.setMatrixAt(i, M.multiplyMatrices(O.matrix, self.base)); self.o.setColorAt(i, q.c ? cc.set(q.c) : cc.setRGB(1, 1, 1)); } self.o.count = i; self.o.visible = i > 0; self.o.instanceMatrix.needsUpdate = true; self.o.instanceColor.needsUpdate = true; }
  K.when(name, function (e) { e.s.updateMatrixWorld(true); self.base = e.mesh.matrixWorld.clone(); self.e = e; var m = e.mat.clone(), gw = Kit.glw(o2.glow, '.08'); if (o2.rough) m.roughness = o2.rough; K.patch(m, { noise: o2.noise ? undefined : false, dk: o2.dk, u: Object.assign({ uRim: o2.rim || rims, uN: { value: self.base }, uGlw: gw.u }, o2.u || {}), vhead: 'uniform mat4 uN;varying vec3 vL;', head: 'uniform vec3 uRim;varying vec3 vL;uniform float uGlw;' + (o2.head || ''), col: (o2.clip ? 'if(vL.y>' + o2.clip + ')discard;' : '') + (o2.col || ''), emi: RIM + 'totalEmissiveRadiance+=diffuseColor.rgb*' + gw.s + ';' + (o2.emi || ''), vert: 'vL=(uN*vec4(position,1.)).xyz;' + (o2.vert || '') }); self.o = new T.InstancedMesh(e.mesh.geometry, m, max); self.o.setColorAt(0, cc); self.o.instanceColor.array.fill(1); self.o.castShadow = o2.cast !== false; self.o.receiveShadow = true; self.o.frustumCulled = false; (o2.parent || S).add(self.o); fill(); if (o2.on) o2.on(e); }); return self; };
/* предмет из рисунка: несколько слоёв дают толщину */
var cards = {}; K.card = function (url, size, o2) { o2 = o2 || {}; var g = new T.Group(), n = o2.n || 7, th = o2.th || .055, pg = new T.PlaneGeometry(size, size); if (o2.px !== undefined) pg.translate(size * (.5 - o2.px), size * (.5 - o2.py), 0); var mt = cards[url]; if (!mt) { var tx = K.tex(url); mt = cards[url] = K.patch(new T.MeshStandardMaterial({ map: tx, alphaTest: .55, side: T.DoubleSide, roughness: .45, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: o2.glow || .28, envMapIntensity: .6 }), { noise: false, dk: o2.dk }); } for (var i = 0; i < n; i++) { var q = new T.Mesh(pg, mt); q.position.z = (i / (n - 1) - .5) * size * th * 2; q.castShadow = i === (n >> 1); g.add(q); } return g; };

/* Моти: модель, наклон к камере, тень */
K.moti = function (s, o2) { o2 = o2 || {}; var m = Kit.moti(K.patch, o2), g = new T.Group(), tl = new T.Group(), sq = new T.Group(); m.root.position.y = .80; sq.add(m.root); tl.add(sq); g.add(tl); g.scale.setScalar(s); g.m = m; g.tl = tl; g.sq = sq; g.yaw = 0; g.vy = 1; g.sv = 0;
  /* поворот по ходу движения и походка: yaw — куда идёт, a — наклон к камере (лицом к нам он полный, спиной почти нет), ph — фаза прыжков, mv — идёт ли */
  g.mk = 0; g.walk = function (to, a, mv, ph, dt, sp) { to -= .52 * Math.sin(to); /* сбоку чуть в три четверти: видно глаз и щёку */ var y0 = g.yaw; g.yaw = K.turn(g.yaw, to, 1 - Math.exp(-dt * (sp || 13))); g.mk = K.lerp(g.mk, mv ? 1 : 0, 1 - Math.exp(-dt * 12)); g.bk = K.lerp(g.bk || 0, K.clamp((g.yaw - y0) / Math.max(dt, .004) * .03, -.22, .22), .25); var c = Math.cos(g.yaw), s = Math.sin(g.yaw), up = Math.cos(ph) * (Math.sin(ph) < 0 ? -1 : 1), A = a * (c > 0 ? 1 : 1 + .62 * c); g.rotation.y = g.yaw; tl.rotation.set(-A * c + g.mk * (.09 - .17 * up), 0, A * s - g.bk + g.mk * Math.sin(ph) * .10); };
  g.tick = function (dt) { g.sv += ((1 - g.vy) * 210 - g.sv * 13) * dt; g.vy = K.clamp(g.vy + g.sv * dt, .62, 1.4); var y = g.vy, x = 1 / Math.sqrt(y); sq.scale.set(x, y, x); }; return g; };
K.disc = new T.CircleGeometry(1, 40).rotateX(-PI / 2); var shadowM = new T.MeshBasicMaterial({ map: halo, color: '#000', transparent: true, opacity: .62, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.OneMinusSrcAlphaFactor });
K.blob = function (s) { var q = new T.Mesh(K.disc, shadowM); q.scale.setScalar(s); q.position.y = .015; q.renderOrder = 1; return q; };
K.plane = function (url, w, h) { var t = new T.TextureLoader().load('g3-' + url.replace('/', '-')); t.colorSpace = T.SRGBColorSpace; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, toneMapped: false })); };
K.tex = function (url) { var t = new T.TextureLoader().load('g3-' + url.replace('/', '-')); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

K.rep = function (url) { var t = K.tex(url); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };

/* надписи поверх сцены */
var ov = document.createElement('canvas'), x2 = ov.getContext('2d'), dpr = 1; ov.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1'; canvas.parentNode.insertBefore(ov, canvas.nextSibling); K.x = x2; K.ov = ov;
K.size = function (w, h, d) { K.W = w; K.H = h; dpr = d; R.setPixelRatio(d); R.setSize(w, h, false); C.aspect = w / h; ov.width = w * d; ov.height = h * d; x2.setTransform(d, 0, 0, d, 0, 0); K.pk.value = h * d / (2 * Math.tan(C.fov * PI / 360)); if (o.shift) C.setViewOffset(w, h, 0, o.shift * h, w, h); C.updateProjectionMatrix(); };
var v3 = new T.Vector3(); K.px = function (x, y, z) { v3.set(x, y, z).project(C); return { x: (v3.x * .5 + .5) * K.W, y: (-v3.y * .5 + .5) * K.H, z: v3.z }; };
K.clear = function () { x2.clearRect(0, 0, K.W, K.H); };
/* надпись со значками вместо смайликов */
K.text = function (s, x, y, size, col, a) { var parts = window.Emo ? Emo.split(s) : [{ t: s }], w = 0, i, p, q = size * 1.25; x2.globalAlpha = a === undefined ? 1 : a; x2.font = '800 ' + size + 'px Unbounded,Onest,sans-serif'; x2.textAlign = 'left'; x2.textBaseline = 'middle'; for (i = 0; i < parts.length; i++) { p = parts[i]; p.w = p.i ? q : x2.measureText(p.t).width; w += p.w; } x -= w / 2; x2.lineJoin = 'round'; for (i = 0; i < parts.length; i++) { p = parts[i]; if (p.i) { if (p.i.complete) x2.drawImage(p.i, x, y - q * .56, q, q); } else { x2.lineWidth = size * .26; x2.strokeStyle = 'rgba(12,6,20,.82)'; x2.strokeText(p.t, x, y); x2.fillStyle = col; x2.fillText(p.t, x, y); } x += p.w; } x2.globalAlpha = 1; };
K.bar = function (x, y, w, k, col) { x2.fillStyle = 'rgba(10,5,18,.8)'; x2.beginPath(); x2.roundRect(x - w / 2 - 2, y - 4, w + 4, 8, 4); x2.fill(); x2.fillStyle = col || '#ff5a4a'; x2.beginPath(); x2.roundRect(x - w / 2, y - 2, Math.max(3, w * k), 4, 2); x2.fill(); };
var shQ = 0, shN = 0;
/* качество теней: 0 — полное, 1 — карта теней меньше, 2 — тени обновляются через кадр, 3 — без теней (только этот шаг пересобирает шейдеры) */
K.quality = function (q) { shQ = q; S.traverse(function (l) { if (!l.isLight || !l.shadow) return; var sh = l.shadow; if (sh.base === undefined) { sh.base = sh.mapSize.x; l.cast0 = l.castShadow; } var z = q >= 1 ? Math.min(512, sh.base) : sh.base; if (sh.mapSize.x !== z) { sh.mapSize.set(z, z); if (sh.map) { sh.map.dispose(); sh.map = null; } } l.castShadow = q >= 3 ? false : l.cast0; }); R.shadowMap.autoUpdate = q < 2; R.shadowMap.needsUpdate = true; };
var low = 0; K.low = function () { low++; if (low === 1) { R.shadowMap.type = T.PCFShadowMap; S.traverse(function (q) { if (q.isLight && q.shadow && q.shadow.mapSize.x > 512) { q.shadow.mapSize.set(512, 512); if (q.shadow.map) { q.shadow.map.dispose(); q.shadow.map = null; } } }); } else if (low === 2) { S.traverse(function (q) { if (q.isLight) q.castShadow = false; }); } };
K.render = function (dt) { K.t += dt; K.uT.value = K.t; if (shQ === 2 && (++shN & 1)) R.shadowMap.needsUpdate = true; R.render(S, C); };
/* как только догрузилась модель: шейдеры и текстуры готовятся сразу, а не в тот момент, когда предмет впервые появится в кадре */
var wq = 0; K.warm = function () { if (!wq) wq = requestAnimationFrame(function () { wq = 0; Kit.prewarm(R, S, C, probes); }); };
var probes = new T.Group(); Kit.onModel.push(function (e) { if (!e.mat || !e.mesh) return; var m = e.mat.clone(), gw = Kit.glw('.10'); K.patch(m, { noise: false, u: { uRim: rims, uHit: { value: 0 }, uGlw: gw.u }, head: 'uniform vec3 uRim;uniform float uHit;uniform float uGlw;', col: '', emi: RIM + 'totalEmissiveRadiance+=diffuseColor.rgb*' + gw.s + ';totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(1.3,.10,.04),uHit);' }); var q = new T.Mesh(e.mesh.geometry, m); q.castShadow = q.receiveShadow = true; probes.add(q); K.warm(); });
return K;
};

/* цвет: яркое не выбеливается, оттенок остаётся таким, как на рисунках коннектора, насыщенность чуть выше */
Kit.tone = function (R, e, sat) { var T = THREE, C = T.ShaderChunk, a = 'vec3 CustomToneMapping( vec3 color ) { return color; }'; if (!Kit.toned) { Kit.toned = 1; C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(a, 'vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure;float p=max(c.r,max(c.g,c.b));if(p>.62){float d=.38,q=1.-d*d/(p+d-.62);c*=q/p;c=mix(vec3(q),c,1./(.22*(p-q)+1.));}float l=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0.),mix(vec3(l),c,' + (sat || 1.22).toFixed(2) + '));c=min(c,vec3(1.));return mix(c,c*c*(3.-2.*c),.16);}'); if (C.tonemapping_pars_fragment.indexOf('toneMappingExposure;float p') < 0) { R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = e; return; } } R.toneMapping = T.CustomToneMapping; R.toneMappingExposure = e; };
/* тени: сетка теней двигается целыми клетками, поэтому край тени не дрожит, когда едет камера */
Kit.snap = (function () { var r, u, d, p; return function (L) { var T = THREE, c = L.shadow.camera, k = (c.right - c.left) / L.shadow.mapSize.x, h = (c.top - c.bottom) / L.shadow.mapSize.y; if (!r) { r = new T.Vector3(); u = new T.Vector3(); d = new T.Vector3(); } d.copy(L.position).sub(L.target.position).normalize(); r.set(0, 1, 0).cross(d).normalize(); u.copy(d).cross(r); p = L.target.position; var a = p.dot(r), b = p.dot(u), x = Math.round(a / k) * k - a, y = Math.round(b / h) * h - b; d.copy(r).multiplyScalar(x).addScaledVector(u, y); L.position.add(d); p.add(d); }; })();

Kit.NO = 'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return ns(p)*.55+ns(p*2.1+3.7)*.3+ns(p*4.3+9.1)*.15;}';
/* дорабатывает стандартный материал: мировая точка, свой цвет, край, темнота */
Kit.patcher = function (dark, uT) { var DK = 'uniform vec4 uDk;uniform float uDkm;varying vec3 vW;', DKE = '{float q=distance(vW.xz,uDk.xy);outgoingLight*=mix(max(uDk.w,DKM),1.,1.-smoothstep(uDk.z*.5,uDk.z,q));}\n#include <opaque_fragment>';
  return function (m, q) { q = q || {}; var dv = parseFloat(q.dk || '0'), dn = !isNaN(dv), dkm = { value: dn ? dv : 0 }, key = JSON.stringify([q.col || '', q.emi || '', q.vert || '', q.vhead || '', q.head || '', dn ? '' : q.dk, q.noise === false]); m.customProgramCacheKey = function () { return 'k' + key; };
  m.onBeforeCompile = function (s) { s.uniforms.uDk = dark; s.uniforms.uT = uT; s.uniforms.uDkm = dkm; for (var k in q.u || {}) s.uniforms[k] = q.u[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;varying vec3 vW;' + (q.vhead || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (q.vert || '')).replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvW=(modelMatrix*w4).xyz;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;' + DK + '\n#define DKM ' + (dn ? 'uDkm' : q.dk) + '\n' + (q.noise === false ? '' : Kit.NO) + (q.head || '')).replace('#include <color_fragment>', '#include <color_fragment>\n' + (q.col || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat ndv=clamp(dot(normalize(vViewPosition),normal),0.,1.);' + (q.emi || '')).replace('#include <opaque_fragment>', DKE); }; return m; }; };
/* загрузка моделей: высота 1, стоят на y = 0, смотрят на +z */
(function () { var cache = {};
Kit.load = function (name) { var T = THREE, e = cache[name]; if (e) return e; e = cache[name] = { ok: 0, q: [] };
  if (window.GLB) GLB('g3/m/' + name + '.glb', function (s) { var b, z = new T.Vector3(), ce = new T.Vector3(), g = new T.Group(); s.updateMatrixWorld(true); b = new T.Box3().setFromObject(s); b.getSize(z); b.getCenter(ce); var k = 1 / z.y; s.position.set(-ce.x * k, -b.min.y * k, -ce.z * k); s.scale.multiplyScalar(k); g.add(s); g.updateMatrixWorld(true); e.w = z.x * k; e.d = z.z * k; e.s = g; e.ok = 1;
    s.traverse(function (m) { if (m.isMesh) { var a = m.material; e.mat = a; a.envMapIntensity = .75; a.roughness = .42; e.map = a.map; if (a.map) a.map.anisotropy = 4; e.mesh = m; } }); e.q.forEach(function (f) { f(e); }); e.q = []; Kit.onModel.forEach(function (f) { try { f(e, name); } catch (x) { console.warn(x); } }); }); return e; };
Kit.when = function (name, f) { var e = Kit.load(name); if (e.ok) f(e); else e.q.push(f); }; })();
/* окружение для бликов */
Kit.env = function (R) { var T = THREE, s = new T.Scene(), add = function (g, c, k, x, y, z, sx, sy, sz) { var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.lookAt(0, 0, 0); s.add(m); return m; }, q = new T.PlaneGeometry(1, 1);
  s.add(new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.MeshBasicMaterial({ color: '#1b1428', side: T.BackSide }))); add(q, '#fff0dc', 9, -3, 11, 7, 9, 5, 1); add(q, '#ffb266', 5, 10, 4, 4, 3, 10, 1); add(q, '#8f7bff', 3.2, -11, 2, 3, 3, 9, 1); add(q, '#ff7a1c', 2.6, 0, -9, 2, 16, 6, 1); add(q, '#ffffff', 5, 4, 7, 10, 2, 2, 1);
  var p = new T.PMREMGenerator(R), r = p.fromScene(s, .035); p.dispose(); return r.texture; };
/* Моти из коннектора: три лица, цвет глазури для других игроков, броня на нижней части тела.
   Ширина 2.44, низ на -0.8: такой же размер, какой ждут все игры. */
Kit.moti = function (patch, o2) { o2 = o2 || {}; var T = THREE, root = new T.Group(), M = {}, cur = 'open', N = { open: 'moti', happy: 'motih', dead: 'motid' }, u = { uSk: { value: new T.Vector4(0, 0, 0, 0) }, uAr: { value: 0 }, uTr: { value: new T.Color('#ffd27a') }, uArm: { value: null }, uFl: { value: 0 }, uGl: { value: 0 }, uHat: { value: o2.hat ? 1 : 0 } }, blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true; u.uArm.value = blank;
  function add(k) { if (M[k]) return; M[k] = 1; Kit.when(N[k], function (e) { var s = e.s.clone(), m = e.mat.clone(), z = 2.44 / e.w; m.envMapIntensity = .6; m.roughness = .45; m.color.setRGB(.98, .95, .95); var uu = Object.assign({ uN: { value: e.mesh.matrixWorld.clone() } }, u);
    patch(m, { noise: false, dk: o2.dk || '.5', u: uu, vhead: 'uniform mat4 uN;varying vec3 vL;', vert: 'vL=(uN*vec4(position,1.)).xyz;', head: 'varying vec3 vL;uniform vec4 uSk;uniform float uAr,uFl,uGl,uHat;uniform vec3 uTr;uniform sampler2D uArm;',
      col: 'if(uHat>.5&&vL.y>.50)discard;if(uSk.a>0.){float sa=smoothstep(.25,.6,(diffuseColor.r-diffuseColor.b)/max(.05,diffuseColor.r))*smoothstep(.40,.50,vL.y);diffuseColor.rgb=mix(diffuseColor.rgb,uSk.rgb*(.35+1.1*dot(diffuseColor.rgb,vec3(.45,.5,.05))),sa*uSk.a);}if(uAr>0.){float an=atan(vL.x,vL.z),e=.40-.13*smoothstep(.25,1.,cos(an))-.018*cos(an*10.);float k=1.-smoothstep(e-.008,e+.008,vL.y),tr=k*smoothstep(e-.05,e-.035,vL.y);vec2 q=abs(fract(vec2(an*.8+.5,vL.y*2.2)+.0)-.5)*2.;vec4 ar=texture2D(uArm,vec2(.5,.47)+(q-.5)*vec2(.34,.30));vec3 ac=mix(uTr*.5,ar.rgb,smoothstep(.3,.9,ar.a))*1.12;diffuseColor.rgb=mix(diffuseColor.rgb,mix(ac,uTr,tr),k*uAr);}',
      emi: 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+uGl)+vec3(1.,.5,.26)*pow(1.-ndv,2.6)*.36;totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(1.2,1.1,1.),uFl);' });
    s.traverse(function (q) { if (q.isMesh) { q.material = m; q.castShadow = q.receiveShadow = true; } }); var h = new T.Group(); h.add(s); h.scale.setScalar(z); h.position.y = -.8; h.visible = cur === k; M[k] = h; root.add(h); show(); }); }
  function show() { var ok = M[cur] && M[cur].isObject3D ? cur : 'open'; for (var k in M) if (M[k].isObject3D) M[k].visible = k === ok; }
  add('open'); if (!o2.lite) Kit.when('moti', function () { add('happy'); add('dead'); });
  return { root: root, u: u, mood: function (m) { if (m !== cur) { cur = m; show(); } }, blink: function () {}, skin: function (c) { if (c) { var q = new T.Color(c); u.uSk.value.set(q.r, q.g, q.b, 1); } else u.uSk.value.w = 0; },
    armor: function (tex, trim) { u.uAr.value = tex ? 1 : 0; if (tex) { u.uArm.value = tex; if (trim) u.uTr.value.set(trim); } } }; };

/* смайлики в тексте игры заменяются рисованными значками; сам текст игры не меняется */
window.Emo = (function () {
var B = 'g3-i-', M = window.EMO || {}, keys = Object.keys(M).sort(function (a, b) { return b.length - a.length; }), im = {}, rx = keys.length ? new RegExp('(' + keys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\u20E3', '\\uFE0F?\u20E3') + '\\uFE0F?'; }).join('|') + ')', 'gu') : null;
function url(k) { return B + M[k.replace(/️/g, '')] + '.webp'; }
function img(k) { k = k.replace(/️/g, ''); if (!im[k]) { im[k] = new Image(); im[k].src = url(k); } return im[k]; }
function split(s) { if (!rx) return [{ t: s }]; return s.split(rx).filter(Boolean).map(function (p) { return M[p.replace(/️/g, '')] ? { i: img(p) } : { t: p }; }); }
function node(n) { if (!rx || !n.parentNode || !n.nodeValue || !n.nodeValue.match(rx)) return; var f = document.createDocumentFragment(); var a = n.nodeValue.split(rx).filter(Boolean); a.forEach(function (p, i) { if (M[p.replace(/\uFE0F/g, '')]) { var e = document.createElement('img'), nx = a[i + 1], q = nx && /^\s*[.,!?)]+/.exec(nx); e.className = 'em'; e.alt = p; e.src = url(p); e.draggable = false; if (q) { var w = document.createElement('i'); w.className = 'nw'; w.append(e, q[0].trim()); a[i + 1] = nx.slice(q[0].length); f.appendChild(w); } else f.appendChild(e); } else if (p) f.appendChild(document.createTextNode(p)); }); n.parentNode.replaceChild(f, n); }
function walk(r) { if (r.nodeType === 3) return node(r); if (r.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|INPUT|CANVAS)$/.test(r.tagName) || r.classList.contains('em')) return; var l = [], w = document.createTreeWalker(r, 4), q; while (q = w.nextNode()) if (!/^(SCRIPT|STYLE)$/.test(q.parentNode.tagName)) l.push(q); l.forEach(node); }
function start() { if (!rx) return; walk(document.body); new MutationObserver(function (a) { a.forEach(function (m) { if (m.type === 'characterData') node(m.target); else m.addedNodes.forEach(walk); }); }).observe(document.body, { childList: true, subtree: true, characterData: true }); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
return { split: split, img: img, url: url };
})();

/* общие помощники быстродействия */
Kit.dbg = /[?&]dbg/.test(location.search);
Kit.onModel = [];
/* сила подсветки модели — число в униформе, поэтому модели с разной подсветкой рисуются одним шейдером */
Kit.glw = function (g, def) { var v = parseFloat(g === undefined ? def : g); return isNaN(v) ? { s: '(' + g + ')', u: { value: 0 } } : { s: 'uGlw', u: { value: v } }; };
/* заранее собрать шейдеры для всего, что есть в сцене (и для скрытого тоже), и загрузить текстуры в видеокарту */
Kit.prewarm = function (R, S, C, extra) { var T = THREE, seen = new Set();
  try { R.compile(S, C); if (extra && extra.children.length) { R.compile(extra, C, S); extra.clear(); } } catch (e) { console.warn(e); }
  function tex(t) { if (!t || !t.isTexture || seen.has(t) || t.isRenderTargetTexture || !t.version) return; seen.add(t); var im = t.image; if (!im || im.complete === false || !(im.width || im.data)) return; try { R.initTexture(t); } catch (e) {} }
  function mat(m) { var k; if (!m) return; for (k in m) if (m[k] && m[k].isTexture) tex(m[k]); if (m.uniforms) for (k in m.uniforms) { var v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) tex(v); } }
  S.traverse(function (o) { var m = o.material; if (Array.isArray(m)) m.forEach(mat); else mat(m); }); };
