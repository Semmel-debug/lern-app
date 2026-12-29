// Etappe 2: eigene Projekte, Notizen, eigene Lektionen, falsche Fragen und Sicherung.
// Nutzt state, save, $view usw. aus app.js (erst beim Aufruf, deshalb darf diese Datei vorher laden).

const STATUS = ['Idee', 'In Arbeit', 'Fertig'];
const KINDS = { web: ['🌐', 'Webseite'], video: ['🎬', 'Video'], mod: ['🎮', 'Mod'], other: ['💡', 'Sonstiges'] };
const TEMPLATES = {
  web: ['Ziel und Zielgruppe aufschreiben', 'Skizze der Seite zeichnen', 'HTML-Grundgerüst bauen', 'Gestalten mit CSS', 'Am Handy testen', 'Online stellen'],
  video: ['Idee und Hook notieren', 'Shot-Liste schreiben', 'Filmen', 'Rohschnitt', 'Ton, Farbe, Titel', 'Exportieren und posten'],
  mod: ['Idee festlegen', 'Beispiel-Mod ansehen', 'Kleinste Version bauen', 'Im Spiel testen', 'Fehler beheben'],
  other: [],
};
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const projectDone = p => p.steps.filter(s => s.done).length;

// ---------- Werkstatt-Übersicht ----------
function viewWorkshop() {
  const rank = p => [1, 0, 2][p.status];   // In Arbeit zuerst, Fertiges zuletzt
  const list = [...state.projects].sort((a, b) => rank(a) - rank(b));
  $view.innerHTML = `<h1>Werkstatt</h1>
    <form class="card" id="newproject">
      <strong>Neue Idee oder neues Projekt</strong>
      <input id="pname" maxlength="80" placeholder="z. B. Webseite für den Verein" required>
      <select id="pkind">${Object.entries(KINDS).map(([k, [icon, name]]) => `<option value="${k}">${icon} ${name}</option>`).join('')}</select>
      <button class="btn">Anlegen</button>
    </form>
    ${list.map(p => `<a class="card" href="#/projekt/${esc(p.id)}"><div class="row"><span class="emoji">${KINDS[p.kind][0]}</span>
      <span class="grow">${esc(p.name)}<br><span class="muted">${STATUS[p.status]} · ${projectDone(p)} von ${p.steps.length} Schritten</span></span></div>
      ${p.steps.length ? bar(projectDone(p), p.steps.length) : ''}</a>`).join('')}
    <h2>Eigene Lektionen</h2>
    ${state.own.map(o => `<a class="card" href="#/eigen/${esc(o.id)}">📝 ${esc(o.title)}<br><span class="muted">${o.cards.length} Karten</span></a>`).join('')}
    <a class="btn ghost" href="#/eigen/neu">＋ Eigene Lektion anlegen</a>`;
  $('#newproject').onsubmit = e => {
    e.preventDefault();
    const name = $('#pname').value.trim();
    if (!name) return;
    const kind = $('#pkind').value;
    const p = { id: newId(), name, kind, status: 0, note: '', updated: Date.now(), steps: TEMPLATES[kind].map(t => ({ t, done: false })) };
    state.projects.push(p);
    save();
    location.hash = `#/projekt/${p.id}`;
  };
}

