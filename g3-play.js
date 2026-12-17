/* Общее для всех игр Moti Game: выбор сложности и таблица лидеров.
   Сложность хранится в телефоне отдельно для каждой игры. Таблица лидеров общая: она лежит на сервере MotiSwap. */
window.Moti = (function () {
'use strict';
var API = 'https://motiswap.com/api/games/', D = ['easy', 'normal', 'hard'], NAME = { easy: 'Easy', normal: 'Normal', hard: 'Hard' }, K = { easy: .6, normal: 1, hard: 1.8 };
var GAME = { fly: 'Fly', run: 'Run', mine: 'Miner', rpg: 'Online', casino: 'Casino' }, ICON = { fly: '🪽', run: '🍄', mine: '⛏', rpg: '⚔️', casino: '🎰' };
var BASE = { fly: 'mochi_best', run: 'mochi_run_best', mine: 'mochi_mine_best', rpg: 'mochi_rpg_top', casino: 'mochi_casino_win' };
var WHAT = { fly: 'Best score', run: 'Best score', mine: 'Most diamonds', rpg: 'Highest level', casino: 'Biggest win' };
var INFO = {
  fly: { easy: 'Wide gaps, slower flight. Fewer power-ups, coins ×0.6', normal: 'Classic flight. Coins ×1', hard: 'Narrow gaps, fast flight. More power-ups, coins ×1.8' },
  run: { easy: '4 lives, calm enemies. Fewer power-ups, coins ×0.6', normal: '3 lives. Coins ×1', hard: '2 lives, more and faster enemies. More power-ups, coins ×1.8' },
  mine: { easy: '4 hearts, fewer traps and monsters. Less gear, coins ×0.6', normal: '3 hearts. Coins ×1', hard: 'More diamonds to find, more traps and monsters. More gear, coins ×1.8' },
  rpg: { easy: 'Weaker monsters. XP ×0.85, gold ×0.8, coins ×0.6', normal: 'Classic battles. Coins ×1', hard: 'Tough monsters and bosses. XP ×1.3, gold ×1.5, more loot, coins ×1.8' },
  casino: { easy: 'Frequent small wins', normal: 'Classic odds', hard: 'Rare but huge wins' } };
function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
function diff(g) { var d = ls('mochi_diff_' + g); return NAME[d] ? d : 'normal'; }
function bkey(g, d) { return BASE[g] + (d === 'normal' ? '' : '_' + d); }
function best(g, d, v) { var k = bkey(g, d); if (v === undefined) return +ls(k) || 0; ls(k, v); return v; }
function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
function fmt(n) { return Number(n).toLocaleString('en-US'); }
function lab(g, n) { return (g === 'rpg' ? 'level ' : '') + fmt(n); }

/* ---------- связь с сервером ---------- */
function key() { var k = ls('mochi_key'); if (!k || !/^[\w-]{22,64}$/.test(k)) { var a = new Uint8Array(18), i, s = ''; crypto.getRandomValues(a); for (i = 0; i < 18; i++) s += String.fromCharCode(a[i]); k = btoa(s).replace(/\+/g, '-').replace(/\//g, '_'); ls('mochi_key', k); } return k; }
function tgu() { return window.Telegram && Telegram.WebApp || {}; }
function post(p, b) { if (tgu().initData) b.init = tgu().initData; b.key = key(); var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, 8000);
  return fetch(API + p, { method: 'POST', body: JSON.stringify(b), headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', signal: c ? c.signal : undefined }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); }).catch(function () { return { status: 0 }; }).then(function (j) { clearTimeout(t); return j; }); }
/* при плохой связи безопасные запросы (билет и таблица) повторяются ещё раз */
function again(p, b) { return post(p, b).then(function (r) { if (r.status !== 0) return r; return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return post(p, b); }); }); }
var T = {}; /* билеты: сервер выдаёт их в начале игры */
function begin(g) { var d = diff(g); T[g + d] = again('start', { game: g, diff: d }).then(function (r) { return r.t || null; }); return d; }
var last = null, sent = function (g, d, v) { var k = 'mochi_sent_' + g + '_' + d; if (v === undefined) return +ls(k) || 0; ls(k, v); };
/* отправить результат; имя нужно только в первый раз */
function send(r, name) { var id = r.g + r.d; return (T[id] || Promise.resolve(null)).then(function (t) { if (!t) return { status: 0 }; return post('score', { game: r.g, diff: r.d, score: r.score, lvl: r.lvl || 0, t: t, name: name }); }).then(function (a) {
  if (a.status !== 422 || a.t) T[id] = Promise.resolve(a.t || null); if (a.status === 200) { ls('mochi_name', a.name); sent(r.g, r.d, Math.max(sent(r.g, r.d), r.score)); r.done = 1; } return a; }); }
var ERR = { name: 'Use 2–16 letters or digits, no links or official names', taken: 'This name is taken, try another one', many: 'Too many new players from this network, try tomorrow' };

/* ---------- имя ---------- */
function ask(box, txt, btn, go) { box.textContent = ''; var f = el('form', 'lbName'), i = el('input'), b = el('button', '', btn), n = el('div', 'lbMsg', txt); i.maxLength = 16; i.autocomplete = 'off'; i.spellcheck = false; i.placeholder = 'Your name'; i.setAttribute('aria-label', 'Your name for the leaderboard'); var u = (tgu().initDataUnsafe || {}).user; i.value = ls('mochi_name') || (u && String(u.first_name || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 16)) || '';
  ['keydown', 'keyup', 'keypress', 'pointerdown', 'touchstart'].forEach(function (e) { i.addEventListener(e, function (q) { q.stopPropagation(); }); }); b.type = 'submit';
  f.onsubmit = function (e) { e.preventDefault(); var v = i.value.trim(); if (v.length < 2) { n.textContent = ERR.name; n.classList.add('bad'); return; } b.disabled = true; i.blur(); go(v, function (m) { b.disabled = false; n.textContent = m; n.classList.add('bad'); }); }; f.append(i, b); box.append(n, f); }

/* ---------- конец игры ---------- */
function place(box, a, r) { box.textContent = ''; box.append(el('div', 'lbMsg good', a.me ? '🏆 You are #' + a.me.rank + ' on the ' + NAME[r.d] + ' board' + (a.me.score > r.score ? ' with your best ' + fmt(a.me.score) : '') : '🏆 Saved to the leaderboard')); }
function off(box) { box.textContent = ''; box.append(el('div', 'lbMsg', 'The leaderboard is not available right now')); }
function finish(g, d, score, lvl) { var box = document.querySelector('.lbRes'), r = { g: g, d: d, score: Math.floor(score), lvl: lvl }; if (!box) return; box.textContent = ''; if (!(r.score > 0)) return; last = r;
  if (ls('mochi_name')) { if (r.score <= sent(g, d)) { post('board', { game: g, diff: d }).then(function (a) { if (a.status === 200 && a.me) place(box, a, r); }); return; } submit(r, undefined, box); }
  else (T[g + d] || Promise.resolve(null)).then(function (t) { if (last !== r) return; if (!t) return off(box); ask(box, 'Put ' + fmt(r.score) + ' on the leaderboard everyone can see:', 'Save', function (v, fail) { submit(r, v, box, fail); }); }); }
function submit(r, name, box, fail) { return send(r, name).then(function (a) { if (last !== r && fail === undefined) return; if (a.status === 200) place(box, a, r); else if (a.status === 422 && fail) fail(ERR[a.error] || ERR.name); else if (a.status === 422) { ls('mochi_name', ''); ask(box, 'Choose a name for the leaderboard:', 'Save', function (v, f2) { submit(r, v, box, f2); }); } else if (a.status === 429 && a.error === 'many' && fail) fail(ERR.many); else off(box); return a; }); }
/* Online и казино: результат растёт по ходу игры, отправляется сам, если имя уже выбрано */
var busy = 0; function push(g, d, score, lvl) { score = Math.floor(score); if (!(score > 0)) return; if (score > best(g, d)) best(g, d, score); if (!ls('mochi_name') || score <= sent(g, d) || busy) return; busy = 1; var r = { g: g, d: d, score: score, lvl: lvl }; (T[g + d] ? Promise.resolve() : ticket(g, d)).then(function () { return send(r); }).then(function (a) { if (a.status === 409) T[g + d] = null; setTimeout(function () { busy = 0; }, 20000); }); }
function ticket(g, d) { T[g + d] = again('start', { game: g, diff: d }).then(function (r) { return r.t || null; }); return T[g + d]; }

/* ---------- окно лидеров ---------- */
var W = null, cur = null, seq = 0;
function open(g, games) { if (!W) { W = el('div', 'ui hide'); W.id = 'lead'; W.innerHTML = '<div class="card"><h1>Leader<span>board</span></h1><div class="lbG"></div><div class="lbD"></div><div class="lbWhat"></div><div class="lbList" tabindex="0"></div><div class="lbMe"></div><button class="alt lbX">Close</button></div>'; document.body.appendChild(W); W.querySelector('.lbX').onclick = close; W.addEventListener('click', function (e) { if (e.target === W) close(); }); }
  cur = { g: g, d: diff(g), games: games }; W.classList.remove('hide'); tabs(); load(); }
function close() { if (W) W.classList.add('hide'); seq++; }
function tabs() { var G = W.querySelector('.lbG'), Q = W.querySelector('.lbD'); G.textContent = ''; Q.textContent = ''; G.classList.toggle('hide', !cur.games);
  if (cur.games) Object.keys(GAME).forEach(function (g) { var b = el('button', g === cur.g ? 'on' : '', ICON[g] + ' ' + GAME[g]); b.onclick = function () { cur.g = g; cur.d = diff(g); tabs(); load(); }; G.append(b); });
  D.forEach(function (d) { var b = el('button', d === cur.d ? 'on' : '', NAME[d]); b.onclick = function () { cur.d = d; tabs(); load(); }; Q.append(b); }); W.querySelector('.lbWhat').textContent = WHAT[cur.g] + ' · ' + (cur.games ? '' : GAME[cur.g] + ' · ') + NAME[cur.d]; }
/* таблица хранится в телефоне: открывается сразу, а свежая подгружается с сервера */
function ck(g, d) { return 'mochi_lb_' + g + '_' + d; }
function rowsOf(L, a, g, live) { if (!a.rows.length) L.append(el('div', 'lbEmpty', 'No one is here yet. Be the first!'));
  a.rows.forEach(function (r, i) { var q = el('div', 'lbR' + (r.me ? ' me' : '')), p = el('span', 'n p' + (i + 1), String(i + 1)), b; q.append(p, el('b', '', r.name), el('span', 's', (g === 'rpg' ? 'Lv. ' : '') + fmt(r.score))); if (live && r.id !== undefined) { b = el('button', 'lbDel', '×'); b.setAttribute('aria-label', 'Hide'); b.onclick = function () { if (b.dataset.q) { post('hide', { id: r.id }).then(load); return; } b.dataset.q = 1; b.textContent = 'Hide?'; }; q.append(b); } L.append(q); }); }
function ago(t) { var m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; }
function load() { var n = ++seq, L = W.querySelector('.lbList'), M = W.querySelector('.lbMe'), g = cur.g, d = cur.d, c = null; L.textContent = ''; M.textContent = '';
  try { c = JSON.parse(ls(ck(g, d)) || 'null'); if (!c || !Array.isArray(c.rows)) c = null; } catch (e) { c = null; }
  if (c) rowsOf(L, c, g, false); else L.append(el('div', 'lbEmpty', 'Loading…'));
  again('board', { game: g, diff: d }).then(function (a) { if (n !== seq) return; var mine = best(g, d);
    if (a.status !== 200 || !Array.isArray(a.rows)) { if (c) { L.append(el('div', 'lbEmpty', 'No connection · updated ' + ago(c.t))); foot(c, g, d, mine, M); return; }
      L.textContent = ''; L.append(el('div', 'lbEmpty', 'The leaderboard is not available right now. Try again a little later.')); if (mine) M.append(el('div', 'lbMsg', 'Your best: ' + lab(g, mine))); return; }
    L.textContent = ''; rowsOf(L, a, g, true);
    ls(ck(g, d), JSON.stringify({ t: Date.now(), name: a.name, me: a.me, rows: a.rows.map(function (r) { return { name: r.name, score: r.score, me: r.me }; }) }));
    foot(a, g, d, mine, M); }); }
function foot(a, g, d, mine, M) { M.textContent = ''; var r = last && last.g === g && last.d === d && !last.done ? last : (g === 'rpg' || g === 'casino') && mine > sent(g, d) ? { g: g, d: d, score: mine } : null;
  if (r && (!a.name || !a.me || r.score > a.me.score)) { var go = function (v, fail) { (T[g + d] && last === r ? Promise.resolve() : ticket(g, d)).then(function () { return send(r, v); }).then(function (q) { if (q.status === 200) load(); else if (fail) fail(ERR[q.error] || 'Could not save, try again later'); }); }; if (a.name) { if (!r.try) { r.try = 1; go(); } } else { ask(M, 'Put ' + lab(g, r.score) + ' on the board everyone can see:', 'Save', go); return; } }
  if (a.name) { var t = el('div', 'lbMsg good', a.me ? a.name + ': #' + a.me.rank + ' with ' + lab(g, a.me.score) : a.name + ', you are not on this board yet'), c = el('button', 'lbLink', 'Change name'); c.onclick = function () { ask(M, 'New name:', 'Save', function (v, fail) { post('name', { name: v }).then(function (q) { if (q.status === 200) { ls('mochi_name', q.name); load(); } else fail(ERR[q.error] || 'Could not save, try again later'); }); }); }; M.append(t, c); }
  else M.append(el('div', 'lbMsg', 'Play a round to get on the board')); }

/* ---------- выбор сложности ---------- */
function box(g, fn) { var L = [].slice.call(document.querySelectorAll('.diffBox')); function draw() { var d = diff(g); L.forEach(function (b) { b.textContent = ''; var r = el('div', 'dr'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Difficulty'); D.forEach(function (x) { var q = el('button', x === d ? 'on' : '', NAME[x]); q.type = 'button'; q.setAttribute('aria-pressed', x === d); q.onclick = function () { if (x === diff(g) || fn(x) === false) return; ls('mochi_diff_' + g, x); draw(); }; r.append(q); }); b.append(r, el('div', 'dn', INFO[g][d])); }); }
  fn(diff(g)); draw(); document.querySelectorAll('.leadBtn').forEach(function (b) { b.onclick = function () { open(g); }; }); }
/* лучшее по всем сложностям: для меню */
function top(g) { var m = 0, w = 'normal'; D.forEach(function (d) { var v = best(g, d); if (v > m) { m = v; w = d; } }); return m ? fmt(m) + (w === 'normal' ? '' : ' · ' + NAME[w]) : '0'; }
return { diff: diff, best: best, begin: begin, finish: finish, push: push, box: box, open: open, close: close, top: top, k: function (d) { return K[d]; }, coins: function (n, d) { return Math.round(n * K[d]); }, isOpen: function () { return !!W && !W.classList.contains('hide'); } };
})();
