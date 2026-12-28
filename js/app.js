const WORLDS = [WORLD_KI, WORLD_DAVINCI];
const STORE = 'lernapp-v1';
const PASS = 0.6; // Anteil richtiger Antworten, ab dem eine Lektion geschafft ist

const $view = document.getElementById('view');
const $top = document.getElementById('top');

// ---------- Speicher ----------
function load() {
  const empty = { best: {}, streak: 0, lastDay: null, maxStreak: 0, perfect: false };
  try { return { ...empty, ...JSON.parse(localStorage.getItem(STORE)) }; }
  catch { return empty; }
}
let state = load();
const save = () => localStorage.setItem(STORE, JSON.stringify(state));

// Lokales Datum, nicht UTC, sonst kippt der Tag nachts falsch.
function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
const currentStreak = () => (state.lastDay === day() || state.lastDay === day(-1) ? state.streak : 0);

const allLessons = () => WORLDS.flatMap(w => w.lessons);
const passed = l => (state.best[l.id] || 0) >= Math.ceil(l.quiz.length * PASS);
const points = () => Object.values(state.best).reduce((sum, n) => sum + n * 10, 0);
const doneIn = w => w.lessons.filter(passed).length;
const doneTotal = () => allLessons().filter(passed).length;

// ---------- Abzeichen ----------
const BADGES = [
  ['🚀', 'Erster Schritt', 'Erste Lektion geschafft', '#3b6ef5', () => doneTotal() >= 1],
  ['📚', 'Dranbleiber', '5 Lektionen geschafft', '#8a5cf6', () => doneTotal() >= 5],
  ['🎯', 'Volltreffer', 'Ein Quiz ohne Fehler', '#e5484d', () => state.perfect],
  ['🔥', '3 Tage', '3 Tage am Stück', '#f76b15', () => state.maxStreak >= 3],
  ['⚡', '7 Tage', '7 Tage am Stück', '#f5b400', () => state.maxStreak >= 7],
  ['💯', '100 Punkte', '100 Punkte gesammelt', '#12a594', () => points() >= 100],
  ['💎', '500 Punkte', '500 Punkte gesammelt', '#0ea5e9', () => points() >= 500],
  ['🧠', 'KI-Kenner', 'Alle KI-Lektionen', '#d6409f', () => doneIn(WORLD_KI) === WORLD_KI.lessons.length],
  ['🎬', 'Cutter', 'Alle DaVinci-Lektionen', '#30a46c', () => doneIn(WORLD_DAVINCI) === WORLD_DAVINCI.lessons.length],
  ['🏆', 'Alles geschafft', 'Alle Lektionen', '#c99a2e', () => doneTotal() === allLessons().length],
];
const earned = () => BADGES.filter(b => b[4]()).map(b => b[1]);

// ---------- Ansichten ----------
const bar = (a, b) => `<div class="bar"><i style="width:${(a / b) * 100}%"></i></div>`;

function lessonRow(l, i) {
  const done = passed(l);
  return `<a class="card row" href="#/lektion/${l.id}">
    <span class="num ${done ? 'done' : ''}">${done ? '✓' : i + 1}</span>
    <span class="grow">${l.title}<br><span class="muted">${done ? `${state.best[l.id]} von ${l.quiz.length} richtig` : `${l.quiz.length} Fragen`}</span></span>
  </a>`;
}

function worldCard(w) {
  return `<a class="card" href="#/welt/${w.id}">
    <strong>${w.icon} ${w.name}</strong><br><span class="muted">${doneIn(w)} von ${w.lessons.length} Lektionen</span>
    ${bar(doneIn(w), w.lessons.length)}</a>`;
}

function viewStart() {
  const next = allLessons().find(l => !passed(l));
  const world = next && WORLDS.find(w => w.lessons.includes(next));
  $view.innerHTML = `<h1>Hallo! 👋</h1>
    ${next
      ? `<a class="card next" href="#/lektion/${next.id}"><span class="muted">Weiterlernen · ${world.name}</span><br><strong>${next.title}</strong></a>`
      : `<div class="card next"><strong>Alles geschafft! 🏆</strong><br><span class="muted">Du kannst jede Lektion wiederholen.</span></div>`}
    <h2>Lernwelten</h2>${WORLDS.map(worldCard).join('')}`;
}

function viewLearn() {
  $view.innerHTML = `<h1>Lernen</h1>${WORLDS.map(worldCard).join('')}
    <p class="muted">Weitere Lernwelten kommen später.</p>`;
}

function viewWorld(w) {
  $view.innerHTML = `<h1>${w.icon} ${w.name}</h1>${w.lessons.map(lessonRow).join('')}`;
}

