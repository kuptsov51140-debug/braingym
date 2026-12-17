'use strict';
/* Новые игры «Логика»: Мастермайнд, Слова (русский Wordle), Кто есть кто? (логическая решётка) */

/* ================= МАСТЕРМАЙНД ================= */
/* score -> [чёрные (цвет и место), белые (цвет есть, место другое)] */
function mmScore(secret, guess) {
  let black = 0; const cs = {}, cg = {};
  secret.forEach((c, i) => { if (guess[i] === c) black++; else { cs[c] = (cs[c] || 0) + 1; cg[guess[i]] = (cg[guess[i]] || 0) + 1; } });
  let white = 0; for (const c in cg) white += Math.min(cg[c], cs[c] || 0);
  return [black, white];
}
const MM_COLORS = ['#ff5c5c', '#4da3ff', '#4cd39b', '#ffd24d', '#b07cff', '#ff8f3d', '#f06fb0', '#d9dde8'];

GAMES.push({
  id: 'mastermind', name: 'Мастермайнд', icon: '🎯', cat: 'logic', levels: 40,
  desc: 'Угадай код из цветных фишек',
  rules: 'Я загадал код из цветных фишек, цвета могут повторяться. Собери свою комбинацию и нажми OK. Чёрная точка — фишка нужного цвета стоит на своём месте. Белая — цвет есть в коде, но место другое. Разгадай код за минимум попыток. С ростом уровня фишек и цветов становится больше.',
  cfg(L) {
    if (L <= 5) return { len: 3, colors: 4, th: [10, 7, 5] };
    if (L <= 12) return { len: 4, colors: 5, th: [12, 9, 7] };
    if (L <= 20) return { len: 4, colors: 6, th: [12, 9, 7] };
    if (L <= 28) return { len: 5, colors: 6, th: [14, 10, 8] };
    if (L <= 36) return { len: 5, colors: 7, th: [14, 10, 8] };
    return { len: 5, colors: 8, th: [14, 11, 9] };
  },
  play(ctx) {
    const { len, colors, th } = ctx.cfg;
    const secret = range(len).map(() => rnd(0, colors - 1));
    let cur = [], tries = 0;
    const slots = h('div', { style: 'display:flex;gap:10px;justify-content:center;min-height:46px' });
    const hist = h('div', { class: 'hist', style: 'width:100%;max-width:340px;max-height:210px;overflow:auto' });
    const tl = h('b');
    const dot = c => h('i', { style: `display:inline-block;width:26px;height:26px;border-radius:50%;background:${MM_COLORS[c]}` });
    function upd() {
      slots.replaceChildren(...range(len).map(i => h('i', { style: `width:40px;height:40px;border-radius:50%;border:2px solid var(--line);background:${i < cur.length ? MM_COLORS[cur[i]] : 'transparent'}` })));
      tl.textContent = `${tries} из ${th[0]}`;
    }
    function guess() {
      tries++;
      const [b, w] = mmScore(secret, cur);
      hist.prepend(h('div', { class: 'h' }, h('span', { style: 'display:flex;gap:4px' }, ...cur.map(dot)),
        h('span', null, h('b', { text: '● ' + b, style: 'color:var(--text)' }), '  ', h('b', { text: '○ ' + w, style: 'color:var(--text2)' }))));
      cur = []; upd();
      if (b === len) return ctx.after(500, () => ctx.finish({ stars: starsDown(tries, th), text: `Код разгадан за ${tries} попыт.` }));
      if (tries >= th[0]) return ctx.after(500, () => ctx.finish({ stars: 0, text: 'Попытки кончились.' }));
    }
    const pal = h('div', { style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:340px' },
      ...range(colors).map(c => h('button', { class: 'btn', style: `width:52px;height:52px;border-radius:50%;padding:0;background:${MM_COLORS[c]}`, onclick: () => { if (!ctx.alive) return; if (cur.length < len) { cur.push(c); upd(); } else vib(15); } })));
    const ctl = h('div', { class: 'row', style: 'width:100%;max-width:340px' },
      h('button', { class: 'btn grow', text: '⌫', onclick: () => { if (ctx.alive) { cur.pop(); upd(); } } }),
      h('button', { class: 'btn primary grow', text: 'OK', onclick: () => { if (!ctx.alive) return; if (cur.length === len) guess(); else vib(20); } }));
    ctx.el.append(infoLine([`Код из ${len} фишек, цветов: ${colors}`], ['Попыток: ', tl]), h('div', { class: 'play' }, slots, pal, ctl, hist));
    upd();
  }
});

/* ================= СЛОВА (русский Wordle) ================= */
const WORDS_ALL = ('арка банк баня бант беда блин бокс брат брак вата ваза вена весы вода воин волк враг вход гора горе град груз гриб гусь двор дело день диск долг дыня дуга душа дуэт жара жена заря зима знак зона игла игра идея изба икра йога каша кафе квас кино клад клей клен клюв ключ кожа коза кора корм куст лава лень лето лист лиса лифт лицо ложь луна март мель мера мина мост муха мука мышь небо нить нога нора нота ночь ноша овес овца окно паук пара парк перо плед плод плащ пляж поле поле пони пост пруд пуля пыль раки рама рана река рука руда рыба сайт сало сани свет сеть сила слон слух смех снег соль сорт спор суд танк тень тест тигр торт трос труд туча угол узел урок утка ухо уха факт фара флаг фото фрак хлеб хлам холм цель цирк цвет часы чаша чудо шанс шарф шина шкаф щека щука ядро яма яхта ящик ' +
  'абзац адрес актер акула арбуз арена атлас ария балет банан банка барон басня батон башня белка берег билет блюдо бочка бровь брюки будка букет буква вагон ведро весна ветер ветка вилка вишня вафля волна время гараж глина голос голубь гонка горка гость грань грива гроза грудь груша гряда гуашь двери дверь диван дождь доска дочка дрова духи дымка ежик зависть забор завод загар закат запах заяц зверь земля зебра зерно злоба знамя каска канал карта касса кедр кепка киоск клоун книга кобра конец копия кость кровь круг кукла кулак купол лавка лампа лапша ларек ласка лента лилия лимон линия лодка ложка лужа магия майка мазь малыш манеж масло маска масса мачта мелок метка метла мишка молот море мотор мошка музей мусор набор налог народ насос нектар нитка номер носок ножик ножка оазис обувь огонь озеро океан олень орган орден осень осина отряд офис очки очко парта парус паста перец печка пенал пират пилот пирог плита плуг повар порог порода порт почва почта премия пример принц пробка пчела пятно пушка радио район рамка ранец рапира ребро рецепт роза рояль рубаха рубль рубин ручей ручка рыбак рынок сабля садик салат салон санки сарай сахар свеча свитер сезон секрет склад скала скука слива слово слеза слюна смена смола снимок совет сокол сосед сосна спина спорт среда ссора ставка станок старт стена степь стихи стая страх струна ступа сумка сцена талант танец тапок театр тесто тираж ткань толпа тоска трава тропа труба туман тундра тушка улей улика улица успех утро ужин факел фазан фасад ферма фильм форма фраза фронт фрукт халат хвост хобби хомяк хутор цапля центр цифра чайка чаща чашка червь череп черта число шайба шапка шарик шахта шедевр шерсть шишка школа шлем шнур шпага шприц штора штраф штука шторм шутка щетка экран эпоха эскиз юбка юнга ягода якорь ярлык ' +
  'аптека ананас бидон бульон бутыль бумага вокзал гвоздь гнездо железо журнал звезда колесо кашель лопата лебедь медаль медведь модель ошибка помощь погода посуда правда радуга ракета ремень рисунок сказка собака солнце стрела творог чайник фонарь фонтан цветок гармонь гитара гребень грибок гроздь дворник дверца дорога доктор завтрак закуска зарядка звонок клумба кнопка коньки корзина картон костюм лавина лагерь матрос машина метель музыка неделя облако огурец орешек палуба пастух пирожок платок платье подарок почерк ремонт сестра снежок статуя стручок сувенир таймер телега тормоз ураган фигура хлопок хоккей чердак ' +
  'арахис бабочка бантик батарея ботинок буфет ведерко вопрос воробей гамак гвоздика глобус горошек гриль дельфин диплом дневник драмкружок жемчуг журавль забава зеркало зонтик игрушка кабинет камыш картина кастрюля колбаса команда конверт конфета копейка кузнец кулинар купальник лимонад лошадь морковь мороженое носорог палатка пальма пеликан перчатка пингвин планета подушка полотно портрет посылка пружина ромашка самокат сметана соловей табурет телефон тетрадь тарелка ужин утенок цыпленок чемодан шоколад шкатулка').split(/\s+/).filter(Boolean);
const WORDS = {}; for (const w of new Set(WORDS_ALL)) { if (w.length >= 4 && w.length <= 6) (WORDS[w.length] = WORDS[w.length] || []).push(w); }

/* 0 — нет буквы, 1 — есть, но не на месте, 2 — на месте (с учётом повторов) */
function wordleScore(secret, guess) {
  const res = Array(guess.length).fill(0), left = {};
  for (let i = 0; i < guess.length; i++) { if (guess[i] === secret[i]) res[i] = 2; else left[secret[i]] = (left[secret[i]] || 0) + 1; }
  for (let i = 0; i < guess.length; i++) if (res[i] === 0 && left[guess[i]] > 0) { res[i] = 1; left[guess[i]]--; }
  return res;
}
const WORDLE_ROWS = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбю'];
const WCOL = ['var(--card2)', 'var(--star)', 'var(--ok)'];

GAMES.push({
  id: 'wordle', name: 'Слова', icon: '🔤', cat: 'logic', levels: 40,
  desc: 'Угадай слово по подсказкам букв',
  rules: 'Я загадал существительное. Вводи слова той же длины. Зелёная буква стоит на своём месте, жёлтая есть в слове, но в другом месте, серой в слове нет. Подойдёт любое сочетание букв, но разумнее вводить настоящие слова. На высоких уровнях включён трудный режим: найденные подсказки нужно использовать в следующих словах.',
  cfg(L) {
    if (L <= 10) return { len: 4, hard: false, th: [7, 5, 4] };
    if (L <= 25) return { len: 5, hard: L > 20, th: [6, 4, 3] };
    if (L <= 35) return { len: 6, hard: L > 32, th: [6, 4, 3] };
    return { len: 5, hard: true, th: [6, 4, 3] };
  },
  play(ctx) {
    const { len, hard, th } = ctx.cfg;
    const secret = pick(WORDS[len]), max = th[0];
    let cur = '', tries = 0; const known = {}; // буква -> лучший статус
    const green = Array(len).fill(''), yellow = {};
    const msg = h('div', { class: 'muted', style: 'min-height:20px;text-align:center' });
    const tiles = range(max).map(() => range(len).map(() => h('div', { style: 'aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;text-transform:uppercase;border:2px solid var(--line);border-radius:8px;background:var(--card)' })));
    const board = h('div', { style: `display:grid;gap:5px;width:100%;max-width:${Math.min(330, len * 56)}px` }, ...tiles.map(r => h('div', { style: `display:grid;gap:5px;grid-template-columns:repeat(${len},1fr)` }, ...r)));
    const keys = {};
    const kb = h('div', { style: 'display:flex;flex-direction:column;gap:6px;width:100%;max-width:380px' }, ...WORDLE_ROWS.map((row, ri) => h('div', { style: 'display:flex;gap:4px;justify-content:center' },
      ri === 2 ? h('button', { class: 'btn', text: '⌫', style: 'flex:1.5;padding:10px 0', onclick: () => { if (ctx.alive) { cur = cur.slice(0, -1); draw(); } } }) : null,
      ...[...row].map(ch => (keys[ch] = h('button', { class: 'btn', text: ch, style: 'flex:1;padding:10px 0;font-size:15px;text-transform:uppercase;min-width:0', onclick: () => { if (ctx.alive && cur.length < len) { cur += ch; draw(); } } }))),
      ri === 2 ? h('button', { class: 'btn primary', text: 'OK', style: 'flex:1.5;padding:10px 0', onclick: submit }) : null)));
    function draw() { tiles[tries].forEach((t, i) => { t.textContent = cur[i] || ''; }); msg.textContent = ''; }
    function submit() {
      if (!ctx.alive) return;
      if (cur.length < len) { msg.textContent = `Нужно ${len} букв`; vib(20); return; }
      if (hard) {
        for (let i = 0; i < len; i++) if (green[i] && cur[i] !== green[i]) { msg.textContent = `Трудный режим: на ${i + 1}-м месте должна быть «${green[i].toUpperCase()}»`; vib(30); return; }
        for (const ch in yellow) if (!cur.includes(ch)) { msg.textContent = `Трудный режим: используй букву «${ch.toUpperCase()}»`; vib(30); return; }
      }
      const sc = wordleScore(secret, cur);
      sc.forEach((s, i) => {
        const t = tiles[tries][i]; t.style.background = WCOL[s]; t.style.borderColor = WCOL[s]; t.style.color = s ? '#12141a' : 'var(--text)';
        const ch = cur[i]; if (s > (known[ch] ?? -1)) { known[ch] = s; keys[ch].style.background = s ? WCOL[s] : '#14161c'; keys[ch].style.color = s ? '#12141a' : 'var(--text2)'; }
        if (s === 2) green[i] = ch; else if (s === 1) yellow[ch] = 1;
      });
      for (const i of range(len)) if (sc[i] === 2) delete yellow[cur[i]];
      for (let i = 0; i < len; i++) if (sc[i] === 1) yellow[cur[i]] = 1;
      tries++; const won = cur === secret; cur = '';
      if (won) return ctx.after(600, () => ctx.finish({ stars: starsDown(tries, th), text: `Слово «${secret}» угадано за ${tries} попыт.` }));
      if (tries >= max) return ctx.after(600, () => ctx.finish({ stars: 0, text: `Попытки кончились. Слово было «${secret}»` }));
    }
    ctx.el.append(infoLine([`Слово из ${len} букв${hard ? ' · трудный режим' : ''}`], [`Попыток: ${max}`]), h('div', { class: 'play' }, board, msg, kb));
  }
});

/* ================= КТО ЕСТЬ КТО? (логическая решётка) ================= */
const WHO_NAMES = ['Аня', 'Боря', 'Вика', 'Гена', 'Даша'];
const WHO_CATS = [
  { name: 'Профессия', items: ['врач', 'повар', 'пилот', 'учитель', 'художник'], pred: ['работает врачом', 'работает поваром', 'работает пилотом', 'работает учителем', 'работает художником'] },
  { name: 'Питомец', items: ['кот', 'собака', 'попугай', 'хомяк', 'рыбки'], pred: ['держит кота', 'держит собаку', 'держит попугая', 'держит хомяка', 'держит рыбок'] },
  { name: 'Напиток', items: ['чай', 'кофе', 'сок', 'молоко', 'компот'], pred: ['пьёт чай', 'пьёт кофе', 'пьёт сок', 'пьёт молоко', 'пьёт компот'] },
  { name: 'Дом', items: ['красный', 'синий', 'зелёный', 'жёлтый', 'белый'], pred: ['живёт в красном доме', 'живёт в синем доме', 'живёт в зелёном доме', 'живёт в жёлтом доме', 'живёт в белом доме'] },
  { name: 'Хобби', items: ['шахматы', 'футбол', 'танцы', 'рисование', 'чтение'], pred: ['играет в шахматы', 'играет в футбол', 'любит танцы', 'любит рисование', 'любит чтение'] },
];
/* ссылка на предмет: [-1, человек] или [категория, предмет]. sol[категория][предмет] = человек */
const whoOwner = (sol, r) => r[0] < 0 ? r[1] : sol[r[0]][r[1]];
function whoisHolds(c, sol) {
  const o = r => whoOwner(sol, r);
  return c.t === 'pos' ? o(c.a) === o(c.b) : c.t === 'neg' ? o(c.a) !== o(c.b) : (o(c.a) === o(c.b) || o(c.a) === o(c.c));
}
const _perms = {};
function whoPerms(n) {
  if (_perms[n]) return _perms[n];
  const out = [], rec = (a, rest) => { if (!rest.length) return out.push(a); rest.forEach((x, i) => rec([...a, x], rest.filter((_, j) => j !== i))); };
  rec([], range(n)); return (_perms[n] = out);
}
/* число решений (не больше limit) */
function whoisCount(n, m, clues, limit = 2) {
  const lvl = c => Math.max(c.a[0], c.b[0], c.c ? c.c[0] : -1);
  const by = range(m).map(k => clues.filter(c => lvl(c) === k));
  const base = clues.filter(c => lvl(c) < 0);
  if (base.length) return 0; // подсказки только про людей не бывают
  const perms = whoPerms(n), sol = []; let cnt = 0;
  (function rec(k) {
    if (cnt >= limit) return;
    if (k === m) { cnt++; return; }
    for (const p of perms) { // p[предмет] = человек
      sol[k] = p; let ok = true;
      for (const c of by[k]) if (!whoisHolds(c, sol)) { ok = false; break; }
      if (ok) rec(k + 1);
      if (cnt >= limit) return;
    }
  })(0);
  return cnt;
}
function whoisGen(n, m) {
  const cats = shuffle(range(WHO_CATS.length)).slice(0, m).map(i => { const c = WHO_CATS[i], ord = shuffle(range(5)).slice(0, n); return { name: c.name, items: ord.map(j => c.items[j]), pred: ord.map(j => c.pred[j]) }; });
  const sol = range(m).map(() => shuffle(range(n)));
  const o = r => whoOwner(sol, r);
  const groups = [range(n).map(i => [-1, i]), ...range(m).map(c => range(n).map(i => [c, i]))];
  const pool = [];
  for (let g1 = 0; g1 <= m; g1++) for (let g2 = g1 + 1; g2 <= m; g2++) for (const a of groups[g1]) for (const b of groups[g2]) pool.push({ t: o(a) === o(b) ? 'pos' : 'neg', a, b });
  for (let g1 = 0; g1 <= m; g1++) for (let g2 = 1; g2 <= m; g2++) if (g1 !== g2) for (const a of groups[g1]) {
    const tr = groups[g2].find(b => o(b) === o(a)), fl = pick(groups[g2].filter(b => o(b) !== o(a)));
    pool.push(Math.random() < .5 ? { t: 'or', a, b: tr, c: fl } : { t: 'or', a, b: fl, c: tr });
  }
  const pos = pool.filter(c => c.t === 'pos'), rest = shuffle(pool.filter(c => c.t !== 'pos')).slice(0, n * m * 4);
  let clues = shuffle([...pos, ...rest]);
  for (let i = 0; i < clues.length;) { const t = clues.filter((_, j) => j !== i); if (whoisCount(n, m, t, 2) === 1) clues = t; else i++; }
  return { n, cats, names: WHO_NAMES.slice(0, n), sol, clues: shuffle(clues) };
}
function whoisText(p, c) {
  const pr = r => r[0] < 0 ? null : p.cats[r[0]].pred[r[1]];
  let a = c.a, b = c.b; if (a[0] >= 0 && b[0] < 0) [a, b] = [b, a];
  const subj = r => r[0] < 0 ? p.names[r[1]] : `Тот, кто ${pr(r)},`;
  if (c.t === 'or') return `${subj(a)} либо ${pr(c.b)}, либо ${pr(c.c)}.`;
  return `${subj(a)} ${c.t === 'neg' ? 'не ' : ''}${pr(b)}.`;
}
GAMES.push({
  id: 'whois', name: 'Кто есть кто?', icon: '🕵', cat: 'logic', levels: 40,
  desc: 'Распредели признаки по подсказкам',
  rules: 'У каждого человека своя профессия, питомец и так далее, и ни у кого они не совпадают. Читай подсказки и заполняй карточки: нажимай на строку, чтобы менять признак. Нажми на подсказку, чтобы вычеркнуть её, когда она использована. Решение единственное. Чем выше уровень, тем больше людей и признаков.',
  cfg(L) {
    const [n, m] = L <= 6 ? [3, 2] : L <= 14 ? [3, 3] : L <= 22 ? [4, 3] : L <= 30 ? [4, 4] : L <= 36 ? [5, 3] : [5, 4];
    return { n, m, th: [5, 2, 0] };
  },
  play(ctx) {
    const { n, m, th } = ctx.cfg; let mistakes = 0;
    const box = h('div', { class: 'muted', style: 'text-align:center;padding:30px', text: 'Составляю задачу…' });
    ctx.el.append(box);
    ctx.after(30, () => {
      if (!ctx.alive) return;
      const p = whoisGen(n, m), pick_ = range(n).map(() => Array(m).fill(-1)), btns = range(n).map(() => []);
      const msg = h('div', { class: 'muted', style: 'min-height:20px;text-align:center' });
      const refresh = () => range(n).forEach(i => range(m).forEach(c => {
        const v = pick_[i][c], b = btns[i][c], dup = v >= 0 && pick_.some((r, k) => k !== i && r[c] === v);
        b.textContent = `${p.cats[c].name}: ${v < 0 ? '—' : p.cats[c].items[v]}`; b.style.color = dup ? 'var(--bad)' : v < 0 ? 'var(--text2)' : 'var(--text)';
      }));
      const cards = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;width:100%' }, ...range(n).map(i => h('div', { class: 'card', style: 'margin:0;padding:10px' }, h('b', { text: p.names[i] }),
        ...range(m).map(c => (btns[i][c] = h('button', { class: 'btn small block', style: 'margin-top:6px;text-align:left', onclick: () => { if (!ctx.alive) return; pick_[i][c] = (pick_[i][c] + 2) % (n + 1) - 1; refresh(); msg.textContent = ''; } }))))));
      const clues = h('div', { class: 'card', style: 'width:100%;margin:0' }, ...p.clues.map(c => h('p', { text: '• ' + whoisText(p, c), style: 'margin:5px 0;cursor:pointer', onclick: ev => { const s = ev.currentTarget.style; s.textDecoration = s.textDecoration ? '' : 'line-through'; s.opacity = s.opacity ? '' : '.4'; } })));
      function check() {
        if (!ctx.alive) return;
        const ok = range(n).every(i => range(m).every(c => pick_[i][c] === p.sol[c].indexOf(i) && p.sol[c][pick_[i][c]] === i));
        if (ok) return ctx.finish({ stars: starsDown(mistakes, th), text: mistakes ? `Решено, ошибок: ${mistakes}` : 'Решено без ошибок!' });
        mistakes++; vib(40);
        if (mistakes > th[0]) return ctx.finish({ stars: 0, text: 'Слишком много ошибок.' });
        msg.textContent = `Пока не сходится. Ошибок: ${mistakes} из ${th[0] + 1}`; msg.style.color = 'var(--bad)';
      }
      box.replaceWith(h('div', { class: 'play' }, clues, cards, msg, h('button', { class: 'btn primary block', text: 'Проверить', onclick: check })));
      refresh();
    });
  }
});
