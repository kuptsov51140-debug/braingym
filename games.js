'use strict';
/* Каждая игра: {id,name,icon,cat,levels,timed,desc,rules,cfg(level)->cfg, play(ctx)}
   ctx: el, cfg, level, deep, after(ms,fn), every(ms,fn), finish({stars,text}), alive, locked */

/* ================= ПАМЯТЬ ================= */
GAMES.push({
  id: 'matrix', name: 'Матрица памяти', icon: '▦', cat: 'memory', levels: 40,
  desc: 'Запомни подсвеченные клетки',
  rules: 'На поле на секунду загорятся клетки. Запомни их и потом нажми все по памяти. 3 раунда. Три ошибки в раунде — раунд провален. С 16 уровня поле до 8×8, а клетки горят всё меньше.',
  cfg(L) {
    if (L > 15) return { n: L <= 24 ? 7 : 8, k: 15 + Math.floor((L - 16) * 0.6), rounds: 3, speed: Math.max(0.7, 1 - (L - 15) * 0.012) };
    const T = [[3, 3], [3, 4], [3, 5], [4, 5], [4, 6], [4, 7], [4, 8], [5, 8], [5, 9], [5, 10], [5, 11], [6, 11], [6, 12], [6, 13], [6, 14]][L - 1]; return { n: T[0], k: T[1], rounds: 3 }; },
  play(ctx) {
    const { n, k, rounds, speed = 1 } = ctx.cfg;
    let round = 0, errors = 0, failed = 0;
    const msg = h('div', { class: 'msg' });
    const rl = h('b'); const el = h('b', { text: '0' });
    const grid = h('div', { class: 'grid', style: `grid-template-columns:repeat(${n},1fr)` });
    ctx.el.append(infoLine(['Раунд ', rl], ['Ошибок: ', el]), h('div', { class: 'play' }, msg, grid));
    function next() {
      if (round >= rounds) {
        const stars = failed >= 2 ? 0 : failed === 1 ? 1 : errors === 0 ? 3 : errors <= 2 ? 2 : 1;
        return ctx.finish({ stars, text: `Ошибок: ${errors}, провалено раундов: ${failed}` });
      }
      round++; rl.textContent = `${round}/${rounds}`;
      const target = new Set(shuffle(range(n * n)).slice(0, k));
      let found = 0, rErr = 0, accept = false;
      grid.innerHTML = '';
      const cells = range(n * n).map(i => {
        const c = h('button', { class: 'cell' + (target.has(i) ? ' on' : '') });
        c.onclick = () => {
          if (!accept || c.dataset.done) return;
          c.dataset.done = 1;
          if (target.has(i)) {
            c.classList.add('good'); found++;
            if (found === k) { accept = false; msg.textContent = 'Отлично!'; ctx.after(600, next); }
          } else {
            c.classList.add('badc'); errors++; rErr++; el.textContent = errors; vib();
            if (rErr >= 3) {
              accept = false; failed++; msg.textContent = 'Раунд провален';
              cells.forEach((cc, j) => target.has(j) && !cc.dataset.done && cc.classList.add('on'));
              ctx.after(1300, next);
            }
          }
        };
        grid.append(c); return c;
      });
      msg.textContent = 'Запоминай...';
      ctx.after((900 + k * 130) * speed, () => {
        cells.forEach(c => c.classList.remove('on'));
        accept = true; msg.textContent = `Найди ${k} клеток`;
      });
    }
    next();
  }
});

GAMES.push({
  id: 'digits', name: 'Числовой ряд', icon: '🔢', cat: 'memory', levels: 40,
  desc: 'Запомни последовательность цифр',
  rules: 'Цифры появляются по одной. Потом введи их по порядку. На уровнях, кратных 3 (3, 6, 9…), — вводи в ОБРАТНОМ порядке. С 16 уровня цифры мелькают всё быстрее. 3 раунда.',
  cfg(L) { return L <= 15 ? { len: 3 + Math.ceil(L / 2), rev: L % 3 === 0, rounds: 3, show: 850 } : { len: 11 + Math.floor((L - 15) / 4), rev: L % 3 === 0, rounds: 3, show: Math.max(500, 850 - (L - 15) * 14) }; },
  play(ctx) {
    const { len, rev, rounds, show } = ctx.cfg;
    let round = 0, correct = 0, seq = '';
    const big = h('div', { class: 'huge' }); const msg = h('div', { class: 'msg' });
    const rl = h('b');
    const inp = numberInput(ctx, { maxLen: len, autoLen: len, onSubmit: check });
    const inputBox = h('div', { class: 'play', style: 'display:none;width:100%' }, inp.disp, inp.pad);
    ctx.el.append(infoLine(['Раунд ', rl], [rev ? h('b', { text: 'Обратный порядок!', style: 'color:var(--star)' }) : 'Прямой порядок']),
      h('div', { class: 'play' }, msg, big, inputBox));
    function next() {
      if (round >= rounds) return ctx.finish({ stars: correct, text: `Верно ${correct} из ${rounds}` });
      round++; rl.textContent = `${round}/${rounds}`;
      seq = ''; for (let i = 0; i < len; i++) { let d; do d = rnd(0, 9); while (seq.endsWith(String(d))); seq += d; }
      inputBox.style.display = 'none'; msg.textContent = 'Смотри внимательно'; big.textContent = '';
      let i = 0;
      const step = () => {
        if (i >= len) { big.textContent = ''; msg.textContent = rev ? 'Введи цифры в обратном порядке' : 'Введи цифры'; inputBox.style.display = ''; inp.clear(); return; }
        big.textContent = seq[i++];
        ctx.after(show, () => { big.textContent = ''; ctx.after(220, step); });
      };
      ctx.after(600, step);
    }
    function check(v) {
      const need = rev ? [...seq].reverse().join('') : seq;
      inputBox.style.display = 'none';
      if (v === need) { correct++; msg.textContent = '✓ Верно'; }
      else { msg.textContent = '✗ Было: ' + need; vib(); }
      ctx.after(1400, next);
    }
    next();
  }
});

GAMES.push({
  id: 'nback', name: 'N-назад', icon: '🔁', cat: 'memory', levels: 40, timed: true,
  desc: 'Классический тренажёр рабочей памяти',
  rules: 'Клетки загораются по одной. Жми «Совпадает», если клетка та же, что была N шагов назад. N растёт с уровнем: от 1 до 7, а темп ускоряется. Это одно из самых изученных упражнений для рабочей памяти.',
  cfg(L) {
    if (L > 15) { const b = L <= 21 ? [4, 16] : L <= 28 ? [5, 22] : L <= 35 ? [6, 29] : [7, 36]; return { n: b[0], trials: 20 + b[0] * 2, interval: Math.max(1500, 2600 - (L - b[1]) * 180) }; }
    const n = L <= 4 ? 1 : L <= 9 ? 2 : L <= 13 ? 3 : 4; return { n, trials: 20 + n * 2, interval: Math.max(1700, 2600 - ((L - 1) % 5) * 200) }; },
  play(ctx) {
    const { n, trials, interval } = ctx.cfg;
    const seq = [];
    for (let i = 0; i < trials; i++) {
      if (i >= n && Math.random() < 0.33) seq.push(seq[i - n]);
      else { let p; do p = rnd(0, 8); while (i >= n && p === seq[i - n]); seq.push(p); }
    }
    let i = -1, pressed = false, hits = 0, cr = 0, miss = 0, fa = 0;
    const grid = h('div', { class: 'grid', style: 'grid-template-columns:repeat(3,1fr);max-width:300px' });
    const cells = range(9).map(() => { const c = h('div', { class: 'cell' }); grid.append(c); return c; });
    const btn = h('button', { class: 'btn primary block', style: 'max-width:300px;padding:20px', text: 'Совпадает!' });
    const prog = h('b', { text: '0/' + trials });
    const fb = h('div', { class: 'msg', style: 'font-weight:600;min-height:24px' });
    const say = (t, color) => { fb.textContent = t; fb.style.color = color; };
    // реакция на нажатие — сразу, а не в конце шага
    btn.onclick = () => {
      if (!ctx.alive || i < n || pressed) return;
      pressed = true;
      if (seq[i] === seq[i - n]) { hits++; flash(btn, 'ok', 400); say('✓ Да, совпадает', 'var(--ok)'); }
      else { fa++; flash(btn, 'bad', 400); vib(); say('✗ Не совпадает', 'var(--bad)'); }
    };
    ctx.el.append(infoLine(['N = ', h('b', { text: n })], ['Шаг ', prog]),
      h('div', { class: 'play' }, h('div', { class: 'msg', text: `Совпадает с позицией ${n} ${n === 1 ? 'шаг' : n < 5 ? 'шага' : 'шагов'} назад?` }), grid, fb, btn));
    // в конце шага остаётся только проверить, не пропущено ли совпадение
    function evalTrial() {
      if (i < n) return;
      const target = seq[i] === seq[i - n];
      if (target && !pressed) { miss++; vib(); say('⚠ Было совпадение — пропущено', 'var(--star)'); }
      else if (!target && !pressed) { cr++; say('', ''); }
    }
    function step() {
      evalTrial();
      i++;
      if (i >= trials) {
        const acc = (hits + cr) / (trials - n);
        return ctx.finish({ stars: starsUp(acc, [0.75, 0.85, 0.95]), text: `Точность ${Math.round(acc * 100)}% · попаданий ${hits}, пропусков ${miss}, ложных ${fa}` });
      }
      pressed = false; prog.textContent = `${i + 1}/${trials}`;
      cells[seq[i]].classList.add('on');
      ctx.after(650, () => cells[seq[i]].classList.remove('on'));
      ctx.after(interval, step);
    }
    ctx.after(800, step);
  }
});

