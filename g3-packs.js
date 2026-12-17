/* Загрузка моделей Moti Game.
   Паки читаются и раскодируются в фоновом потоке, а готовые модели отдаются игре по одной за кадр:
   так игра не замирает ни на старте, ни при переходе в новый мир. */
(function () {
'use strict';
var P = {"moti": "base", "motih": "base", "motid": "base", "bun": "base", "house1": "base", "tree1": "base", "tree3": "base", "crystal": "base", "portalg": "base", "rock": "base", "coin": "base", "gem": "base", "bgrass": "run", "bbrick": "run", "bq": "run", "bused": "run", "tube": "run", "flagp": "run", "blob": "run", "spike": "run", "hop": "run", "helmet": "mine", "pickaxe": "mine", "bomb": "mine", "slime": "mine", "brock": "mine", "bore": "mine", "bgold": "mine", "bhard": "mine", "bat": "mine", "spider": "mine", "hatch": "mine", "pillar": "fly", "ring": "fly", "elder": "w1", "merchant": "w1", "shroom": "w1", "wolf": "w1", "skel": "w1", "sking": "w1", "ruin": "w1", "wander": "w2", "smith": "w2", "swolf": "w2", "golem": "w2", "yeti": "w2", "imp": "w2", "lgolem": "w2", "dragon": "w2", "knight": "w2", "wraith": "w2", "dark": "w2", "house2": "w2", "tree2": "w2", "tree2b": "w2", "icer": "w2", "star": "w3", "jewel": "w3", "sprite": "w3", "harpy": "w3", "stormg": "w3", "eagle": "w3", "voidb": "w3", "astral": "w3", "phoenix": "w3", "colossus": "w3", "devourer": "w3", "house3": "w3", "cloudb": "w3", "boltr": "w3", "baker": "w4", "confect": "w4", "arena": "w4", "cage": "w4", "gummyb": "w4", "lolli": "w4", "chocog": "w4", "cookie": "w4", "cupcake": "w4", "candyk": "w4", "gummyk": "w4", "kraken": "w4", "bitter": "w4", "house4": "w4", "tree4": "w4", "lollyt": "w4", "cane": "w4", "arenag": "w4"};
/* iPhone, iPad и Mac (WebKit): текстуры раскодируются по-старому, иначе они там ломаются. На остальных — в фоне. */
var ua = navigator.userAgent || '', apple = /iPhone|iPad|iPod/.test(ua) || (/Mac OS X/.test(ua) && !/Chrome\/|Firefox\//.test(ua));
if (apple) try { window.createImageBitmap = undefined; } catch (e) {}
function url(k) { return new URL('g3-' + k + '.json', location.href).href; }
function b64(s) { var n = s.length, b = new Uint8Array(n), i; for (i = 0; i < n; i++) b[i] = s.charCodeAt(i); return b.buffer; }
function direct(k) { return fetch(url(k)).then(function (r) { if (!r.ok) throw new Error('pack ' + k + ' ' + r.status); return r.json(); }).then(function (l) { var o = {}; l.forEach(function (m) { o[m.name] = b64(atob(m.glb)); }); return o; }); }
/* фоновый поток: скачать пак, разобрать JSON, раскодировать base64 и передать готовые буферы без копирования */
var WSRC = 'onmessage=function(e){var k=e.data.k;fetch(e.data.u).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(l){var o={},t=[];l.forEach(function(m){var s=atob(m.glb),n=s.length,b=new Uint8Array(n),i;for(i=0;i<n;i++)b[i]=s.charCodeAt(i);o[m.name]=b.buffer;t.push(b.buffer)});postMessage({k:k,o:o},t)}).catch(function(){postMessage({k:k,err:1})})}';
var wk = null, wait = {}, F = {};
function worker() { if (wk === null) { try { wk = new Worker(URL.createObjectURL(new Blob([WSRC], { type: 'text/javascript' }))); wk.onmessage = function (e) { var w = wait[e.data.k]; delete wait[e.data.k]; if (w) { if (e.data.err) w.no(); else w.ok(e.data.o); } }; wk.onerror = function () { wk = false; var l = wait; wait = {}; for (var k in l) l[k].no(); }; } catch (e) { wk = false; } } return wk; }
function pack(k, pre) { if (!F[k]) { F[k] = new Promise(function (ok, no) { var w = worker(); if (!w) return direct(k).then(ok, no); wait[k] = { ok: ok, no: function () { direct(k).then(ok, no); } }; w.postMessage({ k: k, u: url(k) }); }); F[k].catch(function () { delete F[k]; }); if (!pre) after(k); } return F[k]; }
/* мир Online: пока играешь в одном мире, следующий тихо скачивается заранее */
function after(k) { var m = /^w(\d)$/.exec(k); if (m && +m[1] < 4) setTimeout(function () { pack('w' + (+m[1] + 1), true).catch(function () {}); }, 9000); }
/* готовые модели — по одной за кадр */
var Q = [], busy = false;
function pump() { if (busy || !Q.length) return; busy = true; var f = Q.shift(); try { f(); } catch (e) { console.warn(e); } if (window.MQ) MQ.hold(20); requestAnimationFrame(function () { setTimeout(function () { busy = false; pump(); }, 0); }); }
function warn(n) { return function (e) { console.warn('model', n, e); }; }
var parse = window.GLB.parse;
window.GLB = function (u, ok, bad) { var n = u.split('/').pop().replace('.glb', ''), k = P[n]; if (!k) return (bad || warn(n))(new Error('unknown model'));
  pack(k).then(function (o) { if (!o[n]) throw new Error('model not in pack ' + k); parse(o[n], function (s) { Q.push(function () { ok(s); }); pump(); }, bad || warn(n)); }).catch(bad || warn(n)); };
window.GLB.parse = parse; window.GLB.prefetch = function (k) { return pack(k, true); };
})();
