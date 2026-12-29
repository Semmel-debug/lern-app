// Level wie bei einem Spiel, „Das kann ich“ und der Wochenrückblick. Nutzt state usw. aus app.js.

// Was man nach jeder Lektion kann, in der Reihenfolge der Lektionen.
const CAN = {
  ki: ['erklären, was lokale KI ist und wann sie sich lohnt', 'einschätzen, was GPU, VRAM und RAM für KI bedeuten', 'Modellgröße, Quantisierung und Lizenz einordnen', 'Ollama installieren und ein Modell starten', 'mit LM Studio chatten', 'ein passendes Modell für eine Aufgabe wählen', 'Kontext, Tokens und Temperatur erklären', 'erklären, wie eine KI eigene Dokumente nutzt (RAG)', 'lokal Bilder erzeugen', 'sicher von unterwegs auf meinen PC zugreifen'],
  davinci: ['mich auf den Seiten von Resolve zurechtfinden', 'ein Projekt anlegen und Material importieren', 'Clips in die Timeline legen und schneiden', 'die wichtigsten Shortcuts nutzen', 'zwischen Cut- und Edit-Seite wählen', 'Stimme, Effekte und Musik abmischen', 'Titel und Untertitel einfügen', 'ein Bild in der Farbe grundkorrigieren', 'einen ersten Effekt in Fusion bauen', 'für YouTube und Reels exportieren'],
  github: ['Git und GitHub unterscheiden', 'Stände mit Commits speichern', 'Projekte klonen, holen und hochladen', 'mit Branches und Pull Requests arbeiten', 'eine Website mit GitHub Pages veröffentlichen', 'Issues, Forks und Stars nutzen'],
  claude: ['erklären, was Claude ist', 'Fragen mit Ziel und Hintergrund stellen', 'Claude Bilder und Dateien geben', 'Projekte in Claude nutzen', 'erklären, was Claude Code macht', 'erklären, wofür Verbindungen und Skills da sind'],
  apps: ['den Bildschirm mit OBS aufnehmen', 'Code in VS Code bearbeiten', 'am Handy mit CapCut schneiden', 'Grafiken in Canva bauen', 'erklären, wie ComfyUI Bilder erzeugt', 'Dateien in der Cloud sichern und teilen'],
  code: ['eine Seite mit HTML aufbauen', 'sie mit CSS gestalten', 'mit JavaScript auf Klicks reagieren', 'Variablen und Bedingungen nutzen', 'Schleifen und Funktionen schreiben', 'Seiten für Handy und PC anpassen', 'eine Website online bringen'],
  prompt: ['erklären, was ein Prompt ist', 'Zielgruppe und Zweck mitgeben', 'mit Beispielen den Stil zeigen', 'die Form der Antwort festlegen', 'Bild-Prompts schreiben', 'Prompts Schritt für Schritt verbessern'],
  foto: ['mit der Blende Licht und Unschärfe steuern', 'die passende Verschlusszeit wählen', 'ISO sinnvoll einsetzen', 'ein Bild gut aufbauen', 'hartes und weiches Licht nutzen', 'Bildrate und 180°-Regel anwenden', 'mit Einstellungsgrößen erzählen', 'sauberen Ton aufnehmen'],
  social: ['einen Hook für den Anfang bauen', 'Videos hochkant mit Untertiteln machen', 'die wichtigen Zahlen lesen', 'Videos im Voraus planen', 'Rechte an Musik und Bildern beachten', 'gut mit Kommentaren umgehen'],
  net: ['die Teile eines PCs erklären', 'mein Heimnetz verstehen', 'erklären, was Domains und DNS tun', 'Konten mit Passwort-Manager und 2FA schützen', 'Phishing erkennen', 'Daten nach der 3-2-1-Regel sichern'],
  mods: ['erklären, was eine Mod ist', 'den Aufbau einer Mod lesen', 'einfache Bedingungen in Lua schreiben', 'Tabellen in Lua nutzen', 'erklären, wie ein 3D-Modell entsteht', 'Fehler mit der Log-Datei finden'],
  web: ['herausfinden, was ein Kunde braucht', 'eine Startseite sinnvoll aufbauen', 'Domain und Hosting erklären', 'eine Seite auffindbar machen', 'an Impressum, Datenschutz und Bildrechte denken', 'ein Angebot schreiben und die Seite übergeben'],
};
const canDo = l => {
  if (l.can) return l.can;
  const w = WORLDS.find(x => x.lessons.includes(l));
  return CAN[w.id]?.[w.lessons.indexOf(l)] || l.title;
};