GAMES.push({
  id: 'pairs', name: 'Пары', icon: '🃏', cat: 'memory', levels: 40,
  desc: 'Найди все пары карточек',
  rules: 'Открывай по две карточки. Если совпали — остаются открытыми. Чем меньше ходов, тем больше звёзд. С 16 уровня — до 20 пар, с 26 — похожие картинки (фрукты и овощи).',
  cfg(L) { return L <= 15 ? { pairs: Math.min(12, 3 + Math.ceil(L / 1.5)) } : { pairs: Math.min(20, 12 + Math.ceil((L - 15) / 3)), similar: L >= 26 }; },
  play(ctx) {
    const { pairs, similar } = ctx.cfg;
    const SYM = similar ? ['🍎', '🍏', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍒', '🍑', '🍍', '🥝', '🍅', '🥑', '🥕', '🌽', '🥥', '🥭', '🍆', '🥒', '🥔']
      : ['🍎', '🚀', '🐙', '🎲', '🌵', '⚓', '🎈', '🦊', '🍄', '🔑', '🎧', '🐢', '🌙', '⚡', '🧩', '🍋', '🎁', '🌻', '🐝', '🎸', '🚲', '🏀', '🐧', '🍩'];
    const deck = shuffle(shuffle(SYM).slice(0, pairs).flatMap(s => [s, s]));
    let open = [], moves = 0, matched = 0, lock = false;
    const ml = h('b', { text: '0' });
    const cols = pairs > 15 ? 6 : pairs > 12 ? 5 : 4;
    const grid = h('div', { class: 'grid', style: `grid-template-columns:repeat(${cols},1fr);max-width:${pairs > 8 ? 340 : 380}px` });
    deck.forEach((s, i) => {
      const c = h('button', { class: 'cell', style: 'font-size:28px' });
      c.onclick = () => {
        if (lock || c.dataset.open) return;
        c.dataset.open = 1; c.textContent = s; c.style.background = 'var(--card2)';
        open.push(c);
        if (open.length === 2) {
          moves++; ml.textContent = moves;
          const [a, b] = open; open = [];
          if (a.textContent === b.textContent) {
            matched++; a.classList.add('good'); b.classList.add('good');
            if (matched === pairs) ctx.after(500, () => ctx.finish({ stars: starsDown(moves, [Infinity, Math.floor(pairs * 2.4), Math.ceil(pairs * 1.7)]), text: `Ходов: ${moves} (пар: ${pairs})` }));
          } else {
            lock = true;
            ctx.after(750, () => { for (const x of [a, b]) { delete x.dataset.open; x.textContent = ''; x.style.background = ''; } lock = false; });
          }
        }
      };
      grid.append(c);
    });
    ctx.el.append(infoLine(['Пар: ', h('b', { text: pairs })], ['Ходов: ', ml], ['3★ за ≤ ', h('b', { text: Math.ceil(pairs * 1.7) })]), h('div', { class: 'play' }, grid));
  }
});

/* ================= ЛОГИКА ================= */
GAMES.push({
  id: 'seq', name: 'Закономерности', icon: '🧠', cat: 'logic', levels: 40,
  desc: 'Найди следующее число ряда',
  rules: 'Пойми правило, по которому построен ряд, и введи следующее число. Без таймера — думай сколько нужно. 5 задач.',
  cfg(L) { return { L, count: 5 }; },
  gen(L) {
    const T = {
      arith: [1, () => { const a = rnd(1, 20), d = rnd(2, 3 + L) * (L > 5 && Math.random() < .3 ? -1 : 1); return { s: range(6).map(i => a + d * i), rule: `каждый раз ${d > 0 ? '+' : '−'}${Math.abs(d)}` }; }],
      geom: [2, () => { const a = rnd(1, 5), r = rnd(2, 3); return { s: range(6).map(i => a * r ** i), rule: `каждый раз ×${r}` }; }],
      incdiff: [4, () => { const a = rnd(1, 10), d = rnd(1, 4), dd = rnd(1, 3); const s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] + d + i * dd); return { s, rule: `разница растёт на ${dd}: +${d}, +${d + dd}, +${d + 2 * dd}…` }; }],
      alt: [5, () => { const p = rnd(1, 6), q = rnd(2, 3), m = Math.random() < .5; const s = [rnd(1, 6)]; for (let i = 0; i < 6; i++) s.push(i % 2 === 0 ? (m ? s[i] + p : s[i] * q) : (m ? s[i] * q : s[i] + p)); return { s, rule: m ? `чередуется: +${p}, ×${q}` : `чередуется: ×${q}, +${p}` }; }],
      altsub: [6, () => { const p = rnd(5, 12), q = rnd(1, p - 2); const s = [rnd(1, 20)]; for (let i = 0; i < 6; i++) s.push(i % 2 === 0 ? s[i] + p : s[i] - q); return { s, rule: `чередуется: +${p}, −${q}` }; }],
      squares: [7, () => { const st = rnd(1, 6), c = rnd(-3, 5); return { s: range(6).map(i => (i + st) ** 2 + c), rule: `квадраты чисел ${st}, ${st + 1}…${c ? (c > 0 ? ' плюс ' + c : ' минус ' + -c) : ''}` }; }],
      fib: [8, () => { const s = [rnd(1, 5), rnd(1, 6)]; for (let i = 0; i < 5; i++) s.push(s[i] + s[i + 1]); return { s, rule: 'каждое = сумма двух предыдущих' }; }],
      inter: [10, () => { const a = rnd(1, 9), d = rnd(2, 5), b = rnd(20, 40), e = rnd(1, 4); const s = range(7).map(i => i % 2 ? b - e * ((i - 1) / 2) : a + d * (i / 2)); return { s, rule: `два ряда через один: +${d} и −${e}` }; }],
      double: [11, () => { const c = rnd(-2, 3) || 1, a = rnd(1, 5); const s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] * 2 + c); return { s, rule: `×2 и ${c > 0 ? '+' : '−'}${Math.abs(c)}` }; }],
      mulinc: [12, () => { const a = rnd(1, 3), k0 = rnd(1, 2); const s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] * (k0 + i)); return { s, rule: `умножаем на ${k0}, ${k0 + 1}, ${k0 + 2}…` }; }],
      cubes: [13, () => { const st = rnd(1, 3); return { s: range(6).map(i => (i + st) ** 3), rule: 'кубы чисел' }; }],
      tri: [14, () => { const s = [rnd(1, 3), rnd(1, 3), rnd(2, 4)]; for (let i = 0; i < 4; i++) s.push(s[i] + s[i + 1] + s[i + 2]); return { s, rule: 'каждое = сумма трёх предыдущих' }; }],
      primes: [16, () => { const P = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]; const st = rnd(0, P.length - 6); return { s: P.slice(st, st + 6), rule: 'простые числа подряд' }; }],
      pronic: [17, () => { const st = rnd(1, 6); return { s: range(6).map(i => (i + st) * (i + st + 1)), rule: `n×(n+1): ${st}×${st + 1}, ${st + 1}×${st + 2}…` }; }],
      mulsub: [18, () => { const c = rnd(1, 4), a = rnd(c, c + 3); const s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] * 3 - c); return { s, rule: `×3 и −${c}` }; }],
      dbldiff: [19, () => { const a = rnd(1, 20), d = rnd(1, 3); const s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] + d * 2 ** i); return { s, rule: `разница удваивается: +${d}, +${2 * d}, +${4 * d}…` }; }],
      geodec: [20, () => { const r = rnd(2, 3), a = rnd(1, 5); return { s: range(6).map(i => a * r ** (5 - i)), rule: `каждый раз ÷${r}` }; }],
      sqdiff: [21, () => { const a = rnd(1, 15), st = rnd(1, 3); const s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] + (st + i) ** 2); return { s, rule: `прибавляем квадраты: +${st * st}, +${(st + 1) ** 2}, +${(st + 2) ** 2}…` }; }],
      intergeo: [22, () => { const a = rnd(1, 9), d = rnd(2, 6), b = rnd(1, 3); const s = range(7).map(i => i % 2 ? b * 2 ** ((i - 1) / 2) : a + d * (i / 2)); return { s, rule: `два ряда через один: +${d} и ×2` }; }],
      alt3: [24, () => { const p = rnd(1, 6), q = rnd(1, 5); const s = [rnd(q + 1, 10)]; for (let i = 0; i < 6; i++) { const k = i % 3; s.push(k === 0 ? s[i] + p : k === 1 ? s[i] * 2 : s[i] - q); } return { s, rule: `цикл из трёх: +${p}, ×2, −${q}` }; }],
      fib2: [26, () => { const s = [rnd(1, 3), rnd(1, 4)]; for (let i = 0; i < 4; i++) s.push(s[i + 1] + 2 * s[i]); return { s, rule: 'каждое = предыдущее + удвоенное предпредыдущее' }; }],
      cubem: [28, () => { const st = rnd(1, 3); return { s: range(6).map(i => (i + st) ** 3 - (i + st)), rule: 'n³ − n' }; }],
      prod: [30, () => { const s = [rnd(1, 2), rnd(2, 3)]; for (let i = 0; i < 4; i++) s.push(s[i] * s[i + 1]); return { s, rule: 'каждое = произведение двух предыдущих' }; }],
      pow2n: [32, () => { const st = rnd(0, 3); return { s: range(6).map(i => 2 ** (i + st) + i + st), rule: 'степень двойки + её номер: 2ⁿ + n' }; }],
      sumall: [34, () => { const s = [rnd(1, 5), rnd(1, 5)]; for (let i = 0; i < 4; i++) s.push(s.reduce((x, y) => x + y)); return { s, rule: 'каждое = сумма всех предыдущих' }; }],
      signalt: [36, () => { const a = rnd(1, 9), d = rnd(2, 6); return { s: range(6).map(i => (i % 2 ? -1 : 1) * (a + d * i)), rule: `знак чередуется, модуль растёт на ${d}` }; }],
      fibdiff: [38, () => { const a = rnd(1, 20), f = [1, 1]; for (let i = 0; i < 6; i++) f.push(f[i] + f[i + 1]); const o = rnd(0, 2); const s = [a]; for (let i = 0; i < 5; i++) s.push(s[i] + f[o + i]); return { s, rule: `разности — числа Фибоначчи: +${f[o]}, +${f[o + 1]}, +${f[o + 2]}…` }; }],
    };
    const avail = Object.values(T).filter(([m]) => m <= L && L - m < (L <= 15 ? 9 : 12));
    const r = pick(avail)[1]();
    const answer = r.s.pop();
    return { shown: r.s, answer, rule: r.rule };
  },
  play(ctx) {
    const { L, count } = ctx.cfg;
    let q = 0, correct = 0, cur;
    const ql = h('b'); const seqEl = h('div', { class: 'display', style: 'font-size:24px;letter-spacing:0' });
    const msg = h('div', { class: 'msg' });
    const inp = numberInput(ctx, { minus: true, maxLen: 7, onSubmit: check });
    ctx.el.append(infoLine(['Задача ', ql], ['Верно: ', h('b', { text: '' })]), h('div', { class: 'play' }, seqEl, msg, inp.disp, inp.pad));
    const cl = ctx.el.querySelector('.info span:last-child b');
    const game = this;
    function next() {
      if (q >= count) return ctx.finish({ stars: correct >= 5 ? 3 : correct === 4 ? 2 : correct === 3 ? 1 : 0, text: `Решено ${correct} из ${count}` });
      q++; ql.textContent = `${q}/${count}`; cl.textContent = correct;
      cur = game.gen(L); seqEl.textContent = cur.shown.join(',  ') + ',  ?'; msg.textContent = 'Какое число следующее?'; ctx.locked = false;
    }
    function check(v) {
      ctx.locked = true;
      if (+v === cur.answer) { correct++; msg.innerHTML = `<span style="color:var(--ok)">✓ Верно</span> — ${cur.rule}`; ctx.after(1500, next); }
      else { vib(); msg.innerHTML = `<span style="color:var(--bad)">✗ Ответ ${cur.answer}</span> — ${cur.rule}`; ctx.after(3200, next); }
    }
    next();
  }
});