function viewBadges() {
  const have = earned();
  $view.innerHTML = `<h1>Abzeichen</h1><p class="muted">${have.length} von ${BADGES.length} freigeschaltet</p>
    <div class="badges">${BADGES.map(([icon, name, desc, color]) => `
      <div class="badge ${have.includes(name) ? '' : 'locked'}">
        <div class="icon" style="background:${color}">${icon}</div>
        <strong>${name}</strong><br><span class="muted">${desc}</span></div>`).join('')}</div>`;
}

function viewLesson(w, l) {
  $view.innerHTML = `<p class="muted" style="margin-top:16px"><a href="#/welt/${w.id}">← ${w.name}</a></p>
    <h1>${l.title}</h1>
    <div class="pic">${l.pic}</div>
    ${l.text.map(t => `<p>${t}</p>`).join('')}
    <div class="card home"><strong>Für zu Hause</strong><br>${l.home}</div>
    <button class="btn" id="go">Zum Quiz</button>`;
  document.getElementById('go').onclick = () => runQuiz(w, l);
}

const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function runQuiz(w, l, index = 0, right = 0) {
  if (index === l.quiz.length) return finish(w, l, right);
  const [question, answers, why] = l.quiz[index];
  const order = shuffle(answers);
  $view.innerHTML = `<p class="muted" style="margin-top:16px">Frage ${index + 1} von ${l.quiz.length}</p>
    ${bar(index, l.quiz.length)}<h1>${question}</h1>
    ${order.map(a => `<button class="answer">${a}</button>`).join('')}
    <div id="after"></div>`;
  window.scrollTo(0, 0);
  const buttons = [...$view.querySelectorAll('.answer')];
  buttons.forEach((btn, i) => {
    btn.onclick = () => {
      const ok = order[i] === answers[0];
      buttons.forEach((b, j) => {
        b.disabled = true;
        if (order[j] === answers[0]) b.classList.add('right');
      });
      if (!ok) btn.classList.add('wrong');
      const after = document.getElementById('after');
      after.innerHTML = `<p><strong>${ok ? 'Richtig! +1' : 'Leider nicht.'}</strong> ${why}</p><button class="btn">Weiter</button>`;
      after.querySelector('button').onclick = () => runQuiz(w, l, index + 1, right + (ok ? 1 : 0));
      after.scrollIntoView({ block: 'nearest' });
    };
  });
}

function finish(w, l, right) {
  const before = earned();
  const oldPoints = points();
  state.best[l.id] = Math.max(state.best[l.id] || 0, right);
  const ok = right >= Math.ceil(l.quiz.length * PASS);
  if (right === l.quiz.length) state.perfect = true;
  if (ok && state.lastDay !== day()) {
    state.streak = state.lastDay === day(-1) ? state.streak + 1 : 1;
    state.lastDay = day();
    state.maxStreak = Math.max(state.maxStreak, state.streak);
  }
  save();
  renderTop();

  const fresh = BADGES.filter(b => b[4]() && !before.includes(b[1]));
  const next = w.lessons[w.lessons.indexOf(l) + 1];
  const gained = points() - oldPoints;
  $view.innerHTML = `<h1>${ok ? 'Geschafft! 🎉' : 'Noch nicht ganz'}</h1>
    <div class="card"><strong>${right} von ${l.quiz.length} richtig</strong><br>
      <span class="muted">${gained ? `+${gained} Punkte` : 'Punkte gibt es, wenn du dein bestes Ergebnis übertriffst.'}</span></div>
    ${fresh.map(([icon, name, , color]) => `<div class="card row"><span class="num" style="background:${color};border:0">${icon}</span><span class="grow">Neues Abzeichen: <strong>${name}</strong></span></div>`).join('')}
    ${ok ? `<div class="card home"><strong>Für zu Hause</strong><br>${l.home}</div>` : ''}
    ${ok && next ? `<a class="btn" href="#/lektion/${next.id}">Nächste Lektion</a>` : ''}
    <button class="btn ${ok ? 'ghost' : ''}" id="again">Quiz wiederholen</button>
    <a class="btn ghost" href="#/welt/${w.id}">Zur Übersicht</a>`;
  document.getElementById('again').onclick = () => runQuiz(w, l);
  window.scrollTo(0, 0);
}

// ---------- Navigation ----------
function renderTop() {
  $top.innerHTML = `<span class="stat">🔥 ${currentStreak()} ${currentStreak() === 1 ? 'Tag' : 'Tage'}</span><span class="stat">⭐ ${points()} Punkte</span>`;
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
  else if (page === 'abzeichen') { tab = 'abzeichen'; viewBadges(); }
  else viewStart();
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
