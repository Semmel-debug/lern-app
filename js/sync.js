// Automatischer Abgleich über ein geheimes GitHub-Gist. Der Schlüssel bleibt nur auf dem Gerät.

const TOKEN_KEY = 'lernapp-token';
const GIST_FILE = 'lern-app-stand.json';
const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Lern-App';
const sync = { gist: null, busy: false, again: false, timer: null, status: '', last: '' };

const token = () => localStorage.getItem(TOKEN_KEY);

async function github(path, options = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...options,
    cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token()}` },
  });
  if (!res.ok) throw new Error(res.status === 401 ? 'Schlüssel ungültig oder abgelaufen' : `GitHub antwortet mit ${res.status}`);
  return res.json();
}

// Sucht das Gist mit dem Stand, sonst null. Das älteste gewinnt, damit alle Geräte dasselbe nehmen.
async function findGist() {
  const all = await github('/gists?per_page=100');
  const mine = all.filter(g => g.files?.[GIST_FILE]).sort((a, b) => a.created_at.localeCompare(b.created_at));
  return mine[0]?.id || null;
}

async function readGist(id) {
  const file = (await github(`/gists/${id}`)).files[GIST_FILE];
  const text = file.truncated ? await (await fetch(file.raw_url, { cache: 'no-store' })).text() : file.content;
  return { text, data: readBackup(text) };
}

// Übernimmt den vereinten Stand, ohne Objekte auszutauschen, die eine offene Ansicht noch benutzt.
function applyState(merged) {
  for (const list of ['projects', 'own']) {
    const current = new Map(state[list].map(x => [x.id, x]));
    merged[list] = merged[list].map(x => (current.has(x.id) ? Object.assign(current.get(x.id), x) : x));
  }
  Object.assign(state, merged);
  localStorage.setItem(STORE, JSON.stringify(state));
  syncTopics();
  applySettings();
}

// Ansichten ohne laufende Aufgabe dürfen sich nach einem Abgleich neu zeichnen.
function refreshView() {
  const page = location.hash.split('/')[1] || '';
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  if (['', 'lernen', 'welt', 'abzeichen', 'kann', 'woche', 'werkstatt', 'profil', 'shop'].includes(page) && !typing && !$('.quizhead')) {
    const y = window.scrollY;
    route();
    window.scrollTo(0, y);
  } else renderTop();
}

async function syncNow() {
  if (!token() || !navigator.onLine) return;
  if (sync.busy) { sync.again = true; return; }
  sync.busy = true;
  setStatus('Gleiche ab …');
  try {
    sync.gist ||= await findGist();
    let remote = null;
    if (sync.gist) {
      remote = await readGist(sync.gist);
      const before = JSON.stringify(state);
      applyState(mergeState(state, remote.data));
      if (JSON.stringify(state) !== before) refreshView();
    }
    const content = JSON.stringify(state);
    if (!sync.gist) {
      const made = await github('/gists', { method: 'POST', body: JSON.stringify({ description: 'Lern-App Stand', public: false, files: { [GIST_FILE]: { content } } }) });
      sync.gist = made.id;
    } else if (content !== remote.text) {
      await github(`/gists/${sync.gist}`, { method: 'PATCH', body: JSON.stringify({ files: { [GIST_FILE]: { content } } }) });
    }
    sync.last = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    setStatus(`✓ Abgeglichen um ${sync.last}`);
  } catch (e) {
    sync.gist = null;
    setStatus(`⚠️ Abgleich ging nicht: ${e.message}`);
  }
  sync.busy = false;
  if (sync.again) { sync.again = false; scheduleSync(); }
}

function setStatus(text) {
  sync.status = text;
  const el = document.getElementById('syncstatus');
  if (el) el.textContent = text;
}

// Nach Änderungen kurz warten, damit nicht jeder Tastendruck hochlädt.
function scheduleSync() {
  if (!token()) return;
  clearTimeout(sync.timer);
  sync.timer = setTimeout(syncNow, 4000);
}

function syncCard() {
  if (token()) {
    return `<div class="card"><strong>🔄 Automatischer Abgleich ist an</strong>
      <p class="muted" id="syncstatus" role="status">${esc(sync.status)}</p>
      <button class="btn ghost" id="syncnow">Jetzt abgleichen</button>
      <button class="btn ghost" id="syncoff">Auf diesem Gerät ausschalten</button></div>`;
  }
  return `<form class="card" id="syncon"><strong>🔄 Automatisch abgleichen</strong>
    <p class="muted">Einmal pro Gerät: Bei GitHub anmelden, Schlüssel erzeugen (nur der Haken „gist“, bei „Expiration“ die Laufzeit wählen) und hier einfügen. Auf allen Geräten denselben oder je einen eigenen.</p>
    <a class="btn ghost" href="${TOKEN_URL}" target="_blank" rel="noopener">Schlüssel bei GitHub erzeugen</a>
    <input type="password" id="token" placeholder="Schlüssel (beginnt mit ghp_)" autocomplete="off" aria-label="GitHub-Schlüssel" required>
    <button class="btn">Einschalten</button>
    <p class="muted" id="syncstatus" role="status">${esc(sync.status)}</p></form>`;
}

function bindSyncCard() {
  if ($('#syncon')) {
    $('#syncon').onsubmit = async e => {
      e.preventDefault();
      localStorage.setItem(TOKEN_KEY, $('#token').value.trim());
      sync.gist = null;
      await syncNow();
      if (sync.status.startsWith('⚠️')) localStorage.removeItem(TOKEN_KEY);
      else viewSettings();
    };
    return;
  }
  $('#syncnow').onclick = syncNow;
  $('#syncoff').onclick = () => {
    localStorage.removeItem(TOKEN_KEY);
    sync.gist = null;
    sync.status = '';
    viewSettings();
  };
}

window.addEventListener('online', syncNow);
document.addEventListener('visibilitychange', () => {
  // Beim Verlassen sofort hochladen, beim Zurückkommen Neues holen.
  clearTimeout(sync.timer);
  syncNow();
});
