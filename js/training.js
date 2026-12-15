// Tägliches Training „Heute: 12 Minuten“ – Stationen-Leiste, Reihenfolge frei, alles überspringbar.
'use strict';
{
const h = App.h;

const STATIONEN = [
  { id: 'aufwaermen', name: 'Aufwärmen' },
  { id: 'wiederholen', name: 'Wiederholen' },
  { id: 'reise', name: 'Weiter auf der Reise' },
  { id: 'extra', name: 'Extra' }
];

let T = null;   // laufendes Training

App.lernzeit = sek => {
  const t = App.todayISO();
  App.S.sekunden[t] = (App.S.sekunden[t] || 0) + sek;
  if (!App.S.tage.includes(t)) App.S.tage.push(t);
  App.S.tage = App.S.tage.slice(-400);
  App.speichern();
};

async function planen(kurz) {
  const alle = await App.alleKarten(), heute = App.todayISO();
  const sicher = alle.filter(k => { const c = App.kk.zustand(k.id); return c && c.f >= 2 && c.due > heute; });
  const faellig = alle.filter(k => App.kk.faellig(App.kk.zustand(k.id)));
  const neu = alle.filter(k => !App.kk.zustand(k.id));
  const maxGesamt = kurz ? 6 : 15, maxNeu = kurz ? 2 : 5;
  const wdh = App.mischen(faellig).slice(0, maxGesamt);
  wdh.push(...neu.slice(0, Math.max(0, Math.min(maxNeu, maxGesamt - wdh.length))));
  return {
    kurz,
    karten: { aufwaermen: App.mischen(sicher).slice(0, kurz ? 2 : 3), wiederholen: wdh },
    fertig: {}, station: 'aufwaermen', pos: 0, wiederholt: {}, geuebt: 0, richtig: 0
  };
}

App.zeigeTraining = async (el, kurz) => {
  T = await planen(!!kurz);
  // Mit der ersten Station beginnen, die etwas zu tun hat
  if (!T.karten.aufwaermen.length) T.station = 'wiederholen';
  zeichnen(el);
};

function leiste(el) {
  return h('div', { class: 'stationen', role: 'tablist' }, STATIONEN.map(s =>
    h('button', {
      class: 'station' + (T.station === s.id ? ' aktiv' : '') + (T.fertig[s.id] ? ' fertig' : ''), type: 'button',
      'aria-pressed': T.station === s.id ? 'true' : 'false',
      onclick: () => { App.leise(); T.station = s.id; T.pos = 0; zeichnen(el); }
    }, (T.fertig[s.id] ? '✓ ' : '') + s.name)
  ));
}

function zeichnen(el) {
  const body = h('div');
  el.replaceChildren(
    T.kurz ? h('div', { class: 'meldung info' }, 'Wenig Zeit heute: Das Training ist kürzer (etwa 5 Minuten).') : null,
    leiste(el), body
  );
  const s = T.station;
  if (s === 'aufwaermen' || s === 'wiederholen') kartenStation(body, el, s);
  else if (s === 'reise') platzhalter(body, el, 'Weiter auf der Reise', 'Hier geht es mit deiner aktuellen Lektion weiter. Das erste Reiseziel (Café) kommt bald.');
  else if (s === 'extra') platzhalter(body, el, 'Extra (freiwillig)', 'Hier kommen später kurze Hörstücke und Lesetexte dazu, zum Beispiel eine Speisekarte oder eine Mail vom Hotel.');
  else ende(body);
}

function naechsteStation(el) {
  T.fertig[T.station] = true;
  const offen = STATIONEN.find(s => !T.fertig[s.id]);
  if (!offen) { T.station = 'ende'; }
  else { T.station = offen.id; T.pos = 0; }
  zeichnen(el);
}

function platzhalter(body, el, titel, text) {
  body.append(h('div', { class: 'kachel' }, h('h2', null, titel), h('p', null, text)),
    h('div', { class: 'reihe' }, App.knopf('Weiter', () => naechsteStation(el), 'haupt')));
}

function ende(body) {
  App.ton('gut');
  const min = Math.max(1, Math.round((App.S.sekunden[App.todayISO()] || 0) / 60));
  body.append(
    h('div', { class: 'kachel' },
      h('h2', null, 'Geschafft für heute!'),
      h('p', null, T.geuebt ? `Du hast ${T.geuebt} Karten geübt. Heute warst du etwa ${min} Minuten auf Englisch unterwegs.` : 'Schön, dass du da warst.'),
      h('p', { class: 'leise' }, 'Was du noch nicht sicher weißt, kommt in den nächsten Tagen von allein wieder.')),
    h('div', { class: 'reihe' }, h('a', { class: 'knopf haupt', href: '#start' }, 'Zur Startseite'))
  );
}

function kartenStation(body, el, s) {
  const liste = T.karten[s];
  if (!liste.length) {
    const text = s === 'aufwaermen'
      ? 'Zum Aufwärmen nehmen wir Karten, die du schon sicher kannst. Die gibt es nach ein paar Tagen Training von allein.'
      : 'Für heute ist nichts mehr fällig. Sehr schön!';
    platzhalter(body, el, s === 'aufwaermen' ? 'Aufwärmen' : 'Wiederholen', text);
    return;
  }
  if (T.pos >= liste.length) {
    body.append(h('div', { class: 'meldung gut' }, s === 'aufwaermen' ? 'Gut aufgewärmt!' : 'Alle Karten für heute geschafft!'));
    body.append(h('div', { class: 'reihe' }, App.knopf('Weiter', () => naechsteStation(el), 'haupt')));
    return;
  }
  karte(body, el, s, liste[T.pos], liste);
}

const beispiel = k => k.b ? h('div', { class: 'beispiel' }, h('span', { lang: 'en' }, k.b), k.bd ? h('span', { class: 'leise' }, k.bd) : null) : null;

function karte(body, el, s, k, liste) {
  const start = Date.now(), c = App.kk.zustand(k.id);
  const richtung = c && c.f >= 2 && Math.random() < 0.6 ? 'de-en' : 'en-de';
  const box = h('div', { class: 'karte' });
  const unten = h('div', { class: 'stapel' });
  const anhoeren = () => h('div', { class: 'reihe mitte' },
    App.knopf('▶ Anhören', () => App.sprich(k.en, { audio: k.audio })),
    App.knopf('Langsam', () => App.sprich(k.en, { audio: k.audio, langsam: true }), 'leise'));

  body.append(h('div', { class: 'fortschritt' }, `Karte ${T.pos + 1} von ${liste.length}`), box, unten);

  const antwort = gewusst => {
    App.leise();
    App.lernzeit(Math.min(90, Math.round((Date.now() - start) / 1000)));
    T.geuebt++;
    if (gewusst) { T.richtig++; if (s !== 'aufwaermen') App.kk.richtig(k.id); App.ton('gut'); }
    else {
      App.kk.falsch(k.id);
      T.wiederholt[k.id] = (T.wiederholt[k.id] || 0) + 1;
      if (T.wiederholt[k.id] <= 2) liste.splice(Math.min(T.pos + 4, liste.length), 0, k);   // kommt 3 Karten später wieder
    }
    T.pos++; zeichnen(el);
  };
  const bewerten = () => unten.replaceChildren(h('div', { class: 'reihe mitte' },
    App.knopf('Noch üben', () => antwort(false), 'zweit'),
    App.knopf('Wusste ich', () => antwort(true), 'haupt')));

  if (richtung === 'en-de') {
    box.append(h('div', { class: 'wort', lang: 'en' }, k.en), anhoeren(), h('div', { class: 'hinweis' }, 'Was heißt das auf Deutsch?'));
    unten.append(h('div', { class: 'reihe mitte' }, App.knopf('Lösung zeigen', () => {
      box.append(h('div', { class: 'loesung' }, k.de), beispiel(k)); bewerten();
    }, 'haupt')));
  } else {
    box.append(h('div', { class: 'wort' }, k.de), h('div', { class: 'hinweis' }, 'Sag es auf Englisch.'));
    const zeigen = (meldung) => {
      box.append(h('div', { class: 'loesung', lang: 'en' }, k.en), beispiel(k), anhoeren());
      if (meldung) unten.before(meldung);
      bewerten();
    };
    const knoepfe = h('div', { class: 'reihe mitte' });
    if (App.kannErkennen()) knoepfe.append(App.knopf('🎤 Ich spreche', ev => {
      const b = ev.currentTarget; b.disabled = true; b.textContent = 'Ich höre zu …';
      App.hoeren('en-GB', alts => {
        const r = App.ausspracheBeste(k.en, alts);
        const ok = r.level === 'gut' || alts.some(a => App.vokOk(k.en, a));
        if (ok) {
          box.append(h('div', { class: 'loesung', lang: 'en' }, k.en));
          unten.replaceChildren(h('div', { class: 'meldung gut' }, 'Sehr gut! Das war richtig.'),
            h('div', { class: 'reihe mitte' }, App.knopf('Weiter', () => antwort(true), 'haupt')));
        } else zeigen(h('div', { class: 'meldung fast' }, 'Fast! Hör es dir an und sprich es noch einmal nach.'));
      }, err => zeigen(h('div', { class: 'meldung info' }, App.srFehler(err))));
    }, 'haupt'));
    knoepfe.append(App.knopf('Lösung zeigen', () => zeigen(null), App.kannErkennen() ? 'zweit' : 'haupt'));
    unten.append(knoepfe);
  }
  unten.append(h('div', { class: 'reihe mitte' }, App.knopf('Diese Karte überspringen', () => { T.pos++; zeichnen(el); }, 'leise')));
}
}