function viewProject(p) {
  $view.innerHTML = `<p style="margin-top:8px"><a class="muted" href="#/werkstatt">← Werkstatt</a></p>
    <h1>${KINDS[p.kind][0]} ${esc(p.name)}</h1>
    <div class="chips">${STATUS.map((s, i) => `<button class="chip ${p.status === i ? 'on' : ''}" data-status="${i}">${s}</button>`).join('')}</div>
    <div class="card">${p.steps.length ? p.steps.map((s, i) => `<div class="row task">
        <label class="grow"><input type="checkbox" data-step="${i}" ${s.done ? 'checked' : ''}> <span>${esc(s.t)}</span></label>
        <button class="x" data-del="${i}" aria-label="Schritt löschen">✕</button></div>`).join('') : '<span class="muted">Noch keine Schritte.</span>'}
      <form class="row" id="addstep"><input class="grow" id="step" maxlength="120" placeholder="Nächster Schritt" required><button class="chip on">＋</button></form></div>
    <div class="card"><strong>Notizen</strong><textarea id="note" rows="5" placeholder="Einfälle, Links, Stand der Dinge">${esc(p.note)}</textarea></div>
    <button class="btn ghost" id="remove">Projekt löschen</button>`;
  const redraw = () => {
    p.updated = Date.now();
    const y = window.scrollY;
    save();
    renderTop();
    viewProject(p);
    window.scrollTo(0, y);
  };
  $$('[data-status]').forEach(b => { b.onclick = () => { p.status = +b.dataset.status; if (p.status === 2) confetti(); redraw(); }; });
  $$('[data-step]').forEach(box => {
    box.onchange = () => {
      p.steps[+box.dataset.step].done = box.checked;
      if (box.checked && p.status === 0) p.status = 1;
      if (box.checked && projectDone(p) === p.steps.length) { p.status = 2; confetti(); }
      else if (!box.checked && p.status === 2) p.status = 1;
      redraw();
    };
  });
  $$('[data-del]').forEach(b => { b.onclick = () => { p.steps.splice(+b.dataset.del, 1); redraw(); }; });
  $('#addstep').onsubmit = e => {
    e.preventDefault();
    const t = $('#step').value.trim();
    if (!t) return;
    p.steps.push({ t, done: false });
    if (p.status === 2) p.status = 1;
    redraw();
  };
  $('#note').oninput = e => { p.note = e.target.value; p.updated = Date.now(); save(); };
  $('#remove').onclick = () => {
    if (!confirm(`Projekt „${p.name}“ wirklich löschen?`)) return;
    state.projects = state.projects.filter(x => x.id !== p.id);
    state.deleted[p.id] = Date.now();
    save();
    location.hash = '#/werkstatt';
  };
}

// ---------- Eigene Lektionen ----------
const AI_PROMPT = 'Schreib mir Karteikarten zum Thema „HIER THEMA“. Gib nur Zeilen in genau dieser Form aus, ohne Nummern und ohne weiteren Text: Frage = kurze Antwort. Mach 8 Zeilen.';

// Von Claude gebaute Animationen zu eigenen Lektionen: Titel (klein geschrieben) -> SVG.
const OWN_ANIM = {};

function copyText(text, done) {
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => done(true), () => done(false));
}

// Eine Karte je Zeile: "Frage = Antwort"
function parseCards(text) {
  return text.split('\n').map(line => {
    const at = line.indexOf('=');
    return at < 0 ? null : [line.slice(0, at).trim(), line.slice(at + 1).trim()];
  }).filter(c => c && c[0] && c[1]);
}

function viewOwnEdit(o) {
  $view.innerHTML = `<p style="margin-top:8px"><a class="muted" href="#/werkstatt">← Werkstatt</a></p>
    <h1>${o ? 'Lektion bearbeiten' : 'Eigene Lektion'}</h1>
    <form class="card" id="own">
      <strong>Titel</strong><input id="title" maxlength="80" value="${o ? esc(o.title) : ''}" required>
      <strong>Karten</strong><span class="muted">Eine pro Zeile: Frage = Antwort</span>
      <textarea id="cards" rows="9" placeholder="Was macht Strg + B? = Clip teilen" required>${o ? esc(o.cards.map(c => c.join(' = ')).join('\n')) : ''}</textarea>
      <p class="muted" id="msg" role="status"></p>
      <button class="btn">Speichern</button></form>
    <button class="btn ghost" id="prompt">📋 Prompt für eine KI kopieren</button>
    <div class="card muted" id="prompttext">${esc(AI_PROMPT)}</div>`;
  $('#own').onsubmit = e => {
    e.preventDefault();
    const title = $('#title').value.trim();
    const cards = parseCards($('#cards').value);
    if (!title || !cards.length) { $('#msg').textContent = 'Es braucht einen Titel und mindestens eine Zeile mit „=“.'; return; }
    const target = o || { id: newId() };
    Object.assign(target, { title, cards, updated: Date.now() });
    if (!o) state.own.push(target);
    save();
    location.hash = `#/eigen/${target.id}`;
  };
  $('#prompt').onclick = () => {
    copyText(AI_PROMPT, ok => { $('#prompt').textContent = ok ? '✓ Kopiert' : 'Kopieren ging nicht: Text unten markieren'; });
  };
}

