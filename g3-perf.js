/* Moti Game: автонастройка качества.
   Следит за плавностью кадров и подбирает чёткость картинки и тени так, чтобы игра шла ровно.
   Первый запуск начинается со средней чёткости; если телефон справляется, чёткость растёт, если нет — снижается.
   Выбор запоминается для каждой игры, поэтому в следующий раз игра сразу стартует с подходящим качеством. */
window.MQ = (function () {
'use strict';
/* d — чёткость (во сколько раз больше точек, чем CSS-пикселей), q — тени и отражения: 0 полные … 3 выключены */
var L = [{ d: 2, q: 0 }, { d: 1.75, q: 0 }, { d: 1.5, q: 0 }, { d: 1.3, q: 1 }, { d: 1.15, q: 2 }, { d: 1, q: 2 }, { d: 1, q: 3 }];
var START = 2, WIN = 90, key = '', lv = START, top = 0, apply = null, n = 0, sum = 0, bad = 0, skip = 0, good = 0, steps = [], noimp = 0, stop = false;
var dev = Math.max(1, window.devicePixelRatio || 1);
function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
function eff(i) { return Math.min(dev, L[i].d); }
function same(a, b) { return eff(a) === eff(b) && L[a].q === L[b].q; }
function set(i) { lv = i; skip = Math.max(skip, 75); n = sum = bad = 0; ls(key, String(i)); if (apply) apply(eff(i), L[i].q); }
return {
  /* g — имя игры, fn(dpr, q) — применить качество */
  start: function (g, fn) { key = 'mochi_q_' + g; apply = fn; var i = parseInt(ls(key), 10); lv = i >= 0 && i < L.length ? i : START; top = 0; skip = 120; steps = []; noimp = good = n = sum = bad = 0; stop = false; apply(eff(lv), L[lv].q); return eff(lv); },
  dpr: function () { return eff(lv); }, level: function () { return lv; },
  /* пока грузятся модели, кадры не считаются: заминка загрузки — не повод снижать качество */
  hold: function (f) { skip = Math.max(skip, f || 30); },
  tick: function (ms) { if (!apply || !(ms > 0) || document.hidden) return; if (skip > 0) { skip--; return; }
    ms = Math.min(ms, 50); n++; sum += ms; if (ms > 25) bad++; if (n < WIN) return;
    var avg = sum / n, b = bad; n = sum = bad = 0;
    if (avg > 19.5 || b > WIN * .2) { good = 0;
      /* снижать качество, только если это помогает: если три шага подряд ничего не дали (например, телефон в режиме энергосбережения держит 30 кадров), вернуть как было */
      if (steps.length && avg > steps[steps.length - 1].avg * .9) noimp++; else noimp = 0;
      if (noimp >= 3) { var back = steps[Math.max(0, steps.length - 3)].lv; steps = []; noimp = 0; stop = true; set(back); return; }
      if (!stop && lv < L.length - 1) { var i = lv + 1; while (i < L.length - 1 && same(i, lv)) i++; steps.push({ lv: lv, avg: avg }); top = Math.max(top, i); set(i); } return; }
    steps = []; noimp = 0;
    if (avg < 17.6 && b <= 2) { if (++good >= 3 && lv > top) { good = 0; var j = lv - 1; while (j > top && same(j, lv)) j--; if (!same(j, lv)) set(j); } } else good = 0; }
};
})();
