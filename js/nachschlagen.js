// Nachschlagen: kleines Wörterbuch aus allen Wörtern der App, Deutsch und Englisch, ohne Internet.
'use strict';
{
const h = App.h;
const LUPE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.500 15.500 5 5"/></svg>';
const norm = s => App.vokNorm(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
let BUCH = null, letzte = '';

async function buch() {
  if (BUCH) return BUCH;
  const { themen } = await App.daten('wortschatz'), alle = [];
  const basis = (await App.daten('basis')).woerter;
  const nach = new Map();
  for (const x of [...basis, ...themen.flatMap(t => t.woerter), ...await App.grundwortschatz()]) {
    // Gleiches Wort nur einmal zeigen, weitere Bedeutungen und Beispiele dazunehmen
    const k = norm(x.en), da = nach.get(k);
    if (!da) { const y = { en: x.en, de: x.de, b: x.b, bd: x.bd }; nach.set(k, y); alle.push({ x: y }); continue; }
    const hat = new Set(App.vokSplit(da.de).map(norm)), neu = App.vokSplit(x.de.replace(/, /g, '; ')).filter(t => norm(t) && !hat.has(norm(t)));
    if (neu.length) da.de += '; ' + neu.map(t => t.trim()).join('; ');
    if (!da.b && x.b) { da.b = x.b; da.bd = x.bd; }
  }
  alle.forEach(e => { e.teile = [...App.vokSplit(e.x.en), ...App.vokSplit(e.x.de)].map(norm).filter(Boolean); });
  return (BUCH = alle);
}
// 0 = genau das Wort, 1 = beginnt so, 2 = ein Wort darin beginnt so, 3 = steckt drin
const rang = (teile, q) => Math.min(...teile.map(t => t === q ? 0 : t.startsWith(q) ? 1 + t.length / 1000 : (' ' + t).includes(' ' + q) ? 2 + t.length / 1000 : q.length > 3 && t.includes(q) ? 3 + t.length / 1000 : 9));

App.zeigeNachschlagen = async el => {
  const alle = await buch(), { themen } = await App.daten('wortschatz');
  const feld = h('input', { type: 'text', id: 'n-feld', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'search', placeholder: 'Deutsch oder Englisch', 'aria-label': 'Wort suchen, Deutsch oder Englisch' });
  const lupe = h('span'); lupe.innerHTML = LUPE;
  const aus = h('div', { 'aria-live': 'polite' });
  const imHeft = x => App.S.eigene.some(e => norm(e.en) === norm(x.en));

  const karte = ({ x }) => {
    const platz = h('span');
    const merken = () => platz.replaceChildren(imHeft(x) ? h('span', { class: 'status' }, 'In deinem Vokabelheft')
      : App.knopf('Merken', () => { App.S.eigene.push({ id: App.id(), en: x.en, de: x.de, t: App.todayISO() }); App.speichern(); App.ton('gut'); merken(); }, 'leise'));
    merken();
    return h('div', { class: 'kachel treffer-karte' },
      h('div', { class: 'txt' }, h('div', { class: 'en', lang: 'en' }, x.en), h('div', null, x.de),
        x.b ? h('div', { class: 'leise', style: 'margin-top:8px' }, h('span', { lang: 'en' }, x.b), h('br'), x.bd) : null),
      h('div', { class: 'reihe' }, App.knopf('▶ Anhören', () => App.sprich(x.en), 'zweit'), platz));
  };
  const suche = () => {
    letzte = feld.value; const q = norm(feld.value);
    if (q.length < 2) {
      aus.replaceChildren(h('h2', { style: 'margin-top:32px' }, 'Sätze für unterwegs'),
        h('p', { class: 'leise' }, 'Alles, was du in einer Situation brauchst, zum Anschauen und Anhören.'),
        h('div', { class: 'chips' }, ['hoeflich', 'restaurant', 'hotel', 'flughafen', 'schiff', 'einkaufen', 'verkehr', 'gesundheit', 'notfall'].map(id => themen.find(t => t.id === id)).filter(Boolean)
          .map(t => h('a', { class: 'knopf zweit', href: '#woerter/' + t.id }, t.titel))));
      return;
    }
    const t = alle.map(e => [rang(e.teile, q), e]).filter(e => e[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 12);
    aus.replaceChildren(t.length ? t.map(e => karte(e[1])) : h('p', null, 'Dieses Wort ist nicht dabei. Probier die Grundform (gehen statt ging) oder ein ähnliches Wort.'));
  };
  feld.oninput = suche; feld.value = letzte;
  el.replaceChildren(h('p', { class: 'einleitung' }, `Über ${Math.floor(alle.length / 100) * 100} Wörter und Sätze. Geht auch ohne Internet.`), h('div', { class: 'suchfeld' }, feld, lupe), aus);
  suche();
};
}
