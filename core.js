'use strict';
/* ===== Утилиты ===== */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const range = n => Array.from({ length: n }, (_, i) => i);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* звёзды по значению: th = [на 1★, на 2★, на 3★] */
function starsUp(v, th) { return v >= th[2] ? 3 : v >= th[1] ? 2 : v >= th[0] ? 1 : 0; }
function starsDown(v, th) { return v <= th[2] ? 3 : v <= th[1] ? 2 : v <= th[0] ? 1 : 0; }
const starStr = s => '★'.repeat(s) + '☆'.repeat(3 - s);
function fmtTime(ms) {
  const s = Math.round(ms / 1000), m = Math.floor(s / 60);
  if (m >= 60) return `${Math.floor(m / 60)} ч ${m % 60} мин`;
  return m ? `${m}:${String(s % 60).padStart(2, '0')}` : `${s} с`;
}
function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function seeded(seed) { // mulberry32
  let a = 0; for (const ch of String(seed)) a = (a * 31 + ch.charCodeAt(0)) | 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ===== Хранилище ===== */
const KEY = 'braingym_v1';
const S = (() => {
  let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  s = s || {};
  s.progress = s.progress || {};   // {gameId: {level: stars}}
  s.history = s.history || [];     // [{g,l,s,d,ts,dur,deep}]
  s.daily = s.daily || {};         // {date, list:[{g,l}], done:{g:true}}
  s.streak = s.streak || { cur: 0, best: 0, last: null };
  s.disabled = s.disabled || {};
  s.seen = s.seen || {};
  s.deep = s.deep || {};           // {taskId: {best, count}}
  if (s.vibro == null) s.vibro = true;
  return s;
})();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function vib(ms = 40) { if (!S.vibro) return; try { window.Android ? Android.vibrate(ms) : navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }

function levelStars(gid, l) { return (S.progress[gid] || {})[l] || 0; }
function unlockedLevel(g) {
  const p = S.progress[g.id] || {};
  let l = 1; while (l < g.levels && p[l] > 0) l++;
  return l;
}
function totalStars(gid) { return Object.values(S.progress[gid] || {}).reduce((a, b) => a + b, 0); }

function recordResult(g, level, stars, dur, deepId) {
  const now = new Date();
  S.history.push({ g: g.id, l: level, s: stars, d: dateKey(now), ts: now.getTime(), dur: Math.round(dur), deep: deepId || undefined });
  if (S.history.length > 4000) S.history.splice(0, S.history.length - 4000);
  if (!deepId && stars > 0) {
    const p = S.progress[g.id] = S.progress[g.id] || {};
    p[level] = Math.max(p[level] || 0, stars);
  }
  save();
}

/* ===== Виджеты для игр ===== */
// Цифровая клавиатура
function numpad(onKey, opts = {}) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', opts.minus ? '−' : '⌫', '0', opts.ok === false ? '⌫' : 'OK'];
  if (opts.minus) keys.push('⌫');
  const pad = h('div', { class: 'pad' });
  for (const k of keys) {
    const b = h('button', { class: 'btn' + (k === 'OK' ? ' primary' : ''), text: k, onclick: () => onKey(k) });
    b.dataset.k = k;
    pad.append(b);
  }
  if (opts.minus) pad.lastChild.style.gridColumn = 'span 3';
  return pad;
}
// Поле ввода числа (с клавиатурой)
function numberInput(ctx, { onSubmit, maxLen = 12, minus = false, autoLen = 0, onChange }) {
  let val = '';
  const disp = h('div', { class: 'display', text: '_' });
  const upd = () => { disp.textContent = val || '_'; onChange && onChange(val); };
  const pad = numpad(k => {
    if (!ctx.alive || ctx.locked) return;
    if (k === '⌫') val = val.slice(0, -1);
    else if (k === '−') val = val.startsWith('-') ? val.slice(1) : '-' + val;
    else if (k === 'OK') { if (val && val !== '-') { const v = val; val = ''; upd(); onSubmit(v); } return; }
    else if (val.replace('-', '').length < maxLen) val += k;
    upd();
    if (autoLen && val.length >= autoLen) { const v = val; val = ''; ctx.after(150, () => { upd(); onSubmit(v); }); }
  }, { minus });
  return { disp, pad, clear() { val = ''; upd(); }, get value() { return val; } };
}
// Таймер обратного отсчёта
function countdown(ctx, sec, onEnd) {
  const bar = h('i', { style: 'width:100%' });
  const el = h('div', { class: 'timerbar' }, bar);
  let left = sec * 1000; const t0 = Date.now(); let penalty = 0;
  const lbl = h('b', { text: sec + ' с' });
  const iv = ctx.every(200, () => {
    left = sec * 1000 - (Date.now() - t0) - penalty;
    bar.style.width = clamp(left / (sec * 1000) * 100, 0, 100) + '%';
    lbl.textContent = Math.max(0, Math.ceil(left / 1000)) + ' с';
    if (left <= 0) { clearInterval(iv); onEnd(); }
  });
  return { el, lbl, penalize(ms) { penalty += ms; } };
}
// Секундомер
function stopwatch(ctx) {
  const lbl = h('b', { text: '0 с' }); const t0 = Date.now(); let pen = 0;
  ctx.every(500, () => { lbl.textContent = fmtTime(Date.now() - t0 + pen); });
  return { lbl, get ms() { return Date.now() - t0 + pen; }, penalize(ms) { pen += ms; } };
}
function infoLine(...parts) { return h('div', { class: 'info' }, ...parts.map(p => h('span', null, ...[].concat(p)))); }
function flash(el, cls, ms = 350) { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); }

const CATS = {
  memory: { name: 'Память', color: 'var(--c-memory)', hex: '#338ced' },
  logic: { name: 'Логика', color: 'var(--c-logic)', hex: '#e76624' },
  math: { name: 'Счёт', color: 'var(--c-math)', hex: '#2fa36b' },
  attention: { name: 'Внимание', color: 'var(--c-attention)', hex: '#9b6cf0' },
  spatial: { name: 'Пространство', color: 'var(--c-spatial)', hex: '#d84f8f' },
};
const GAMES = [];
const G = id => GAMES.find(g => g.id === id);
