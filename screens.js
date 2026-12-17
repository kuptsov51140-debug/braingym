'use strict';
const app = document.getElementById('app');
let stack = [], curCtx = null, modalEl = null, modalOnBack = null;

/* ===== Навигация ===== */
function go(fn, ...args) { stack.push([fn, args]); render(); }
function replace(fn, ...args) { stack[stack.length - 1] = [fn, args]; render(); }
function render() {
  killCtx(); closeModal();
  const [fn, args] = stack[stack.length - 1];
  app.innerHTML = ''; app.scrollTop = 0;
  app.append(fn(...args));
}
function back() { if (stack.length <= 1) return false; stack.pop(); render(); return true; }
function killCtx() { if (curCtx) { curCtx.alive = false; curCtx.timers.forEach(id => { clearTimeout(id); clearInterval(id); }); curCtx = null; } }
function modal(...content) {
  closeModal();
  modalEl = h('div', { class: 'overlay' }, h('div', { class: 'modal' }, ...content));
  document.body.append(modalEl);
  return modalEl;
}
function closeModal() { if (modalEl) { modalEl.remove(); modalEl = null; modalOnBack = null; } }
window.appBack = () => {
  if (modalEl) { if (modalOnBack) modalOnBack(); else closeModal(); return true; }
  if (curCtx && curCtx.deep && curCtx.alive) { confirmQuit(); return true; }
  return back();
};
window.appPause = () => { };
function topbar(title, sub, extra) {
  return h('div', { class: 'topbar' },
    h('button', { class: 'back', text: '←', onclick: () => window.appBack() }),
    h('div', { class: 't' }, h('b', { text: title }), sub ? h('span', { class: 'muted', text: sub }) : null), extra || null);
}

/* ===== Серия / дневная тренировка ===== */
function yesterdayKey() { const d = new Date(); d.setDate(d.getDate() - 1); return dateKey(d); }
function currentStreak() { const st = S.streak; return st.last === dateKey() || st.last === yesterdayKey() ? st.cur : 0; }
function getDaily() {
  const d = dateKey();
  if (S.daily.date !== d || !(S.daily.list || []).every(G)) {
    const r = seeded(d), list = [];
    for (const cat of Object.keys(CATS)) {
      const gs = GAMES.filter(g => g.cat === cat && !S.disabled[g.id]);
      if (gs.length) list.push(gs[Math.floor(r() * gs.length)].id);
    }
    S.daily = { date: d, list, done: {}, completed: false }; save();
  }
  return S.daily;
}
function markDaily(gid) {
  const dl = getDaily();
  if (!dl.list.includes(gid)) return;
  dl.done[gid] = true;
  if (!dl.completed && dl.list.every(g => dl.done[g])) {
    dl.completed = true;
    const st = S.streak, today = dateKey();
    if (st.last !== today) {
      // серия рвётся из-за пропуска ровно вчерашнего дня — запоминаем её, чтобы можно было вернуть штрафными
      if (st.last === daysAgoKey(2) && st.cur > 0) st.broken = { cur: st.cur, missed: yesterdayKey() };
      st.cur = st.last === yesterdayKey() ? st.cur + 1 : 1; st.last = today; st.best = Math.max(st.best, st.cur);
    }
  }
  save();
}