// ---------- Level: je 2 Lektionen und eine Prüfung ----------
function unitsOf(w) {
  const units = [];
  for (const tier of [1, 2, 3]) {
    const list = w.lessons.filter(l => tierOf(l) === tier);
    const own = [];
    for (let i = 0; i < list.length; i += 2) own.push(list.slice(i, i + 2));
    if (own.length > 1 && own.at(-1).length === 1) own.at(-2).push(...own.pop());
    units.push(...own);
  }
  return units;
}
const testKey = (w, unit) => `${w.id}/${unit[0].id}`;
// Ein Level zählt mit bestandener Prüfung, oder wenn es unter dem eigenen Startniveau liegt.
const unitDone = (w, i) => {
  const unit = unitsOf(w)[i];
  return skipped(w, unit[0]) || (!!state.tests[testKey(w, unit)] && unit.every(passed));
};
const worldLevel = w => unitsOf(w).filter((u, i) => unitDone(w, i)).length;

// Prüfungen aus der alten Einteilung (je 3 Lektionen) übernehmen.
function migrateTests() {
  for (const key of Object.keys(state.tests)) {
    const [, id, n] = key.match(/^(\w+):(\d+)$/) || [];
    const w = WORLDS.find(x => x.id === id);
    if (!w) continue;
    const old = w.lessons.filter(l => tierOf(l) === 1).slice(n * 3, n * 3 + 3);
    for (const unit of unitsOf(w)) if (old.includes(unit[0]) && unit.every(passed)) state.tests[testKey(w, unit)] = true;
    delete state.tests[key];
  }
}