GAMES.push({
  id: 'bulls', name: 'Быки и коровы', icon: '🐂', cat: 'logic', levels: 40,
  desc: 'Угадай код дедукцией',
  rules: 'Я загадал код из разных цифр. Вводи догадки. «Бык» — цифра есть и стоит на своём месте. «Корова» — цифра есть, но в другом месте. Вычисли код за минимум попыток. Чем выше уровень, тем длиннее код (до 7 цифр) и меньше попыток.',
  cfg(L) {
    if (L > 15) return L <= 22 ? { len: 5, th: [14, 11, 8] } : L <= 30 ? { len: 6, th: [22, 15, 11] } : L <= 36 ? { len: 6, th: [18, 13, 10] } : { len: 7, th: [24, 17, 13] };
    const len = L <= 5 ? 3 : L <= 11 ? 4 : 5; return { len, th: { 3: [12, 8, 6], 4: [14, 10, 7], 5: [16, 12, 9], 6: [22, 15, 11] }[len] }; },
  play(ctx) {
    const { len, th } = ctx.cfg;
    const secret = shuffle(range(10)).slice(0, len).join('');
    let cur = '', tries = 0;
    const disp = h('div', { class: 'display' });
    const hist = h('div', { class: 'hist', style: 'width:100%;max-width:340px;max-height:200px;overflow:auto' });
    const tl = h('b');
    const pad = numpad(k => {
      if (!ctx.alive) return;
      if (k === '⌫') cur = cur.slice(0, -1);
      else if (k === 'OK') { if (cur.length === len) guess(); else vib(20); return; }
      else if (cur.length < len && !cur.includes(k)) cur += k; else vib(15);
      upd();
    });
    function upd() { disp.textContent = cur.padEnd(len, '·'); tl.textContent = `${tries} из ${th[0]}`; pad.querySelectorAll('button').forEach(bt => { if (/\d/.test(bt.dataset.k)) bt.style.opacity = cur.includes(bt.dataset.k) ? .3 : 1; }); }
    function guess() {
      tries++;
      let bulls = 0, cows = 0;
      [...cur].forEach((d, i) => { if (secret[i] === d) bulls++; else if (secret.includes(d)) cows++; });
      hist.prepend(h('div', { class: 'h' }, h('span', { text: `${tries}. ${cur}`, style: 'letter-spacing:3px;font-weight:600' }), h('span', null, h('b', { text: bulls + ' Б', style: 'color:var(--ok)' }), '  ', h('b', { text: cows + ' К', style: 'color:var(--star)' }))));
      cur = ''; upd();
      if (bulls === len) return ctx.after(500, () => ctx.finish({ stars: starsDown(tries, th), text: `Код ${secret} разгадан за ${tries} попыт.` }));
      if (tries >= th[0]) return ctx.after(500, () => ctx.finish({ stars: 0, text: `Попытки кончились. Код был ${secret}` }));
    }
    ctx.el.append(infoLine([`Код из ${len} разных цифр`], ['Попыток: ', tl]), h('div', { class: 'play' }, disp, pad, hist));
    upd();
  }
});

GAMES.push({
  id: 'ops', name: 'Расставь знаки', icon: '±', cat: 'logic', levels: 40,
  desc: 'Подбери знаки, чтобы равенство стало верным',
  rules: 'Нажимай на кружки между числами, чтобы менять знак (+ − × ÷). Сначала выполняются × и ÷, потом + и −. Подходит любое верное решение.',
  cfg(L) { return L <= 15 ? { c: L <= 4 ? 3 : L <= 10 ? 4 : 5, maxN: L <= 6 ? 9 : 12, div: L >= 8, count: 5, rmax: 150 } : { c: L <= 25 ? 5 : L <= 33 ? 6 : 7, maxN: L <= 25 ? 15 : 20, div: true, count: 5, rmax: L <= 25 ? 200 : 300 }; },
  evalE(nums, ops) {
    const t = [nums[0]], o = [];
    for (let i = 0; i < ops.length; i++) {
      if (ops[i] === '×') t[t.length - 1] *= nums[i + 1];
      else if (ops[i] === '÷') t[t.length - 1] /= nums[i + 1];
      else { t.push(nums[i + 1]); o.push(ops[i]); }
    }
    let r = t[0]; o.forEach((op, i) => r = op === '+' ? r + t[i + 1] : r - t[i + 1]);
    return r;
  },
  play(ctx) {
    const { c, maxN, div, count, rmax = 150 } = ctx.cfg;
    const OPS = div ? ['+', '−', '×', '÷'] : ['+', '−', '×'];
    const game = this;
    let q = 0, solved = 0, mistakes = 0, cur, user;
    const ql = h('b'); const box = h('div', { class: 'row', style: 'flex-wrap:wrap;justify-content:center;gap:6px;font-size:28px;font-weight:700;min-height:60px' });
    const msg = h('div', { class: 'msg' });
    const checkB = h('button', { class: 'btn primary', text: 'Проверить', onclick: check });
    const skipB = h('button', { class: 'btn', text: 'Сдаться', onclick: skip });
    ctx.el.append(infoLine(['Задача ', ql], ['Ошибок: ', h('b', { text: '0' })]), h('div', { class: 'play' }, h('div', { class: 'msg', text: 'Сначала × и ÷, потом + и −' }), box, msg, h('div', { class: 'row' }, skipB, checkB)));
    const el = ctx.el.querySelector('.info span:last-child b');
    function gen() {
      for (; ;) {
        const nums = range(c).map(() => rnd(1, maxN)), ops = range(c - 1).map(() => pick(OPS));
        const r = game.evalE(nums, ops);
        if (Number.isInteger(r) && r >= 0 && r <= rmax && !(ops.includes('÷') && nums.some((n, i) => ops[i - 1] === '÷' && n === 1))) return { nums, ops, r };
      }
    }
    function next() {
      if (q >= count) return ctx.finish({ stars: solved === count && mistakes <= 1 ? 3 : solved >= 4 ? 2 : solved >= 3 ? 1 : 0, text: `Решено ${solved} из ${count}, ошибок ${mistakes}` });
      q++; ql.textContent = `${q}/${count}`; cur = gen(); user = Array(c - 1).fill(null); msg.textContent = ''; ctx.locked = false; draw();
    }
    function draw() {
      box.innerHTML = '';
      cur.nums.forEach((n, i) => {
        box.append(h('span', { text: n }));
        if (i < c - 1) box.append(h('button', { class: 'btn', style: 'width:46px;height:46px;padding:0;border-radius:50%;font-size:22px;background:var(--card2)', text: user[i] || '?', onclick: () => { if (ctx.locked) return; user[i] = OPS[(OPS.indexOf(user[i]) + 1) % OPS.length]; draw(); } }));
      });
      box.append(h('span', { text: '= ' + cur.r, style: 'color:var(--accent)' }));
    }
    function check() {
      if (ctx.locked) return;
      if (user.includes(null)) { msg.textContent = 'Заполни все знаки'; return; }
      const r = game.evalE(cur.nums, user);
      if (Math.abs(r - cur.r) < 1e-9) { solved++; ctx.locked = true; msg.innerHTML = '<span style="color:var(--ok)">✓ Верно!</span>'; ctx.after(900, next); }
      else { mistakes++; el.textContent = mistakes; vib(); msg.innerHTML = `<span style="color:var(--bad)">Получается ${Math.round(r * 100) / 100}, а нужно ${cur.r}</span>`; }
    }
    function skip() { if (ctx.locked) return; ctx.locked = true; user = cur.ops.slice(); draw(); msg.textContent = 'Одно из решений'; ctx.after(2200, next); }
    next();
  }
});