/* ===== Восстановление серии: 10 штрафных заданий за один пропущенный день ===== */
const PENALTY_N = 10;
function daysAgoKey(n) { const d = new Date(); d.setDate(d.getDate() - n); return dateKey(d); }
// Можно ли вернуть серию прямо сейчас? Только если пропущен ровно вчерашний день.
function recoverable() {
  const st = S.streak, y = yesterdayKey();
  if (st.last === daysAgoKey(2) && st.cur > 0) return { oldCur: st.cur, missed: y };
  if (st.broken && st.broken.missed === y) return { oldCur: st.broken.cur, missed: y };
  return null;
}
function getRecovery() {
  const rc = recoverable();
  if (!rc) { if (S.recovery) { delete S.recovery; save(); } return null; }
  if (!S.recovery || S.recovery.missed !== rc.missed) {
    // 10 случайных заданий из включённых игр, без повторов подряд
    const pool = GAMES.filter(g => !S.disabled[g.id]).map(g => g.id), list = [];
    while (list.length < PENALTY_N) { const g = pick(pool); if (g !== list[list.length - 1] || pool.length < 2) list.push(g); }
    S.recovery = { missed: rc.missed, list, done: 0 }; save();
  }
  return { ...rc, ...S.recovery };
}
function penaltyDone() {
  const rc = recoverable(); if (!rc) return;
  const st = S.streak, today = dateKey();
  // вчера засчитан: старая серия + вчера (+ сегодня, если тренировка дня уже сделана)
  st.cur = rc.oldCur + 1 + (st.last === today ? st.cur : 0);
  if (st.last !== today) st.last = yesterdayKey();
  st.best = Math.max(st.best, st.cur);
  delete st.broken; delete S.recovery; save();
}
function recoveryBanner() {
  const rc = getRecovery(); if (!rc) return null;
  return h('div', { class: 'card', style: 'background:linear-gradient(135deg,#5a2a12,#1c1f28);cursor:pointer;margin-top:12px', onclick: () => go(Penalty) },
    h('div', { class: 'row' }, h('span', { style: 'font-size:28px', text: '🧯' }),
      h('div', { class: 'grow' }, h('b', { text: `Серия из ${rc.oldCur} дн. под угрозой` }),
        h('div', { class: 'muted', text: `Вчера тренировки не было. Выполни ${PENALTY_N} штрафных заданий сегодня — и вчерашний день засчитается.` }))),
    h('div', { class: 'bar', style: '--cc:var(--star);margin-top:10px' }, h('i', { style: `width:${rc.done / PENALTY_N * 100}%` })),
    h('div', { class: 'pr', style: 'margin-top:4px', text: `Выполнено ${rc.done} из ${PENALTY_N}` }));
}
function Penalty() {
  const rc = getRecovery();
  const el = h('div', { class: 'screen' }, topbar('🧯 Штрафные задания', 'Верни свою серию'));
  if (!rc) {
    el.append(h('div', { class: 'card', style: 'text-align:center' }, h('div', { style: 'font-size:40px', text: '🔥' }),
      h('b', { text: 'Серия в порядке' }), h('p', { class: 'muted', text: `Текущая серия: ${currentStreak()} дн.` })));
    return el;
  }
  el.append(h('p', { class: 'muted', text: `Задание засчитывается, если пройдено хотя бы на 1★. Не вышло — пробуй ещё раз. Успей сегодня: завтра пропуск будет уже за два дня, и серию не вернуть.` }));
  const list = h('div');
  rc.list.forEach((gid, i) => {
    const g = G(gid) || GAMES[0], done = i < rc.done, cur = i === rc.done;
    list.append(h('div', { class: 'game-card', style: `--cc:${CATS[g.cat].color};margin-bottom:8px;display:flex;align-items:center;gap:12px;${!done && !cur ? 'opacity:.45' : ''}`, onclick: () => cur && go(Play, g.id, unlockedLevel(g), { mode: 'penalty' }) },
      h('span', { class: 'ico', style: 'font-size:26px', text: done ? '✅' : g.icon }),
      h('div', { class: 'grow' }, h('div', { class: 'nm', style: 'margin:0', text: `${i + 1}. ${g.name}` }), h('div', { class: 'pr', text: `уровень ${unlockedLevel(g)}` })),
      h('span', { class: 'muted', text: done ? 'готово' : cur ? '▶' : '🔒' })));
  });
  const nx = G(rc.list[rc.done]) || GAMES[0];
  el.append(h('button', { class: 'btn primary block', style: 'margin:4px 0 14px', text: `▶ Задание ${rc.done + 1}: ${nx.name}`, onclick: () => go(Play, nx.id, unlockedLevel(nx), { mode: 'penalty' }) }), list);
  return el;
}
const todayMs = () => S.history.filter(x => x.d === dateKey()).reduce((a, x) => a + (x.dur || 0), 0);

