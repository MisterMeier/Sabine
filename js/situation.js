// Situation: Sie liest eine Lage, schreibt (oder spricht), was sie sagen würde, und bekommt freundliche Rückmeldung.
// Die App prüft Inhalt (Schlüsselwörter), Tippfehler und typische Fehler. Vollständige Korrektur: Auftrag an ihren Claude.
'use strict';
{
const h = App.h;
const norm = t => ' ' + String(t).toLowerCase().replace(/[’`´]/g, "'").replace(/[^a-z' ]/g, ' ') + ' ';

function inhalt(sit, text) {
  const n = norm(text), woerter = n.trim().split(/\s+/).filter(Boolean).length;
  if (woerter < 2) return 'kurz';
  const gruppen = sit.muss.filter(g => g.length);
  if (!gruppen.length) return 'gut';
  const treffer = gruppen.filter(g => g.some(w => new RegExp('\\s' + w.replace(/'/g, "'?")).test(n))).length;
  if (treffer === gruppen.length) return 'gut';
  return treffer >= Math.ceil(gruppen.length / 2) ? 'fast' : 'noch';
}

// Zeigt eine Situation. weiter() wird mit "Weiter" aufgerufen.
App.situationAufgabe = async (body, sit, weiter) => {
  await App.korrektur.laden();
  const start = Date.now();
  const feld = h('textarea', { rows: 3, lang: 'en', autocapitalize: 'sentences', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Deine Antwort auf Englisch', placeholder: 'Schreibe auf Englisch, was du sagen würdest …', style: 'width:100%;font-size:1em' });
  const rueck = h('div', { class: 'stapel' });
  const tippBox = h('div');

  const pruefen = () => {
    const text = feld.value.trim();
    if (!text) { rueck.replaceChildren(h('div', { class: 'meldung info' }, 'Schreibe zuerst einen Satz. Er muss nicht perfekt sein.')); return; }
    const art = inhalt(sit, text), hinweise = App.korrektur.pruefe(text);
    const e = App.S.situationen[sit.id] || { n: 0, gut: 0 };
    e.n++; if (art === 'gut') e.gut++; App.S.situationen[sit.id] = e; App.speichern();
    App.lernzeit(Math.min(180, Math.round((Date.now() - start) / 1000)));
    if (art === 'gut') App.ton('gut');
    const text1 = { gut: 'Sehr gut – das passt zur Situation.', fast: 'Fast – das geht schon in die richtige Richtung. Schau dir die Beispiele an.', noch: 'Noch nicht ganz. Schau dir die Beispiele an und versuch es mit deinen Worten noch einmal.', kurz: 'Versuch es mit einem ganzen Satz. Die Beispiele unten helfen dir.' }[art];
    feld.disabled = true; pruefenKnopf.hidden = true; if (sprechKnopf) sprechKnopf.hidden = true;
    rueck.replaceChildren(
      h('div', { class: 'meldung ' + (art === 'gut' ? 'gut' : art === 'fast' ? 'fast' : 'info') }, text1),
      hinweise.length ? h('div', { class: 'kachel' }, h('h3', null, 'Kleine Hinweise'),
        h('ul', { class: 'liste' }, hinweise.map(x => h('li', null, h('div', { class: 'txt' }, x.text, x.besser ? [h('br'), h('b', null, 'Besser: '), h('span', { lang: 'en' }, x.besser)] : null))))) :
        (art === 'kurz' ? null : h('p', { class: 'leise' }, 'Ich habe keine Tippfehler oder typischen Fehler gefunden.')),
      h('div', { class: 'kachel' }, h('h3', null, 'So kannst du es auch sagen'),
        h('ul', { class: 'liste' }, sit.muster.map(m => h('li', null, h('div', { class: 'txt', lang: 'en' }, m), App.knopf('▶ Anhören', () => App.sprich(m), 'zweit'))))),
      h('div', { class: 'tipp' }, h('b', null, 'Tipp von ' + App.BEGLEITERIN + ': '), sit.tipp),
      sit.kultur ? h('div', { class: 'kachel' }, h('h3', null, 'Gut zu wissen'), h('p', null, sit.kultur)) : null,
      h('p', { class: 'leise klein' }, 'Diese Hilfe prüft nur die häufigsten Fehler. Für eine genaue Korrektur kannst du deinen Text von Claude prüfen lassen.'),
      h('div', { class: 'reihe' },
        App.knopf('Meine Antwort anhören', () => App.sprich(text), 'zweit'),
        App.knopf('Für Claude kopieren', async () => {
          try { await navigator.clipboard.writeText(App.korrektur.auftrag(sit.kontext + ' ' + sit.partner, text)); App.hinweis('Kopiert. Füge den Text in dein Gespräch mit Claude ein.'); }
          catch (e) { App.hinweis('Kopieren hat auf diesem iPad nicht geklappt.'); }
        }, 'zweit'),
        App.knopf('Weiter', weiter, 'haupt')));
    rueck.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const pruefenKnopf = App.knopf('Meine Antwort prüfen', pruefen, 'haupt');
  const sprechKnopf = App.kannErkennen() ? App.knopf('Ich spreche meine Antwort', ev => {
    const b = ev.currentTarget; b.disabled = true; b.textContent = 'Ich höre zu …';
    App.hoeren('en-GB', alts => { feld.value = (alts[0] || '').replace(/^./, c => c.toUpperCase()); b.disabled = false; b.textContent = 'Noch einmal sprechen'; },
      err => { b.disabled = false; b.textContent = 'Ich spreche meine Antwort'; rueck.replaceChildren(h('div', { class: 'meldung info' }, App.srFehler(err))); });
  }, 'zweit') : null;

  body.append(
    h('div', { class: 'kachel' }, h('span', { class: 'niveau' }, sit.niveau), h('h2', null, sit.thema), h('p', null, sit.kontext),
      h('div', { class: 'beispiel' }, h('span', { lang: 'en' }, '„' + sit.partner + '“')),
      h('div', { class: 'reihe' }, App.knopf('▶ Anhören', () => App.sprich(sit.partner), 'zweit'))),
    h('h3', null, 'Was sagst du?'), feld,
    h('div', { class: 'reihe', style: 'margin-top:12px' }, pruefenKnopf, sprechKnopf,
      App.knopf('Tipp zeigen', () => tippBox.replaceChildren(h('div', { class: 'tipp' }, h('b', null, 'Tipp von ' + App.BEGLEITERIN + ': '), sit.tipp)), 'leise'),
      App.knopf('Überspringen', weiter, 'leise')),
    tippBox, rueck);
};
}
