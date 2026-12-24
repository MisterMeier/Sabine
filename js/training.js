// Tägliches Training „Heute: 12 Minuten“ – Stationen-Leiste, Reihenfolge frei, alles überspringbar.
'use strict';
{
const h = App.h;

const STATIONEN = [
  { id: 'woerter', name: 'Wörter' },
  { id: 'grammatik', name: 'Grammatik' },
  { id: 'situation', name: 'Situation' }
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
  try { await App.grundWeiter(); } catch (e) {}
  const alle = await App.alleKarten();
  // Älteste zuerst, damit nichts liegen bleibt
  const faellig = App.mischen(alle.filter(k => App.kk.faellig(App.kk.zustand(k.id))))
    .sort((a, b) => (App.kk.zustand(a.id).due || '').localeCompare(App.kk.zustand(b.id).due || ''));
  const heutige = new Set(App.S.grund.heute || []);
  const neu = alle.filter(k => !App.kk.zustand(k.id));
  const pro = App.S.grund.pro || 8;
  // Warten schon viele Wiederholungen, gibt es weniger Neues. So wächst kein Berg.
  const bremse = faellig.length > 90 ? 0.25 : faellig.length > 50 ? 0.5 : 1;
  const maxGesamt = kurz ? 8 : Math.max(26, pro * 4), maxNeu = Math.max(1, Math.round((kurz ? Math.ceil(pro / 2) : pro) * bremse));
  // Neues: eigene Wörter und Sätze aus Lektionen und Themen bekommen bis zur Hälfte der Plätze, der Rest ist Grundwortschatz
  const eigeneNeu = neu.filter(k => k.eigen), lektionNeu = neu.filter(k => /^p?lek|^lek-/.test(k.id)), grundNeu = neu.filter(k => heutige.has(k.id));
  const themenNeu = neu.filter(k => !k.eigen && !heutige.has(k.id) && !lektionNeu.includes(k));
  const vorne = [...eigeneNeu.slice().reverse(), ...themenNeu.filter(k => k.id.startsWith('p-')), ...lektionNeu, ...themenNeu.filter(k => !k.id.startsWith('p-'))];
  const nThema = Math.min(vorne.length, Math.max(Math.ceil(maxNeu / 2), maxNeu - grundNeu.length));
  const neueHeute = [...vorne.slice(0, nThema), ...grundNeu.slice(0, maxNeu - nThema)];
  const wdh = App.mischen(faellig.slice(0, maxGesamt - neueHeute.length));
  // Neue Wörter gut verteilt zwischen die Wiederholungen
  neueHeute.forEach((k, i) => wdh.splice(Math.min(wdh.length, Math.round((i + 0.5) * (faellig.length ? 2.5 : 1))), 0, k));
  // Zu wenig fällig? Dann Wörter auffrischen, die sie schon kennt
  if (wdh.length < maxGesamt) {
    const ids = new Set(wdh.map(k => k.id));
    wdh.push(...App.mischen(alle.filter(k => !ids.has(k.id) && App.kk.zustand(k.id))).slice(0, maxGesamt - wdh.length));
  }
  // Noch immer zu wenig (ganz am Anfang)? Dann ein paar weitere neue Wörter
  if (wdh.length < Math.min(maxGesamt, 10)) {
    const ids = new Set(wdh.map(k => k.id));
    wdh.push(...[...vorne, ...grundNeu].filter(k => !ids.has(k.id)).slice(0, Math.min(maxGesamt, 10) - wdh.length));
  }

  // Grammatik: aus Themen, die sie schon angesehen hat, sonst aus den ersten A2-Themen
  let gr = [];
  try {
    const { themen } = await App.daten('grammatik');
    let quelle = themen.filter(t => App.S.grammatik[t.id] != null);
    if (quelle.length < 5) quelle = quelle.concat(themen.filter(t => t.niveau === 'A2' && !quelle.includes(t)).slice(0, 5 - quelle.length));
    gr = App.mischen(quelle.flatMap(t => t.uebungen.map(u => ({ ...u, thema: t.titel, hilfe: { merke: t.merke, regel: (t.regel || []).slice(0, 3), bsp: (t.beispiele || [])[0] } })))).slice(0, kurz ? 3 : 10);
  } catch (e) {}

  // Situationen: erst neue, dann alte
  let sit = [];
  try {
    const { situationen } = await App.daten('situationen');
    const neue = App.mischen(situationen.filter(x => !App.S.situationen[x.id]));
    const alte = App.mischen(situationen.filter(x => App.S.situationen[x.id]));
    sit = neue.concat(alte).slice(0, kurz ? 1 : 3);
  } catch (e) {}

  return { kurz, alle, karten: { woerter: wdh }, gr, sit, fertig: {}, station: 'woerter', pos: 0, wiederholt: {}, geuebt: 0, richtig: 0 };
}

App.zeigeTraining = async (el, kurz) => {
  T = await planen(!!kurz);
  const erste = STATIONEN.find(s => stationLeer(s.id) === false);
  T.station = erste ? erste.id : 'woerter';
  zeichnen(el);
};

const stationLeer = id => id === 'woerter' ? !T.karten.woerter.length : id === 'grammatik' ? !T.gr.length : !T.sit.length;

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
  if (s === 'woerter') kartenStation(body, el);
  else if (s === 'grammatik') grammatikStation(body, el);
  else if (s === 'situation') situationStation(body, el);
  else ende(body);
}

