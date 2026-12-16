// Lektion zu einer Station von „Sabines Reise“: Hören → Sätze → Nachsprechen → Rollenspiel → Geschafft.
// Daten: daten/lektionen.json. Fortschritt: App.S.lektionen[id] = { schritte: {…}, fertig: Datum }.
'use strict';
{
const h = App.h;
const SCHRITTE = [['hoeren', 'Hören'], ['saetze', 'Sätze'], ['nachsprechen', 'Nachsprechen'], ['rolle', 'Rollenspiel'], ['fertig', 'Geschafft']];
const STUFEN = ['Ganzer Satz', 'Mit Lücken', 'Nur der Anfang', 'Frei sprechen'];
const norm = t => String(t).toLowerCase().replace(/[’`´]/g, "'").replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();

const stand = id => (App.S.lektionen[id] = App.S.lektionen[id] || { schritte: {} });
App.lektionStatus = id => { const s = App.S.lektionen[id]; return !s ? null : s.fertig ? 'fertig' : Object.keys(s.schritte).length ? 'begonnen' : null; };

// Hilfe je Stufe für einen englischen Satz
function hilfe(en, stufe) {
  if (stufe === 0) return en;
  const w = en.split(' ');
  if (stufe === 1) { let n = 0; return w.map(x => (x.replace(/[^A-Za-z]/g, '').length > 2 && n++ % 2 === 1) ? x.replace(/[A-Za-z']+/, m => '_'.repeat(Math.min(m.length, 6))) : x).join(' '); }
  if (stufe === 2) return w.slice(0, Math.min(3, Math.ceil(w.length / 3))).join(' ') + ' …';
  return '';
}
function vergleich(ziel, antwort) {
  const z = norm(ziel).split(' '), a = new Set(norm(antwort).split(' '));
  const treffer = z.filter(w => a.has(w)).length / z.length;
  return treffer >= 0.75 ? 'gut' : treffer >= 0.45 ? 'fast' : 'noch';
}

App.zeigeLektion = async (el, id) => {
  const [{ ziele }, { lektionen }] = await Promise.all([App.daten('ziele'), App.daten('lektionen')]);
  const z = ziele.find(x => x.id === id), L = lektionen[id];
  if (!z || !L) { location.hash = 'reise'; return; }
  const st = stand(id);
  let schritt = 'hoeren', stufe = 0;
  const body = h('div');
  const leiste = h('div', { class: 'stationen' });
  const erledigt = s => { if (!st.schritte[s]) { st.schritte[s] = App.todayISO(); App.speichern(); } };
  const zu = s => { App.leise(); schritt = s; zeichnen(); window.scrollTo(0, 0); };
  const weiterKnopf = (s, text = 'Weiter') => {
    const i = SCHRITTE.findIndex(x => x[0] === s);
    return App.knopf(text, () => { erledigt(s); zu(SCHRITTE[i + 1][0]); }, 'haupt');
  };

  function zeichnen() {
    leiste.replaceChildren(...SCHRITTE.map(([s, n]) => h('button', {
      class: 'station' + (schritt === s ? ' aktiv' : '') + (st.schritte[s] ? ' fertig' : ''), type: 'button', 'aria-pressed': String(schritt === s), onclick: () => zu(s)
    }, (st.schritte[s] ? '✓ ' : '') + n)));
    body.replaceChildren();
    ({ hoeren, saetze, nachsprechen, rolle, fertig })[schritt]();
  }

  // 1. Hören: ganzer Dialog, Zeile für Zeile, Deutsch auf Wunsch
  function hoeren() {
    let deutsch = false;
    const liste = h('div', { class: 'dialog' });
    const fuellen = () => liste.replaceChildren(...L.dialog.map(d => h('div', { class: 'dz ' + (d.w === 'S' ? 'du' : 'andere') },
      h('div', { class: 'dz-wer' }, d.w === 'S' ? 'Du' : 'Gegenüber'),
      h('div', { class: 'dz-en', lang: 'en' }, d.en),
      deutsch ? h('div', { class: 'dz-de' }, d.de) : null,
      App.knopf('▶ Anhören', () => App.sprich(d.en), 'leise'))));
    fuellen();
    const dKnopf = App.knopf('Deutsch zeigen', () => { deutsch = !deutsch; dKnopf.textContent = deutsch ? 'Deutsch ausblenden' : 'Deutsch zeigen'; fuellen(); }, 'zweit');
    let laeuft = false;
    const alles = App.knopf('▶ Ganzen Dialog anhören', async () => {
      if (laeuft) { laeuft = false; App.leise(); alles.textContent = '▶ Ganzen Dialog anhören'; return; }
      laeuft = true; alles.textContent = '■ Anhalten';
      for (const d of L.dialog) { if (!laeuft) break; await App.sprich(d.en); }
      laeuft = false; alles.textContent = '▶ Ganzen Dialog anhören';
    }, 'zweit');
    body.append(
      h('div', { class: 'kachel' }, h('h2', null, 'Worum geht es?'), h('p', null, L.szene)),
      App.tipp('Hör dir das Gespräch zweimal an. Beim ersten Mal ohne Deutsch. Du musst nicht jedes Wort verstehen.'),
      h('div', { class: 'reihe', style: 'margin-bottom:16px' }, alles, dKnopf), liste,
      h('div', { class: 'reihe', style: 'margin-top:20px' }, weiterKnopf('hoeren')));
  }

  // 2. Sätze: die wichtigsten Wendungen, kommen ins Vokabelheft
  function saetze() {
    const themenId = 'lek-' + id, drin = !!App.S.themen[themenId];
    body.append(
      h('h2', null, 'Diese Sätze brauchst du'),
      h('ul', { class: 'liste' }, L.woerter.map(w => h('li', null,
        h('div', { class: 'txt' }, h('b', { lang: 'en' }, w.en), h('br'), h('span', { class: 'leise' }, w.de)),
        App.knopf('▶ Anhören', () => App.sprich(w.en.replace(/…/g, '')), 'zweit')))),
      h('div', { class: 'reihe', style: 'margin-top:20px' },
        drin ? h('span', { class: 'status' }, 'Diese Sätze sind in deinem Training.')
          : App.knopf('Ins Training aufnehmen', () => { App.S.themen[themenId] = true; App.speichern(); App.hinweis('Die Sätze kommen jetzt in dein tägliches Training.'); zeichnen(); }, 'zweit'),
        weiterKnopf('saetze')));
  }

  // 3. Nachsprechen: nur deine Sätze
  function nachsprechen() {
    const meine = L.dialog.filter(d => d.w === 'S');
    body.append(App.tipp('Hör dir jeden Satz an und sprich ihn laut nach. Langsam ist völlig in Ordnung.'),
      ...meine.map(d => {
        const rueck = h('div');
        return h('div', { class: 'kachel' },
          h('p', { lang: 'en', style: 'font-size:1.25em;font-weight:700;margin:0 0 4px' }, d.en),
          h('p', { class: 'leise', style: 'margin:0 0 12px' }, d.de),
          h('div', { class: 'reihe' },
            App.knopf('▶ Anhören', () => App.sprich(d.en), 'zweit'),
            App.knopf('Langsam', () => App.sprich(d.en, { langsam: true }), 'leise'),
            App.kannErkennen() ? App.knopf('Ich spreche', ev => {
              const b = ev.currentTarget; b.disabled = true; b.textContent = 'Ich höre zu …';
              App.hoeren('en-GB', alts => {
                const r = App.ausspracheBeste(d.en, alts);
                rueck.replaceChildren(h('div', { class: 'meldung ' + (r.level === 'gut' ? 'gut' : 'fast') }, App.rueckmeldung(r)));
                if (r.level === 'gut') App.ton('gut');
                b.disabled = false; b.textContent = 'Noch einmal';
              }, err => { rueck.replaceChildren(h('div', { class: 'meldung info' }, App.srFehler(err))); b.disabled = false; b.textContent = 'Ich spreche'; });
            }, 'zweit') : null),
          rueck);
      }),
      h('div', { class: 'reihe', style: 'margin-top:20px' }, weiterKnopf('nachsprechen')));
  }

  // 4. Rollenspiel: du bist dran, mit Hilfestufen
  function rolle() {
    let pos = 0;
    const verlauf = h('div', { class: 'dialog' });
    const unten = h('div');
    const stufenWahl = h('div', { class: 'wahl', role: 'group', 'aria-label': 'Wie viel Hilfe?' });
    const stufenZeigen = () => stufenWahl.replaceChildren(...STUFEN.map((n, i) => h('button', { class: 'knopf zweit', type: 'button', 'aria-pressed': String(stufe === i), onclick: () => { stufe = i; stufenZeigen(); weiter(true); } }, n)));
    stufenZeigen();

    const zeile = (d, text) => h('div', { class: 'dz ' + (d.w === 'S' ? 'du' : 'andere') },
      h('div', { class: 'dz-wer' }, d.w === 'S' ? 'Du' : 'Gegenüber'), h('div', { class: 'dz-en', lang: 'en' }, text || d.en),
      d.w === 'S' ? null : App.knopf('▶ Anhören', () => App.sprich(d.en), 'leise'));

    function weiter(neu) {
      if (neu) { verlauf.replaceChildren(...L.dialog.slice(0, pos).map(d => zeile(d))); }
      while (pos < L.dialog.length && L.dialog[pos].w !== 'S') { const d = L.dialog[pos]; verlauf.append(zeile(d)); pos++; }
      if (pos >= L.dialog.length) {
        unten.replaceChildren(h('div', { class: 'meldung gut' }, 'Geschafft! Du hast das ganze Gespräch geführt.'),
          h('div', { class: 'reihe' }, App.knopf('Noch einmal mit weniger Hilfe', () => { stufe = Math.min(3, stufe + 1); zeichnen(); }, 'zweit'), weiterKnopf('rolle')));
        return;
      }
      const d = L.dialog[pos];
      const feld = h('textarea', { rows: 2, lang: 'en', autocapitalize: 'sentences', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Dein Satz auf Englisch', style: 'width:100%;font-size:1em' });
      const rueck = h('div');
      const hilfeText = hilfe(d.en, stufe);
      const fertigMit = (text, art) => {
        verlauf.append(zeile(d, text));
        const genau = norm(text) === norm(d.en);
        const hinweise = App.korrektur ? App.korrektur.pruefe(text).filter(x => x.art !== 'gross') : [];
        rueck.replaceChildren(
          h('div', { class: 'meldung ' + (art === 'gut' ? 'gut' : art === 'fast' ? 'fast' : 'info') },
            art === 'gut' ? (genau ? 'Sehr gut!' : 'Sehr gut! Ganz genau heißt es so:') : art === 'fast' ? 'Fast. So sagt man es:' : 'So kannst du es sagen:'),
          art === 'gut' && genau ? null : h('p', { lang: 'en', style: 'font-weight:700' }, d.en),
          hinweise.length ? h('ul', { class: 'liste klein' }, hinweise.map(x => h('li', null, h('div', { class: 'txt' }, x.text)))) : null,
          h('div', { class: 'reihe' }, App.knopf('▶ Anhören', () => App.sprich(d.en), 'zweit'), App.knopf('Weiter', () => { pos++; weiter(false); }, 'haupt')));
        if (art === 'gut') App.ton('gut');
        feld.disabled = true; knoepfe.hidden = true;
      };
      const pruefen = () => { const t = feld.value.trim(); if (!t) { feld.focus(); return; } fertigMit(t, vergleich(d.en, t)); };
      const knoepfe = h('div', { class: 'reihe', style: 'margin-top:12px' },
        App.knopf('Prüfen', pruefen, 'haupt'),
        App.kannErkennen() ? App.knopf('Ich spreche', ev => {
          const b = ev.currentTarget; b.disabled = true; b.textContent = 'Ich höre zu …';
          App.hoeren('en-GB', alts => { b.disabled = false; b.textContent = 'Ich spreche'; const best = alts.map(a => [a, vergleich(d.en, a)]).sort((x, y) => ['gut', 'fast', 'noch'].indexOf(x[1]) - ['gut', 'fast', 'noch'].indexOf(y[1]))[0]; if (best) fertigMit(best[0], best[1]); },
            err => { b.disabled = false; b.textContent = 'Ich spreche'; rueck.replaceChildren(h('div', { class: 'meldung info' }, App.srFehler(err))); });
        }, 'zweit') : null,
        App.knopf('Lösung zeigen', () => fertigMit(d.en, 'noch'), 'leise'));
      unten.replaceChildren(
        h('div', { class: 'kachel' }, h('h3', null, 'Du bist dran'),
          h('p', null, d.de),
          hilfeText ? h('p', { lang: 'en', class: 'hilfe-satz' }, hilfeText) : h('p', { class: 'leise' }, 'Ohne Hilfe: Sag es mit deinen Worten.'),
          feld, knoepfe, rueck));
    }
    body.append(
      App.tipp('Jetzt führst du das Gespräch selbst. Wähle, wie viel Hilfe du möchtest. Du kannst schreiben oder sprechen.'),
      h('h3', null, 'Wie viel Hilfe?'), stufenWahl,
      h('div', { style: 'margin-top:20px' }, verlauf), unten);
    weiter(true);
  }

  // 5. Geschafft: Kann-Liste
  function fertig() {
    if (!st.fertig) { st.fertig = App.todayISO(); App.speichern(); App.ton('stempel'); }
    body.append(
      h('div', { class: 'kachel' }, h('h2', null, 'Das kannst du jetzt'),
        h('ul', { class: 'kann-liste' }, L.kann.map(k => h('li', null, k))),
        h('p', { class: 'leise' }, 'Geschafft am ' + App.datumDE(st.fertig) + '. Du kannst die Lektion jederzeit wiederholen.')),
      h('div', { class: 'reihe' }, h('a', { class: 'knopf haupt', href: '#reise' }, 'Zur nächsten Situation'), App.knopf('Rollenspiel wiederholen', () => zu('rolle'), 'zweit')));
  }

  el.replaceChildren(
    h('div', { class: 'lektion-kopf', style: z.bild ? `background-image:url(${z.bild})` : '' }, h('div', null, h('h2', null, z.titel), h('p', null, z.kurz))),
    leiste, body);
  zeichnen();
};
}
