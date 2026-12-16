// Grammatik „So funktioniert's“: Seite je Thema mit Regel, Beispielen, typischen Fehlern und Übungen.
'use strict';
{
const h = App.h;

// **fett** und *kursiv (Englisch)* in Elemente umwandeln
const md = t => String(t).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map(s =>
  s.startsWith('**') ? h('b', null, s.slice(2, -2)) : s.startsWith('*') ? h('i', { lang: 'en' }, s.slice(1, -1)) : s);
const norm = t => String(t).toLowerCase().replace(/[’`´]/g, "'").replace(/[.!?,]/g, '').replace(/\s+/g, ' ').trim();

function baueAufgabe(u, nr, bewertet) {
    const box = h('div', { class: 'kachel frage' });
    if (u.typ === 'wahl') {
      const opts = App.mischen(u.optionen.map((o, i) => ({ o, ok: i === u.r })));
      const liste = h('div', { class: 'stapel' }, opts.map(x => {
        const b = h('button', { class: 'knopf zweit antwort', type: 'button', lang: 'en' }, x.o);
        b.onclick = () => {
          if (box.dataset.fertig) return;
          liste.querySelectorAll('button').forEach(y => y.disabled = true);
          b.classList.add(x.ok ? 'richtig' : 'fast');
          bewertet(box, x.ok, u.satz.replace('___', u.optionen[u.r]));
        };
        return b;
      }));
      box.append(h('h3', { lang: 'en' }, `${nr + 1}. ${u.satz}`), liste);
    } else if (u.typ === 'luecke') {
      const feld = h('input', { type: 'text', lang: 'en', autocapitalize: 'none', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Antwort' });
      const pruefen = App.knopf('Prüfen', () => {
        if (box.dataset.fertig || !feld.value.trim()) return;
        const ok = u.loesung.split('/').map(norm).includes(norm(feld.value));
        feld.disabled = true; pruefen.disabled = true;
        bewertet(box, ok, u.satz.replace('___', u.loesung.split('/')[0]));
      }, 'haupt');
      box.append(h('h3', { lang: 'en' }, `${nr + 1}. ${u.satz}`), feld, h('div', { class: 'reihe', style: 'margin-top:12px' }, pruefen));
    } else {
      const woerter = u.satz.split(' '), mix = App.mischen(woerter.map((w, i) => ({ w, i })));
      let gewaehlt = [];
      const zeile = h('div', { class: 'satzzeile', lang: 'en', 'aria-live': 'polite' });
      const vorrat = h('div', { class: 'reihe' });
      const neu = () => {
        zeile.replaceChildren(gewaehlt.length ? gewaehlt.map(x => x.w).join(' ') : h('span', { class: 'leise' }, 'Tippe die Wörter in der richtigen Reihenfolge.'));
        vorrat.replaceChildren(mix.filter(x => !gewaehlt.includes(x)).map(x => {
          const b = App.knopf(x.w, () => {
            if (box.dataset.fertig) return;
            gewaehlt.push(x); neu();
            if (gewaehlt.length === woerter.length) {
              const ok = gewaehlt.map(y => y.w).join(' ') === u.satz;
              vorrat.replaceChildren(); zurueck.disabled = true;
              bewertet(box, ok, u.satz);
            }
          }, 'zweit', { lang: 'en' });
          return b;
        }));
      };
      const zurueck = App.knopf('Zurück', () => { if (!box.dataset.fertig) { gewaehlt.pop(); neu(); } }, 'leise');
      box.append(h('h3', null, `${nr + 1}. Ordne den Satz`), zeile, vorrat, h('div', { class: 'reihe', style: 'margin-top:12px' }, zurueck));
      neu();
    }
    if (u.hilfe) {
      const hb = h('div', { class: 'hilfebox', hidden: true },
        h('p', null, h('b', null, 'So geht es:')),
        (u.hilfe.regel || []).map(r => h('p', null, md(r))),
        u.hilfe.bsp ? h('p', null, h('i', { lang: 'en' }, u.hilfe.bsp.en), ' – ', u.hilfe.bsp.de) : null,
        u.hilfe.merke ? h('p', { class: 'merke' }, h('b', null, 'Merke: '), u.hilfe.merke) : null);
      const knopf = App.knopf('Ich bin nicht sicher – Hilfe', () => { hb.hidden = !hb.hidden; knopf.textContent = hb.hidden ? 'Ich bin nicht sicher – Hilfe' : 'Hilfe schließen'; }, 'leise');
      box.append(h('div', { class: 'reihe', style: 'margin-top:8px' }, knopf), hb);
    }
    return box;
}
App.grammatikAufgabe = baueAufgabe;

App.zeigeGrammatik = async el => {
  const { themen } = await App.daten('grammatik');
  const gruppen = [['A2', 'Grundlagen (A2)'], ['B1', 'Sicherer werden (B1)'], ['B2', 'Mehr können (B2)']];
  el.replaceChildren(
    App.tipp('Hier steht kurz und klar, wie Englisch funktioniert. Danach übst du mit ein paar Aufgaben.'),
    gruppen.map(([n, name]) => h('section', { class: 'reise-reihe' },
      h('h2', null, name),
      h('div', { class: 'gitter' }, themen.filter(t => t.niveau === n).map(t => {
        const p = App.S.grammatik[t.id];
        return h('a', { class: 'kachel klick bildkachel', href: '#grammatik/' + t.id },
          App.kopfbild(`bilder/g-${t.id}.webp`, themen.indexOf(t)),
          h('div', { class: 'bk-text' },
          h('span', { class: 'niveau' }, t.niveau),
          h('h3', null, t.titel),
          h('p', { class: 'leise klein' }, t.frage),
          h('span', { class: 'status' }, p != null ? `Geübt · ${p} von ${t.uebungen.length} richtig` : 'Ansehen und üben')));
      })))));
};

App.zeigeGrammatikThema = async (el, id) => {
  const { themen } = await App.daten('grammatik');
  const t = themen.find(x => x.id === id);
  if (!t) { location.hash = 'grammatik'; return; }
  let richtig = 0, fertig = 0;
  const ergebnis = h('div', { class: 'stapel' });
  const abschluss = () => {
    if ((App.S.grammatik[t.id] ?? -1) < richtig) { App.S.grammatik[t.id] = richtig; App.speichern(); }
    ergebnis.replaceChildren(
      h('div', { class: 'meldung ' + (richtig >= 4 ? 'gut' : 'info') }, richtig === t.uebungen.length ? 'Alles richtig. Wunderbar!' : `${richtig} von ${t.uebungen.length} richtig. Lies die Regel gern noch einmal und versuch es wieder.`),
      h('div', { class: 'reihe' }, h('a', { class: 'knopf haupt', href: '#grammatik' }, 'Weiter zum nächsten Thema'), App.knopf('Noch einmal üben', () => App.zeigeGrammatikThema(el, id))));
    ergebnis.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const bewertet = (box, ok, richtigText) => {
    if (box.dataset.fertig) return; box.dataset.fertig = '1'; fertig++;
    if (ok) { richtig++; App.ton('gut'); }
    box.append(ok ? h('div', { class: 'meldung gut' }, 'Sehr gut.')
      : h('div', { class: 'meldung fast' }, h('span', null, 'Fast. So passt es: '), h('b', { lang: 'en' }, richtigText)));
    if (fertig === t.uebungen.length) abschluss();
  };

  const aufgabe = (u, nr) => baueAufgabe(u, nr, bewertet);

  el.replaceChildren(
    h('div', { class: 'kachel artikel' },
      h('span', { class: 'niveau' }, t.niveau),
      h('h2', null, t.frage),
      t.regel.map(r => h('p', null, md(r))),
      h('div', { class: 'merke' }, h('b', null, 'Merke: '), t.merke)),
    !(t.beispiele || []).length ? null : h('div', { class: 'kachel' },
      h('h3', null, 'Beispiele zum Anhören'),
      h('ul', { class: 'liste' }, t.beispiele.map(b => h('li', null,
        h('div', { class: 'txt' }, h('b', { lang: 'en' }, b.en), h('br'), h('span', { class: 'leise' }, b.de)),
        App.knopf('▶ Anhören', () => App.sprich(b.en), 'zweit'))))),
    !(t.fehler || []).length ? null : h('div', { class: 'kachel' },
      h('h3', null, 'Das passiert oft'),
      t.fehler.map(f => h('div', { class: 'fehlerpaar' },
        h('p', { lang: 'en' }, h('span', { class: 'leise' }, 'So eher nicht: '), f.falsch),
        h('p', { lang: 'en' }, h('b', null, 'Besser: '), f.richtig),
        h('p', { class: 'leise klein' }, f.warum)))),
    h('h2', null, 'Jetzt du'),
    t.uebungen.map(aufgabe), ergebnis);
};
}