/* ===== Главная ===== */
function Home() {
  const dl = getDaily();
  const doneN = dl.list.filter(g => dl.done[g]).length;
  const days = new Set(S.history.map(x => x.d)).size;
  const el = h('div', { class: 'screen' },
    h('div', { class: 'row' },
      h('div', { class: 'grow' }, h('h1', { text: 'Мозгокачалка' }), h('div', { class: 'muted', text: new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }) })),
      h('button', { class: 'back', text: '⚙', onclick: () => go(Settings) })),
    h('div', { class: 'streak' },
      h('div', null, h('b', { text: '🔥 ' + currentStreak() }), h('div', { class: 'muted', text: 'дней подряд' })),
      h('div', null, h('b', { text: fmtTime(todayMs()) }), h('div', { class: 'muted', text: 'сегодня' })),
      h('div', null, h('b', { text: days }), h('div', { class: 'muted', text: 'дней всего' }))),
    recoveryBanner(),
    h('div', { class: 'hero' },
      h('div', { class: 'card wide', style: 'background:linear-gradient(135deg,#2b3a78,#1c1f28)', onclick: () => go(Daily) },
        h('div', null, h('div', { class: 'big', text: dl.completed ? '✅ Тренировка дня' : '🏋 Тренировка дня' }),
          h('div', { class: 'muted', text: dl.completed ? 'Выполнена! Можно пройти ещё раз' : '5 упражнений: по одному на каждый навык · ~10 мин' })),
        h('div', { class: 'bar', style: '--cc:var(--ok)' }, h('i', { style: `width:${doneN / Math.max(1, dl.list.length) * 100}%` }))),
      h('div', { class: 'card', style: 'background:linear-gradient(135deg,#3d2a55,#1c1f28)', onclick: () => go(Deep) },
        h('div', { class: 'big', text: '🧘' }), h('div', null, h('b', { text: 'Глубокий фокус' }), h('div', { class: 'muted', text: 'долгие задачи' }))),
      h('div', { class: 'card', style: 'background:linear-gradient(135deg,#1f4536,#1c1f28)', onclick: () => go(Stats) },
        h('div', { class: 'big', text: '📈' }), h('div', null, h('b', { text: 'Прогресс' }), h('div', { class: 'muted', text: 'статистика' })))),
  );
  for (const [cid, cat] of Object.entries(CATS)) {
    const gs = GAMES.filter(g => g.cat === cid && !S.disabled[g.id]);
    if (!gs.length) continue;
    el.append(h('h2', { class: 'cat-title', style: `--cc:${cat.color}` }, h('span', { class: 'cat-dot' }), cat.name));
    el.append(h('div', { class: 'games' }, ...gs.map(gameCard)));
  }
  return el;
}
function gameCard(g) {
  const done = Object.keys(S.progress[g.id] || {}).length, st = totalStars(g.id);
  return h('div', { class: 'game-card', style: `--cc:${CATS[g.cat].color}`, onclick: () => go(Levels, g.id) },
    h('div', { class: 'row' }, h('span', { class: 'ico grow', text: g.icon }), g.timed ? h('span', { class: 'tag', text: '⏱' }) : h('span', { class: 'tag', text: '🧘' })),
    h('div', { class: 'nm', text: g.name }),
    h('div', { class: 'pr', text: `${done}/${g.levels} ур. · ★${st}` }),
    h('div', { class: 'bar' }, h('i', { style: `width:${done / g.levels * 100}%` })));
}

/* ===== Уровни игры ===== */
function Levels(gid) {
  const g = G(gid), un = unlockedLevel(g);
  const grid = h('div', { class: 'levels' });
  for (let l = 1; l <= g.levels; l++) {
    const s = levelStars(gid, l), locked = l > un;
    grid.append(h('button', { class: 'lvl' + (locked ? ' locked' : '') + (l === un ? ' cur' : ''), onclick: () => !locked && go(Play, gid, l, { mode: 'normal' }) },
      locked ? '🔒' : String(l), h('small', { text: locked ? '' : starStr(s) })));
  }
  return h('div', { class: 'screen' },
    topbar(g.icon + ' ' + g.name, CATS[g.cat].name + (g.timed ? ' · на время' : ' · без спешки')),
    h('div', { class: 'card' }, h('p', { text: g.rules })),
    h('button', { class: 'btn primary block', style: 'margin:6px 0 16px', text: `▶ Играть: уровень ${un}`, onclick: () => go(Play, gid, un, { mode: 'normal' }) }),
    grid);
}