function viewOwn(o) {
  $view.innerHTML = `<p style="margin-top:8px"><a class="muted" href="#/werkstatt">← Werkstatt</a></p>
    <h1>📝 ${esc(o.title)}</h1>
    <div class="pic">${OWN_ANIM[o.title.trim().toLowerCase()] || Pic.deck(o.cards)}</div>
    <div class="card">${o.cards.map(c => `<p><strong>${esc(c[0])}</strong><br>${esc(c[1])}</p>`).join('')}</div>
    <button class="btn" id="go">Üben</button>
    <button class="btn ghost" id="edit">Bearbeiten</button>
    <button class="btn ghost" id="claude">✨ Für Claude kopieren</button>
    <p class="muted" id="msg" role="status">Für eine schönere Animation: kopieren und Claude in den Chat einfügen.</p>
    <button class="btn ghost" id="remove">Lektion löschen</button>`;
  stagger();
  $('#claude').onclick = () => copyText(`Bau mir für meine Lektion in der Lern-App eine passende Animation.\nTitel: ${o.title}\n${o.cards.map(c => c.join(' = ')).join('\n')}`,
    ok => { $('#msg').textContent = ok ? '✓ Kopiert. Jetzt Claude in den Chat einfügen.' : 'Kopieren ging nicht.'; });
  $('#go').onclick = () => runOwn(o);
  $('#edit').onclick = () => viewOwnEdit(o);
  $('#remove').onclick = () => {
    if (!confirm(`Lektion „${o.title}“ wirklich löschen?`)) return;
    state.own = state.own.filter(x => x.id !== o.id);
    state.deleted[o.id] = Date.now();
    save();
    location.hash = '#/werkstatt';
  };
}

// Ab 3 verschiedenen Antworten als Auswahlfrage, sonst als Karteikarte zum Umdrehen.
function runOwn(o) {
  const cards = shuffle(o.cards);
  const answers = [...new Set(o.cards.map(c => c[1]))];
  let index = 0, right = 0;
  const step = () => {
    window.scrollTo(0, 0);
    if (index === cards.length) {
      const gain = o.lastDay === day() ? 0 : right * 2;   // Punkte nur einmal am Tag
      o.lastDay = day();
      state.bonus += gain;
      addXp(gain);
      keepStreak();
      save();
      renderTop();
      confetti();
      $view.innerHTML = `<div class="hero">${mascot()}<div class="bubble">${right} von ${cards.length} gewusst.${gain ? ` +${gain} Punkte` : ''}</div></div>
        <button class="btn" id="again">Nochmal</button><a class="btn ghost" href="#/werkstatt">Zur Werkstatt</a>`;
      $('#again').onclick = () => runOwn(o);
      return;
    }
    const [q, a] = cards[index];
    const top = head(index, cards.length, null);
    if (answers.length >= 3) {
      const wrong = shuffle(answers.filter(x => x !== a)).slice(0, 3);
      askChoice(top, [q, [a, ...wrong], `Antwort: ${a}`], (ok, why) => { if (ok) right++; index++; feedback(ok, why, step); });
    } else {
      $view.innerHTML = `${top}<h1>${esc(q)}</h1><button class="btn" id="show">Antwort zeigen</button><div id="after"></div>`;
      $('#show').onclick = () => {
        $('#show').remove();
        $('#after').innerHTML = `<div class="card">${esc(a)}</div><button class="btn" id="yes">Wusste ich</button><button class="btn orange" id="no">Noch nicht</button>`;
        $('#yes').onclick = () => { right++; index++; step(); };
        $('#no').onclick = () => { index++; step(); };
      };
    }
  };
  step();
}

// ---------- Falsche Fragen: kommen höchstens zweimal wieder ----------
function rememberWrong(lesson, question) {
  state.wrong[`${lesson.id}:${lesson.quiz.indexOf(question)}`] = { n: 0, due: day(1), at: Date.now() };
  save();
}

function dueWrong() {
  const lessons = allLessons();
  return Object.entries(state.wrong).filter(([, w]) => w.due <= day()).map(([key]) => {
    const [id, i] = key.split(':');
    const lesson = lessons.find(l => l.id === id);
    return lesson && lesson.quiz[+i] ? { key, task: lesson.quiz[+i] } : null;
  }).filter(Boolean);
}

function answeredWrongAgain(key, ok) {
  const w = state.wrong[key];
  if (!w) return;
  if (ok || ++w.n >= 2) { delete state.wrong[key]; state.deleted[`w:${key}`] = Date.now(); }
  else w.due = day(2);
  save();
}

