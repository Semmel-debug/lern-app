const WORLDS = [WORLD_KI, WORLD_DAVINCI, ...TOOL_WORLDS, ...CREATIVE_WORLDS, ...MORE_WORLDS];
const STORE = 'lernapp-v1';
const PASS = 0.6;
const HEARTS = 3;
const REVIEW_DAYS = [1, 3];      // Wiederholung höchstens zweimal, danach nie wieder

const $view = document.getElementById('view');
const $top = document.getElementById('top');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = sel => $view.querySelector(sel);
const $$ = sel => [...$view.querySelectorAll(sel)];

// ---------- Speicher ----------
function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const two = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
function load() {
  const empty = { best: {}, streak: 0, lastDay: null, maxStreak: 0, perfect: false, bonus: 0, review: {}, today: { day: null, xp: 0 }, reviews: 0,
    projects: [], notes: {}, own: [], wrong: {}, sim: {}, code: null,
    topics: [], tests: {}, log: {}, deleted: {}, noteAt: {}, reviewDone: {}, seenWeek: '', codeAt: 0,
    settings: null, settingsAt: 0, bought: [], rewards: [] };
  let data = empty;
  try { data = { ...empty, ...JSON.parse(localStorage.getItem(STORE)) }; } catch {}
  data.settings = cleanSettings(data.settings);
  data.topics = cleanTopics(data.topics);
  return data;
}
addMoreLessons(WORLDS);
let state = load();
syncTopics();
const save = () => { localStorage.setItem(STORE, JSON.stringify(state)); scheduleSync(); };

const allLessons = () => WORLDS.flatMap(w => w.lessons);
const total = l => l.quiz.length + (l.play ? 1 : 0);
const passed = l => (state.best[l.id] || 0) >= Math.ceil(l.quiz.length * PASS);
const points = () => Object.values(state.best).reduce((s, n) => s + n * 10, 0) + state.bonus;
const level = () => Math.floor(points() / 200) + 1;
const doneIn = w => w.lessons.filter(passed).length;
const doneTotal = () => allLessons().filter(passed).length;
const todayXp = () => (state.today.day === day() ? state.today.xp : 0);
const currentStreak = () => (state.lastDay === day() || state.lastDay === day(-1) ? state.streak : 0);
const dueLessons = () => (cfg().review ? allLessons().filter(l => state.review[l.id] && state.review[l.id].due <= day()) : []);

function addXp(n) {
  if (n <= 0) return;
  state.today = { day: day(), xp: todayXp() + n };
  logToday().xp += n;
}
// Tagebuch für den Wochenrückblick; älter als zwei Monate fliegt raus.
function logToday() {
  for (const d of Object.keys(state.log)) if (d < day(-60)) delete state.log[d];
  return (state.log[day()] ||= { xp: 0, lessons: [] });
}
function keepStreak() {
  if (state.lastDay === day()) return;
  state.streak = state.lastDay === day(-1) ? state.streak + 1 : 1;
  state.lastDay = day();
  state.maxStreak = Math.max(state.maxStreak, state.streak);
}

// ---------- Abzeichen ----------
const BADGES = [
  ['🚀', 'Erster Schritt', 'Erste Lektion', '#6a5ae0', () => doneTotal() >= 1],
  ['📚', 'Dranbleiber', '5 Lektionen', '#22b07d', () => doneTotal() >= 5],
  ['🦉', 'Vielwisser', '25 Lektionen', '#3b82f6', () => doneTotal() >= 25],
  ['🎯', 'Volltreffer', 'Lektion ohne Fehler', '#e5484d', () => state.perfect],
  ['🔥', '3 Tage', '3 Tage am Stück', '#f26b38', () => state.maxStreak >= 3],
  ['⚡', '7 Tage', '7 Tage am Stück', '#f5b400', () => state.maxStreak >= 7],
  ['💯', '500 Punkte', '500 Punkte', '#12a594', () => points() >= 500],
  ['💎', '2000 Punkte', '2000 Punkte', '#0ea5e9', () => points() >= 2000],
  ['🧠', 'Frisch im Kopf', '5 Wiederholungen', '#d6409f', () => state.reviews >= 5],
  ['🌍', 'Weltreise', 'In jeder Welt gelernt', '#30a46c', () => activeWorlds().every(w => w.topic || doneIn(w) > 0)],
  ['🎬', 'Cutter', 'Alle DaVinci-Lektionen', '#b8461c', () => doneIn(WORLD_DAVINCI) === WORLD_DAVINCI.lessons.length],
  ['🛠️', 'Macher', 'Ein Projekt fertig', '#8b5e34', () => state.projects.some(p => p.status === 2)],
  ['👑', 'Alles geschafft', 'Alle Lektionen', '#c99a2e', () => WORLDS.every(w => w.topic || doneIn(w) === w.lessons.length)],
];
const earned = () => BADGES.filter(b => b[4]()).map(b => b[1]);

