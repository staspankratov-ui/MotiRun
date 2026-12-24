/* Общее для всех игр Moti Game: выбор сложности и таблица лидеров.
   Сложность хранится в телефоне отдельно для каждой игры. Таблица лидеров общая: она лежит на сервере MotiSwap. */
window.Moti = (function () {
'use strict';
var API = 'https://motiswap.com/api/games/', D = ['easy', 'normal', 'hard'], NAME = { easy: 'Easy', normal: 'Normal', hard: 'Hard' }, K = { easy: .5, normal: 1, hard: 2 };
var GAME = { fly: 'Fly', run: 'Run', mine: 'Miner', rpg: 'Online', casino: 'Casino' }, ICON = { fly: '🪽', run: '🍄', mine: '⛏', rpg: '⚔️', casino: '🎰' };
var BASE = { fly: 'mochi_best', run: 'mochi_run_best', mine: 'mochi_mine_best', rpg: 'mochi_rpg_top', casino: 'mochi_casino_win' };
var WHAT = { fly: 'Best score', run: 'Best score', mine: 'Most diamonds', rpg: 'Highest level', casino: 'Biggest win' };
var INFO = {
  fly: { easy: 'Wide gaps, slow flight, a free shield every 3 stages. Coins ×0.5', normal: 'Classic flight. Coins ×1', hard: 'Narrow moving gates from the start, fast flight, no free shields, more traps. Coins ×2' },
  run: { easy: '5 lives, short levels, few slow enemies. Coins ×0.5', normal: '3 lives. Coins ×1', hard: '2 lives, longer levels, wide pits, packs of fast enemies. Coins ×2' },
  mine: { easy: '5 hearts, few traps and monsters, bright lamp. Coins ×0.5', normal: '3 hearts. Coins ×1', hard: '2 hearts, dim lamp, more diamonds to find, tough fast monsters, many traps. Coins ×2' },
  rpg: { easy: 'Weak, slow monsters. XP ×0.8, gold ×0.7, coins ×0.5', normal: 'Classic battles. Coins ×1', hard: 'Monsters hit and chase much harder, bosses are faster. XP ×1.5, gold ×1.8, more loot, coins ×2' },
  casino: { easy: 'Frequent small wins', normal: 'Classic odds', hard: 'Rare but huge wins' } };
/* рамка и кнопки окна лидеров подгружаются заранее: при первом открытии окно появляется сразу целым */
['panel', 'btnL', 'btnR', 'btnM', 'btn2L', 'btn2R', 'btn2M'].forEach(function (n) { var i = new Image(); i.src = 'g3-u-' + n + '.webp'; });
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

/* ---------- play to earn (v213) ----------
   Очки считает сервер MotiSwap по своим часам: 1 очко — примерно 1 секунда игры (easy x0.5, hard x2), с потолком в сутки.
   Игра только показывает, что пришло в ответе. Обмен очков на MOTI — в кабинете MotiSwap. */
var EW = { short: 'Play a little longer to earn MOTI points', cap: 'Daily MOTI points limit reached — come back tomorrow', dev: 'MOTI points go to one Telegram account per device a day', ip: 'Too many players on this network today — no MOTI points', off: 'MOTI points are turned off for this player' };
function earnLine(box, e) { if (!e || !e.on || e.why === 'game') return; var s = e.add > 0 ? '🪙 +' + fmt(e.add) + ' MOTI points · today ' + fmt(e.today) + ' / ' + fmt(e.cap) + (e.why === 'cap' ? ' (daily limit)' : '') : (EW[e.why] || ''); if (s) box.append(el('div', 'lbMsg' + (e.add > 0 ? ' good' : ''), s)); }
function earn() { return again('earn', {}); }

/* ---------- конец игры ---------- */
function place(box, a, r) { box.textContent = ''; box.append(el('div', 'lbMsg good', a.me ? '🏆 You are #' + a.me.rank + ' on the ' + NAME[r.d] + ' board' + (a.me.score > r.score ? ' with your best ' + fmt(a.me.score) : '') : '🏆 Saved to the leaderboard')); }
function off(box) { box.textContent = ''; box.append(el('div', 'lbMsg', 'The leaderboard is not available right now')); }
function finish(g, d, score, lvl) { var box = document.querySelector('.lbRes'), r = { g: g, d: d, score: Math.floor(score), lvl: lvl }; if (!box) return; box.textContent = ''; if (!(r.score > 0)) return; last = r;
  if (ls('mochi_name')) { if (r.score <= sent(g, d)) {
      /* v213: игра открыта из Telegram — результат отправляется всегда: сервер считает за него очки play to earn */
      if (tgu().initData) send(r).then(function (a) { if (last !== r) return; if (a.status === 200) { if (a.me) place(box, a, r); earnLine(box, a.earn); } });
      else post('board', { game: g, diff: d }).then(function (a) { if (a.status === 200 && a.me) place(box, a, r); });
      return; } submit(r, undefined, box); }
  else (T[g + d] || Promise.resolve(null)).then(function (t) { if (last !== r) return; if (!t) return off(box); ask(box, 'Put ' + fmt(r.score) + ' on the leaderboard everyone can see:', 'Save', function (v, fail) { submit(r, v, box, fail); }); }); }
function submit(r, name, box, fail) { return send(r, name).then(function (a) { if (last !== r && fail === undefined) return; if (a.status === 200) { place(box, a, r); earnLine(box, a.earn); } else if (a.status === 422 && fail) fail(ERR[a.error] || ERR.name); else if (a.status === 422) { ls('mochi_name', ''); ask(box, 'Choose a name for the leaderboard:', 'Save', function (v, f2) { submit(r, v, box, f2); }); } else if (a.status === 429 && a.error === 'many' && fail) fail(ERR.many); else off(box); return a; }); }
/* Online и казино: результат растёт по ходу игры, отправляется сам, если имя уже выбрано */
var busy = 0; function push(g, d, score, lvl) { score = Math.floor(score); if (!(score > 0)) return; if (score > best(g, d)) best(g, d, score); if (!ls('mochi_name') || score <= sent(g, d) || busy) return; busy = 1; var r = { g: g, d: d, score: score, lvl: lvl }; (T[g + d] ? Promise.resolve() : ticket(g, d)).then(function () { return send(r); }).then(function (a) { if (a.status === 409) T[g + d] = null; setTimeout(function () { busy = 0; }, 20000); }); }
function ticket(g, d) { T[g + d] = again('start', { game: g, diff: d }).then(function (r) { return r.t || null; }); return T[g + d]; }

/* ---------- окно лидеров ---------- */
/* Кнопки игр и режимов создаются один раз, при переключении меняется только подсветка.
   Таблица сразу показывается из памяти телефона, свежая подгружается следом и перерисовывается, только если что-то изменилось.
   Соседние режимы той же игры подгружаются заранее, поэтому переключение между ними мгновенное. */
var W = null, cur = null, seq = 0, mem = {}, pre = 0;
function open(g, games) { if (!W) { W = el('div', 'ui hide'); W.id = 'lead'; W.innerHTML = '<div class="card"><h1>Leader<span>board</span></h1><div class="lbG"></div><div class="lbD"></div><div class="lbWhat"></div><div class="lbList" tabindex="0"></div><div class="lbMe"></div><button class="alt lbX">Close</button></div>'; document.body.appendChild(W); W.querySelector('.lbX').onclick = close; W.addEventListener('click', function (e) { if (e.target === W) close(); });
    var G = W.querySelector('.lbG'), Q = W.querySelector('.lbD');
    Object.keys(GAME).forEach(function (x) { var b = el('button', '', ICON[x] + ' ' + GAME[x]); b.dataset.g = x; b.onclick = function () { if (cur.g === x) return; cur.g = x; cur.d = diff(x); tabs(); load(); }; G.append(b); });
    D.forEach(function (x) { var b = el('button', '', NAME[x]); b.dataset.d = x; b.onclick = function () { if (cur.d === x) return; cur.d = x; tabs(); load(); }; Q.append(b); }); }
  cur = { g: g, d: diff(g), games: games }; W.classList.remove('hide'); document.documentElement.classList.add('lbOpen'); tabs(); load(); }
function close() { if (W) W.classList.add('hide'); document.documentElement.classList.remove('lbOpen'); seq++; clearTimeout(pre); }
function tabs() { var G = W.querySelector('.lbG'), i, b; G.classList.toggle('hide', !cur.games);
  for (i = 0; b = G.children[i]; i++) b.classList.toggle('on', b.dataset.g === cur.g);
  for (i = 0, G = W.querySelector('.lbD'); b = G.children[i]; i++) b.classList.toggle('on', b.dataset.d === cur.d);
  var t = WHAT[cur.g] + ' · ' + (cur.games ? '' : GAME[cur.g] + ' · ') + NAME[cur.d], w = W.querySelector('.lbWhat'); if (w.textContent !== t) w.textContent = t; }
function ck(g, d) { return 'mochi_lb_' + g + '_' + d; }
function cached(g, d) { var k = ck(g, d), c = mem[k]; if (c === undefined) { try { c = JSON.parse(ls(k) || 'null'); if (!c || !Array.isArray(c.rows)) c = null; } catch (e) { c = null; } mem[k] = c; } return c; }
function keep(g, d, a) { var c = { t: Date.now(), name: a.name, me: a.me, rows: a.rows.map(function (r) { return { name: r.name, score: r.score, me: r.me }; }) }; mem[ck(g, d)] = c; ls(ck(g, d), JSON.stringify(c)); return c; }
function stale(g, d) { var k, c; if (g) { c = cached(g, d); if (c) c.t = 0; } else for (k in mem) if (mem[k]) mem[k].t = 0; }
function sig(a) { return a.rows.map(function (r) { return r.name + '\t' + r.score + '\t' + (r.me ? 1 : 0); }).join('\n'); }
function rowsOf(L, a, g, live, note) { var F = document.createDocumentFragment(); if (!a.rows.length) F.append(el('div', 'lbEmpty', 'No one is here yet. Be the first!'));
  a.rows.forEach(function (r, i) { var q = el('div', 'lbR' + (r.me ? ' me' : '')), p = el('span', 'n p' + (i + 1), String(i + 1)), b; q.append(p, el('b', '', r.name), el('span', 's', (g === 'rpg' ? 'Lv. ' : '') + fmt(r.score))); if (live && r.id !== undefined) { b = el('button', 'lbDel', '×'); b.setAttribute('aria-label', 'Hide'); b.onclick = function () { if (b.dataset.q) { post('hide', { id: r.id }).then(function () { stale(g, cur.d); load(); }); return; } b.dataset.q = 1; b.textContent = 'Hide?'; }; q.append(b); } F.append(q); });
  if (note) F.append(el('div', 'lbNote', note)); L.textContent = ''; L.append(F); L.sig = sig(a) + (live ? '+' : '') + (note || ''); }
function ago(t) { var m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; }
/* подпись под таблицей; если текст тот же, ничего не перерисовывается */
function quiet(a, g, d, mine, M) { var t = a.name ? (a.me ? a.name + ': #' + a.me.rank + ' with ' + lab(g, a.me.score) : a.name + ', you are not on this board yet') : mine ? 'Your best: ' + lab(g, mine) : 'Play a round to get on the board', k = (a.name ? 'n:' : 't:') + t; if (M.sig === k && M.firstChild) return; M.textContent = ''; M.sig = k; M.append(el('div', 'lbMsg' + (a.name ? ' good' : ''), t));
  if (a.name) { var c = el('button', 'lbLink', 'Change name'); c.onclick = function () { M.sig = ''; ask(M, 'New name:', 'Save', function (v, fail) { post('name', { name: v }).then(function (q) { if (q.status === 200) { ls('mochi_name', q.name); stale(); load(); } else fail(ERR[q.error] || 'Could not save, try again later'); }); }); }; M.append(c); } }
function pending(g, d, mine) { return last && last.g === g && last.d === d && !last.done ? last : (g === 'rpg' || g === 'casino') && mine > sent(g, d) ? { g: g, d: d, score: mine } : null; }
function fetchBoard(g, d) { return again('board', { game: g, diff: d }).then(function (a) { if (a.status === 200 && Array.isArray(a.rows)) a.c = keep(g, d, a); return a; }); }
function load() { var n = ++seq, L = W.querySelector('.lbList'), M = W.querySelector('.lbMe'), g = cur.g, d = cur.d, c = cached(g, d), mine = best(g, d);
  clearTimeout(pre); L.scrollTop = 0;
  if (c) { rowsOf(L, c, g, false); quiet(c, g, d, mine, M); L.classList.remove('wait'); } else { L.textContent = ''; L.sig = ''; L.append(el('div', 'lbEmpty', 'Loading…')); quiet({}, g, d, mine, M); }
  /* только что обновлённую таблицу повторно не запрашиваем: переключение туда-обратно ничего не перерисовывает */
  if (c && Date.now() - c.t < 20000 && !pending(g, d, mine)) { ahead(g, d, n); return; }
  fetchBoard(g, d).then(function (a) { if (n !== seq) return;
    if (a.status !== 200 || !Array.isArray(a.rows)) { if (c) { rowsOf(L, c, g, false, 'No connection · updated ' + ago(c.t)); quiet(c, g, d, mine, M); return; }
      L.textContent = ''; L.sig = ''; L.append(el('div', 'lbEmpty', 'The leaderboard is not available right now. Try again a little later.')); return; }
    var live = a.rows.some(function (r) { return r.id !== undefined; }); if (L.sig !== sig(a) + (live ? '+' : '')) rowsOf(L, a, g, live);
    foot(a, g, d, mine, M); ahead(g, d, n); }); }
/* заранее и по одной подгрузить соседние режимы этой игры */
function ahead(g, d, n) { var todo = D.filter(function (x) { var c = cached(g, x); return x !== d && !(c && Date.now() - c.t < 60000); }); (function next() { if (n !== seq || !todo.length) return; var x = todo.shift(); pre = setTimeout(function () { if (n !== seq) return; fetchBoard(g, x).then(next); }, 350); })(); }
function foot(a, g, d, mine, M) { var r = pending(g, d, mine);
  if (r && (!a.name || !a.me || r.score > a.me.score)) { var go = function (v, fail) { (T[g + d] && last === r ? Promise.resolve() : ticket(g, d)).then(function () { return send(r, v); }).then(function (q) { if (q.status === 200) { stale(g, d); load(); } else if (fail) fail(ERR[q.error] || 'Could not save, try again later'); }); }; if (a.name) { if (!r.try) { r.try = 1; go(); } } else { M.sig = ''; ask(M, 'Put ' + lab(g, r.score) + ' on the board everyone can see:', 'Save', go); return; } }
  quiet(a, g, d, mine, M); }

/* ---------- выбор сложности ---------- */
function box(g, fn) { var L = [].slice.call(document.querySelectorAll('.diffBox')); function draw() { var d = diff(g); L.forEach(function (b) { b.textContent = ''; var r = el('div', 'dr'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Difficulty'); D.forEach(function (x) { var q = el('button', x === d ? 'on' : '', NAME[x]); q.type = 'button'; q.setAttribute('aria-pressed', x === d); q.onclick = function () { if (x === diff(g) || fn(x) === false) return; ls('mochi_diff_' + g, x); draw(); }; r.append(q); }); b.append(r, el('div', 'dn', INFO[g][d])); }); }
  fn(diff(g)); draw(); document.querySelectorAll('.leadBtn').forEach(function (b) { b.onclick = function () { open(g); }; }); }
/* лучшее по всем сложностям: для меню */
function top(g) { var m = 0, w = 'normal'; D.forEach(function (d) { var v = best(g, d); if (v > m) { m = v; w = d; } }); return m ? fmt(m) + (w === 'normal' ? '' : ' · ' + NAME[w]) : '0'; }
return { diff: diff, best: best, begin: begin, finish: finish, push: push, box: box, open: open, close: close, top: top, earn: earn, k: function (d) { return K[d]; }, coins: function (n, d) { return Math.round(n * K[d]); }, isOpen: function () { return !!W && !W.classList.contains('hide'); } };
})();