GAMES.push({
  id: 'sudoku', name: 'Судоку', icon: '🔳', cat: 'logic', levels: 40,
  desc: 'От 4×4 до 9×9',
  rules: 'Заполни поле так, чтобы в каждой строке, столбце и блоке каждая цифра встречалась один раз. Выбери клетку, потом цифру. Ошибки подсвечиваются. С 21 уровня — диагональное судоку: на обеих диагоналях (подсвечены) цифры тоже не повторяются. С 31 уровня можно ошибиться не больше 2 раз.',
  cfg(L) {
    if (L > 15) return L <= 20 ? { size: 9, holes: 55 + (L - 15) } : L <= 30 ? { size: 9, holes: 46 + Math.floor((L - 21) * 1.5), diag: true } : { size: 9, holes: 58 + Math.floor((L - 31) / 2), diag: true, strict: true };
    return L <= 4 ? { size: 4, holes: 6 + L } : L <= 9 ? { size: 6, holes: 14 + (L - 5) * 2 } : { size: 9, holes: 40 + (L - 10) * 3 }; },
  generate(size, holes, diag) {
    const [br, bc] = size === 4 ? [2, 2] : size === 6 ? [2, 3] : [3, 3];
    const N = size * size;
    const can = (g, i, v) => { const r = Math.floor(i / size), c = i % size; for (let k = 0; k < size; k++) if (g[r * size + k] === v || g[k * size + c] === v) return false; const r0 = r - r % br, c0 = c - c % bc; for (let a = 0; a < br; a++) for (let b = 0; b < bc; b++) if (g[(r0 + a) * size + c0 + b] === v) return false;
      if (diag) { if (r === c) for (let k = 0; k < size; k++) if (g[k * size + k] === v) return false; if (r + c === size - 1) for (let k = 0; k < size; k++) if (g[k * size + size - 1 - k] === v) return false; }
      return true; };
    const fill = g => { const i = g.indexOf(0); if (i < 0) return true; for (const v of shuffle(range(size).map(x => x + 1))) if (can(g, i, v)) { g[i] = v; if (fill(g)) return true; g[i] = 0; } return false; };
    const count = (g, lim) => {
      let best = -1, bc2 = null;
      for (let i = 0; i < N; i++) if (!g[i]) { const cs = []; for (let v = 1; v <= size; v++) if (can(g, i, v)) cs.push(v); if (!cs.length) return 0; if (!bc2 || cs.length < bc2.length) { best = i; bc2 = cs; if (cs.length === 1) break; } }
      if (best < 0) return 1;
      let n = 0; for (const v of bc2) { g[best] = v; n += count(g, lim - n); if (n >= lim) break; } g[best] = 0; return n;
    };
    const sol = Array(N).fill(0); fill(sol);
    const puz = sol.slice(); let removed = 0;
    for (const i of shuffle(range(N))) { if (removed >= holes) break; const v = puz[i]; puz[i] = 0; if (count(puz.slice(), 2) === 1) removed++; else puz[i] = v; }
    return { sol, puz, br, bc };
  },
  play(ctx) {
    const { size, holes, diag, strict } = ctx.cfg;
    const { sol, puz, br, bc } = this.generate(size, holes, diag);
    const g = puz.slice(); let sel = -1, mistakes = 0;
    const ml = h('b', { text: 0 }), left = h('b');
    const board = h('div', { class: 'sudoku', style: `grid-template-columns:repeat(${size},1fr)` });
    const cells = g.map((v, i) => { const c = h('div', { class: 'sc' }); c.onclick = () => { sel = i; draw(); }; board.append(c); return c; });
    const nums = h('div', { class: 'numrow' }, ...range(size).map(k => h('button', { class: 'btn', text: k + 1, onclick: () => put(k + 1) })), h('button', { class: 'btn', text: '⌫', onclick: () => put(0) }));
    function put(v) {
      if (sel < 0 || puz[sel] || !ctx.alive) return;
      g[sel] = v;
      if (v && v !== sol[sel]) { mistakes++; ml.textContent = mistakes; vib(); const s = sel; draw(); cells[s].classList.add('err'); ctx.after(700, () => { if (g[s] === v) { g[s] = 0; draw(); } });
        if (strict && mistakes >= 3) ctx.after(800, () => ctx.finish({ stars: 0, text: '3 ошибки — на этом уровне можно не больше 2' }));
        return; }
      draw();
      if (g.every((x, i) => x === sol[i])) ctx.after(400, () => ctx.finish({ stars: strict ? 3 - mistakes : mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1, text: `Ошибок: ${mistakes}` }));
    }
    function draw() {
      const sv = sel >= 0 ? g[sel] : 0, sr = Math.floor(sel / size), sc = sel % size;
      left.textContent = g.filter(x => !x).length;
      cells.forEach((c, i) => {
        const r = Math.floor(i / size), cc = i % size;
        c.className = 'sc' + (puz[i] ? ' given' : ' user') + ((cc + 1) % bc === 0 && cc < size - 1 ? ' br' : '') + ((r + 1) % br === 0 && r < size - 1 ? ' bb' : '')
          + (diag && (r === cc || r + cc === size - 1) ? ' dg' : '') + (i === sel ? ' sel' : (sv && g[i] === sv) || (sel >= 0 && (r === sr || cc === sc)) ? ' same' : '');
        c.textContent = g[i] || '';
        c.style.fontSize = size === 9 ? '17px' : '22px';
      });
    }
    ctx.el.append(infoLine(['Пустых: ', left], ['Ошибок: ', ml]), h('div', { class: 'play' }, board, nums));
    draw();
  }
});

/* ================= СЧЁТ ================= */
GAMES.push({
  id: 'arith', name: 'Устный счёт', icon: '➗', cat: 'math', levels: 40, timed: true,
  desc: 'Реши как можно больше за минуту',
  rules: 'Решай примеры в уме. Верный ответ засчитывается сразу. «Пропуск» — если застрял. Уровни: сложение → таблица умножения → двузначные числа → выражения со скобками. С 16 уровня — двузначное умножение, квадраты, проценты и длинные выражения.',
  cfg(L) { return { L, time: 60, targets: L <= 6 ? [10, 15, 20] : L <= 11 ? [8, 12, 16] : L <= 15 ? [6, 9, 12] : L <= 20 ? [5, 7, 9] : L <= 30 ? [4, 6, 8] : [3, 5, 7] }; },
  gen(L) {
    const t = L <= 15 ? Math.ceil(L / 3) : 5 + Math.ceil((L - 15) / 5);
    const add = (m) => { const a = rnd(2, m), b = rnd(2, m); return Math.random() < .5 ? [`${a} + ${b}`, a + b] : [`${Math.max(a, b)} − ${Math.min(a, b)}`, Math.abs(a - b)]; };
    const mul = (m, n = m) => { const a = rnd(2, m), b = rnd(2, n); return [`${a} × ${b}`, a * b]; };
    const dv = (m) => { const a = rnd(2, m), b = rnd(2, m); return [`${a * b} ÷ ${a}`, b]; };
    const kinds = [
      null,
      () => add(10 + L * 8),
      () => pick([() => add(99), () => mul(9)])(),
      () => pick([() => add(200), () => mul(12), () => dv(10)])(),
      () => pick([() => { const a = rnd(12, 99), b = rnd(3, 9); return [`${a} × ${b}`, a * b]; }, () => add(999), () => dv(12)])(),
      () => pick([
        () => { const a = rnd(2, 12), b = rnd(2, 12), c = rnd(2, 40); return Math.random() < .5 || a * b <= c ? [`${a} × ${b} + ${c}`, a * b + c] : [`${a} × ${b} − ${c}`, a * b - c]; },
        () => { const a = rnd(11, 25), b = rnd(11, 19); return [`${a} × ${b}`, a * b]; },
        () => { const a = rnd(2, 15), b = rnd(2, 15), c = rnd(2, 9); return [`(${a} + ${b}) × ${c}`, (a + b) * c]; },
        () => { const p = pick([10, 20, 25, 50, 15]), n = pick([40, 60, 80, 120, 200, 240]); return (p * n) % 100 ? [`50% от ${n}`, n / 2] : [`${p}% от ${n}`, p * n / 100]; },
      ])(),
      () => pick([
        () => { const a = rnd(21, 99), b = rnd(6, 9); return [`${a} × ${b}`, a * b]; },
        () => { const a = rnd(11, 25); return [`${a}²`, a * a]; },
        () => { const a = rnd(100, 999), b = rnd(100, 999); return [`${a} + ${b}`, a + b]; },
        () => { const b = rnd(3, 9), q = rnd(12, 99); return [`${b * q} ÷ ${b}`, q]; },
      ])(),
      () => pick([
        () => { const a = rnd(11, 49), b = rnd(11, 29); return [`${a} × ${b}`, a * b]; },
        () => { const a = rnd(500, 1999), b = rnd(100, 499); return [`${a} − ${b}`, a - b]; },
        () => { const p = pick([5, 15, 30, 35, 45, 60, 75]), n = pick([20, 40, 60, 80, 120, 140, 160, 180, 220, 260, 300]); return (p * n) % 100 ? [`10% от ${n}`, n / 10] : [`${p}% от ${n}`, p * n / 100]; },
        () => { const a = rnd(5, 15), b = rnd(5, 15), c = rnd(2, 9), d = rnd(2, 9); return [`${a} × ${b} + ${c} × ${d}`, a * b + c * d]; },
      ])(),
      () => pick([
        () => { const a = rnd(101, 999), b = rnd(3, 9); return [`${a} × ${b}`, a * b]; },
        () => { const a = rnd(5, 20), b = rnd(5, 20), c = rnd(8, 15), d = rnd(1, 7); return [`(${a} + ${b}) × (${c} − ${d})`, (a + b) * (c - d)]; },
        () => { const a = rnd(1000, 9999), b = rnd(100, 999); return [`${a} − ${b}`, a - b]; },
        () => { const a = rnd(26, 40); return [`${a}²`, a * a]; },
      ])(),
      () => pick([
        () => { const a = rnd(35, 99), b = rnd(11, 39); return [`${a} × ${b}`, a * b]; },
        () => { const a = rnd(11, 30), b = rnd(2, a - 1); return [`${a}² − ${b}²`, a * a - b * b]; },
        () => { const b = rnd(11, 25), q = rnd(11, 60); return [`${b * q} ÷ ${b}`, q]; },
        () => { const p = pick([12, 15, 35, 45, 65, 85]), n = pick([200, 300, 400, 600, 800]); return [`${p}% от ${n}`, p * n / 100]; },
      ])(),
      () => pick([
        () => { const a = rnd(11, 39), b = rnd(11, 39), c = rnd(11, 29), d = rnd(2, 9), v = a * b - c * d; return v >= 0 ? [`${a} × ${b} − ${c} × ${d}`, v] : [`${a} × ${b} + ${c} × ${d}`, a * b + c * d]; },
        () => { const a = rnd(41, 99); return [`${a}²`, a * a]; },
        () => { const a = rnd(101, 999), b = rnd(11, 19); return [`${a} × ${b}`, a * b]; },
        () => { const a = rnd(15, 60), b = rnd(15, 60), c = rnd(6, 19), d = rnd(10, 99); return [`(${a} + ${b}) × ${c} − ${d}`, (a + b) * c - d]; },
      ])(),
    ];
    return kinds[t]();
  },
  play(ctx) {
    const { L, time, targets, count } = ctx.cfg;
    let correct = 0, skipped = 0, n = 0, cur;
    const ex = h('div', { class: 'display', style: 'font-size:36px' });
    const cl = h('b', { text: 0 });
    let val = '';
    const disp = h('div', { class: 'display', style: 'color:var(--accent)', text: '_' });
    const pad = numpad(k => {
      if (!ctx.alive) return;
      if (k === '⌫') val = val.slice(0, -1); else if (k === 'OK') { if (val) { if (+val !== cur[1]) { vib(); flash(disp, 'bad'); disp.style.color = 'var(--bad)'; ctx.after(300, () => disp.style.color = 'var(--accent)'); val = ''; } } }
      else if (val.length < 6) val += k;
      disp.textContent = val || '_';
      if (val && +val === cur[1]) { correct++; cl.textContent = correct; ctx.after(120, next); }
    });
    const skipB = h('button', { class: 'btn small', text: 'Пропуск →', onclick: () => { if (!ctx.alive) return; skipped++; vib(20); next(); } });
    let timerPart;
    if (time) { const cd = countdown(ctx, time, () => ctx.finish({ stars: starsUp(correct, targets), text: `Решено: ${correct}, пропущено: ${skipped}` })); ctx.el.append(cd.el); timerPart = ['Время: ', cd.lbl]; }
    else { const sw = stopwatch(ctx); timerPart = ['Время: ', sw.lbl]; }
    const prog = h('b');
    ctx.el.append(h('div', { style: 'height:8px' }), infoLine(['Решено: ', cl], count ? ['Пример ', prog] : time ? ['3★ = ', h('b', { text: targets[2] })] : '', timerPart),
      h('div', { class: 'play' }, ex, disp, pad, skipB));
    function next() {
      if (count && n >= count) return ctx.finish({ stars: 3, text: `Решено: ${correct} из ${count}` });
      n++; if (prog) prog.textContent = `${n}/${count}`;
      let c; do c = G('arith').gen(L); while (cur && c[0] === cur[0]);
      cur = c; ex.textContent = cur[0] + ' = ?'; val = ''; disp.textContent = '_';
    }
    next();
  }
});