function naechsteStation(el) {
  T.fertig[T.station] = true;
  const offen = STATIONEN.find(s => !T.fertig[s.id] && !stationLeer(s.id));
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
    h('div', { class: 'reihe' }, h('a', { class: 'knopf haupt', href: '#start' }, 'Zur Startseite'),
      App.knopf('Noch eine Runde', () => App.zeigeTraining(document.getElementById('inhalt'), T.kurz), 'zweit'))
  );
}

function kartenStation(body, el) {
  const liste = T.karten.woerter;
  if (!liste.length) { platzhalter(body, el, 'Wörter', 'Für heute ist nichts mehr fällig. Sehr schön! Im Vokabelheft kannst du neue Themen für dein Training auswählen.'); return; }
  if (T.pos >= liste.length) {
    body.append(h('div', { class: 'meldung gut' }, 'Alle Wörter für heute geschafft!'));
    body.append(h('div', { class: 'reihe' }, App.knopf('Weiter', () => naechsteStation(el), 'haupt')));
    return;
  }
  karte(body, el, 'woerter', liste[T.pos], liste);
}

function grammatikStation(body, el) {
  if (!T.gr.length) { platzhalter(body, el, 'Grammatik', 'Für heute gibt es keine Grammatik-Aufgaben.'); return; }
  if (T.pos >= T.gr.length) {
    body.append(h('div', { class: 'meldung gut' }, 'Grammatik für heute geschafft!'), h('div', { class: 'reihe' }, App.knopf('Weiter', () => naechsteStation(el), 'haupt')));
    return;
  }
  const u = T.gr[T.pos], start = Date.now();
  const bew = (box, ok, richtigText) => {
    if (box.dataset.fertig) return; box.dataset.fertig = '1';
    T.geuebt++; if (ok) { T.richtig++; App.ton('gut'); }
    App.lernzeit(Math.min(90, Math.round((Date.now() - start) / 1000)));
    box.append(ok ? h('div', { class: 'meldung gut' }, 'Sehr gut.') : h('div', { class: 'meldung fast' }, h('span', null, 'Fast. So passt es: '), h('b', { lang: 'en' }, richtigText)),
      h('div', { class: 'reihe', style: 'margin-top:12px' }, App.knopf('Weiter', () => { T.pos++; zeichnen(el); }, 'haupt')));
  };
  body.append(h('div', { class: 'fortschritt' }, `Aufgabe ${T.pos + 1} von ${T.gr.length} · ${u.thema}`), App.grammatikAufgabe(u, T.pos, bew));
}

function situationStation(body, el) {
  if (!T.sit.length) { platzhalter(body, el, 'Situation', 'Für heute gibt es keine Situation.'); return; }
  if (T.pos >= T.sit.length) { naechsteStation(el); return; }
  body.append(h('div', { class: 'fortschritt' }, `Situation ${T.pos + 1} von ${T.sit.length}`));
  App.situationAufgabe(body, T.sit[T.pos], () => { T.pos++; T.geuebt++; zeichnen(el); });
}

const beispiel = k => k.b ? h('div', { class: 'beispiel' }, h('span', { lang: 'en' }, k.b), k.bd ? h('span', { class: 'leise' }, k.bd) : null) : null;

