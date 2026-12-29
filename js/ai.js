// Neue Themen direkt in der App von einer KI schreiben lassen (Gemini, Gratis-Stufe).
// Der Schlüssel bleibt nur auf dem Gerät. Die Themen selbst liegen in state.topics und werden abgeglichen.

const AI_KEY = 'lernapp-ki';
const AI_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const AI_MODELS = ['gemini-flash-latest', 'gemini-3.8-flash']; // das zweite, falls es den ersten Namen nicht mehr gibt
const AI_KEY_URL = 'https://aistudio.google.com/apikey';
const TOPIC_COLORS = ['#7c3aed', '#0369a1', '#be185d', '#15803d', '#b45309'];
const aiKey = () => localStorage.getItem(AI_KEY);

// Alles, was von der KI, aus einer Datei oder vom Abgleich kommt, wird hier auf die erwartete Form gebracht.
function cleanTopic(t) {
  const str = (x, max) => (typeof x === 'string' ? x.trim().slice(0, max) : '');
  if (!t || typeof t !== 'object') return null;
  const id = str(t.id, 40).replace(/[^a-z0-9]/gi, '');
  const name = str(t.name, 40).replace(/[<>&"]/g, '');
  const lessons = (Array.isArray(t.lessons) ? t.lessons : []).map(l => {
    if (!l || typeof l !== 'object') return null;
    const quiz = (Array.isArray(l.quiz) ? l.quiz : []).map(q => {
      const c = [str(q?.question, 200), str(q?.right, 120), str(q?.wrong1, 120), str(q?.wrong2, 120), str(q?.why, 250)];
      return c[0] && c[1] && c[2] && c[3] && new Set(c.slice(1, 4)).size === 3
        ? { question: c[0], right: c[1], wrong1: c[2], wrong2: c[3], why: c[4] } : null;
    }).filter(Boolean).slice(0, 4);
    const out = { id: str(l.id, 60).replace(/[^a-z0-9-]/gi, ''), tier: [1, 2, 3].includes(l.tier) ? l.tier : 1, title: str(l.title, 70), can: str(l.can, 120), text: str(l.text, 700),
      home: str(l.home, 250), steps: (Array.isArray(l.steps) ? l.steps : []).map(s => str(s, 60)).filter(Boolean).slice(0, 5), quiz };
    return out.id && out.title && out.text && out.steps.length && quiz.length ? out : null;
  }).filter(Boolean);
  return id && name && lessons.length ? { id, name, lessons, updated: Number(t.updated) || 0 } : null;
}
const cleanTopics = list => (Array.isArray(list) ? list : []).map(cleanTopic).filter(Boolean);

function topicWorld(t, i) {
  const safe = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return {
    id: t.id, name: t.name, icon: '✨', color: TOPIC_COLORS[i % TOPIC_COLORS.length], topic: true,
    lessons: t.lessons.map(l => ({
      id: l.id, tier: l.tier, title: l.title, can: l.can, home: l.home,
      text: [l.text, 'Von einer KI geschrieben. Sie kann sich irren, Wichtiges prüfst du nach.'],
      pic: Pic.flow(l.steps.map(safe), 0),
      quiz: l.quiz.map(q => [q.question, [q.right, q.wrong1, q.wrong2], q.why]),
    })),
  };
}

// Die eigenen Themen hinter die festen Welten hängen (nach jedem Laden, Abgleich und Ändern).
function syncTopics() {
  const fixed = WORLDS.filter(w => !w.topic);
  WORLDS.splice(0, WORLDS.length, ...fixed, ...state.topics.map(topicWorld));
}

// ---------- Anfrage an die KI ----------
const AI_SCHEMA = (() => {
  const s = { type: 'string' };
  const obj = properties => ({ type: 'object', properties, required: Object.keys(properties) });
  const list = items => ({ type: 'array', items });
  return obj({ name: s, lessons: list(obj({ title: s, can: s, steps: list(s), text: s, home: s,
    quiz: list(obj({ question: s, right: s, wrong1: s, wrong2: s, why: s })) })) });
})();

const aiPrompt = (topic, tier, known, have) => `Du schreibst Lektionen für eine deutsche Lern-App auf dem Handy.
Thema: ${topic}
Niveau: ${TIERS[tier]}
${known ? `Das kann die Person schon (nicht wiederholen): ${known}\n` : ''}${have.length ? `Diese Lektionen gibt es schon, baue darauf auf: ${have.join('; ')}\n` : ''}
Schreibe genau 6 Lektionen, vom Leichten zum Schweren. Deutsch, per Du, einfache Sätze, nur Fakten, bei denen du sicher bist.
Je Lektion:
- title: kurz, höchstens 50 Zeichen
- can: vervollständigt „Ich kann …“, ohne diese zwei Wörter
- steps: 3 bis 4 Stichpunkte für ein Ablaufbild, je höchstens 40 Zeichen
- text: 2 bis 4 Sätze Erklärung
- quiz: 3 Fragen mit right, wrong1, wrong2 (drei verschiedene, kurze Antworten) und why (ein Satz)
- home: eine kleine Aufgabe zum Ausprobieren
name: kurzer Name des Themas, höchstens 24 Zeichen.
Antworte nur mit JSON.`;

// Die Antwort steht in steps[].content[].text; ältere Form: outputs[].text.
function aiText(data) {
  const parts = data.steps ? data.steps.filter(s => s.type === 'model_output').flatMap(s => s.content || []) : data.outputs || [];
  return parts.map(p => p.text || '').join('');
}

async function askAi(prompt) {
  let problem = 'Keine Antwort';
  for (const model of AI_MODELS) {
    const res = await fetch(AI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': aiKey() },
      body: JSON.stringify({ model, input: prompt, store: false, response_format: { type: 'text', mime_type: 'application/json', schema: AI_SCHEMA } }),
      signal: AbortSignal.timeout(120000),
    }).catch(() => { throw new Error('Keine Verbindung zur KI.'); });
    const raw = await res.json().catch(() => ({}));
    const data = (Array.isArray(raw) ? raw[0] : raw) || {}; // Fehler kommen als Liste verpackt
    if (res.ok) {
      const text = aiText(data);
      try { return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { throw new Error('Die Antwort war unlesbar. Probier es nochmal.'); }
    }
    problem = data.error?.message || `Fehler ${res.status}`;
    if (res.status === 429) throw new Error('Das Gratis-Limit ist gerade erreicht. Später nochmal.');
    if (res.status === 401 || res.status === 403 || /api.?key/i.test(problem)) throw new Error('Der Schlüssel wird nicht angenommen. Neue Schlüssel brauchen manchmal eine Minute.');
    if (res.status !== 404 && !/model/i.test(problem)) break;
  }
  throw new Error(problem);
}

// Neues Thema anlegen (id leer) oder einem vorhandenen sechs Lektionen anhängen.
async function generateTopic({ id, topic, tier, known }) {
  const old = state.topics.find(t => t.id === id);
  const data = await askAi(aiPrompt(old ? old.name : topic, tier, known, old ? old.lessons.map(l => l.title) : []));
  const tid = old ? old.id : `t${newId()}`;
  const stamp = Date.now().toString(36);
  const made = cleanTopic({ id: tid, name: old ? old.name : data.name || topic, updated: Date.now(),
    lessons: (Array.isArray(data.lessons) ? data.lessons : []).map((l, i) => ({ ...l, tier, id: `${tid}-${stamp}-${i + 1}` })) });
  if (!made) throw new Error('Die KI hat keine brauchbaren Lektionen geliefert. Probier es nochmal.');
  if (old) made.lessons = [...old.lessons, ...made.lessons];
  state.topics = [...state.topics.filter(t => t.id !== tid), made];
  save();
  syncTopics();
  return tid;
}

// ---------- Ansichten ----------
function viewNewTopic(id) {
  const old = state.topics.find(t => t.id === id);
  const back = old ? `#/welt/${old.id}` : '#/lernen';
  const head = `<p style="margin-top:8px"><a class="muted" href="${back}">← Zurück</a></p><h1>${old ? `Mehr zu ${esc(old.name)}` : '✨ Neues Thema'}</h1>`;
  if (!aiKey()) {
    $view.innerHTML = `${head}<form class="card" id="keyform"><strong>Einmal einrichten</strong>
      <p class="muted">Die App fragt Google Gemini. Die Gratis-Stufe reicht. Bei Google anmelden (ab 18), „Create API key“ tippen, Schlüssel kopieren und hier einfügen. Er bleibt nur auf diesem Gerät. Keine Zahlung hinterlegen, dann kostet es nichts.</p>
      <a class="btn ghost" href="${AI_KEY_URL}" target="_blank" rel="noopener">Schlüssel bei Google erzeugen</a>
      <input type="password" id="aikey" placeholder="Schlüssel einfügen" autocomplete="off" aria-label="KI-Schlüssel" required>
      <button class="btn">Speichern</button>
      <p class="muted">In der Gratis-Stufe darf Google Eingaben nutzen, um seine Produkte zu verbessern. Schreib nichts Privates hinein.</p></form>`;
    $('#keyform').onsubmit = e => {
      e.preventDefault();
      localStorage.setItem(AI_KEY, $('#aikey').value.trim());
      viewNewTopic(id);
    };
    return;
  }
  $view.innerHTML = `${head}<form class="card" id="topicform">
      ${old ? '' : '<strong>Was willst du lernen?</strong><input id="topic" maxlength="120" placeholder="z. B. Excel-Formeln" required>'}
      <label class="row setting"><span class="grow">Niveau</span><select id="tier">${[1, 2, 3].map(t => `<option value="${t}">${TIERS[t]}</option>`).join('')}</select></label>
      <strong>Das kann ich schon</strong><textarea id="known" rows="3" maxlength="400" placeholder="freiwillig"></textarea>
      <button class="btn" id="make">6 Lektionen erstellen</button>
      <p class="muted" id="msg" role="status"></p></form>
    <button class="btn ghost" id="keyoff">Schlüssel von diesem Gerät löschen</button>`;
  $('#keyoff').onclick = () => { localStorage.removeItem(AI_KEY); viewNewTopic(id); };
  $('#topicform').onsubmit = async e => {
    e.preventDefault();
    const button = $('#make'), msg = $('#msg'), from = location.hash;
    button.disabled = true;
    msg.textContent = 'Die KI schreibt. Das kann eine Minute dauern …';
    try {
      const made = await generateTopic({ id, topic: $('#topic')?.value.trim(), tier: +$('#tier').value, known: $('#known').value.trim() });
      if (location.hash === from) location.hash = `#/welt/${made}`;
    } catch (err) {
      msg.textContent = `⚠️ ${err.message}`;
      button.disabled = false;
    }
  };
}

const topicButtons = w => `<a class="btn" href="#/neu/${w.id}">＋ 6 Lektionen mehr</a><button class="btn ghost" id="droptopic">Thema löschen</button>`;
function bindTopicButtons(w) {
  $('#droptopic').onclick = () => {
    if (!confirm(`Thema „${w.name}“ mit allen Lektionen löschen? Deine Sterne bleiben.`)) return;
    state.topics = state.topics.filter(t => t.id !== w.id);
    state.deleted[w.id] = Date.now();
    save();
    syncTopics();
    location.hash = '#/lernen';
  };
}