GAMES.push({
  id: 'chain', name: 'Цепочка', icon: '⛓', cat: 'math', levels: 40,
  desc: 'Считай в уме по шагам',
  rules: 'Сначала покажут стартовое число, затем по одной операции. Держи результат в голове и в конце введи итог. С 16 уровня шагов больше и они быстрее, с 22 появляются ×5 и ÷5, с 28 — ×4. 3 раунда.',
  cfg(L) { return L <= 15 ? { L, steps: 3 + Math.floor(L / 2), show: Math.max(1100, 2200 - L * 70), rounds: 3 } : { L, steps: 10 + Math.floor((L - 15) / 3), show: Math.max(800, 1150 - (L - 15) * 14), rounds: 3 }; },
  play(ctx) {
    const { L, steps, show, rounds } = ctx.cfg;
    let round = 0, correct = 0, answer;
    const big = h('div', { class: 'huge', style: 'font-size:48px' }); const msg = h('div', { class: 'msg' });
    const rl = h('b');
    const inp = numberInput(ctx, { maxLen: 6, onSubmit: check });
    const inputBox = h('div', { class: 'play', style: 'display:none;width:100%' }, inp.disp, inp.pad);
    ctx.el.append(infoLine(['Раунд ', rl], ['Шагов: ', h('b', { text: steps })]), h('div', { class: 'play' }, msg, big, inputBox));
    function next() {
      if (round >= rounds) return ctx.finish({ stars: correct, text: `Верно ${correct} из ${rounds}` });
      round++; rl.textContent = `${round}/${rounds}`; inputBox.style.display = 'none';
      const R = Math.min(L, 30);
      let v = rnd(2, 12 + R); const start = v; const list = [];
      for (let i = 0; i < steps; i++) {
        const o = [];
        o.push(() => { const k = rnd(2, 6 + R); v += k; return '+ ' + k; });
        if (v > 3) o.push(() => { const k = rnd(1, Math.min(v - 1, 6 + R)); v -= k; return '− ' + k; });
        if (v <= 25) o.push(() => { v *= 2; return '× 2'; });
        if (v <= 12 && L > 4) o.push(() => { v *= 3; return '× 3'; });
        if (v % 2 === 0 && v > 2) o.push(() => { v /= 2; return '÷ 2'; });
        if (v % 3 === 0 && v > 5 && L > 6) o.push(() => { v /= 3; return '÷ 3'; });
        if (v <= 20 && L > 21) o.push(() => { v *= 5; return '× 5'; });
        if (v % 5 === 0 && v > 5 && L > 21) o.push(() => { v /= 5; return '÷ 5'; });
        if (v <= 15 && L > 27) o.push(() => { v *= 4; return '× 4'; });
        list.push(pick(o)());
      }
      answer = v;
      msg.textContent = 'Начни с числа'; big.textContent = start;
      let i = 0;
      const step = () => {
        if (i >= list.length) { big.textContent = '= ?'; msg.textContent = 'Сколько получилось?'; inputBox.style.display = ''; inp.clear(); return; }
        msg.textContent = `Шаг ${i + 1} из ${list.length}`; big.textContent = list[i++];
        ctx.after(show, () => { big.textContent = ''; ctx.after(200, step); });
      };
      ctx.after(1600, () => { big.textContent = ''; ctx.after(250, step); });
    }
    function check(v) {
      inputBox.style.display = 'none';
      if (+v === answer) { correct++; msg.textContent = '✓ Верно'; big.textContent = answer; }
      else { vib(); msg.textContent = '✗ Правильно:'; big.textContent = answer; }
      ctx.after(1400, next);
    }
    next();
  }
});

GAMES.push({
  id: 'compare', name: 'Что больше?', icon: '⚖', cat: 'math', levels: 40, timed: true,
  desc: 'Быстро сравни два выражения',
  rules: 'Слева и справа выражения. Нажми на то, значение которого больше. Ошибка отнимает очко. 45 секунд. С 16 уровня выражения сложнее, а значения всё ближе друг к другу.',
  cfg(L) { return { L, time: 45, targets: L <= 15 ? [10, 16, 22] : L <= 25 ? [9, 14, 19] : [8, 12, 16] }; },
  play(ctx) {
    const { L, time, targets } = ctx.cfg;
    let score = 0, cur;
    const sl = h('b', { text: 0 });
    const pool = (() => {
      const t = Math.ceil(L / 3);
      const f = [
        () => { const a = rnd(2, 30), b = rnd(2, 30); return [`${a} + ${b}`, a + b]; },
        () => { const a = rnd(2, 9), b = rnd(2, 9); return [`${a} × ${b}`, a * b]; },
        () => { const a = rnd(20, 99), b = rnd(2, 19); return [`${a} − ${b}`, a - b]; },
        () => { const a = rnd(2, 12), b = rnd(2, 12), c = rnd(1, 20); return [`${a} × ${b} − ${c}`, a * b - c]; },
        () => { const a = rnd(2, 6), b = rnd(2, 4); return [`${a}${'⁰¹²³⁴'[b]}`, a ** b]; },
        () => { const b = rnd(2, 9), a = b * rnd(2, 12); return [`${a} ÷ ${b}`, a / b]; },
        () => { const a = rnd(11, 30), b = rnd(3, 9); return [`${a} × ${b}`, a * b]; },
        () => { const a = rnd(11, 25), b = rnd(11, 19); return [`${a} × ${b}`, a * b]; },
        () => { const a = rnd(11, 22); return [`${a}²`, a * a]; },
        () => { const a = rnd(2, 15), b = rnd(2, 15), c = rnd(2, 9); return [`(${a} + ${b}) × ${c}`, (a + b) * c]; },
        () => { const a = rnd(3, 12), b = rnd(3, 12), c = rnd(2, 9), d = rnd(2, 9); return [`${a}×${b} + ${c}×${d}`, a * b + c * d]; },
        () => { const a = rnd(2, 5), b = rnd(3, 5); return [`${a}${'⁰¹²³⁴⁵'[b]}`, a ** b]; },
      ];
      return f.slice(0, Math.min(f.length, 1 + t + 1));
    })();
    const L1 = h('button', { class: 'btn', style: 'font-size:22px;padding:30px 4px' }), R1 = h('button', { class: 'btn', style: 'font-size:22px;padding:30px 4px' });
    function next() {
      const gap = L <= 15 ? Math.max(6, 40 - L * 2.5) : Math.max(1, 6 - Math.floor((L - 15) / 5));
      let a, b; do { const ga = pick(pool), gb = L > 15 && Math.random() < .5 ? ga : pick(pool); a = ga(); b = gb(); } while (a[1] === b[1] || Math.abs(a[1] - b[1]) > gap);
      cur = [a, b]; L1.textContent = a[0]; R1.textContent = b[0];
    }
    const ans = side => { if (!ctx.alive) return; const ok = side ? cur[1][1] > cur[0][1] : cur[0][1] > cur[1][1]; if (ok) score++; else { score = Math.max(0, score - 1); vib(); } flash(side ? R1 : L1, ok ? 'ok' : 'bad', 200); sl.textContent = score; next(); };
    L1.onclick = () => ans(0); R1.onclick = () => ans(1);
    const cd = countdown(ctx, time, () => ctx.finish({ stars: starsUp(score, targets), text: `Очков: ${score}` }));
    ctx.el.append(cd.el, h('div', { style: 'height:8px' }), infoLine(['Очков: ', sl], ['3★ = ', h('b', { text: targets[2] })], ['', cd.lbl]),
      h('div', { class: 'play' }, h('div', { class: 'msg', text: 'Где значение больше?' }), h('div', { class: 'choices' }, L1, R1)));
    next();
  }
});