// ---------- Bausteine ----------
const bar = (a, b, color) => `<div class="bar" ${color ? `style="--c:${color}"` : ''}><i style="width:${Math.min(1, a / b) * 100}%"></i></div>`;

// Pixel, die Maskottchen-Eule.
function mascot(mood = 'happy') {
  const mouth = mood === 'sad' ? 'M42 70q8 -7 16 0' : 'M42 64q8 9 16 0';
  return `<div class="mascot" aria-hidden="true"><svg viewBox="0 0 100 100">
    <path d="M18 30L24 8l18 14zM82 30L76 8L58 22z" fill="#4636b0"/>
    <ellipse cx="50" cy="55" rx="36" ry="40" fill="#6a5ae0"/>
    <ellipse cx="50" cy="70" rx="22" ry="22" fill="#cfc8ff"/>
    <circle cx="36" cy="42" r="13" fill="#fff"/><circle cx="64" cy="42" r="13" fill="#fff"/>
    <circle class="eye" cx="38" cy="43" r="6" fill="#26215c"/><circle class="eye" cx="62" cy="43" r="6" fill="#26215c"/>
    <path d="M45 53h10l-5 8z" fill="#f5b400"/>
    <path d="${mouth}" fill="none" stroke="#26215c" stroke-width="3" stroke-linecap="round"/></svg></div>`;
}

