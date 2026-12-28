// Etappe 3: Code-Spielplatz und Foto-Simulator. Nutzt state, save, $view aus app.js.

// ---------- Code-Spielplatz ----------
const EXAMPLES = {
  Knopf: {
    html: '<h1>Hallo!</h1>\n<button id="b">Klick mich</button>',
    css: 'body { font-family: sans-serif; text-align: center; }\nbutton { font-size: 20px; padding: 10px 20px; border-radius: 12px; }',
    js: 'let zahl = 0;\nconst knopf = document.getElementById("b");\nknopf.onclick = () => {\n  zahl++;\n  knopf.textContent = zahl + " mal geklickt";\n};',
  },
  Animation: {
    html: '<div class="ball"></div>',
    css: '.ball { width: 60px; height: 60px; border-radius: 50%; background: tomato; margin: 80px auto 0;\n  animation: hops 1s ease-in-out infinite alternate; }\n@keyframes hops { to { transform: translateY(-60px); } }',
    js: '',
  },
  Liste: {
    html: '<ul id="liste"></ul>',
    css: 'li { font: 20px sans-serif; margin: 6px; }',
    js: 'const tiere = ["Eule", "Fuchs", "Igel"];\nfor (const tier of tiere) {\n  const li = document.createElement("li");\n  li.textContent = tier;\n  document.getElementById("liste").appendChild(li);\n}\nconsole.log(tiere.length + " Tiere");',
  },
};

// Die Vorschau läuft in einem abgeschotteten Rahmen und meldet Ausgaben und Fehler zurück.
function previewDoc({ html, css, js }) {
  const report = '<script>const send=(t,m)=>parent.postMessage({spiel:t+m},"*");' +
    'onerror=(m,s,line)=>send("Fehler: ",m);console.log=(...a)=>send("> ",a.join(" "));<\/script>';
  return `<!DOCTYPE html><meta charset="utf-8"><style>${css.replace(/<\/style/gi, '<\\/style')}</style>${report}${html}<script>${js.replace(/<\/script/gi, '<\\/script')}<\/script>`;
}

window.addEventListener('message', e => {
  const frame = document.getElementById('preview');
  const out = document.getElementById('output');
  if (!frame || !out || e.source !== frame.contentWindow || typeof e.data?.spiel !== 'string') return;
  if (out.textContent.length < 2000) out.textContent += e.data.spiel + '\n';
});

function viewPlayground() {
  const code = state.code || { ...EXAMPLES.Knopf };
  const field = (key, name) => `<label><strong>${name}</strong><textarea class="code" data-code="${key}" rows="6" spellcheck="false" autocapitalize="off" autocorrect="off">${esc(code[key])}</textarea></label>`;
  $view.innerHTML = `<h1>Code-Spielplatz</h1>
    <div class="chips">${Object.keys(EXAMPLES).map(n => `<button class="chip" data-example="${n}">${n}</button>`).join('')}</div>
    <div class="card">${field('html', 'HTML')}${field('css', 'CSS')}${field('js', 'JavaScript')}</div>
    <button class="btn" id="run">▶ Ausführen</button>
    <iframe id="preview" class="preview" sandbox="allow-scripts" title="Vorschau"></iframe>
    <pre class="card output" id="output"></pre>`;
  const run = () => {
    $('#output').textContent = '';
    $('#preview').srcdoc = previewDoc(code);
  };
  $$('[data-code]').forEach(t => { t.oninput = () => { code[t.dataset.code] = t.value; state.code = code; state.codeAt = Date.now(); save(); }; });
  $$('[data-example]').forEach(b => {
    b.onclick = () => {
      const mine = state.code && !Object.values(EXAMPLES).some(x => ['html', 'css', 'js'].every(k => x[k] === state.code[k]));
      if (mine && !confirm('Dein Code wird durch das Beispiel ersetzt. Weiter?')) return;
      state.code = { ...EXAMPLES[b.dataset.example] };
      state.codeAt = Date.now();
      save();
      viewPlayground();
    };
  });
  $('#run').onclick = run;
}

// ---------- Foto-Simulator ----------
const APERTURES = [1.8, 2.8, 4, 5.6, 8, 11, 16];
const SHUTTERS = [1000, 500, 250, 125, 60, 30, 8];   // 1/x Sekunden
const ISOS = [100, 200, 400, 800, 1600, 3200, 6400];

// Abweichung von der richtigen Belichtung in Blendenstufen (0 = passt bei dieser Szene).
const exposure = (f, s, iso) => Math.log2(125 / s) + 2 * Math.log2(4 / f) + Math.log2(iso / 400);

const CHALLENGES = [
  ['portrait', 'Porträt: richtig belichtet, Hintergrund schön weich (f/2.8 oder kleiner).', (f) => f <= 2.8],
  ['freeze', 'Sport: richtig belichtet, der Ball ist scharf (1/500 s oder kürzer).', (f, s) => s >= 500],
  ['landscape', 'Landschaft auf Stativ: richtig belichtet, f/8 oder größer, höchstens ISO 200.', (f, s, iso) => f >= 8 && iso <= 200],
];