/* ================= ВНИМАНИЕ ================= */
GAMES.push({
  id: 'stroop', name: 'Струп', icon: '🎨', cat: 'attention', levels: 40, timed: true,
  desc: 'Цвет против смысла слова',
  rules: 'Слово написано цветом, который не совпадает со смыслом. Обычно нажимай ЦВЕТ БУКВ, а не то, что написано. С 6 уровня сверху появляется правило: «ЦВЕТ» или «СЛОВО» — следи за ним! С 11 уровня кнопки перемешиваются. С 16 правило меняется чаще, с 26 надписи на кнопках раскрашены обманными цветами, с 31 цветов больше.',
  cfg(L) {
    if (L > 15) return { colors: L <= 30 ? 6 : L <= 35 ? 7 : 8, sw: true, swp: 0.5, shuf: true, inkBtn: L >= 26, time: 45, targets: [[10, 14, 19], [9, 13, 18], [9, 13, 17], [8, 12, 16], [8, 11, 15]][Math.floor((L - 16) / 5)] };
    return { colors: L <= 5 ? 4 : L <= 10 ? 5 : 6, sw: L >= 6, shuf: L >= 11, time: 45, targets: L <= 5 ? [14, 20, 26] : L <= 10 ? [12, 17, 22] : [10, 14, 19] }; },
  play(ctx) {
    const { colors, sw, shuf, time, targets, swp = 0.35, inkBtn } = ctx.cfg;
    const C = [['КРАСНЫЙ', '#ff5a5a'], ['СИНИЙ', '#4f8cff'], ['ЗЕЛЁНЫЙ', '#3ccf6e'], ['ЖЁЛТЫЙ', '#ffd23f'], ['ФИОЛЕТ', '#b072ff'], ['ОРАНЖ', '#ff9a3c'], ['РОЗОВЫЙ', '#ff6fcf'], ['ГОЛУБОЙ', '#56d9f5']].slice(0, colors);
    let score = 0, word, ink, rule = 'ЦВЕТ', order = range(colors);
    const sl = h('b', { text: 0 }); const wEl = h('div', { class: 'word' }); const rEl = h('div', { class: 'tag', style: 'font-size:16px;padding:6px 14px' });
    const btns = h('div', { class: 'choices' });
    function next() {
      word = rnd(0, colors - 1); ink = Math.random() < .8 ? (word + rnd(1, colors - 1)) % colors : word;
      if (sw) rule = Math.random() < swp ? 'СЛОВО' : 'ЦВЕТ';
      rEl.textContent = rule === 'ЦВЕТ' ? 'Нажми ЦВЕТ букв' : 'Нажми то, что НАПИСАНО';
      rEl.style.background = rule === 'ЦВЕТ' ? 'var(--card2)' : '#5a3a12';
      wEl.textContent = C[word][0]; wEl.style.color = C[ink][1];
      if (shuf) order = shuffle(order);
      btns.innerHTML = '';
      order.forEach(i => btns.append(h('button', { class: 'btn', text: C[i][0], style: inkBtn ? `color:${C[(i + rnd(1, colors - 1)) % colors][1]}` : null, onclick: () => ans(i) })));
    }
    function ans(i) { if (!ctx.alive) return; const need = rule === 'ЦВЕТ' ? ink : word; if (i === need) score++; else { score = Math.max(0, score - 1); vib(); } sl.textContent = score; next(); }
    const cd = countdown(ctx, time, () => ctx.finish({ stars: starsUp(score, targets), text: `Очков: ${score}` }));
    ctx.el.append(cd.el, h('div', { style: 'height:8px' }), infoLine(['Очков: ', sl], ['3★ = ', h('b', { text: targets[2] })], ['', cd.lbl]),
      h('div', { class: 'play' }, rEl, wEl, btns));
    next();
  }
});

GAMES.push({
  id: 'schulte', name: 'Таблицы Шульте', icon: '🔟', cat: 'attention', levels: 40,
  desc: 'Найди числа по порядку',
  rules: 'Нажимай числа по порядку как можно быстрее, стараясь смотреть в центр таблицы (тренирует периферийное зрение). На уровнях 5, 8, 11, 14… — в обратном порядке. На 9, 12, 15… — таблица перемешивается после каждого нажатия. С 16 уровня таблицы растут до 9×9, а на уровнях 16, 19, 22… — таблица Горбова: по очереди чёрные числа по возрастанию и красные по убыванию (1 чёрное, самое большое красное, 2 чёрное…). Ошибка = +1 с.',
  cfg(L) {
    if (L > 15) { const m = L % 3; return { n: L <= 22 ? 7 : L <= 31 ? 8 : 9, rev: m === 2, shuf: m === 0, gorbov: m === 1, rounds: 1 }; }
    const n = [3, 3, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 7, 7, 7][L - 1]; return { n, rev: L >= 5 && L % 3 === 2, shuf: L >= 9 && L % 3 === 0, rounds: 1 };
  },
  play(ctx) {
    const { n, rev, shuf, gorbov, rounds } = ctx.cfg;
    const N = n * n, RED = '#ff6b6b'; let round = 0, pos, order, items;
    const sw = stopwatch(ctx);
    const nl = h('b'); const rl = h('b');
    const fs = n > 7 ? 15 : n > 5 ? 17 : 22;
    const grid = h('div', { class: 'grid', style: `grid-template-columns:repeat(${n},1fr);gap:${n > 7 ? 3 : 4}px` });
    const k3 = 0.8 + (shuf ? 0.5 : 0) + (gorbov ? 0.6 : 0), k2 = 1.4 + (shuf ? 0.6 : 0) + (gorbov ? 0.8 : 0);
    const t3 = N * k3 * rounds * 1000, t2 = N * k2 * rounds * 1000;
    const mode = rev ? 'Обратный порядок' : gorbov ? 'Чёрные ↑ / красные ↓' : '';
    ctx.el.append(infoLine(['Найди: ', nl], rounds > 1 ? ['Таблица ', rl] : (mode ? h('b', { text: mode, style: 'color:var(--star)' }) : ''), ['', sw.lbl]),
      h('div', { class: 'play' }, grid, h('div', { class: 'kbd', text: `3★ быстрее ${fmtTime(t3)}` })));
    function draw() {
      grid.innerHTML = '';
      items.forEach(it => grid.append(h('button', { class: 'cell', style: `font-size:${fs}px;border-radius:8px${it.red ? ';color:' + RED : ''}`, text: it.v, onclick: e => tap(it, e.currentTarget) })));
    }
    function showNext() { const it = order[pos]; nl.textContent = it ? it.v : ''; nl.style.color = it && it.red ? RED : ''; }
    function startRound() {
      round++; rl.textContent = `${round}/${rounds}`;
      if (gorbov) {
        const B = Math.ceil(N / 2), R = N - B;
        const bl = range(B).map(i => ({ v: i + 1 })), rd = range(R).map(i => ({ v: i + 1, red: true }));
        items = shuffle(bl.concat(rd)); order = [];
        for (let i = 0; i < B; i++) { order.push(bl[i]); if (i < R) order.push(rd[R - 1 - i]); }
      } else {
        const all = range(N).map(i => ({ v: i + 1 }));
        items = shuffle(all); order = rev ? all.slice().reverse() : all;
      }
      pos = 0; showNext(); draw();
    }
    function tap(it, el) {
      if (!ctx.alive) return;
      if (it !== order[pos]) { sw.penalize(1000); vib(); flash(el, 'badc', 250); return; }
      pos++; showNext();
      if (shuf) { items = shuffle(items); draw(); } else el.classList.add('dim');
      if (pos >= N) {
        if (round < rounds) return startRound();
        const ms = sw.ms; ctx.finish({ stars: ms <= t3 ? 3 : ms <= t2 ? 2 : 1, text: `Время: ${fmtTime(ms)}`, time: ms });
      }
    }
    startRound();
  }
});

GAMES.push({
  id: 'odd', name: 'Найди лишнее', icon: '🔍', cat: 'attention', levels: 40, timed: true,
  desc: 'Отыщи один отличающийся символ',
  rules: 'Все символы одинаковые, кроме одного. Найди его как можно быстрее. Чем выше уровень, тем больше поле и тем похожее символы. С 16 уровня — поле до 11×11 и почти неотличимые символы. Ошибка отнимает 2 секунды.',
  cfg(L) { return L <= 15 ? { n: Math.min(8, 4 + Math.floor((L - 1) / 3)), tier: L <= 5 ? 0 : L <= 10 ? 1 : 2, time: 40, targets: [5, 8, 11] } : { n: Math.min(11, 8 + Math.floor((L - 16) / 6)), tier: L <= 25 ? 3 : 4, time: 40, targets: L <= 27 ? [5, 8, 11] : [4, 7, 10] }; },
  play(ctx) {
    const { n, tier, time, targets } = ctx.cfg;
    const P = [
      [['O', 'Q'], ['E', 'F'], ['P', 'R'], ['C', 'G'], ['ш', 'щ'], ['6', '8'], ['🙂', '🙃'], ['▲', '▼']],
      [['b', 'd'], ['p', 'q'], ['М', 'Н'], ['И', 'Й'], ['3', '8'], ['Ж', 'Х'], ['😀', '😃'], ['◐', '◑']],
      [['l', 'I'], ['O', '0'], ['n', 'h'], ['Ш', 'Щ'], ['е', 'ё'], ['5', 'S'], ['ь', 'ъ'], ['😐', '😑']],
      [['8', 'B'], ['U', 'V'], ['G', 'C'], ['Е', 'Ё'], ['п', 'л'], ['2', 'Z'], ['ы', 'ь'], ['🙂', '😊']],
      [['rn', 'm'], ['cl', 'd'], ['vv', 'w'], ['VV', 'W'], ['nn', 'm'], ['ri', 'n'], ['0O', 'O0'], ['69', '96']],
    ][tier];
    const fs = Math.round((n > 8 ? 14 : n > 6 ? 18 : 22) * (tier === 4 ? 0.85 : 1));
    let found = 0;
    const fl = h('b', { text: 0 });
    const grid = h('div', { class: 'grid', style: `grid-template-columns:repeat(${n},1fr);gap:4px` });
    const cd = countdown(ctx, time, () => ctx.finish({ stars: starsUp(found, targets), text: `Найдено: ${found}` }));
    function next() {
      const [a, b] = shuffle(pick(P)); const odd = rnd(0, n * n - 1);
      grid.innerHTML = '';
      range(n * n).forEach(i => grid.append(h('button', { class: 'cell', style: `font-size:${fs}px;border-radius:8px;padding:0`, text: i === odd ? b : a, onclick: e => { if (!ctx.alive) return; if (i === odd) { found++; fl.textContent = found; next(); } else { cd.penalize(2000); vib(); flash(e.currentTarget, 'badc', 250); } } })));
    }
    ctx.el.append(cd.el, h('div', { style: 'height:8px' }), infoLine(['Найдено: ', fl], ['3★ = ', h('b', { text: targets[2] })], ['', cd.lbl]), h('div', { class: 'play' }, grid));
    next();
  }
});