// ---------- Sicherung und Abgleich (in den Einstellungen) ----------
function backupSection() {
  return `${syncCard()}
    <div class="card"><p class="muted">Oder von Hand: hier speichern oder teilen, auf dem anderen Gerät „Zusammenführen“.</p>
      <button class="btn ghost" id="export">⬇️ Sicherung speichern</button>
      <button class="btn ghost" id="share" hidden>📤 An anderes Gerät teilen</button>
      <label class="btn ghost">🔀 Zusammenführen<input type="file" data-import="merge" accept=".json,.txt,application/json,text/plain" hidden></label>
      <label class="btn ghost" ${token() ? 'hidden' : ''}>♻️ Stand ersetzen<input type="file" data-import="replace" accept=".json,.txt,application/json,text/plain" hidden></label>
      <p class="muted" id="msg" role="status"></p></div>`;
}

function bindBackupSection() {
  bindSyncCard();
  $('#export').onclick = exportBackup;
  // Teilen-Knopf nur, wenn das Gerät Dateien teilen kann (vor allem Handys).
  const file = backupFile();
  if (navigator.canShare?.({ files: [file] })) {
    $('#share').hidden = false;
    $('#share').onclick = () => navigator.share({ files: [backupFile()] }).catch(() => {});
  }
  $$('[data-import]').forEach(input => {
    input.onchange = () => { importBackup(input.files[0], input.dataset.import); input.value = ''; };
  });
}

// ---------- Sicherung ----------
// Als .txt-Typ, weil Handys JSON-Dateien oft nicht teilen; geladen wird beides.
function backupFile() {
  return new File([JSON.stringify(state)], `lern-app-sicherung-${day()}.txt`, { type: 'text/plain' });
}