function viewSimulator() {
  const slider = (id, name, list, start) => `<label><strong>${name}: <span id="${id}v"></span></strong>
    <input type="range" id="${id}" min="0" max="${list.length - 1}" value="${start}"></label>`;
  const tree = (x, y, r) => `<rect x="${x - 4}" y="${y}" width="8" height="50" fill="#7c5c3b"/><circle cx="${x}" cy="${y}" r="${r}" fill="#2f8f5b"/>`;
  $view.innerHTML = `<h1>Blende, Zeit, ISO</h1>
    <div class="sim"><svg viewBox="0 0 320 220" role="img" aria-label="Simuliertes Foto">
      <defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur id="blur" stdDeviation="0"/></filter>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="3"/></filter></defs>
      <g filter="url(#soft)"><rect x="-20" y="-20" width="360" height="190" fill="#9fd3f5"/><rect x="-20" y="150" width="360" height="90" fill="#8bbf5a"/>
        ${tree(40, 108, 34)}${tree(92, 126, 22)}${tree(262, 100, 40)}<path d="M120 150l45-62l48 62z" fill="#8b93a7"/>
        <circle cx="200" cy="34" r="16" fill="#ffe066"/></g>
      <g><path d="M118 220v-58q4-30 32-30t32 30v58z" fill="#e8613c"/><circle cx="150" cy="106" r="26" fill="#f2c29b"/>
        <path d="M124 104q2-34 30-32q24 2 22 28q-20-4-30-16q-6 14-22 20z" fill="#5a3418"/>
        <circle cx="141" cy="108" r="3" fill="#222"/><circle cx="160" cy="108" r="3" fill="#222"/><path d="M142 119q9 8 17 0" fill="none" stroke="#222" stroke-width="2"/></g>
      <g id="ball"></g>
      <rect id="light" width="320" height="220" opacity="0"/>
      <rect id="noise" width="320" height="220" filter="url(#grain)" opacity="0" style="mix-blend-mode:overlay"/>
    </svg></div>
    <div class="card" id="meter" role="status"></div>
    <div class="card">${slider('f', 'Blende', APERTURES, 2)}${slider('s', 'Zeit', SHUTTERS, 3)}${slider('i', 'ISO', ISOS, 2)}</div>
    <h2>Aufgaben</h2>${CHALLENGES.map(([id, text]) => `<div class="card" data-goal="${id}">${esc(text)}<br><button class="chip">Prüfen</button> <span class="muted" role="status">${state.sim[id] ? '✓ geschafft' : ''}</span></div>`).join('')}`;

  const values = () => [APERTURES[$('#f').value], SHUTTERS[$('#s').value], ISOS[$('#i').value]];
  const draw = () => {
    const [f, s, iso] = values();
    const ev = exposure(f, s, iso);
    $('#fv').textContent = `f/${f}`;
    $('#sv').textContent = `1/${s} s`;
    $('#iv').textContent = iso;
    $('#blur').setAttribute('stdDeviation', (6 * Math.pow(1.8 / f, 1.5)).toFixed(2));
    // Der Ball fliegt: je länger belichtet wird, desto länger die Spur.
    const trail = Math.min(150, 1800 / s), copies = Math.max(1, Math.round(trail / 4));
    $('#ball').innerHTML = Array.from({ length: copies }, (_, k) =>
      `<circle cx="${258 - (copies > 1 ? trail * k / (copies - 1) : 0)}" cy="182" r="14" fill="#fff" stroke="#e5484d" stroke-width="4" opacity="${copies > 1 ? Math.max(.12, 1.6 / copies) : 1}"/>`).join('');
    $('#light').setAttribute('fill', ev > 0 ? '#fff' : '#000');
    $('#light').setAttribute('opacity', Math.min(.92, Math.abs(ev) * .24));
    $('#noise').setAttribute('opacity', Math.max(0, Math.log2(iso / 100)) * .13);
    $('#meter').textContent = Math.abs(ev) <= .5 ? '✅ Richtig belichtet'
      : `${ev > 0 ? '☀️ Zu hell' : '🌑 Zu dunkel'}: etwa ${Math.abs(ev).toFixed(0)} Stufe(n)`;
  };
  $$('input[type=range]').forEach(r => { r.oninput = draw; });
  $$('[data-goal] button').forEach(b => {
    b.onclick = () => {
      const card = b.parentElement, id = card.dataset.goal;
      const test = CHALLENGES.find(c => c[0] === id)[2];
      const [f, s, iso] = values();
      const ok = Math.abs(exposure(f, s, iso)) <= .5 && test(f, s, iso);
      let text = ok ? '✓ geschafft' : 'Noch nicht. Achte auf die Vorgabe und die Belichtung.';
      if (ok && !state.sim[id]) {
        state.sim[id] = true;
        state.bonus += 10;
        addXp(10);
        keepStreak();
        save();
        renderTop();
        confetti();
        text = '✓ geschafft, +10 Punkte';
      }
      card.querySelector('span').textContent = text;
    };
  });
  draw();
}
