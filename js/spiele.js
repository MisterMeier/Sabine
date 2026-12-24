// Spiele: fünf kleine Übungsspiele (Motor: js/spiele-motor.js). Ergebnisse gehen in den Karteikasten.
'use strict';
{
const h = App.h;
const SPIELE = [
  ['memory', 'Memory', 'Englisch und Deutsch zusammenbringen'],
  ['werkstatt', 'Wort-Werkstatt', 'Fehlende Buchstaben antippen'],
  ['hoertreffer', 'Hör-Treffer', 'Wort hören, Bedeutung wählen'],
  ['satzbau', 'Satzbau', 'Wörter zu einem Satz legen'],
  ['verben', 'Unregelmäßige Verben', 'go – went – gone']
];
const kurzDe = s => String(s || '').split(';')[0].trim();
const ohneTo = s => String(s || '').replace(/^to\s+/i, '');

App.zeigeSpiele = el => {
  el.replaceChildren(
    App.tipp('Kleine Spiele zum Auffrischen. Die Wörter kommen aus deinem Training. Was nicht gleich klappt, kommt später wieder.'),
    h('div', { class: 'gitter' }, SPIELE.map(([k, t, u]) =>
      h('a', { class: 'kachel klick bildkachel', href: '#spiele/' + k }, App.spielbild(k), h('div', { class: 'bk-text' }, h('h3', null, t), h('p', { class: 'leise', style: 'margin:0' }, u))))));
};

App.zeigeSpiel = async (el, key) => {
  const s = SPIELE.find(x => x[0] === key);
  if (!s || !window.SabineSpiele) { location.hash = 'spiele'; return; }
  let items = [], karten = [];
  if (key === 'verben') {
    const txt = await fetch('daten/unregelmaessige-verben.txt').then(r => r.text());
    items = App.mischen(SabineSpiele.parseVerben(txt)).slice(0, 10);
  } else {
    try { await App.grundWeiter(); } catch (e) {}
    const alle = (await App.alleKarten()).filter(k => k.en && k.de);
    if (key === 'satzbau') karten = alle.filter(k => k.b && k.bd && k.b.split(/\s+/).length >= 3 && k.b.split(/\s+/).length <= 9).map(k => ({ id: k.id, en: k.b, de: k.bd }));
    else karten = alle.map(k => ({ id: k.id, en: ohneTo(k.en), de: kurzDe(k.de) }));
    const n = { memory: 6, werkstatt: 16, hoertreffer: 10, satzbau: 6 }[key];
    items = App.mischen(karten);
    // Wörter, die gerade dran sind, bevorzugen
    const f = items.filter(k => App.kk.faellig(App.kk.zustand(k.id)) || (App.S.grund.heute || []).includes(k.id));
    items = f.concat(items.filter(k => !f.includes(k))).slice(0, n);
  }
  if (items.length < (key === 'hoertreffer' ? 4 : 2)) {
    el.replaceChildren(App.tipp('Für dieses Spiel brauchst du noch mehr Wörter. Starte im Vokabelheft ein Thema.'), App.knopf('Zum Vokabelheft', () => { location.hash = 'woerter'; }, 'haupt'));
    return;
  }
  const host = h('div', { id: 'spielfeld' });
  el.replaceChildren(host);
  const spiel = SabineSpiele.start(key, host, items, {
    n: items.length,
    onDone: erg => {
      // Memory ist Merken von Plätzen, Satzbau prüft den ganzen Satz: Beides sagt nichts über das einzelne Wort
      if (!['werkstatt', 'hoertreffer'].includes(key)) return;
      const falsch = new Set(erg.wrong.map(x => x.id));
      items.forEach(it => { if (!it.id) return; if (falsch.has(it.id)) { if (App.kk.zustand(it.id)) App.kk.falsch(it.id); } else if (App.kk.zustand(it.id)) App.kk.richtig(it.id); });
      App.speichern();
    },
    onClose: () => { SabineSpiele.stop(spiel); location.hash = 'spiele'; }
  });
};
}