/* ===== Игровой экран ===== */
function Play(gid, level, opts) {
  const g = G(gid);
  const task = opts.task;
  const cfg = task ? task.cfg : g.cfg(level);
  const area = h('div');
  const head = task ? topbar('🧘 ' + task.name, 'Глубокий фокус') :
    topbar(g.icon + ' ' + g.name, (opts.mode === 'daily' ? 'Тренировка дня · ' : opts.mode === 'penalty' ? `Штрафное ${(S.recovery ? S.recovery.done : 0) + 1}/${PENALTY_N} · ` : '') + `Уровень ${level} из ${g.levels}`,
      h('button', { class: 'back', text: '?', onclick: () => modal(h('h3', { text: g.name }), h('p', { text: g.rules }), h('div', { class: 'btns' }, h('button', { class: 'btn primary', text: 'Понятно', onclick: closeModal }))) }));
  const el = h('div', { class: 'screen' }, head, area);
  const start = () => {
    killCtx();
    area.innerHTML = '';
    const t0 = Date.now();
    const ctx = curCtx = {
      el: area, cfg, level, deep: !!task, alive: true, locked: false, timers: [],
      after(ms, fn) { const id = setTimeout(() => ctx.alive && fn(), ms); ctx.timers.push(id); return id; },
      every(ms, fn) { const id = setInterval(() => ctx.alive && fn(), ms); ctx.timers.push(id); return id; },
      finish(res) {
        if (!ctx.alive) return;
        ctx.alive = false; ctx.timers.forEach(id => { clearTimeout(id); clearInterval(id); });
        const dur = Date.now() - t0;
        recordResult(g, level, res.stars, dur, task && task.id);
        showResult(g, level, opts, res, dur);
      },
    };
    if (task) {
      const sw = stopwatch(ctx);
      area.append(h('div', { class: 'info' }, h('span', null, 'Время: ', sw.lbl), h('span', { class: 'muted', text: 'не отвлекайся 🙂' })));
    }
    try { g.play.call(g, ctx); } catch (e) { area.append(h('pre', { style: 'color:var(--bad);white-space:pre-wrap', text: String(e.stack || e) })); }
  };
  if (!S.seen[gid] && !task) {
    setTimeout(() => {
      modal(h('div', { style: 'font-size:40px', text: g.icon }), h('h3', { text: g.name }), h('p', { text: g.rules }),
        h('div', { class: 'btns' }, h('button', { class: 'btn primary', text: 'Начать', onclick: () => { S.seen[gid] = 1; save(); closeModal(); start(); } })));
      modalOnBack = () => { closeModal(); back(); };
    });
  } else setTimeout(start);
  el.restart = start;
  return el;
}