function confetti() {
  const box = document.getElementById('confetti');
  const colors = ['#6a5ae0', '#f26b38', '#22b07d', '#f5b400', '#e5484d', '#3b82f6'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 6]};animation-delay:${Math.random() * .5}s;--dx:${(Math.random() - .5) * 200}px`;
    box.appendChild(p);
    setTimeout(() => p.remove(), 3000);
  }
}

const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Elemente im Bild nacheinander einblenden.
function stagger() {
  $$('.pic svg > *').forEach((el, i) => { el.style.animationDelay = `${Math.min(i * .06, 1.4)}s`; });
}

// Übungswerkzeuge: [Welt, Adresse, Name]
const TOOLS = [['davinci', '#/trainer', '⌨️ Shortcut-Trainer'], ['code', '#/spielplatz', '🧪 Code-Spielplatz'],
  ['web', '#/spielplatz', '🧪 Code-Spielplatz'], ['foto', '#/blende', '📸 Foto-Simulator'],
  ['claude', '#/befehle', '⌨️ /Befehle lernen']];
const toolLink = ([, href, name]) => `<a class="btn ghost" href="${href}">${name}</a>`;
const allTools = () => TOOLS.filter(t => t[0] !== 'web').map(toolLink).join('');

// ---------- Ansichten ----------
function worldCard(w) {
  return `<a class="world" style="--c:${w.color}" href="#/welt/${w.id}">
    <span class="big">${w.icon}</span>${w.name}<br><small>Level ${worldLevel(w)}/${unitsOf(w).length} · ${doneIn(w)}/${w.lessons.length}</small>${bar(doneIn(w), w.lessons.length)}</a>`;
}

function viewStart() {
  // Weiter in der zuletzt besuchten Welt, sonst die erste offene Lektion.
  if (!cfg().onboarded) return viewWelcome();
  const last = activeWorlds().find(w => w.id === state.lastWorld);
  const world = last && openLessons(last).length ? last : activeWorlds().find(w => openLessons(w).length);
  const next = world && openLessons(world)[0];
  const due = Math.min(6, dueLessons().length) + Math.min(6, dueWrong().length);
  const left = cfg().goal - todayXp();
  $view.innerHTML = `<div class="hero">${mascot()}<div class="bubble">${left > 0 ? `${cfg().name ? `${esc(cfg().name)}, noch` : 'Noch'} ${left} Punkte bis zum Tagesziel!` : 'Tagesziel geschafft. Stark!'}
      ${bar(todayXp(), cfg().goal, '#f26b38')}</div></div>
    ${next ? `<a class="btn orange" href="#/lektion/${next.id}">▶ Weiter: ${esc(next.title)}<br><small>${world.name}</small></a>` : ''}
    ${weekCard()}
    ${due ? `<a class="btn" href="#/ueben">🔁 Kurz wiederholen (${due})</a>` : ''}
    <a class="btn ghost" href="#/kann">💪 Das kann ich (${doneTotal()} von ${allLessons().length})</a>
    <h2>Lernwelten</h2><div class="worlds">${activeWorlds().map(worldCard).join('')}</div>
    <a class="btn ghost" href="#/neu">✨ Neues Thema mit KI</a>`;
}

function viewLearn() {
  $view.innerHTML = `<h1>Lernwelten</h1><a class="btn" href="#/neu">✨ Neues Thema mit KI</a><p></p><div class="worlds">${activeWorlds().map(worldCard).join('')}</div>`;
}

function viewBadges() {
  const have = earned();
  $view.innerHTML = `<h1>Deine Erfolge</h1>
    <a class="btn" href="#/kann">💪 Das kann ich</a><a class="btn ghost" href="#/woche/0">📅 Wochenrückblick</a><p></p>
    <div class="card">Level ${level()} · ${points()} Punkte${bar(points() % 200, 200, '#6a5ae0')}<span class="muted">Noch ${200 - (points() % 200)} bis Level ${level() + 1}</span></div>
    <p class="muted">${have.length} von ${BADGES.length} Abzeichen · ${doneTotal()} von ${allLessons().length} Lektionen</p>
    <div class="badges">${BADGES.map(([icon, name, desc, color]) => `
      <div class="card badge ${have.includes(name) ? '' : 'locked'}">
        <div class="icon" style="background:${color}">${icon}</div>${name}<br><span class="muted">${desc}</span></div>`).join('')}</div>`;
}

function viewLesson(w, l) {
  state.lastWorld = w.id;
  save();
  const clip = CLIPS[l.id];
  $view.innerHTML = `<p style="margin-top:8px"><a class="muted" href="#/welt/${w.id}">← ${w.name}</a></p>
    <h1>${esc(l.title)}</h1>
    ${clip ? `<div class="pic"><video src="${clip}" autoplay muted loop playsinline controls></video></div>` : ''}
    <div class="pic" style="--c:${w.color}">${l.pic}</div>
    <div class="card">${l.text.map(t => `<p>${esc(t)}</p>`).join('')}</div>
    <div class="card">🏡 <strong>Für zu Hause</strong><br>${esc(l.home)}</div>
    <div class="card">✏️ <strong>Meine Notiz</strong><textarea id="note" rows="3" placeholder="Was willst du dir merken?">${esc(state.notes[l.id] || '')}</textarea></div>
    <details class="card"><summary>🙋 <strong>Claude fragen</strong></summary>
      <textarea id="ask" rows="3" placeholder="Was ist dir unklar?" aria-label="Deine Frage"></textarea>
      <button class="btn ghost" id="copyask">📋 Frage kopieren</button><p class="muted" id="askmsg" role="status"></p>
      <a class="btn ghost" href="https://claude.ai/new" target="_blank" rel="noopener">Claude öffnen</a></details>
    <button class="btn" id="go">Los geht’s!</button>`;
  $('#copyask').onclick = () => copyText(tutorPrompt(w, l, $('#ask').value),
    ok => { $('#askmsg').textContent = ok ? '✓ Kopiert. Jetzt bei Claude einfügen.' : 'Kopieren ging nicht.'; });
  $('#note').oninput = e => {
    if (e.target.value.trim()) state.notes[l.id] = e.target.value;
    else delete state.notes[l.id];
    state.noteAt[l.id] = Date.now();
    save();
  };
  stagger();
  freezeMedia();
  $('#go').onclick = () => runLesson(w, l);
}

const tutorPrompt = (w, l, question) => `Ich lerne gerade „${l.title}“ (${w.name}), ich bin Anfänger.\nIn der Lektion steht: ${l.text.join(' ')}\nMeine Frage: ${question.trim() || 'Erklär mir das bitte einfacher, mit einem Beispiel.'}`;

// ---------- Aufgaben ----------
function head(done, count, hearts) {
  return `<div class="quizhead"><a href="#/" aria-label="Abbrechen">✕</a>${bar(done, count)}
    ${hearts == null || !cfg().hearts ? '' : `<span class="hearts">${'❤'.repeat(hearts)}${'♡'.repeat(HEARTS - hearts)}</span>`}</div>`;
}

function feedback(ok, why, next) {
  signal(ok);
  const box = $('#after');
  box.innerHTML = `<div class="hero">${mascot(ok ? 'happy' : 'sad')}<div class="bubble feedback ${ok ? 'ok' : 'no'}">
    <strong>${ok ? ['Richtig!', 'Sauber!', 'Genau!', 'Stark!'][Math.floor(Math.random() * 4)] : 'Fast!'}</strong> ${esc(why)}</div></div>
    <button class="btn ${ok ? '' : 'orange'}">Weiter</button>`;
  box.querySelector('button').onclick = next;
  box.scrollIntoView({ behavior: 'smooth', block: 'end' });
}

// Jede Aufgabe ruft done(richtig) genau einmal auf.
function askChoice(top, [question, answers, why], done) {
  const order = shuffle(answers);
  $view.innerHTML = `${top}<h1>${esc(question)}</h1>${order.map(a => `<button class="answer">${esc(a)}</button>`).join('')}<div id="after"></div>`;
  const buttons = $$('.answer');
  buttons.forEach((btn, i) => {
    btn.onclick = () => {
      const ok = order[i] === answers[0];
      buttons.forEach((b, j) => { b.disabled = true; if (order[j] === answers[0]) b.classList.add('right'); });
      if (!ok) btn.classList.add('wrong');
      done(ok, why);
    };
  });
}

// Paare zuordnen
function askMatch(top, [, question, pairs], done) {
  const left = shuffle(pairs.map((p, i) => [p[0], i]));
  const right = shuffle(pairs.map((p, i) => [p[1], i]));
  const col = (items, side) => `<div>${items.map(([t, i]) => `<button class="answer" data-side="${side}" data-i="${i}">${esc(t)}</button>`).join('')}</div>`;
  $view.innerHTML = `${top}<h1>${esc(question)}</h1><p class="muted">Tippe links und dann rechts.</p>
    <div class="pairs">${col(left, 'l')}${col(right, 'r')}</div><div id="after"></div>`;
  let pick = null, found = 0, errors = 0;
  $$('.answer').forEach(btn => {
    btn.onclick = () => {
      if (!pick || pick.dataset.side === btn.dataset.side) {
        if (pick) pick.classList.remove('sel');
        pick = btn;
        btn.classList.add('sel');
        return;
      }
      const a = pick;
      pick = null;
      a.classList.remove('sel');
      if (a.dataset.i === btn.dataset.i) {
        [a, btn].forEach(b => { b.disabled = true; b.classList.add('right', 'gone'); });
        if (++found === pairs.length) done(errors < 2, errors ? 'Alle Paare gefunden.' : 'Alles auf Anhieb!');
      } else {
        errors++;
        [a, btn].forEach(b => { b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 450); });
      }
    };
  });
}

// In die richtige Reihenfolge tippen
function askOrder(top, [, question, items], done) {
  let mixed = shuffle(items);
  if (mixed.join() === items.join()) mixed = [...mixed.slice(1), mixed[0]];
  $view.innerHTML = `${top}<h1>${esc(question)}</h1><p class="muted">Tippe in der richtigen Reihenfolge.</p>
    ${mixed.map(t => `<button class="answer">${esc(t)}</button>`).join('')}<div id="after"></div>`;
  let at = 0, errors = 0;
  $$('.answer').forEach((btn, i) => {
    btn.onclick = () => {
      if (mixed[i] === items[at]) {
        btn.disabled = true;
        btn.classList.add('right');
        btn.textContent = `${++at}. ${mixed[i]}`;
        if (at === items.length) done(errors < 2, errors ? 'Jetzt stimmt die Reihenfolge.' : 'Perfekt sortiert!');
      } else {
        errors++;
        btn.classList.add('wrong');
        setTimeout(() => btn.classList.remove('wrong'), 450);
      }
    };
  });
}

const ask = (top, task, done) => ({ match: askMatch, order: askOrder }[task[0]] || askChoice)(top, task, done);

function runLesson(w, l) {
  const tasks = l.play ? [...l.quiz, l.play] : l.quiz;
  let index = 0, right = 0, hearts = HEARTS;
  const step = () => {
    if (!hearts) return outOfHearts(w, l);
    if (index === tasks.length) return finish(w, l, right);
    window.scrollTo(0, 0);
    ask(head(index, tasks.length, hearts), tasks[index], (ok, why) => {
      if (ok) right++; else if (cfg().hearts) hearts--;
      if (!ok && l.quiz.includes(tasks[index])) rememberWrong(l, tasks[index]);
      index++;
      feedback(ok, why, step);
    });
  };
  step();
}

function outOfHearts(w, l) {
  $view.innerHTML = `<div class="hero">${mascot('sad')}<div class="bubble">Keine Herzen mehr. Schau dir die Lektion kurz an, dann klappt’s!</div></div>
    <button class="btn orange" id="again">Nochmal ansehen</button><a class="btn ghost" href="#/welt/${w.id}">Zur Übersicht</a>`;
  $('#again').onclick = () => viewLesson(w, l);
}

function finish(w, l, right) {
  const before = earned();
  const oldPoints = points(), oldLevel = level();
  const wasPassed = passed(l);
  state.best[l.id] = Math.max(state.best[l.id] || 0, right);
  const ok = right >= Math.ceil(l.quiz.length * PASS);
  if (right === total(l)) state.perfect = true;
  if (ok) {
    keepStreak();
    if (!wasPassed) {
      state.review[l.id] = { stage: 0, due: day(REVIEW_DAYS[0]) };
      logToday().lessons.push(l.id);
    }
  }
  addXp(points() - oldPoints);
  save();
  renderTop();
  const fresh = BADGES.filter(b => b[4]() && !before.includes(b[1]));
  const next = w.lessons[w.lessons.indexOf(l) + 1];
  if (ok) confetti();
  $view.innerHTML = `<div class="hero">${mascot(ok ? 'happy' : 'sad')}<div class="bubble">${ok ? 'Geschafft! 🎉' : 'Noch nicht ganz. Gleich nochmal?'}</div></div>
    <div class="card">${right} von ${total(l)} richtig · +${points() - oldPoints} Punkte${bar(right, total(l))}</div>
    ${level() > oldLevel ? `<div class="card">⬆️ Level ${level()} erreicht!</div>` : ''}
    ${fresh.map(([icon, name]) => `<div class="card">${icon} Neues Abzeichen: <strong>${name}</strong></div>`).join('')}
    ${ok ? `<div class="card">🏡 ${esc(l.home)}</div>` : ''}
    ${ok && next ? `<a class="btn" href="#/lektion/${next.id}">Nächste Lektion</a>` : ''}
    <button class="btn ${ok ? 'ghost' : 'orange'}" id="again">Nochmal</button>
    <a class="btn ghost" href="#/welt/${w.id}">Zur Übersicht</a>`;
  $('#again').onclick = () => runLesson(w, l);
  window.scrollTo(0, 0);
}

// ---------- Wiederholen ----------
function viewReview() {
  const wrong = dueWrong().slice(0, 6);
  const due = [
    ...wrong.map(w => ({ task: w.task, after: ok => answeredWrongAgain(w.key, ok) })),
    ...dueLessons().slice(0, 6).map(l => ({
      task: shuffle(l.quiz)[0],
      after: () => {
        const r = state.review[l.id];
        r.stage++;
        if (r.stage >= REVIEW_DAYS.length) { delete state.review[l.id]; state.reviewDone[l.id] = true; }
        else r.due = day(REVIEW_DAYS[r.stage] - REVIEW_DAYS[r.stage - 1]);
        save();
      },
    })),
  ];
  if (!due.length) {
    $view.innerHTML = `<h1>Üben</h1><div class="hero">${mascot()}<div class="bubble">Heute ist nichts zu wiederholen. Jede Lektion und jede falsche Frage kommt höchstens zweimal wieder.</div></div>
      <h2>Werkzeuge</h2>${allTools()}`;
    return;
  }
  $view.innerHTML = `<h1>Üben</h1><div class="hero">${mascot()}<div class="bubble">${due.length === 1 ? 'Eine kurze Frage' : `${due.length} kurze Fragen`} von früher.</div></div>
    <button class="btn" id="go">Start</button><h2>Werkzeuge</h2>${allTools()}`;
  $('#go').onclick = () => {
    let index = 0, right = 0;
    const step = () => {
      if (index === due.length) {
        state.reviews++;
        state.bonus += right * 5;
        addXp(right * 5);
        keepStreak();
        save();
        renderTop();
        confetti();
        $view.innerHTML = `<div class="hero">${mascot()}<div class="bubble">${right} von ${due.length} gewusst. +${right * 5} Punkte</div></div><a class="btn" href="#/">Fertig</a>`;
        return;
      }
      const { task, after } = due[index];
      ask(head(index, due.length, null), task, (ok, why) => {
        after(ok);
        if (ok) right++;
        index++;
        feedback(ok, why, step);
      });
    };
    step();
  };
}

// ---------- Shortcut-Trainer ----------
function viewTrainer() {
  const rounds = shuffle(SHORTCUTS).slice(0, 8);
  let index = 0, right = 0;
  const step = () => {
    if (index === rounds.length) {
      confetti();
      $view.innerHTML = `<div class="hero">${mascot()}<div class="bubble">${right} von ${rounds.length} Shortcuts gewusst!</div></div>
        <button class="btn" id="again">Neue Runde</button><a class="btn ghost" href="#/welt/davinci">Zurück</a>`;
      $('#again').onclick = viewTrainer;
      return;
    }
    const [key, meaning] = rounds[index];
    const wrong = shuffle(SHORTCUTS.filter(s => s[1] !== meaning)).slice(0, 2).map(s => s[1]);
    ask(`${head(index, rounds.length, null)}<div class="card keycap">${esc(key)}</div>`,
      ['Was macht diese Taste?', [meaning, ...wrong], `${key}: ${meaning}`], (ok, why) => {
        if (ok) right++;
        index++;
        feedback(ok, why, step);
      });
  };
  step();
}

// ---------- Navigation ----------
function renderTop() {
  $top.innerHTML = `<span class="stat">🔥 ${currentStreak()}</span><span class="stat">🏅 Level ${level()}</span><a class="stat" href="#/shop" aria-label="Shop">⭐ ${points()}</a>`;
}

function route() {
  const [, page, id] = location.hash.split('/');
  let tab = 'start';
  renderTop();
  const world = WORLDS.find(w => w.id === id);
  const lessonWorld = WORLDS.find(w => w.lessons.some(l => l.id === id));
  if (page === 'lernen') { tab = 'lernen'; viewLearn(); }
  else if (page === 'welt' && world) { tab = 'lernen'; viewWorld(world); }
  else if (page === 'lektion' && lessonWorld) { tab = 'lernen'; viewLesson(lessonWorld, lessonWorld.lessons.find(l => l.id === id)); }
  else if (page === 'werkstatt') { tab = 'werkstatt'; viewWorkshop(); }
  else if (page === 'projekt' && state.projects.some(p => p.id === id)) { tab = 'werkstatt'; viewProject(state.projects.find(p => p.id === id)); }
  else if (page === 'eigen' && id === 'neu') { tab = 'werkstatt'; viewOwnEdit(); }
  else if (page === 'eigen' && state.own.some(o => o.id === id)) { tab = 'werkstatt'; viewOwn(state.own.find(o => o.id === id)); }
  else if (page === 'kann') { tab = 'profil'; viewCan(); }
  else if (page === 'profil') { tab = 'profil'; viewProfile(); }
  else if (page === 'shop') { tab = 'profil'; viewShop(); }
  else if (page === 'einstellungen') { tab = 'profil'; viewSettings(); }
  else if (page === 'woche') { tab = 'profil'; viewWeek(id === '1' ? 1 : 0); }
  else if (page === 'pruefung' && world && unitsOf(world)[location.hash.split('/')[3]]) { tab = 'lernen'; viewTest(world, +location.hash.split('/')[3]); }
  else if (page === 'ueben') { tab = 'ueben'; viewReview(); }
  else if (page === 'spielplatz') { tab = 'ueben'; viewPlayground(); }
  else if (page === 'blende') { tab = 'ueben'; viewSimulator(); }
  else if (page === 'trainer') { tab = 'ueben'; viewTrainer(); }
  else if (page === 'befehle') { tab = 'ueben'; viewCommands(); }
  else if (page === 'neu') { tab = 'lernen'; viewNewTopic(id); }
  else if (page === 'abzeichen') { tab = 'profil'; viewBadges(); }
  else viewStart();
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
migrateTests();
applySettings();
route();
syncNow();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