function exportBackup() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `lern-app-sicherung-${day()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('#msg').textContent = 'Datei liegt bei deinen Downloads.';
}

// Prüft die Datei, damit eine kaputte Sicherung nicht die App lahmlegt. Wirft bei Unsinn.
function readBackup(text) {
  const d = JSON.parse(text);
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!isObj(d) || !isObj(d.best)) throw new Error('keine Sicherung');
  for (const key of ['streak', 'maxStreak', 'bonus', 'reviews']) d[key] = Number(d[key]) || 0;
  for (const key of Object.keys(d.best)) d.best[key] = Number(d.best[key]) || 0;
  for (const key of ['review', 'notes', 'wrong', 'sim', 'tests', 'log', 'deleted', 'noteAt', 'reviewDone']) if (!isObj(d[key])) d[key] = {};
  for (const [date, e] of Object.entries(d.log)) d.log[date] = { xp: Number(e?.xp) || 0, lessons: Array.isArray(e?.lessons) ? e.lessons.map(String) : [] };
  d.codeAt = Number(d.codeAt) || 0;
  d.seenWeek = String(d.seenWeek || '');
  d.settings = cleanSettings(d.settings);
  d.settingsAt = Number(d.settingsAt) || 0;
  for (const list of ['bought', 'rewards']) d[list] = (Array.isArray(d[list]) ? d[list] : []).filter(x => x && typeof x.id === 'string' && Number(x.price) > 0);
  d.code = isObj(d.code) ? { html: String(d.code.html || ''), css: String(d.code.css || ''), js: String(d.code.js || '') } : null;
  if (!isObj(d.today)) d.today = { day: null, xp: 0 };
  d.today.xp = Number(d.today.xp) || 0;
  d.projects = (Array.isArray(d.projects) ? d.projects : []).filter(p => isObj(p) && Array.isArray(p.steps)).map(p => ({
    id: String(p.id), name: String(p.name), kind: KINDS[p.kind] ? p.kind : 'other', status: STATUS[p.status] ? +p.status : 0,
    note: String(p.note || ''), updated: Number(p.updated) || 0, steps: p.steps.filter(isObj).map(s => ({ t: String(s.t), done: !!s.done })),
  }));
  d.own = (Array.isArray(d.own) ? d.own : []).filter(o => isObj(o) && Array.isArray(o.cards)).map(o => ({
    id: String(o.id), title: String(o.title), lastDay: o.lastDay, updated: Number(o.updated) || 0, cards: o.cards.filter(Array.isArray).map(c => [String(c[0]), String(c[1])]),
  }));
  d.topics = cleanTopics(d.topics);
  return d;
}

// Zwei Stände vereinen: von allem das Weiteste, bei Projekten und Lektionen die neuere Fassung.
function mergeState(mine, other) {
  const m = JSON.parse(JSON.stringify(mine));
  const later = (other.lastDay || '') > (m.lastDay || '');
  if (later) { m.streak = other.streak; m.lastDay = other.lastDay; }
  else if (other.lastDay === m.lastDay) m.streak = Math.max(m.streak, other.streak);
  for (const key of ['maxStreak', 'bonus', 'reviews']) m[key] = Math.max(m[key] || 0, other[key] || 0);
  m.perfect = !!(m.perfect || other.perfect);
  // Eine Lektion, die auf einer Seite fertig wiederholt ist, kommt nicht zurück.
  const review = {};
  for (const id of new Set([...Object.keys(m.review), ...Object.keys(other.review)])) {
    const a = m.review[id], b = other.review[id];
    if (m.reviewDone[id] || other.reviewDone[id]) continue;
    review[id] = a && b ? (a.stage >= b.stage ? a : b) : a || b;
  }
  m.review = review;
  for (const [id, n] of Object.entries(other.best)) m.best[id] = Math.max(m.best[id] || 0, n);
  for (const [key, w] of Object.entries(other.wrong)) if (!m.wrong[key] || w.n > m.wrong[key].n) m.wrong[key] = w;
  // Notizen: die neuere Fassung gewinnt (auch Löschen). Ohne Zeitstempel werden beide behalten.
  for (const id of new Set([...Object.keys(other.notes), ...Object.keys(other.noteAt)])) {
    const mineAt = m.noteAt[id] || 0, theirAt = other.noteAt[id] || 0;
    const own = m.notes[id], note = other.notes[id];
    if (theirAt > mineAt) {
      if (note) m.notes[id] = String(note); else delete m.notes[id];
      m.noteAt[id] = theirAt;
    } else if (!theirAt && !mineAt && note) {
      if (!own || String(note).includes(own)) m.notes[id] = String(note);
      else if (!own.includes(note)) m.notes[id] = `${own}\n${note}`;
    }
  }
  for (const [id, at] of Object.entries(other.deleted)) m.deleted[id] = Math.max(m.deleted[id] || 0, at);
  for (const [key, w] of Object.entries(m.wrong)) if ((m.deleted[`w:${key}`] || 0) >= (w.at || 1)) delete m.wrong[key];
  for (const list of ['projects', 'own', 'topics']) {
    const byId = new Map(m[list].map(x => [x.id, x]));
    for (const x of other[list]) if (!byId.has(x.id) || (x.updated || 0) > (byId.get(x.id).updated || 0)) byId.set(x.id, x);
    m[list] = [...byId.values()].filter(x => !(m.deleted[x.id] >= (x.updated || 0)));
  }
  Object.assign(m.sim, other.sim);
  Object.assign(m.tests, other.tests);
  Object.assign(m.reviewDone, other.reviewDone);
  for (const [date, e] of Object.entries(other.log)) {
    const mine = m.log[date] || { xp: 0, lessons: [] };
    m.log[date] = { xp: Math.max(mine.xp, e.xp), lessons: [...new Set([...mine.lessons, ...e.lessons])] };
  }
  if ((other.seenWeek || '') > (m.seenWeek || '')) m.seenWeek = other.seenWeek;
  if (other.today.day === day() && (m.today.day !== day() || other.today.xp > m.today.xp)) m.today = other.today;
  if (!m.code || other.codeAt > m.codeAt) { m.code = other.code || m.code; m.codeAt = Math.max(m.codeAt, other.codeAt); }
  // Käufe von allen Geräten zählen zusammen, gelöschte Belohnungen bleiben weg.
  for (const list of ['bought', 'rewards']) {
    const byId = new Map([...other[list], ...m[list]].map(x => [x.id, x]));
    m[list] = [...byId.values()].filter(x => !m.deleted[x.id]).sort((a, b) => a.id.localeCompare(b.id));
  }
  // Einstellungen: die zuletzt geänderten gelten.
  if (other.settingsAt > m.settingsAt) { m.settings = other.settings; m.settingsAt = other.settingsAt; }
  return m;
}

function importBackup(file, mode) {
  if (!file) return;
  file.text().then(text => {
    let data = readBackup(text);
    if (mode === 'merge') data = mergeState(state, data);
    else if (!confirm('Den Stand auf diesem Gerät durch die Sicherung ersetzen?')) return;
    localStorage.setItem(STORE, JSON.stringify(data));
    state = load();
    syncTopics();
    applySettings();
    renderTop();
    viewSettings();
    $('#msg').textContent = mode === 'merge' ? 'Zusammengeführt.' : 'Sicherung geladen.';
  }).catch(() => { $('#msg').textContent = 'Das ist keine Sicherung der Lern-App.'; });
}