function showResult(g, level, opts, res, dur) {
  const ok = res.stars > 0;
  const btns = [];
  if (opts.mode === 'daily') {
    markDaily(g.id);
    const dl = getDaily();
    btns.push(h('button', { class: 'btn primary', text: dl.completed && dl.list.every(x => dl.done[x]) ? '🎉 К итогам тренировки' : 'Следующее упражнение →', onclick: () => { stack.pop(); render(); const nx = dl.list.find(x => !dl.done[x]); if (nx) go(Play, nx, unlockedLevel(G(nx)), { mode: 'daily' }); } }));
    btns.push(h('button', { class: 'btn', text: '↺ Ещё раз', onclick: () => render() }));
  } else if (opts.mode === 'penalty') {
    const rc = getRecovery();
    if (ok && rc) {
      S.recovery.done++; save();
      if (S.recovery.done >= PENALTY_N) {
        const old = rc.oldCur; penaltyDone();
        res = { ...res, text: `${res.text || ''}\n\n🔥 Все ${PENALTY_N} штрафных выполнены! Вчерашний день засчитан, серия восстановлена: ${S.streak.cur} дн. (было ${old})` };
        btns.push(h('button', { class: 'btn primary', text: '🔥 Ура!', onclick: () => { stack = [[Home, []]]; render(); } }));
      } else {
        res = { ...res, text: `${res.text || ''}\n\nШтрафных выполнено: ${S.recovery.done} из ${PENALTY_N}` };
        const nx = G(S.recovery.list[S.recovery.done]) || GAMES[0];
        btns.push(h('button', { class: 'btn primary', text: `Следующее: ${nx.name} →`, onclick: () => replace(Play, nx.id, unlockedLevel(nx), opts) }));
        btns.push(h('button', { class: 'btn', text: 'К списку штрафных', onclick: () => back() }));
      }
    } else {
      res = { ...res, text: `${res.text || ''}\n\nНе засчитано — нужна хотя бы 1★. Попробуй ещё раз.` };
      btns.push(h('button', { class: 'btn primary', text: '↺ Ещё раз', onclick: () => render() }));
      btns.push(h('button', { class: 'btn', text: 'К списку штрафных', onclick: () => back() }));
    }
  } else if (opts.task) {
    const t = opts.task, rec = S.deep[t.id] = S.deep[t.id] || { count: 0, best: null };
    let nb = false;
    if (ok) { rec.count++; if (!rec.best || dur < rec.best) { rec.best = dur; nb = true; } save(); }
    res = { ...res, text: (res.text ? res.text + '\n' : '') + `Время: ${fmtTime(dur)}` + (nb ? ' — новый рекорд!' : '') };
    btns.push(h('button', { class: 'btn primary', text: 'Готово', onclick: () => back() }));
  } else {
    if (ok && level < g.levels) btns.push(h('button', { class: 'btn primary', text: `Уровень ${level + 1} →`, onclick: () => replace(Play, g.id, level + 1, opts) }));
    btns.push(h('button', { class: ok && level < g.levels ? 'btn' : 'btn primary', text: '↺ Ещё раз', onclick: () => render() }));
    btns.push(h('button', { class: 'btn', text: 'К уровням', onclick: () => back() }));
  }
  if (ok) vib(60); else vib(200);
  const title = opts.task ? (ok ? 'Задача решена!' : 'Не получилось') : ok ? (res.stars === 3 ? 'Идеально!' : 'Уровень пройден') : 'Пока не вышло';
  modal(h('h3', { text: title, style: 'font-size:22px' }), h('div', { class: 'stars', text: starStr(res.stars) }),
    h('p', { class: 'muted', style: 'white-space:pre-line', text: res.text || '' }),
    !ok && !opts.task && opts.mode !== 'penalty' ? h('p', { class: 'muted', text: 'Нужна хотя бы 1★, чтобы открыть следующий уровень' }) : null,
    h('div', { class: 'btns' }, ...btns));
  modalOnBack = () => { closeModal(); back(); };
}

function confirmQuit() {
  modal(h('h3', { text: 'Сдаёшься?' }), h('p', { class: 'muted', text: 'Глубокий фокус — это и есть тренировка: остаться с задачей, когда хочется сбежать. Может, ещё пару минут?' }),
    h('div', { class: 'btns' },
      h('button', { class: 'btn primary', text: 'Продолжу', onclick: closeModal }),
      h('button', { class: 'btn', text: 'Выйти', onclick: () => { killCtx(); back(); } })));
}

/* ===== Тренировка дня ===== */
function Daily() {
  const dl = getDaily();
  const list = h('div');
  dl.list.forEach((gid, i) => {
    const g = G(gid), done = dl.done[gid], lvl = unlockedLevel(g);
    list.append(h('div', { class: 'game-card', style: `--cc:${CATS[g.cat].color};margin-bottom:10px;display:flex;align-items:center;gap:12px`, onclick: () => go(Play, gid, lvl, { mode: 'daily' }) },
      h('span', { class: 'ico', style: 'font-size:30px', text: done ? '✅' : g.icon }),
      h('div', { class: 'grow' }, h('div', { class: 'nm', style: 'margin:0', text: `${i + 1}. ${g.name}` }), h('div', { class: 'pr', text: `${CATS[g.cat].name} · уровень ${lvl}` })),
      h('span', { class: 'muted', text: done ? 'готово' : '▶' })));
  });
  const next = dl.list.find(g => !dl.done[g]);
  return h('div', { class: 'screen' }, topbar('Тренировка дня', 'Новый набор каждый день'),
    dl.completed ? h('div', { class: 'card', style: 'text-align:center' }, h('div', { style: 'font-size:40px', text: '🎉' }), h('b', { text: 'Тренировка выполнена!' }), h('p', { class: 'muted', text: `Серия: ${currentStreak()} дн. подряд. Приходи завтра за новым набором.` })) :
      h('p', { class: 'muted', text: 'Пройди все 5 упражнений, чтобы засчитать день в серию 🔥. Уровень подбирается по твоему прогрессу.' }),
    recoveryBanner(),
    h('div', { style: 'height:10px' }),
    list,
    next ? h('button', { class: 'btn primary block', style: 'margin-top:8px', text: '▶ Начать: ' + G(next).name, onclick: () => go(Play, next, unlockedLevel(G(next)), { mode: 'daily' }) }) : null);
}

