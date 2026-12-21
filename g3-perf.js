/* Moti Game: плавность кадров и автонастройка качества.
   1. Ровный шаг времени: игра двигает картинку на целое число кадров экрана, а не на «сырое» время таймера,
      которое на телефонах скачет на 1–3 мс и даёт мелкое дёрганье.
   2. Автокачество: подбирает чёткость и тени так, чтобы кадры не выпадали. Найденный уровень и «потолок»
      запоминаются для каждой игры, поэтому игра не пробует снова то, что на этом телефоне уже тормозило.
   3. Пока игру закрывает меню, сцена почти не рисуется: меню и таблица лидеров листаются плавно, батарея цела. */
window.MQ = (function () {
'use strict';
/* d — чёткость (во сколько раз больше точек, чем CSS-пикселей), q — тени и отражения: 0 полные, 1 облегчённые, 3 выключены */
var L = [{ d: 2, q: 0 }, { d: 1.75, q: 0 }, { d: 1.5, q: 0 }, { d: 1.3, q: 1 }, { d: 1.15, q: 1 }, { d: 1, q: 1 }, { d: 1, q: 3 }, { d: .85, q: 3 }];
var START = 2, WIN = 90, RATES = [1000 / 144, 1000 / 120, 1000 / 90, 1000 / 75, 1000 / 60, 1000 / 30];
var key = '', lv = START, top = 0, apply = null, n = 0, sum = 0, bad = 0, skip = 0, good = 0, steps = [], noimp = 0, stop = false;
var dev = Math.max(1, window.devicePixelRatio || 1);
var P = 1000 / 60, hist = [], hc = 0, lastNow = 0;      /* шаг экрана по кадрам игры */
var idle = [], B = 0;                                    /* шаг экрана, измеренный, пока сцена не рисуется: это и есть предел телефона */
var cov = 0, wasSkip = false, mEl = null, mN = 0, mS = 0, mB = 0, mC = 0, mT0 = 0;
function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
function eff(i) { return Math.min(dev, L[i].d); }
function same(a, b) { return eff(a) === eff(b) && L[a].q === L[b].q; }
function save() { ls(key, lv + ':' + top + ':' + Date.now()); }
function set(i) { lv = i; skip = Math.max(skip, 75); n = sum = bad = 0; save(); if (apply) apply(eff(i), L[i].q); }
function snap(p) { for (var i = 0; i < RATES.length; i++) if (Math.abs(p - RATES[i]) < RATES[i] * .08) return RATES[i]; return p; }
function q25(a) { var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.floor(s.length * .25)]; }
function budget() { return B || Math.min(P, 1000 / 60); }
function tick(ms) { if (!apply || !(ms > 0) || document.hidden) return; meter(ms); if (skip > 0) { skip--; return; }
  var b = budget(); ms = Math.min(ms, b * 4); n++; sum += ms; if (ms > b * 1.45) bad++; if (n < WIN) return;
  var avg = sum / n, bd = bad; n = sum = bad = 0;
  if (bd >= 6 || avg > b * 1.12) { good = 0;
    /* снижать качество, только если это помогает: три шага подряд без пользы — вернуть как было */
    if (steps.length && avg > steps[steps.length - 1].avg * .9) noimp++; else noimp = 0;
    if (noimp >= 3) { var back = steps[Math.max(0, steps.length - 3)].lv; steps = []; noimp = 0; stop = true; top = Math.min(top, back); set(back); return; }
    if (!stop && lv < L.length - 1) { var i = lv + 1; while (i < L.length - 1 && same(i, lv)) i++; steps.push({ lv: lv, avg: avg }); top = Math.max(top, i); set(i); } return; }
  steps = []; noimp = 0;
  if (bd === 0 && avg < b * 1.06) { if (++good >= 4 && lv > top) { good = 0; var j = lv - 1; while (j > top && same(j, lv)) j--; if (!same(j, lv)) set(j); } } else good = 0; }
/* маленький счётчик кадров: пять быстрых нажатий на название игры включают и выключают его */
function meter(ms) { if (!mEl) return; mN++; mS += ms; if (ms > budget() * 1.45) mB++; mT0 = performance.now(); Promise.resolve().then(function () { mC += performance.now() - mT0; }); if (mS < 1000) return; mEl.textContent = Math.round(1000 * mN / mS) + ' fps · ' + mB + ' late · cpu ' + (mC / mN).toFixed(1) + ' ms · Q' + lv + ' ' + eff(lv) + 'x · ' + Math.round(1000 / budget()) + ' Hz'; mN = mS = mB = mC = 0; }
function meterOn(on) { if (on && !mEl) { mEl = document.createElement('div'); mEl.style.cssText = 'position:fixed;z-index:99;left:6px;top:calc(4px + env(safe-area-inset-top));padding:2px 7px;border-radius:8px;background:rgba(0,0,0,.6);color:#9dffc6;font:600 11px/1.4 monospace;pointer-events:none'; mEl.textContent = '… fps'; document.body.appendChild(mEl); } else if (!on && mEl) { mEl.remove(); mEl = null; } ls('mochi_fps', on ? '1' : ''); }
function taps() { var c = 0, t0 = 0; document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('#start h1, .wrap > h1')) return; var t = Date.now(); c = t - t0 < 600 ? c + 1 : 1; t0 = t; if (c >= 5) { c = 0; meterOn(!mEl); } }); if (ls('mochi_fps')) meterOn(true); }
if (document.body) taps(); else document.addEventListener('DOMContentLoaded', taps);
return {
  /* g — имя игры, fn(dpr, q) — применить качество */
  start: function (g, fn) { key = 'mochi_q3_' + g; apply = fn; var s = (ls(key) || '').split(':'), i = parseInt(s[0], 10), tp = parseInt(s[1], 10), at = +s[2] || 0;
    lv = i >= 0 && i < L.length ? i : START; top = tp >= 0 && tp <= lv && Date.now() - at < 3 * 864e5 ? tp : 0; skip = 120; steps = []; noimp = good = n = sum = bad = 0; stop = false; apply(eff(lv), L[lv].q); return eff(lv); },
  dpr: function () { return eff(lv); }, level: function () { return lv; },
  /* пока грузятся модели, кадры не считаются: заминка загрузки — не повод снижать качество */
  hold: function (f) { skip = Math.max(skip, f || 30); },
  tick: tick,
  /* шаг игры за этот кадр в долях 1/60 секунды (как и раньше, не больше двух) */
  step: function (now) { var raw = lastNow ? now - lastNow : P; lastNow = now; if (!(raw > 0)) raw = P;
    if (cov > 0) { if (wasSkip && raw < 100) { idle.push(raw); if (idle.length > 60) idle.shift(); if (idle.length >= 20 && idle.length % 10 === 0) B = snap(q25(idle)); } } else tick(raw);
    if (raw < 100) { hist.push(raw); if (hist.length > 40) hist.shift(); if (++hc % 10 === 0 && hist.length >= 20) P = snap(q25(hist)); }
    var ms = Math.max(1, Math.round(raw / P)) * P; if (Math.abs(raw - ms) > P * .35) ms = snap(raw);
    return Math.min(2, ms / (1000 / 60)); },
  /* сцену закрывает меню: вернуть true, если этот кадр можно не рисовать (рисуется один из двадцати, чтобы всё оставалось прогретым) */
  covered: function (on) { if (!on) { if (cov > 0) { cov = 0; skip = Math.max(skip, 20); } wasSkip = false; return false; } cov++; skip = Math.max(skip, 20); wasSkip = cov > 40 && cov % 20 !== 0; return wasSkip; }
};
})();