GAMES.push({
  id: 'gonogo', name: 'Стоп-сигнал', icon: '🚦', cat: 'attention', levels: 40, timed: true,
  desc: 'Реагируй быстро, но не на всё',
  rules: 'Появляются фигуры. Жми на экран, когда видишь ЗЕЛЁНЫЙ КРУГ. На всё остальное — не жми! На высоких уровнях появляются обманки: зелёный квадрат, синий круг. С 21 уровня — зелёное кольцо и скруглённый квадрат, с 26 зелёных кругов больше, так что рука привыкает жать. Тренирует контроль импульсов (полная противоположность ленте шортсов).',
  cfg(L) { return L <= 15 ? { trials: 30, show: Math.max(550, 1100 - L * 35), lures: L >= 4, lures2: L >= 9 } : { trials: L <= 30 ? 30 : 40, show: Math.max(380, 575 - (L - 15) * 8), lures: true, lures2: true, lures3: L >= 21, goP: L >= 26 ? 0.75 : 0.65 }; },
  play(ctx) {
    const { trials, show, lures, lures2, lures3, goP = 0.65 } = ctx.cfg;
    let i = 0, hit = 0, miss = 0, fa = 0, cr = 0, isGo = false, pressed = false, rts = [], t0 = 0, active = false;
    const shape = h('div', { style: 'width:140px;height:140px;transition:none' });
    // зона нажатия — весь экран под заголовком
    const zone = h('div', { style: 'width:100%;height:calc(100vh - 150px);min-height:300px;background:var(--card);border-radius:20px;display:flex;align-items:center;justify-content:center;touch-action:manipulation' }, shape);
    const pl = h('b');
    ctx.el.onpointerdown = () => {
      if (!ctx.alive || !active || pressed) return; pressed = true;
      if (isGo) { hit++; rts.push(Date.now() - t0); zone.style.background = '#1f3d30'; }
      else { fa++; vib(); zone.style.background = '#4a2020'; }
    };
    ctx.el.append(infoLine(['Стимул ', pl], ['Жми только на ', h('b', { text: '● зелёный круг', style: 'color:#3ccf6e' })]), h('div', { class: 'play' }, zone));
    function step() {
      if (i > 0) { if (isGo && !pressed) { miss++; vib(); } if (!isGo && !pressed) cr++; }
      if (i >= trials) {
        const acc = (hit + cr) / trials, rt = rts.length ? Math.round(rts.reduce((a, b) => a + b) / rts.length) : 0;
        return ctx.finish({ stars: starsUp(acc, [0.8, 0.9, 0.97]), text: `Точность ${Math.round(acc * 100)}%, реакция ${rt} мс, ложных нажатий ${fa}` });
      }
      i++; pl.textContent = `${i}/${trials}`; pressed = false; zone.style.background = 'var(--card)';
      isGo = Math.random() < goP;
      let col = '#3ccf6e', round = true;
      if (!isGo) {
        const opts = [['#ff5a5a', true], ['#ff5a5a', false]];
        if (lures) opts.push(['#3ccf6e', false]);
        if (lures2) opts.push(['#4f8cff', true], ['#2fa36b', false], ['#8fd14f', true]);
        if (lures3) opts.push(['#3ccf6e', 'soft'], ['#3ccf6e', 'ring']);
        [col, round] = pick(opts);
      }
      const ring = round === 'ring';
      shape.style.boxSizing = 'border-box'; shape.style.background = ring ? 'transparent' : col; shape.style.border = ring ? `20px solid ${col}` : 'none';
      shape.style.borderRadius = round === 'soft' ? '30%' : round ? '50%' : '18px'; shape.style.visibility = 'hidden';
      ctx.after(rnd(300, 700), () => {
        shape.style.visibility = 'visible'; active = true; t0 = Date.now();
        ctx.after(show, () => { shape.style.visibility = 'hidden'; ctx.after(250, () => { active = false; step(); }); });
      });
    }
    ctx.after(700, step);
  }
});

/* ================= ПРОСТРАНСТВО ================= */
GAMES.push({
  id: 'rotate', name: 'Вращение фигур', icon: '🔄', cat: 'spatial', levels: 40,
  desc: 'Та же фигура или зеркальная?',
  rules: 'Справа — фигура слева, но повёрнутая. Мысленно поверни её и реши: это та же фигура или её зеркальное отражение? 12 вопросов. С 16 уровня фигуры крупнее, с 21 на каждый ответ даётся ограниченное время.',
  cfg(L) { return L <= 15 ? { cells: Math.min(10, 4 + Math.ceil(L / 2)), trials: 12 } : { cells: 10 + Math.ceil((L - 15) / 5), trials: 12, limit: L >= 21 ? Math.max(3500, 9000 - (L - 21) * 300) : 0 }; },
  play(ctx) {
    const { cells, trials, limit } = ctx.cfg;
    const norm = s => { const mr = Math.min(...s.map(p => p[0])), mc = Math.min(...s.map(p => p[1])); return s.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
    const key = s => JSON.stringify(norm(s));
    const rot = s => s.map(([r, c]) => [c, -r]);
    const mir = s => s.map(([r, c]) => [r, -c]);
    function genShape() {
      for (; ;) {
        const s = [[0, 0]], set = new Set(['0,0']);
        while (s.length < cells) { const [r, c] = pick(s); const [dr, dc] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); const k = `${r + dr},${c + dc}`; if (!set.has(k)) { set.add(k); s.push([r + dr, c + dc]); } }
        const m = mir(s); let x = s, chiral = true;
        for (let k = 0; k < 4; k++) { if (key(x) === key(m)) chiral = false; x = rot(x); }
        if (chiral) return s;
      }
    }
    function drawShape(s, color) {
      s = norm(s); const H = Math.max(...s.map(p => p[0])) + 1, W = Math.max(...s.map(p => p[1])) + 1, D = Math.max(H, W);
      const cv = h('div', { style: `display:grid;grid-template-columns:repeat(${D},1fr);gap:2px;width:100%;aspect-ratio:1;padding:8px` });
      const set = new Set(s.map(p => p.join(',')));
      const offR = Math.floor((D - H) / 2), offC = Math.floor((D - W) / 2);
      for (let r = 0; r < D; r++) for (let c = 0; c < D; c++) cv.append(h('div', { style: `border-radius:3px;background:${set.has(`${r - offR},${c - offC}`) ? color : 'transparent'}` }));
      return h('div', { class: 'card', style: 'margin:0;flex:1;padding:4px' }, cv);
    }
    let t = 0, correct = 0, isSame;
    const tl = h('b'); const holder = h('div', { class: 'row', style: 'width:100%;max-width:420px' }); const msg = h('div', { class: 'msg' });
    const same = h('button', { class: 'btn', text: 'Та же', onclick: () => ans(true) }), mirror = h('button', { class: 'btn', text: 'Зеркальная', onclick: () => ans(false) });
    ctx.el.append(infoLine(['Вопрос ', tl], ['Верно: ', h('b', { text: '' })]), h('div', { class: 'play' }, holder, msg, h('div', { class: 'choices' }, same, mirror)));
    const cl = ctx.el.querySelector('.info span:last-child b');
    function next() {
      if (t >= trials) return ctx.finish({ stars: starsUp(correct, [8, 10, 11]), text: `Верно ${correct} из ${trials}` });
      t++; tl.textContent = `${t}/${trials}`; cl.textContent = correct; msg.textContent = ''; ctx.locked = false;
      const s = genShape(); isSame = Math.random() < .5;
      let x = isSame ? s : mir(s); const k = rnd(1, 3); for (let i = 0; i < k; i++) x = rot(x);
      holder.innerHTML = ''; holder.append(drawShape(s, '#7c9cff'), drawShape(x, '#d84f8f'));
      if (limit) {
        msg.textContent = `На ответ ${Math.round(limit / 100) / 10} с`;
        const my = t; ctx.after(limit, () => { if (t !== my || ctx.locked || !ctx.alive) return; ctx.locked = true; vib(); msg.innerHTML = '<span style="color:var(--bad)">⏱ Время вышло</span>'; ctx.after(1200, next); });
      }
    }
    function ans(v) {
      if (ctx.locked || !ctx.alive) return; ctx.locked = true;
      if (v === isSame) { correct++; msg.innerHTML = '<span style="color:var(--ok)">✓ Верно</span>'; ctx.after(500, next); }
      else { vib(); msg.innerHTML = `<span style="color:var(--bad)">✗ Это была ${isSame ? 'та же' : 'зеркальная'} фигура</span>`; ctx.after(1500, next); }
    }
    next();
  }
});