/* ===== Глубокий фокус ===== */
function Deep() {
  const el = h('div', { class: 'screen' }, topbar('🧘 Глубокий фокус', 'Одна большая задача без спешки'),
    h('div', { class: 'card' }, h('p', { text: 'Шортсы приучают мозг переключаться каждые 15 секунд. Здесь — наоборот: одна задача на 10–40 минут. Цель — довести до конца, не сбегая. Таймер идёт вверх только для твоего рекорда.' })));
  for (const t of DEEP) {
    const g = G(t.game), rec = S.deep[t.id] || {};
    el.append(h('div', { class: 'game-card', style: `--cc:${CATS[g.cat].color};margin-bottom:10px`, onclick: () => startDeep(t) },
      h('div', { class: 'row' }, h('span', { class: 'ico', text: g.icon }), h('b', { class: 'grow', text: t.name }), h('span', { class: 'tag', text: '~' + t.mins + ' мин' })),
      h('div', { class: 'pr', style: 'margin-top:6px', text: t.desc }),
      h('div', { class: 'pr', style: 'margin-top:4px', text: rec.count ? `✅ Решено: ${rec.count} · рекорд ${fmtTime(rec.best)}` : 'Ещё не решено' })));
  }
  return el;
}
function startDeep(t) {
  const g = G(t.game);
  modal(h('div', { style: 'font-size:40px', text: '🧘' }), h('h3', { text: t.name }), h('p', { class: 'muted', text: g.rules }),
    h('p', { text: 'Перед стартом: положи телефон удобно, выключи звук уведомлений и дай себе ' + t.mins + ' минут.' }),
    h('div', { class: 'btns' }, h('button', { class: 'btn primary', text: 'Я готов', onclick: () => go(Play, t.game, 0, { mode: 'deep', task: t }) }), h('button', { class: 'btn', text: 'Не сейчас', onclick: closeModal })));
}

