// Profil und Einstellungen. Nutzt state, save, $view usw. aus app.js.

const AVATARS = ['🦉', '🦊', '🐼', '🐸', '🐙', '🦁', '🐺', '🤖', '🎬', '🎮', '📷', '🚀', '🦄', '👾', '🧙', '🦖', '👑', '🐲', '💎'];
const TITLES = ['Schnittmeister', 'KI-Flüsterer', 'Legende'];
const ACCENTS = { lila: ['#6a5ae0', '#4636b0'], blau: ['#2563eb', '#1b46a8'], pink: ['#d6409f', '#9d2b73'], tuerkis: ['#0f9488', '#0a655e'],
  orange: ['#e8620c', '#a8460a'], rot: ['#dc2f45', '#9c1f30'], gold: ['#b98a00', '#836200'] };
const TIERS = ['', 'Grundlagen', 'Fortgeschritten', 'Profi'];
const CHOICES = {
  theme: [['auto', 'Wie das Gerät'], ['light', 'Hell'], ['dark', 'Dunkel']],
  accent: [['lila', 'Lila'], ['blau', 'Blau'], ['pink', 'Pink'], ['tuerkis', 'Türkis'], ['orange', 'Orange'], ['rot', 'Rot'], ['gold', 'Gold']],
  size: [['normal', 'Normal'], ['big', 'Groß']],
  goal: [[20, 'Locker · 20'], [50, 'Normal · 50'], [100, 'Ernsthaft · 100'], [150, 'Intensiv · 150']],
};
const SWITCHES = [['anim', 'Animationen und Clips bewegen'], ['hearts', 'Herzen (3 Fehler pro Lektion)'], ['review', 'Wiederholungen'],
  ['weekly', 'Wochenrückblick auf der Startseite'], ['sound', 'Töne bei Antworten'], ['buzz', 'Vibrieren bei Fehlern']];
const DEFAULT_SETTINGS = { title: '', name: '', avatar: '🦉', start: {}, off: {}, theme: 'auto', accent: 'lila', size: 'normal', goal: 50,
  anim: true, hearts: true, review: true, weekly: true, sound: false, buzz: false, onboarded: false };

// Nur bekannte Werte übernehmen (Einstellungen können aus einer Datei oder vom Abgleich kommen).
function cleanSettings(s) {
  const out = { ...DEFAULT_SETTINGS, start: {}, off: {} };
  if (!s || typeof s !== 'object') return out;
  out.name = String(s.name || '').slice(0, 30);
  if (AVATARS.includes(s.avatar)) out.avatar = s.avatar;
  for (const [key, options] of Object.entries(CHOICES)) if (options.some(o => o[0] === s[key])) out[key] = s[key];
  for (const [key] of SWITCHES) if (typeof s[key] === 'boolean') out[key] = s[key];
  if (TITLES.includes(s.title)) out.title = s.title;
  out.onboarded = !!s.onboarded;
  for (const [id, tier] of Object.entries(s.start || {})) if ([1, 2, 3].includes(tier)) out.start[id] = tier;
  for (const [id, off] of Object.entries(s.off || {})) if (off) out.off[id] = true;
  return out;
}

const cfg = () => state.settings;
function setCfg(change) {
  Object.assign(state.settings, change);
  state.settingsAt = Date.now();
  save();
  applySettings();
}

const activeWorlds = () => WORLDS.filter(w => !cfg().off[w.id]);
const tierOf = l => l.tier || 1;
// Lektionen unter dem eigenen Startniveau gelten als „kann ich schon“.
const skipped = (w, l) => tierOf(l) < (cfg().start[w.id] || 1);
const openLessons = w => w.lessons.filter(l => !skipped(w, l) && !passed(l));

function applySettings() {
  const root = document.documentElement, s = cfg();
  const dark = s.theme === 'dark' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.size = s.size;
  root.dataset.anim = s.anim ? 'on' : 'off';
  root.style.setProperty('--purple', ACCENTS[s.accent][0]);
  root.style.setProperty('--purple-d', ACCENTS[s.accent][1]);
  document.querySelector('meta[name=theme-color]').content = dark ? '#17131f' : '#fff7e8';
}

// Bewegte Bilder und Clips anhalten, wenn Animationen aus sind.
function freezeMedia() {
  if (cfg().anim) return;
  $$('.pic svg').forEach(s => s.pauseAnimations());
  $$('.pic video').forEach(v => { v.autoplay = false; v.pause(); });
}

// ---------- Töne und Vibration ----------
let audio = null;
function signal(ok) {
  if (cfg().buzz && !ok) navigator.vibrate?.(120);
  if (!cfg().sound) return;
  audio ||= new AudioContext();
  audio.resume();
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.frequency.setValueAtTime(ok ? 660 : 220, audio.currentTime);
  if (ok) osc.frequency.setValueAtTime(880, audio.currentTime + .1);
  gain.gain.setValueAtTime(.08, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .3);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + .3);
}

// ---------- Bausteine für Formulare ----------
const avatarPicker = () => `<div class="avatars">${AVATARS.filter(a => unlocked('avatar', a)).map(a => `<button type="button" class="avatar ${cfg().avatar === a ? 'on' : ''}" data-avatar="${a}" aria-label="Figur ${a}">${a}</button>`).join('')}</div>`;
const tierSelect = w => `<select data-start="${w.id}" aria-label="Niveau ${w.name}">${[1, 2, 3].filter(t => t === 1 || w.lessons.some(l => tierOf(l) === t))
  .map(t => `<option value="${t}" ${(cfg().start[w.id] || 1) === t ? 'selected' : ''}>${t === 1 ? 'Ich fange an' : t === 2 ? 'Grundlagen kann ich' : 'Nur noch Profi'}</option>`).join('')}</select>`;

