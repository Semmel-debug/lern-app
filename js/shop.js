// Sterne-Shop. Ausgeben mindert nur das Guthaben, Punkte und Level bleiben.

const SHOP = [
  { id: 'a-einhorn', kind: 'avatar', value: '🦄', price: 200 },
  { id: 'a-alien', kind: 'avatar', value: '👾', price: 300 },
  { id: 'a-magier', kind: 'avatar', value: '🧙', price: 400 },
  { id: 'a-dino', kind: 'avatar', value: '🦖', price: 500 },
  { id: 'c-orange', kind: 'accent', value: 'orange', name: 'Farbe Orange', price: 300 },
  { id: 'c-rot', kind: 'accent', value: 'rot', name: 'Farbe Rot', price: 300 },
  { id: 't-profi', kind: 'title', value: 'Schnittmeister', price: 600 },
  { id: 't-nerd', kind: 'title', value: 'KI-Flüsterer', price: 600 },
  // Meilensteine: gibt es geschenkt, sobald genug Sterne gesammelt wurden.
  { id: 'm-krone', kind: 'avatar', value: '👑', at: 1000 },
  { id: 'm-gold', kind: 'accent', value: 'gold', name: 'Farbe Gold', at: 1000 },
  { id: 'm-drache', kind: 'avatar', value: '🐲', at: 2500 },
  { id: 'm-diamant', kind: 'avatar', value: '💎', at: 5000 },
  { id: 'm-legende', kind: 'title', value: 'Legende', at: 5000 },
];

const spent = () => state.bought.reduce((n, b) => n + (Number(b.price) || 0), 0);
const balance = () => Math.max(0, points() - spent());
const owns = item => (item.at ? points() >= item.at : state.bought.some(b => b.item === item.id));
// Alles, was nicht im Shop steht, ist von Anfang an frei.
const unlocked = (kind, value) => {
  const item = SHOP.find(i => i.kind === kind && i.value === value);
  return !item || owns(item);
};
const itemName = i => (i.kind === 'avatar' ? `${i.value} Figur` : i.kind === 'title' ? `🎖️ Titel „${i.value}“` : `🎨 ${i.name}`);

function buy(price, entry) {
  if (balance() < price) return;
  state.bought.push({ ...entry, price, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now() });
  save();
  signal(true);
  confetti();
}

function viewShop() {
  const next = SHOP.filter(i => i.at && i.at > points()).sort((a, b) => a.at - b.at)[0];
  const card = i => {
    const have = owns(i);
    const inUse = cfg()[i.kind] === i.value;
    const action = have
      ? `<button class="btn ghost small" data-use="${i.id}" ${inUse ? 'disabled' : ''}>${inUse ? 'Aktiv' : 'Benutzen'}</button>`
      : i.at ? `<span class="muted">🔒 ab ${i.at} ⭐</span>`
        : `<button class="btn small" data-buy="${i.id}" ${balance() < i.price ? 'disabled' : ''}>${i.price} ⭐</button>`;
    return `<div class="row card shopitem"><span class="grow">${itemName(i)}</span>${action}</div>`;
  };
  const mine = state.rewards;
  const last = state.bought.filter(b => b.name).slice(-5).reverse();
  $view.innerHTML = `<h1>Shop</h1>
    <div class="card"><strong class="big">⭐ ${balance()}</strong> zum Ausgeben<p class="muted">Gesammelt: ${points()} ⭐. Level bleibt beim Ausgeben gleich.</p>
      ${next ? `${bar(points(), next.at, '#f5b301')}<span class="muted">Noch ${next.at - points()} ⭐ bis zum Geschenk bei ${next.at}</span>` : '<span class="muted">Alle Meilensteine erreicht!</span>'}</div>
    <h2>Meine Belohnungen</h2>
    ${mine.map(r => `<div class="row card shopitem"><span class="grow">🎁 ${esc(r.name)}</span><button class="btn small" data-redeem="${esc(r.id)}" ${balance() < r.price ? 'disabled' : ''}>${Number(r.price)} ⭐</button><button class="btn ghost small" data-remove="${esc(r.id)}" aria-label="Belohnung löschen">✕</button></div>`).join('')}
    <form class="card" id="newreward"><strong>Eigene Belohnung anlegen</strong>
      <input id="rname" maxlength="60" placeholder="z. B. 1 Folge Serie" required aria-label="Belohnung">
      <input id="rprice" type="number" min="10" max="100000" value="200" required aria-label="Preis in Sternen">
      <button class="btn">Anlegen</button></form>
    ${last.length ? `<div class="card"><strong>Zuletzt eingelöst</strong>${last.map(b => `<p class="muted">${esc(b.name)} · ${new Date(b.at).toLocaleDateString('de-DE')}</p>`).join('')}</div>` : ''}
    <h2>Geschenke</h2>${SHOP.filter(i => i.at).map(card).join('')}
    <h2>Figuren, Farben, Titel</h2>${SHOP.filter(i => !i.at).map(card).join('')}`;

  const again = () => { const y = window.scrollY; renderTop(); viewShop(); window.scrollTo(0, y); };
  $$('[data-buy]').forEach(b => {
    b.onclick = () => {
      const item = SHOP.find(i => i.id === b.dataset.buy);
      if (!confirm(`${itemName(item)} für ${item.price} Sterne kaufen?`)) return;
      buy(item.price, { item: item.id });
      again();
    };
  });
  $$('[data-use]').forEach(b => {
    b.onclick = () => {
      const item = SHOP.find(i => i.id === b.dataset.use);
      setCfg({ [item.kind]: item.value });
      again();
    };
  });
  $$('[data-redeem]').forEach(b => {
    b.onclick = () => {
      const r = state.rewards.find(x => x.id === b.dataset.redeem);
      if (!confirm(`„${r.name}“ für ${r.price} Sterne einlösen?`)) return;
      buy(r.price, { name: r.name });
      again();
    };
  });
  $$('[data-remove]').forEach(b => {
    b.onclick = () => {
      if (!confirm('Belohnung löschen?')) return;
      state.deleted[b.dataset.remove] = Date.now();
      state.rewards = state.rewards.filter(x => x.id !== b.dataset.remove);
      save();
      again();
    };
  });
  $('#newreward').onsubmit = e => {
    e.preventDefault();
    const name = $('#rname').value.trim();
    const price = Math.round(+$('#rprice').value);
    if (!name || !(price >= 10)) return;
    state.rewards.push({ id: `r${Date.now()}`, name, price, updated: Date.now() });
    save();
    again();
  };
}