/* ===== Статистика ===== */
function resultScore(x) { const g = G(x.g); if (!g || x.deep) return null; return Math.round(((x.l - 1) / Math.max(1, g.levels - 1)) * 70 + x.s * 10); }
function Stats() {
  const H = S.history;
  const days = [...new Set(H.map(x => x.d))].sort();
  const totalMs = H.reduce((a, x) => a + (x.dur || 0), 0);
  const deepDone = Object.values(S.deep).reduce((a, r) => a + (r.count || 0), 0);
  const tile = (v, l) => h('div', { class: 'card', style: 'margin:0' }, h('div', { style: 'font-size:22px;font-weight:700', text: v }), h('div', { class: 'muted', text: l }));
  const el = h('div', { class: 'screen' }, topbar('📈 Прогресс', 'Как растут навыки'),
    h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:10px' },
      tile('🔥 ' + currentStreak(), `серия (рекорд ${S.streak.best})`), tile(days.length, 'дней тренировок'),
      tile(fmtTime(totalMs), 'всего времени'), tile(H.length, `упражнений (фокус: ${deepDone})`)));

  el.append(h('h2', { text: 'Индекс навыков по дням' }),
    h('p', { class: 'muted', text: 'Средний балл за день (0–100): учитывает уровень и звёзды. Растёт — мозг качается.' }));
  const lastDays = days.slice(-30);
  const cats = Object.keys(CATS);
  const data = lastDays.map(d => {
    const row = { d };
    for (const c of cats) { const v = H.filter(x => x.d === d && G(x.g) && G(x.g).cat === c).map(resultScore).filter(v => v != null); row[c] = v.length ? Math.round(v.reduce((a, b) => a + b) / v.length) : null; }
    return row;
  });
  if (data.length < 2) el.append(h('div', { class: 'card muted', text: 'График появится после двух дней тренировок. Продолжай!' }));
  else el.append(lineChart(data, cats));

  el.append(h('h2', { text: 'Неделя к неделе' }));
  const since = n => { const d = new Date(); d.setDate(d.getDate() - n); return dateKey(d); };
  const w1 = since(7), w2 = since(14);
  const avg = (c, from, to) => { const v = H.filter(x => x.d > from && x.d <= to && G(x.g) && G(x.g).cat === c).map(resultScore).filter(v => v != null); return v.length ? Math.round(v.reduce((a, b) => a + b) / v.length) : null; };
  const tb = h('table', { class: 't' }, h('tr', null, h('th', { text: 'Навык' }), h('th', { text: 'Прошлая' }), h('th', { text: 'Эта' }), h('th', { text: 'Δ' })));
  for (const c of cats) {
    const a = avg(c, w2, w1), b = avg(c, w1, '9999');
    const d = a != null && b != null ? b - a : null;
    tb.append(h('tr', null, h('td', null, h('span', { class: 'cat-dot', style: `--cc:${CATS[c].color};display:inline-block;margin-right:6px` }), CATS[c].name),
      h('td', { text: a ?? '—' }), h('td', { text: b ?? '—' }), h('td', { text: d == null ? '—' : (d > 0 ? '▲ +' : d < 0 ? '▼ ' : '') + d })));
  }
  el.append(h('div', { class: 'card' }, tb));

  el.append(h('h2', { text: 'Пройдено уровней' }));
  const pc = h('div', { class: 'card' });
  for (const c of cats) {
    const gs = GAMES.filter(g => g.cat === c);
    const doneL = gs.reduce((a, g) => a + Object.keys(S.progress[g.id] || {}).length, 0), allL = gs.reduce((a, g) => a + g.levels, 0);
    const st = gs.reduce((a, g) => a + totalStars(g.id), 0);
    pc.append(h('div', { style: 'margin-bottom:12px' }, h('div', { class: 'row' }, h('span', { class: 'grow', text: CATS[c].name }), h('span', { class: 'muted', text: `${doneL}/${allL} · ★${st}/${allL * 3}` })),
      h('div', { class: 'bar', style: `--cc:${CATS[c].color};height:8px` }, h('i', { style: `width:${doneL / allL * 100}%` }))));
  }
  el.append(pc);

  el.append(h('h2', { text: 'Последние упражнения' }));
  const hl = h('div', { class: 'card hist' });
  H.slice(-20).reverse().forEach(x => {
    const g = G(x.g); if (!g) return;
    const dt = DEEP.find(t => t.id === x.deep);
    hl.append(h('div', { class: 'h' }, h('span', { text: `${g.icon} ${dt ? dt.name : g.name + ' · ур. ' + x.l}` }), h('span', null, h('span', { class: 'stars', text: starStr(x.s) }), h('span', { class: 'muted', text: '  ' + fmtTime(x.dur || 0) }))));
  });
  if (!H.length) hl.append(h('div', { class: 'muted', text: 'Пока пусто' }));
  el.append(hl);
  return el;
}