function viewWorld(w) {
  const nowId = openLessons(w)[0]?.id;
  const wave = [0, 55, 80, 55, 0, -55, -80, -55];
  let n = 0;
  const step = (href, cls, inside, label, extra = '') => `<a class="step" style="--x:${wave[n++ % 8]}px" href="${href}">
    <span class="node ${cls}">${inside}</span>${extra}<small>${esc(label)}</small></a>`;
  const units = unitsOf(w);
  $view.innerHTML = `<div class="banner" style="--c:${w.color}"><h1>${w.icon} ${w.name}</h1>Level ${worldLevel(w)} von ${units.length} geschafft · ${doneIn(w)} von ${w.lessons.length} Lektionen</div>
    ${TOOLS.filter(t => t[0] === w.id).map(toolLink).join('')}${w.topic ? topicButtons(w) : ''}
    <label class="row card setting"><span class="grow">Dein Niveau</span>${tierSelect(w)}</label>
    <div class="path" style="--c:${w.color}">${units.map((unit, u) => {
      const tier = tierOf(unit[0]);
      const title = !u || tierOf(units[u - 1][0]) !== tier ? `<h2>${TIERS[tier]}${skipped(w, unit[0]) ? ' · kannst du schon' : ''}</h2>` : '';
      // Übersprungene Level bleiben als kleine Liste erreichbar.
      if (skipped(w, unit[0])) return `${title}<p class="muted">${unit.map(l => `<a href="#/lektion/${l.id}">${esc(l.title)}</a>`).join(' · ')}</p>`;
      const ready = unit.every(passed);
      return `${title}<div class="level ${unitDone(w, u) ? 'done' : ''}">${unitDone(w, u) ? '👑' : '⭐'} Level ${u + 1}</div>` +
        unit.map(l => {
          const done = passed(l);
          const stars = done ? Math.max(1, Math.round((state.best[l.id] / total(l)) * 3)) : 0;
          return step(`#/lektion/${l.id}`, done ? 'done' : l.id === nowId ? 'now' : '', done ? '✓' : l.id === nowId ? '▶' : w.lessons.indexOf(l) + 1, l.title,
            done ? `<span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>` : '');
        }).join('') +
        step(`#/pruefung/${w.id}/${u}`, unitDone(w, u) ? 'done' : ready ? 'now' : '', unitDone(w, u) ? '👑' : ready ? '🏁' : '🔒', `Prüfung Level ${u + 1}`);
    }).join('')}</div>`;
  if (w.topic) bindTopicButtons(w);
  $('[data-start]').onchange = e => { setCfg({ start: { ...cfg().start, [w.id]: +e.target.value } }); viewWorld(w); };
}

function viewTest(w, u) {
  const unit = unitsOf(w)[u];
  const back = `<a class="btn ghost" href="#/welt/${w.id}">Zur Übersicht</a>`;
  if (!unit.every(passed)) {
    $view.innerHTML = `<div class="hero">${mascot()}<div class="bubble">Die Prüfung öffnet, wenn du alle Lektionen von Level ${u + 1} geschafft hast.</div></div>${back}`;
    return;
  }
  if (unitDone(w, u)) {
    $view.innerHTML = `<div class="hero">${mascot()}<div class="bubble">👑 Level ${u + 1} in ${w.name} hast du schon.</div></div>${back}`;
    return;
  }
  const tasks = shuffle(unit.flatMap(l => l.quiz)).slice(0, 6);
  const need = Math.ceil(tasks.length * PASS);
  $view.innerHTML = `<h1>Prüfung: Level ${u + 1}</h1><div class="hero">${mascot()}<div class="bubble">${tasks.length} gemischte Fragen. ${need} richtige reichen.</div></div>
    <button class="btn" id="go">Los geht’s!</button>${back}`;
  $('#go').onclick = () => {
    let index = 0, right = 0;
    const next = () => {
      window.scrollTo(0, 0);
      if (index < tasks.length) {
        askChoice(head(index, tasks.length, null), tasks[index], (ok, why) => { if (ok) right++; index++; feedback(ok, why, next); });
        return;
      }
      const ok = right >= need;
      if (ok) {
        state.tests[testKey(w, unit)] = true;
        state.bonus += 20;
        addXp(20);
        keepStreak();
        save();
        renderTop();
        confetti();
      }
      $view.innerHTML = `<div class="hero">${mascot(ok ? 'happy' : 'sad')}<div class="bubble">${ok ? `👑 Level ${u + 1} geschafft! +20 Punkte` : `${right} von ${tasks.length}. Noch nicht ganz.`}</div></div>
        ${ok ? `<div class="card"><strong>Das kannst du jetzt:</strong>${unit.map(l => `<p>✓ ${esc(canDo(l))}</p>`).join('')}</div>` : '<button class="btn orange" id="again">Nochmal</button>'}${back}`;
      if (!ok) $('#again').onclick = () => viewTest(w, u);
    };
    next();
  };
}

// ---------- Das kann ich ----------
function viewCan() {
  $view.innerHTML = `<h1>Das kann ich</h1>
    <div class="card">${doneTotal()} von ${allLessons().length} Fähigkeiten${bar(doneTotal(), allLessons().length)}</div>
    ${activeWorlds().map(w => `<details class="card" ${doneIn(w) ? 'open' : ''}><summary><strong>${w.icon} ${w.name}</strong> · Level ${worldLevel(w)}/${unitsOf(w).length} · ${doneIn(w)}/${w.lessons.length}${bar(doneIn(w), w.lessons.length, w.color)}</summary>
      ${w.lessons.map(l => passed(l) || skipped(w, l) ? `<p>✓ Ich kann ${esc(canDo(l))}.</p>` : `<p class="muted">○ <a href="#/lektion/${l.id}">${esc(canDo(l))}</a></p>`).join('')}</details>`).join('')}`;
}

// ---------- Wochenrückblick ----------
// Die sieben Tage (Montag bis Sonntag) der Woche, back = wie viele Wochen zurück.
function weekDays(back = 0) {
  const monday = -((new Date().getDay() + 6) % 7) - back * 7;
  return Array.from({ length: 7 }, (_, i) => day(monday + i));
}
const weekXp = back => weekDays(back).reduce((s, d) => s + (state.log[d]?.xp || 0), 0);

function weekCard() {
  if (!cfg().weekly || state.seenWeek === weekDays()[0] || !weekXp(1)) return '';
  return '<a class="btn" href="#/woche/1">📅 Dein Wochenrückblick ist da</a>';
}

function viewWeek(back) {
  if (back === 1) { state.seenWeek = weekDays()[0]; save(); }
  const days = weekDays(back);
  const xp = days.map(d => state.log[d]?.xp || 0);
  const sum = weekXp(back), before = weekXp(back + 1);
  const ids = new Set(days.flatMap(d => state.log[d]?.lessons || []));
  const learned = allLessons().filter(l => ids.has(l.id));
  const active = days.filter(d => state.log[d]).length;
  const max = Math.max(cfg().goal, ...xp);
  const date = d => `${d.slice(8)}.${d.slice(5, 7)}.`;
  const diff = sum - before;
  $view.innerHTML = `<h1>Wochenrückblick</h1>
    <div class="chips"><a class="chip ${back === 0 ? 'on' : ''}" href="#/woche/0">Diese Woche</a><a class="chip ${back === 1 ? 'on' : ''}" href="#/woche/1">Letzte Woche</a></div>
    <p class="muted">${date(days[0])} bis ${date(days[6])}</p>
    <div class="hero">${mascot(sum ? 'happy' : 'sad')}<div class="bubble">${sum ? `${sum} Punkte an ${active} ${active === 1 ? 'Tag' : 'Tagen'}.` : 'In dieser Woche ist noch nichts passiert.'}
      ${before ? `<br><span class="muted">${diff >= 0 ? `${diff} mehr` : `${-diff} weniger`} als in der Woche davor</span>` : ''}</div></div>
    <div class="card week">${xp.map((v, i) => `<div><span>${v || ''}</span><i style="height:${Math.round(v / max * 90)}px" class="${v >= cfg().goal ? 'goal' : ''}"></i><small>${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][i]}</small></div>`).join('')}</div>
    <div class="card"><strong>Neu gelernt: ${learned.length}</strong>${learned.map(l => `<p>✓ ${esc(canDo(l))}</p>`).join('') || '<p class="muted">Noch keine neue Lektion.</p>'}</div>
    <a class="btn ghost" href="#/kann">Alles, was ich kann</a>`;
}
