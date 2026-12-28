// Kleine Bausteine für die Lektionsbilder (SVG, 320 Einheiten breit).
const Pic = (() => {
  const svg = (h, body) => `<svg viewBox="0 0 320 ${h}" role="img">${body}</svg>`;
  const rect = (x, y, w, h, cls = 'box') => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
  const text = (x, y, s, o = {}) =>
    `<text x="${x}" y="${y}" font-size="${o.size || 12}" text-anchor="${o.anchor || 'middle'}" class="${o.dim ? 'dim' : ''}" font-weight="${o.bold ? 600 : 400}">${s}</text>`;

  return {
    // Schritte untereinander mit Pfeilen. hl = Index des hervorgehobenen Schritts.
    flow(steps, hl = -1) {
      const body = steps.map((s, i) => {
        const y = 6 + i * 46;
        return rect(40, y, 240, 32, i === hl ? 'hl' : 'box') + text(160, y + 21, s) +
          (i < steps.length - 1 ? `<path class="line" d="M160 ${y + 32}v14m-4 -5l4 5l4 -5"/>` : '');
      }).join('');
      return svg(steps.length * 46, body);
    },
    // Waagrechte Balken: [[Name, Anteil 0..1, Beschriftung], ...]
    bars(items) {
      const body = items.map(([name, v, label], i) => {
        const y = 8 + i * 40;
        return text(8, y + 17, name, { anchor: 'start' }) + rect(100, y, 210, 26) +
          `<rect class="fill" x="100" y="${y}" width="${210 * v}" height="26" rx="8" opacity=".55"/>` +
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
      return svg(items.length * 40 + 4, body);
    },
    // Karten nebeneinander: [[Titel, Zeile, Zeile], ...]
    cards(items, hl = -1) {
      const w = (320 - 8 * (items.length + 1)) / items.length;
      const body = items.map(([title, ...lines], i) => {
        const x = 8 + i * (w + 8), cx = x + w / 2;
        return rect(x, 8, w, 104, i === hl ? 'hl' : 'box') + text(cx, 34, title, { bold: true, size: 13 }) +
          lines.map((l, j) => text(cx, 62 + j * 20, l, { dim: true, size: 11 })).join('');
      }).join('');
      return svg(120, body);
    },
    // Schema der Resolve-Oberfläche; hl: 'pool' | 'viewer' | 'inspector' | 'timeline' | 'pages'
    resolve(hl) {
      const c = id => (id === hl ? 'hl' : 'box');
      return svg(188,
        rect(6, 6, 82, 82, c('pool')) + text(47, 51, 'Media Pool') +
        rect(94, 6, 132, 82, c('viewer')) + text(160, 51, 'Viewer') +
        rect(232, 6, 82, 82, c('inspector')) + text(273, 51, 'Inspector') +
        rect(6, 94, 308, 58, c('timeline')) + text(160, 127, 'Timeline') +
        rect(6, 158, 308, 24, c('pages')) + text(160, 174, 'Media · Cut · Edit · Fusion · Color · Fairlight · Deliver', { size: 10 }));
    },
    // Timeline mit Clips; cut = Position der Schnittlinie (0..320)
    timeline(clips, cut, note) {
      let x = 8;
      const body = clips.map(([name, w, hl]) => {
        const out = rect(x, 30, w, 44, hl ? 'hl' : 'box') + text(x + w / 2, 56, name, { size: 11 });
        x += w + 3;
        return out;
      }).join('');
      const head = cut ? `<path class="line" d="M${cut} 14V88" style="stroke:var(--bad);stroke-width:2"/>` : '';
      return svg(110, body + head + text(160, 103, note, { dim: true, size: 11 }));
    },
  };
})();