// quiet / quite, desert / dessert: Das ist kein Tippfehler, sondern ein anderes Wort
async function echtesWort(k, wert) {
  const a = App.vokNorm(wert);
  if (a.includes(' ')) return false;
  if (T.alle.some(x => App.vokNorm(x.en) === a)) return true;
  try { const { w } = await App.daten('rechtschreibung'); return w.includes(a); } catch (e) { return false; }
}
// Anderes Wort mit derselben Bedeutung getippt? Das ist auch richtig.
async function andersRichtig(k, wert) {
  let alle = T.alle;
  try { alle = alle.concat(await App.grundwortschatz()); } catch (e) {}
  return alle.find(x => x.id !== k.id && App.vokGleich(x.de, k.de) && App.vokOk(x.en, wert)) || null;
}

// Hilfe für unsichere Momente: Anfangsbuchstabe, Satz mit Lücke, Anhören
function hilfeBox(k, art) {
  const box = h('div', { class: 'hilfebox', hidden: true });
  const en = k.en.replace(/[.!?]$/, '');
  if (art === 'tippen' || art === 'hoeren') box.append(h('p', null, `Es beginnt mit „${k.en[0]}“ und hat ${en.replace(/\s/g, '').length} Buchstaben${en.includes(' ') ? ` (${en.split(' ').length} Wörter)` : ''}.`));
  if (k.b) {
    const luecke = k.b.replace(new RegExp(en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '___');
    box.append(h('p', null, h('b', null, 'Ein Beispiel: '), h('span', { lang: 'en' }, luecke !== k.b ? luecke : k.b), k.bd ? h('span', { class: 'leise' }, ' ' + k.bd) : null));
  }
  if (art === 'wahl') box.append(h('p', null, 'Tipp: Sprich das Wort laut aus. Manchmal klingt die richtige Antwort vertraut.'));
  const knopf = App.knopf('Ich bin nicht sicher – Hilfe', () => { box.hidden = !box.hidden; knopf.textContent = box.hidden ? 'Ich bin nicht sicher – Hilfe' : 'Hilfe schließen'; }, 'leise');
  return h('div', null, h('div', { class: 'reihe mitte' }, knopf), box);
}

function karte(body, el, s, k, liste) {
  const start = Date.now(), c = App.kk.zustand(k.id);
  // Aufgabenform je nach Sicherheit: neu → ansehen, unsicher → auswählen, sicherer → tippen oder sprechen
  let format = !c ? 'flip' : c.f <= 1 ? 'wahl-ed' : c.f <= 3 ? (Math.random() < 0.5 ? 'wahl-de' : 'tippen') : (App.kannErkennen() && Math.random() < 0.4 ? 'sprechen' : 'tippen');
  if (c && c.f >= 2 && format === 'tippen' && Math.random() < 0.35) format = 'hoeren';
  if (format.startsWith('wahl') && T.alle.length < 6) format = 'flip';
  const richtung = format === 'sprechen' ? 'de-en' : 'en-de';
  const falsche = feld => App.mischen(T.alle.filter(x => x.id !== k.id && x[feld] && !App.vokGleich(x.de, k.de) && !App.vokGleich(x.en, k.en))).slice(0, 3).map(x => x[feld]);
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

  if (format === 'wahl-ed' || format === 'wahl-de') {
    const frageFeld = format === 'wahl-ed' ? 'en' : 'de', antwFeld = format === 'wahl-ed' ? 'de' : 'en';
    const opts = App.mischen([{ t: k[antwFeld], ok: true }, ...falsche(antwFeld).map(t => ({ t, ok: false }))]);
    box.append(h('div', { class: 'wort', lang: frageFeld === 'en' ? 'en' : null }, k[frageFeld]), frageFeld === 'en' ? anhoeren() : null,
      h('div', { class: 'hinweis' }, frageFeld === 'en' ? 'Was heißt das auf Deutsch?' : 'Wie sagt man das auf Englisch?'));
    const liste2 = h('div', { class: 'stapel' }, opts.map(o => {
      const b = h('button', { class: 'knopf zweit antwort', type: 'button', lang: antwFeld === 'en' ? 'en' : null }, o.t);
      b.onclick = () => {
        liste2.querySelectorAll('button').forEach(y => y.disabled = true);
        b.classList.add(o.ok ? 'richtig' : 'fast');
        liste2.after(o.ok ? h('div', { class: 'meldung gut' }, 'Sehr gut!') : h('div', { class: 'meldung fast' }, h('span', null, 'Fast. Richtig ist: '), h('b', { lang: antwFeld === 'en' ? 'en' : null }, k[antwFeld])), beispiel(k) || '',
          h('div', { class: 'reihe mitte', style: 'margin-top:12px' }, App.knopf('Weiter', () => antwort(o.ok), 'haupt')));
      };
      return b;
    }));
    unten.append(liste2, hilfeBox(k, 'wahl'));
  } else if (format === 'hoeren') {
    box.append(h('div', { class: 'wort' }, '🔊'), h('div', { class: 'hinweis' }, 'Hör gut zu und schreibe, was du hörst.'), anhoeren());
    const feld = h('input', { type: 'text', lang: 'en', autocapitalize: 'none', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Was du hörst' });
    const fertig = (ok, meldung) => {
      feld.disabled = true;
      unten.replaceChildren(meldung, h('div', { class: 'loesung', lang: 'en' }, k.en), h('p', { class: 'leise' }, k.de), beispiel(k) || '',
        h('div', { class: 'reihe mitte' }, App.knopf('Weiter', () => antwort(ok), 'haupt')));
    };
    const pruefen = App.knopf('Prüfen', async () => {
      if (!feld.value.trim()) return;
      const genau = App.vokOk(k.en, feld.value), ok = genau || (App.vokTipp(k.en, feld.value) && !await echtesWort(k, feld.value));
      fertig(ok, ok ? h('div', { class: 'meldung gut' }, genau ? 'Sehr gut gehört!' : 'Gut gehört! Schau nur kurz auf die Schreibweise:') : h('div', { class: 'meldung fast' }, 'Fast. So heißt es:'));
    }, 'haupt');
    feld.onkeydown = ev => { if (ev.key === 'Enter') pruefen.click(); };
    unten.append(feld, h('div', { class: 'reihe mitte', style: 'margin-top:12px' }, pruefen, App.knopf('Lösung zeigen', () => fertig(false, h('div', { class: 'meldung info' }, 'Kein Problem. So heißt es:')), 'zweit')), hilfeBox(k, 'hoeren'));
  } else if (format === 'tippen') {
    box.append(h('div', { class: 'wort' }, k.de), h('div', { class: 'hinweis' }, 'Schreibe es auf Englisch.'));
    const feld = h('input', { type: 'text', lang: 'en', autocapitalize: 'none', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Englisch' });
    const fertig = (ok, meldung) => {
      feld.disabled = true;
      unten.replaceChildren(meldung, h('div', { class: 'loesung', lang: 'en' }, k.en), beispiel(k) || '', anhoeren(),
        h('div', { class: 'reihe mitte' }, App.knopf('Weiter', () => antwort(ok), 'haupt')));
    };
    const pruefen = App.knopf('Prüfen', async () => {
      if (!feld.value.trim()) return;
      const wert = feld.value, ok = App.vokOk(k.en, wert), tipp = !ok && App.vokTipp(k.en, wert) && !await echtesWort(k, wert);
      const anders = !ok && !tipp && await andersRichtig(k, wert);
      fertig(ok || tipp || !!anders, ok ? h('div', { class: 'meldung gut' }, 'Sehr gut!')
        : tipp ? h('div', { class: 'meldung gut' }, 'Richtig! Schau nur kurz auf die Schreibweise:')
        : anders ? h('div', { class: 'meldung gut' }, `„${anders.en}“ passt auch! Hier war dieses Wort gesucht:`)
        : h('div', { class: 'meldung fast' }, 'Fast. So heißt es:'));
    }, 'haupt');
    feld.onkeydown = ev => { if (ev.key === 'Enter') pruefen.click(); };
    unten.append(feld, h('div', { class: 'reihe mitte', style: 'margin-top:12px' }, pruefen, App.knopf('Lösung zeigen', () => fertig(false, h('div', { class: 'meldung info' }, 'Kein Problem. So heißt es:')), 'zweit')), hilfeBox(k, 'tippen'));
  } else if (richtung === 'en-de') {
    box.append(h('div', { class: 'wort', lang: 'en' }, k.en), anhoeren(), h('div', { class: 'hinweis' }, 'Was heißt das auf Deutsch?'));
    unten.append(h('div', { class: 'reihe mitte' }, App.knopf('Lösung zeigen', () => {
      box.append(h('div', { class: 'loesung' }, k.de), beispiel(k)); bewerten();
      if (!c) unten.append(h('div', { class: 'reihe mitte' }, App.knopf('Kenne ich schon gut', async () => {
        App.leise(); App.kk.bekannt(k.id); T.geuebt++; T.pos++;
        // Dafür kommt ein anderes neues Wort dazu
        if ((App.S.grund.heute || []).includes(k.id)) { const x = await App.grundErsatz(); if (x) { T.alle.push(x); liste.push(x); } }
        zeichnen(el);
      }, 'leise')));
    }, 'haupt')), hilfeBox(k, 'flip'));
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