GAMES.push({
  id: 'path', name: 'Маршрут', icon: '🧭', cat: 'spatial', levels: 40,
  desc: 'Пройди путь в уме',
  rules: 'Запомни стартовую клетку. Тебе покажут стрелки-ходы по одной. Пройди путь в голове и нажми клетку, где окажешься. С 9 уровня команды относительные: «вперёд», «налево», «направо» — от лица фишки, которая смотрит по стрелке. С 16 уровня ходы быстрее, с 26 есть команда «назад» — фишка разворачивается и делает шаг.',
  cfg(L) {
    if (L > 15) return { rel: true, back: L >= 26, n: L <= 27 ? 7 : 8, steps: 10 + Math.floor((L - 15) * 0.4), show: Math.max(600, 1000 - (L - 15) * 16), rounds: 3 };
    const rel = L >= 9; return { rel, n: L <= 4 ? 5 : L <= 10 ? 6 : 7, steps: rel ? 3 + (L - 8) : 3 + Math.ceil(L / 1.5), show: 1000, rounds: 3 }; },
  play(ctx) {
    const { rel, back, n, steps, show, rounds } = ctx.cfg;
    const D = [[-1, 0], [0, 1], [1, 0], [0, -1]], AR = ['↑', '→', '↓', '←'];
    let round = 0, correct = 0, target, accept = false;
    const rl = h('b'); const big = h('div', { class: 'huge', style: 'font-size:44px;min-height:60px' }); const msg = h('div', { class: 'msg' });
    const grid = h('div', { class: 'grid', style: `grid-template-columns:repeat(${n},1fr);gap:4px;max-width:${n * 58}px` });
    const cells = range(n * n).map(i => { const c = h('button', { class: 'cell', style: 'border-radius:8px;font-size:22px' }); c.onclick = () => tap(i, c); grid.append(c); return c; });
    ctx.el.append(infoLine(['Раунд ', rl], ['Ходов: ', h('b', { text: steps })]), h('div', { class: 'play' }, msg, big, grid));
    function next() {
      if (round >= rounds) return ctx.finish({ stars: correct, text: `Верно ${correct} из ${rounds}` });
      round++; rl.textContent = `${round}/${rounds}`;
      let r, c, dir, cmds;
      for (; ;) {
        r = rnd(0, n - 1); c = rnd(0, n - 1); dir = rnd(0, 3); cmds = [];
        let rr = r, cc = c, d = dir, ok = true;
        for (let k = 0; k < steps; k++) {
          const opts = (rel ? [[0, 'вперёд'], [3, 'налево'], [1, 'направо']].concat(back ? [[2, 'назад']] : []) : [0, 1, 2, 3].map(x => [x, AR[x]])).filter(([t]) => { const nd = rel ? (d + t) % 4 : t; const nr = rr + D[nd][0], nc = cc + D[nd][1]; return nr >= 0 && nr < n && nc >= 0 && nc < n; });
          if (!opts.length) { ok = false; break; }
          const [t, label] = pick(opts); d = rel ? (d + t) % 4 : t; rr += D[d][0]; cc += D[d][1]; cmds.push(label);
        }
        if (ok) { target = rr * n + cc; break; }
      }
      cells.forEach(x => { x.className = 'cell'; x.textContent = ''; });
      cells[r * n + c].classList.add('on'); cells[r * n + c].textContent = rel ? AR[dir] : '●';
      msg.textContent = rel ? 'Фишка смотрит по стрелке' : 'Старт'; big.textContent = '';
      let i = 0;
      const step = () => {
        if (i >= cmds.length) { big.textContent = '?'; msg.textContent = 'Где ты оказался?'; accept = true; return; }
        msg.textContent = `Ход ${i + 1} из ${cmds.length}`; big.textContent = cmds[i++];
        ctx.after(show, () => { big.textContent = ''; ctx.after(200, step); });
      };
      ctx.after(1500, step);
    }
    function tap(i, c) {
      if (!accept || !ctx.alive) return; accept = false;
      if (i === target) { correct++; c.classList.add('good'); msg.textContent = '✓ Верно'; }
      else { vib(); c.classList.add('badc'); cells[target].classList.add('good'); msg.textContent = '✗ Правильная клетка — зелёная'; }
      ctx.after(1500, next);
    }
    next();
  }
});

GAMES.push({
  id: 'count3d', name: 'Посчитай кубики', icon: '🧊', cat: 'spatial', levels: 40,
  desc: 'Сколько кубиков в постройке?',
  rules: 'Перед тобой постройка из кубиков на квадратном поле (контур поля показан). Кубики не висят в воздухе: под каждым видимым кубиком есть кубики до самого пола. Ответь на вопрос под картинкой. Без таймера, 5 вопросов. С 16 уровня постройки выше и шире, а вопросы хитрее.',
  cfg(L) { return L <= 15 ? { L, n: L <= 5 ? 3 : L <= 10 ? 4 : 5, maxH: L <= 3 ? 2 : L <= 8 ? 3 : 4, count: 5 } : { L, n: L <= 25 ? 5 : 6, maxH: L <= 30 ? 5 : 6, count: 5 }; },
  play(ctx) {
    const { L, n, maxH, count } = ctx.cfg;
    let q = 0, correct = 0, ans;
    const ql = h('b'); const box = h('div', { style: 'width:100%;max-width:340px' }); const qEl = h('div', { class: 'msg', style: 'color:var(--text);font-size:17px' }); const msg = h('div', { class: 'msg' });
    const inp = numberInput(ctx, { maxLen: 3, onSubmit: check });
    ctx.el.append(infoLine(['Вопрос ', ql], ['Верно: ', h('b')]), h('div', { class: 'play' }, box, qEl, msg, inp.disp, inp.pad));
    const cl = ctx.el.querySelector('.info span:last-child b');
    function drawIso(hm) {
      const S = n <= 3 ? 34 : n === 4 ? 30 : n === 5 ? (maxH > 4 ? 24 : 26) : 21, W = 340;
      const ox = W / 2, oy = 14 + maxH * S, H = oy + n * S + 14;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', '100%');
      const P = (x, y, z) => [ox + (x - y) * S * 0.87, oy + (x + y) * S * 0.5 - z * S];
      const poly = (pts, fill, stroke = '#12141a') => { const p = document.createElementNS(svg.namespaceURI, 'polygon'); p.setAttribute('points', pts.map(a => a.join(',')).join(' ')); p.setAttribute('fill', fill); p.setAttribute('stroke', stroke); p.setAttribute('stroke-width', '1.2'); svg.append(p); };
      for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) poly([P(x, y, 0), P(x + 1, y, 0), P(x + 1, y + 1, 0), P(x, y + 1, 0)], '#20242f', '#3a4052');
      for (let s = 0; s < 2 * n; s++) for (let x = 0; x < n; x++) { const y = s - x; if (y < 0 || y >= n) continue; for (let z = 0; z < hm[x][y]; z++) {
        poly([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], '#8fa8ff');
        poly([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], '#5b7cf0');
        poly([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], '#3d58b8');
      } }
      return svg;
    }
    function next() {
      if (q >= count) return ctx.finish({ stars: correct >= 5 ? 3 : correct === 4 ? 2 : correct === 3 ? 1 : 0, text: `Верно ${correct} из ${count}` });
      q++; ql.textContent = `${q}/${count}`; cl.textContent = correct; ctx.locked = false; msg.textContent = '';
      // строим "лесенку": высоты не растут к зрителю, чтобы все кубики было возможно вычислить
      let hm, total;
      do {
        hm = range(n).map(() => Array(n).fill(0));
        for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
          const lim = Math.min(maxH, x ? hm[x - 1][y] : maxH, y ? hm[x][y - 1] : maxH);
          hm[x][y] = Math.max(0, lim - (Math.random() < 0.6 ? 0 : rnd(1, 2)));
        }
        total = hm.flat().reduce((a, b) => a + b, 0);
      } while (total < n * n * maxH * 0.3 || total >= n * n * maxH);
      box.innerHTML = ''; box.append(drawIso(hm));
      const kinds = [['Сколько всего кубиков?', total]];
      if (L >= 4) { const full = n * n * maxH; kinds.push([`Сколько кубиков нужно добавить, чтобы получился сплошной блок ${n}×${n}×${maxH}?`, full - total]); }
      if (L >= 7) kinds.push(['Сколько кубиков видно сверху (верхних граней)?', hm.flat().filter(v => v > 0).length]);
      if (L >= 10) kinds.push(['Сколько столбиков высотой ровно 2?', hm.flat().filter(v => v === 2).length]);
      if (L >= 16) { const k = rnd(1, maxH); kinds.push([`Сколько столбиков высотой ровно ${k}?`, hm.flat().filter(v => v === k).length]); }
      if (L >= 22) { const k = rnd(2, maxH); kinds.push([`Сколько кубиков в ${k}-м слое снизу?`, hm.flat().filter(v => v >= k).length]); }
      if (L >= 28) kinds.push(['Сколько кубиков убрать, чтобы в каждом непустом столбике остался ровно один?', total - hm.flat().filter(v => v > 0).length]);
      if (L >= 34) { const mx = Math.max(...hm.flat()); kinds.push(['Сколько кубиков добавить, чтобы все клетки поля стали высотой с самый высокий столбик?', n * n * mx - total]); }
      const [qt, a] = pick(kinds); qEl.textContent = qt; ans = a; inp.clear();
    }
    function check(v) {
      ctx.locked = true;
      if (+v === ans) { correct++; msg.innerHTML = '<span style="color:var(--ok)">✓ Верно</span>'; ctx.after(800, next); }
      else { vib(); msg.innerHTML = `<span style="color:var(--bad)">✗ Правильно: ${ans}</span>`; ctx.after(2000, next); }
    }
    next();
  }
});

/* ================= ГЛУБОКИЙ ФОКУС ================= */
const DEEP = [
  { id: 'd_sudoku', game: 'sudoku', name: 'Судоку 9×9 «Эксперт»', mins: '20–40', cfg: { size: 9, holes: 58 }, desc: 'Мало подсказок, нужна цепочка рассуждений.' },
  { id: 'd_bulls', game: 'bulls', name: 'Код из 6 цифр', mins: '10–20', cfg: { len: 6, th: [22, 15, 11] }, desc: 'Чистая дедукция: веди рассуждения в голове.' },
  { id: 'd_arith', game: 'arith', name: 'Марафон счёта', mins: '10–15', cfg: { L: 15, time: 0, count: 30 }, desc: '30 сложных примеров подряд без таймера.' },
  { id: 'd_schulte', game: 'schulte', name: 'Шульте-марафон', mins: '5–10', cfg: { n: 7, rev: false, shuf: false, rounds: 5 }, desc: '5 таблиц 7×7 подряд — удержи концентрацию.' },
  { id: 'd_chain', game: 'chain', name: 'Длинная цепочка', mins: '5–10', cfg: { L: 12, steps: 16, show: 2300, rounds: 3 }, desc: '16 операций в уме, 3 раза подряд.' },
];
