// Kleine Bausteine für die Lektionsbilder (SVG, 320 Einheiten breit).
const Pic = (() => {
  const svg = (h, body) => `<svg viewBox="0 0 320 ${h}" role="img">${body}</svg>`;
  const rect = (x, y, w, h, cls = 'box') => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
  const text = (x, y, s, o = {}) =>
    `<text x="${x}" y="${y}" font-size="${o.size || 12}" text-anchor="${o.anchor || 'middle'}" class="${o.dim ? 'dim' : ''}" font-weight="${o.bold ? 600 : 400}">${s}</text>`;

  // ---------- Bewegung: Endlosschleifen direkt im SVG (SMIL) ----------
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smil = tag => (still ? '' : tag);
  const loop = (attr, values, times, dur, extra = '') =>
    smil(`<animate attributeName="${attr}" values="${values}" keyTimes="${times}" dur="${dur}s" repeatCount="indefinite" ${extra}/>`);
  // Inhalt nur im Zeitfenster [from, to) (Anteil der Schleife) zeigen.
  const during = (from, to, dur, body) => {
    const steps = from === 0 ? ['1;0', `0;${to}`] : to >= 1 ? ['0;1', `0;${from}`] : ['0;1;0', `0;${from};${to}`];
    return `<g><g opacity="${from === 0 ? 1 : 0}">${loop('opacity', steps[0], steps[1], dur, 'calcMode="discrete"')}${body}</g></g>`;
  };
  // Rahmen, der reihum von Element zu Element springt.
  const tour = (boxes, each = 1.3) => (still ? '' : boxes.map(([x, y, w, h], i) => during(i / boxes.length, (i + 1) / boxes.length, boxes.length * each,
    `<rect x="${x - 2}" y="${y - 2}" width="${w + 4}" height="${h + 4}" rx="10" fill="none" stroke="#f26b38" stroke-width="4"/>`)).join(''));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Text auf höchstens 4 Zeilen umbrechen.
  const wrap = (s, max = 30) => {
    const lines = [''];
    for (let word of String(s).split(/\s+/)) {
      while (word) {
        const part = word.slice(0, max);
        word = word.slice(max);
        const last = lines[lines.length - 1];
        if (!last) lines[lines.length - 1] = part;
        else if (last.length + part.length < max) lines[lines.length - 1] += ' ' + part;
        else lines.push(part);
      }
    }
    if (lines.length > 4) { lines.length = 4; lines[3] += ' …'; }
    return lines;
  };

  return {
    // Eigene Karten: erst erscheint die Frage, dann die Antwort, Karte für Karte.
    deck(cards) {
      const list = cards.slice(0, 8), n = list.length, dur = n * 5;
      const block = (s, y, o) => wrap(s).map((l, i) => text(160, y + i * 18, esc(l), o)).join('');
      return svg(196, list.map(([q, a], i) => {
        const from = i / n, to = (i + 1) / n;
        const question = rect(8, 6, 304, 88, 'hl') + block(q, 36, { bold: true, size: 14 });
        const answer = rect(8, 102, 304, 88) + block(a, 132, { size: 14 });
        return during(from, to, dur, question) + (still ? (i ? '' : answer) : during(from + .4 / n, to, dur, answer));
      }).join(''));
    },
    // Schritte untereinander mit Pfeilen. hl = Index des hervorgehobenen Schritts.
    flow(steps, hl = -1) {
      const body = steps.map((s, i) => {
        const y = 6 + i * 46;
        return rect(40, y, 240, 32, i === hl ? 'hl' : 'box') + text(160, y + 21, s) +
          (i < steps.length - 1 ? `<path class="line" d="M160 ${y + 32}v14m-4 -5l4 5l4 -5"/>` : '');
      }).join('');
      const n = steps.length, ys = steps.map((_, i) => 22 + i * 46);
      const times = steps.map((_, i) => (i / n).toFixed(3));
      const dot = still ? '' : `<g><circle cx="22" cy="22" r="8" fill="#f26b38">${loop('cy', [...ys, ys[n - 1]].join(';'), [...times, 1].join(';'), n * 1.3)}</circle></g>`;
      return svg(n * 46, body + tour(steps.map((_, i) => [40, 6 + i * 46, 240, 32])) + dot);
    },
    // Waagrechte Balken: [[Name, Anteil 0..1, Beschriftung], ...]
    bars(items) {
      const body = items.map(([name, v, label], i) => {
        const y = 8 + i * 40;
        return text(8, y + 17, name, { anchor: 'start' }) + rect(100, y, 210, 26) +
          `<rect class="fill" x="100" y="${y}" width="${210 * v}" height="26" rx="8" opacity=".55">${loop('width', `0;${210 * v};${210 * v}`, '0;0.45;1', 3.6)}</rect>` +
          text(108, y + 17, label, { anchor: 'start', bold: true });
      }).join('');
      return svg(items.length * 40 + 8, body);
    },
    // Tasten mit Erklärung: [[Taste, Bedeutung], ...]
    keys(items) {
      const body = items.map(([k, label], i) => {
        const y = 6 + i * 40;
        return rect(8, y, 96, 30, 'hl') + text(56, y + 20, k, { bold: true }) + text(118, y + 20, label, { anchor: 'start' });
      }).join('');
      return svg(items.length * 40 + 4, body + tour(items.map((_, i) => [8, 6 + i * 40, 96, 30]), 1.1));
    },
    // Karten nebeneinander: [[Titel, Zeile, Zeile], ...]
    cards(items, hl = -1) {
      const w = (320 - 8 * (items.length + 1)) / items.length;
      const body = items.map(([title, ...lines], i) => {
        const x = 8 + i * (w + 8), cx = x + w / 2;
        return rect(x, 8, w, 104, i === hl ? 'hl' : 'box') + text(cx, 34, title, { bold: true, size: 13 }) +
          lines.map((l, j) => text(cx, 62 + j * 20, l, { dim: true, size: 11 })).join('');
      }).join('');
      return svg(120, body + tour(items.map((_, i) => [8 + i * (w + 8), 8, w, 104]), 1.6));
    },
    // Schema der Resolve-Oberfläche; hl: 'pool' | 'viewer' | 'inspector' | 'timeline' | 'pages'
    resolve(hl) {
      const c = id => (id === hl ? 'hl' : 'box');
      const areas = { pool: [6, 6, 82, 82], viewer: [94, 6, 132, 82], inspector: [232, 6, 82, 82], timeline: [6, 94, 308, 58], pages: [6, 158, 308, 24] };
      // Bei den Seiten läuft eine Markierung von Seite zu Seite, sonst wandert der Rahmen durch die Oberfläche.
      const motion = still ? '' : hl === 'pages'
        ? tour([[30, 162, 40, 16], [74, 162, 26, 16], [106, 162, 26, 16], [138, 162, 40, 16], [182, 162, 34, 16], [222, 162, 46, 16], [268, 162, 40, 16]], .9)
        : tour(Object.values(areas), 1.3);
      return svg(188,
        rect(6, 6, 82, 82, c('pool')) + text(47, 51, 'Media Pool') +
        rect(94, 6, 132, 82, c('viewer')) + text(160, 51, 'Viewer') +
        rect(232, 6, 82, 82, c('inspector')) + text(273, 51, 'Inspector') +
        rect(6, 94, 308, 58, c('timeline')) + text(160, 127, 'Timeline') +
        rect(6, 158, 308, 24, c('pages')) + text(160, 174, 'Media · Cut · Edit · Fusion · Color · Fairlight · Deliver', { size: 10 }) + motion);
    },
    // Timeline mit Clips; cut = Position der Schnittlinie (0..320)
    timeline(clips, cut, note) {
      let x = 8;
      const body = clips.map(([name, w, hl]) => {
        const out = rect(x, 30, w, 44, hl ? 'hl' : 'box') + text(x + w / 2, 56, name, { size: 11 });
        x += w + 3;
        return out;
      }).join('');
      // Abspielkopf fährt los; mit cut hält er dort an und die Schnittlinie blitzt auf.
      const bar = `<rect x="-1.5" y="14" width="3" height="74" fill="#e5484d"/>`;
      const end = cut || x - 3;
      const move = smil(`<animateTransform attributeName="transform" type="translate" values="8 0;${end} 0;${end} 0" keyTimes="0;0.6;1" dur="4s" repeatCount="indefinite"/>`);
      const head = `<g><g transform="translate(${still ? end : 8} 0)">${move}${bar}</g></g>` +
        (cut ? during(.65, 1, 4, `<text x="${cut}" y="12" font-size="14" text-anchor="middle">✂️</text><rect x="${cut - 3}" y="28" width="6" height="48" fill="#fff"/>`) : '');
      return svg(110, body + head + text(160, 103, note, { dim: true, size: 11 }));
    },
  };
})();