function bindProfileInputs() {
  $$('[data-avatar]').forEach(b => {
    b.onclick = () => {
      setCfg({ avatar: b.dataset.avatar });
      $$('[data-avatar]').forEach(x => x.classList.toggle('on', x === b));
    };
  });
  $('#name').oninput = e => setCfg({ name: e.target.value.slice(0, 30) });
  $$('[data-start]').forEach(s => { s.onchange = () => setCfg({ start: { ...cfg().start, [s.dataset.start]: +s.value } }); });
}

// ---------- Erster Start ----------
function viewWelcome() {
  $view.innerHTML = `<h1>Dein Profil</h1><div class="hero">${mascot()}<div class="bubble">Kurz einstellen, dann passt die App zu dir. Du kannst alles später ändern.</div></div>
    <div class="card"><strong>Name</strong><input id="name" maxlength="30" placeholder="Wie heißt du?" value="${esc(cfg().name)}">
      <strong>Figur</strong>${avatarPicker()}</div>
    <h2>Was kannst du schon?</h2>
    <div class="card">${WORLDS.map(w => `<label class="row setting"><span class="grow">${w.icon} ${w.name}</span>${tierSelect(w)}</label>`).join('')}</div>
    <button class="btn" id="done">Los geht’s</button>`;
  bindProfileInputs();
  $('#done').onclick = () => {
    cfg().onboarded = true; // ohne Zeitstempel: ein neues Gerät überschreibt so keine abgeglichenen Einstellungen
    save();
    route();
  };
}

// ---------- Profil ----------
function viewProfile() {
  const crowns = WORLDS.reduce((n, w) => n + worldLevel(w), 0);
  const all = WORLDS.reduce((n, w) => n + unitsOf(w).length, 0);
  const stat = (value, name) => `<div class="card"><strong class="big">${value}</strong><span class="muted">${name}</span></div>`;
  $view.innerHTML = `<div class="profile"><span>${cfg().avatar}</span><div><h1>${esc(cfg().name) || 'Dein Profil'}</h1>${cfg().title ? `<span class="muted">🎖️ ${cfg().title}</span>` : ''}</div></div>
    <div class="card">Level ${level()} · ${points()} Punkte${bar(points() % 200, 200)}<span class="muted">Noch ${200 - (points() % 200)} bis Level ${level() + 1}</span></div>
    <div class="stats">${stat(`🔥 ${currentStreak()}`, 'Tage in Folge')}${stat(`👑 ${crowns}`, `von ${all} Leveln`)}${stat(`📚 ${doneTotal()}`, 'Lektionen')}${stat(`🏆 ${earned().length}`, `von ${BADGES.length} Abzeichen`)}</div>
    <a class="btn" href="#/shop">🛒 Shop · ${balance()} ⭐</a>
    <a class="btn ghost" href="#/kann">💪 Das kann ich</a>
    <a class="btn ghost" href="#/woche/0">📅 Wochenrückblick</a>
    <a class="btn ghost" href="#/abzeichen">🏆 Abzeichen</a>
    <a class="btn ghost" href="#/einstellungen">⚙️ Einstellungen</a>`;
}

// ---------- Einstellungen ----------
function viewSettings() {
  const choice = (key, name) => `<label class="row setting"><span class="grow">${name}</span><select data-choice="${key}">${CHOICES[key]
    .filter(([v]) => key !== 'accent' || unlocked('accent', v)).map(([v, text]) => `<option value="${v}" ${cfg()[key] === v ? 'selected' : ''}>${text}</option>`).join('')}</select></label>`;
  $view.innerHTML = `<p style="margin-top:8px"><a class="muted" href="#/profil">← Profil</a></p><h1>Einstellungen</h1>
    <h2>Profil</h2><div class="card"><strong>Name</strong><input id="name" maxlength="30" value="${esc(cfg().name)}"><strong>Figur</strong>${avatarPicker()}</div>
    <h2>Aussehen</h2><div class="card">${choice('theme', 'Design')}${choice('accent', 'Farbe')}${choice('size', 'Schrift')}</div>
    <h2>Lernen</h2><div class="card">${choice('goal', 'Tagesziel')}${SWITCHES.map(([key, name]) => `<label class="row setting"><span class="grow">${name}</span><input type="checkbox" data-switch="${key}" ${cfg()[key] ? 'checked' : ''}></label>`).join('')}</div>
    <h2>Lernwelten und Niveau</h2><div class="card">${WORLDS.map(w => `<div class="row setting"><label class="grow"><input type="checkbox" data-world="${w.id}" ${cfg().off[w.id] ? '' : 'checked'}> ${w.icon} ${w.name}</label>${tierSelect(w)}</div>`).join('')}</div>
    <h2>Abgleich und Sicherung</h2>${backupSection()}
    <h2>Zurücksetzen</h2><button class="btn ghost" id="welcome">Einrichtung nochmal zeigen</button>`;
  bindProfileInputs();
  bindBackupSection();
  $$('[data-choice]').forEach(s => { s.onchange = () => setCfg({ [s.dataset.choice]: s.dataset.choice === 'goal' ? +s.value : s.value }); });
  $$('[data-switch]').forEach(b => { b.onchange = () => setCfg({ [b.dataset.switch]: b.checked }); });
  $$('[data-world]').forEach(b => { b.onchange = () => setCfg({ off: { ...cfg().off, [b.dataset.world]: !b.checked } }); });
  $('#welcome').onclick = viewWelcome;
}

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applySettings());