function lineChart(data, cats) {
  const W = 360, Hh = 220, pl = 30, pr = 10, pt = 10, pb = 26;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`); svg.style.width = '100%'; svg.style.display = 'block'; svg.style.touchAction = 'none';
  const mk = (t, a) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); return e; };
  const X = i => pl + (data.length === 1 ? 0 : i / (data.length - 1)) * (W - pl - pr), Y = v => pt + (1 - v / 100) * (Hh - pt - pb);
  for (const v of [0, 25, 50, 75, 100]) { mk('line', { x1: pl, x2: W - pr, y1: Y(v), y2: Y(v), stroke: '#2f3443', 'stroke-width': 1 }); const t = mk('text', { x: pl - 6, y: Y(v) + 4, fill: '#9aa1b4', 'font-size': 10, 'text-anchor': 'end' }); t.textContent = v; }
  const lblEvery = Math.ceil(data.length / 6);
  data.forEach((r, i) => { if (i % lblEvery === 0 || i === data.length - 1) { const t = mk('text', { x: X(i), y: Hh - 8, fill: '#9aa1b4', 'font-size': 10, 'text-anchor': 'middle' }); t.textContent = r.d.slice(8) + '.' + r.d.slice(5, 7); } });
  for (const c of cats) {
    let d = '', pen = false;
    data.forEach((r, i) => { if (r[c] == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i) + ' ' + Y(r[c]); pen = true; });
    if (d) mk('path', { d, fill: 'none', stroke: CATS[c].hex, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    data.forEach((r, i) => { if (r[c] != null) mk('circle', { cx: X(i), cy: Y(r[c]), r: 4, fill: CATS[c].hex, stroke: '#1c1f28', 'stroke-width': 2 }); });
  }
  const cross = mk('line', { y1: pt, y2: Hh - pb, stroke: '#9aa1b4', 'stroke-width': 1, 'stroke-dasharray': '3 3', visibility: 'hidden' });
  const wrap = h('div', { class: 'card', style: 'position:relative;padding:10px' });
  const tip = h('div', { class: 'tip', style: 'display:none' });
  const legend = h('div', { class: 'legend' }, ...cats.map(c => h('span', { style: `--cc:${CATS[c].hex}` }, h('i'), CATS[c].name)));
  wrap.append(legend, svg, tip);
  const onMove = e => {
    const rect = svg.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * W;
    const i = clamp(Math.round((x - pl) / ((W - pl - pr) / Math.max(1, data.length - 1))), 0, data.length - 1);
    const r = data[i];
    cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('visibility', 'visible');
    tip.innerHTML = ''; tip.style.display = 'block';
    tip.append(h('b', { text: r.d.split('-').reverse().join('.') }), ...cats.map(c => h('div', { style: 'display:flex;gap:6px;align-items:center' }, h('span', { style: `width:8px;height:8px;border-radius:50%;background:${CATS[c].hex}` }), `${CATS[c].name}: ${r[c] ?? '—'}`)));
    const px = X(i) / W * rect.width;
    tip.style.left = clamp(px - 60, 4, rect.width - 130) + 'px'; tip.style.top = '40px';
  };
  svg.addEventListener('pointerdown', onMove); svg.addEventListener('pointermove', onMove);
  svg.addEventListener('pointerleave', () => { tip.style.display = 'none'; cross.setAttribute('visibility', 'hidden'); });
  return wrap;
}

/* ===== Настройки ===== */
function Settings() {
  const sw = (on, fn) => { const s = h('div', { class: 'sw' + (on ? ' on' : '') }); return [s, () => { const v = fn(); s.classList.toggle('on', v); }]; };
  const row = (label, sub, on, fn) => { const [s, t] = sw(on, fn); return h('div', { class: 'toggle', onclick: t }, h('div', null, h('div', { text: label }), sub ? h('div', { class: 'muted', text: sub }) : null), s); };
  const el = h('div', { class: 'screen' }, topbar('⚙ Настройки'),
    h('div', { class: 'card' }, row('Вибрация', 'при ошибках и в конце уровня', S.vibro, () => { S.vibro = !S.vibro; save(); return S.vibro; })),
    h('h2', { text: 'Какие игры оставить' }),
    h('p', { class: 'muted', text: 'Выключенные игры пропадут с главной и из тренировки дня (с завтрашнего дня). Прогресс сохранится.' }));
  for (const [cid, cat] of Object.entries(CATS)) {
    const c = h('div', { class: 'card' }, h('div', { class: 'cat-title', style: `--cc:${cat.color};margin-bottom:4px` }, h('span', { class: 'cat-dot' }), h('b', { text: cat.name })));
    for (const g of GAMES.filter(g => g.cat === cid)) c.append(row(g.icon + ' ' + g.name, g.desc, !S.disabled[g.id], () => { S.disabled[g.id] = !S.disabled[g.id]; save(); return !S.disabled[g.id]; }));
    el.append(c);
  }
  el.append(h('h2', { text: 'Данные' }), h('button', { class: 'btn bad block', text: 'Сбросить весь прогресс', onclick: () => modal(h('h3', { text: 'Точно сбросить?' }), h('p', { class: 'muted', text: 'Уровни, звёзды, серия и статистика будут удалены.' }), h('div', { class: 'btns' }, h('button', { class: 'btn bad', text: 'Сбросить', onclick: () => { localStorage.removeItem(KEY); location.reload(); } }), h('button', { class: 'btn', text: 'Отмена', onclick: closeModal }))) }),
    h('p', { class: 'muted', style: 'text-align:center;margin-top:24px', text: `Мозгокачалка 1.3 · ${GAMES.length} игр · ${GAMES.reduce((a, g) => a + g.levels, 0)} уровней` }));
  return el;
}

go(Home);
