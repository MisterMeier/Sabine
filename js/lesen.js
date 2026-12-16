// Lesen: „The Travel Times“ – kurze englische Texte mit Fragen. Alle Texte sind eigens geschrieben.
'use strict';
{
const h = App.h;

// Videotipps (nur eigene Pakete): Link öffnet YouTube, Fragen bleiben in der App. Nichts wird eingebettet.
let EIGENE_VIDEOS = [];
const videos = () => EIGENE_VIDEOS.concat(App.pakete.alle().filter(p => p.typ === 'video').flatMap(p => p.inhalt.videos));
const videoKachel = v => {
  v.fragen = v.fragen || [];
  const fragen = h('div', { class: 'stapel' });
  const zeigen = () => fragen.replaceChildren(...v.fragen.map((f, i) => {
    const rueck = h('p', { class: 'leise' });
    return h('div', { class: 'kachel frage' }, h('h3', { lang: 'en' }, `${i + 1}. ${f.f}`),
      App.mischen(f.o.map((t, k) => ({ t, ok: k === f.r }))).map(a => App.knopf(a.t, () => { rueck.textContent = a.ok ? 'Sehr gut.' : 'Fast – sieh das Video noch einmal an.'; }, 'zweit')), rueck);
  }));
  return h('div', { class: 'kachel' }, h('span', { class: 'niveau' }, v.niveau), h('h3', null, v.titel),
    h('p', { class: 'leise klein' }, [v.kanal, v.warum].filter(Boolean).join(' · ')),
    v.aufgabe ? h('p', null, h('b', null, 'Aufgabe: '), v.aufgabe) : null,
    h('div', { class: 'reihe' }, h('a', { class: 'knopf haupt', href: v.url, target: '_blank', rel: 'noopener noreferrer' }, 'Video auf YouTube öffnen'),
      v.fragen.length ? App.knopf('Fragen dazu', zeigen) : null), fragen);
};

App.zeigeLesen = async el => {
  const { artikel } = await App.daten('lesen');
  try { EIGENE_VIDEOS = (await App.daten('videos')).videos; } catch (e) { EIGENE_VIDEOS = []; }
  el.replaceChildren(
    App.tipp('Lies in Ruhe. Du darfst jedes Wort nachschauen und dir den Text vorlesen lassen. Danach gibt es drei kurze Fragen.'),
    h('div', { class: 'gitter' }, artikel.map(a => {
      const punkte = App.S.gelesen[a.id];
      return h('a', { class: 'kachel klick lesekachel bildkachel', href: '#lesen/' + a.id },
        App.kopfbild(`bilder/l-${a.id}.webp`, artikel.indexOf(a)),
        h('div', { class: 'bk-text' },
        h('span', { class: 'niveau' }, a.niveau),
        h('h3', { lang: 'en' }, a.titel),
        h('p', { class: 'leise klein', lang: 'en' }, a.fakt),
        h('span', { class: 'status' }, punkte != null ? `Gelesen · ${punkte} von 3 Fragen richtig` : 'Jetzt lesen')));
    })),
    videos().length ? [h('h2', { style: 'margin-top:32px' }, 'Videos zum Üben (Aussprache und mehr)'), h('p', { class: 'leise' }, 'Die Videos öffnen sich auf YouTube. Dafür brauchst du Internet.'), videos().map(videoKachel)] : null);
};

// ---- Tippen auf ein Wort: deutsche Übersetzung ----
let LEX = null;
const stamm = w => [w, w.replace(/'s$/, ''), w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, ''), w.replace(/ied$/, 'y'), w.replace(/ed$/, ''), w.replace(/ed$/, 'e'),
  w.replace(/(.)\1ed$/, '$1'), w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/(.)\1ing$/, '$1'), w.replace(/ly$/, ''), w.replace(/ier$/, 'y'), w.replace(/er$/, ''), w.replace(/est$/, '')];
const suche = (roh, a) => {
  const w = roh.toLowerCase().replace(/[’`´]/g, "'");
  const ex = (a.woerter || []).find(x => x.en.toLowerCase() === w);
  if (ex) return { de: ex.de };
  if (LEX[w]) return { de: LEX[w] };
  for (const c of stamm(w)) if (c !== w && c.length > 2 && LEX[c]) return { de: LEX[c], grund: c };
  return null;
};

const wortText = (p, a, zeigen) => h('p', { class: 'text-en', lang: 'en' }, p.split(/([A-Za-z]+(?:['’][A-Za-z]+)?)/).filter(Boolean).map(t => {
  if (!/^[A-Za-z]/.test(t)) return t;
  const s = h('span', { class: 'wort-tipp', role: 'button', tabindex: '0' }, t);
  const los = () => zeigen(t, s);
  s.onclick = los; s.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); los(); } };
  return s;
}));

App.zeigeArtikel = async (el, id) => {
  try { LEX = LEX || await App.daten('lexikon'); } catch (e) { LEX = {}; }
  const { artikel } = await App.daten('lesen');
  const a = artikel.find(x => x.id === id);
  if (!a) { location.hash = 'lesen'; return; }
  let richtig = 0, beantwortet = 0;
  const ergebnis = h('div', { class: 'stapel' });

  const frage = (f, nr) => {
    const antworten = App.mischen(f.o.map((t, i) => ({ t, ok: i === f.r })));
    const rueck = h('div');
    const box = h('div', { class: 'kachel frage' }, h('h3', { lang: 'en' }, `${nr + 1}. ${f.f}`));
    const liste = h('div', { class: 'stapel' }, antworten.map(an => {
      const b = h('button', { class: 'knopf zweit antwort', type: 'button', lang: 'en' }, an.t);
      b.onclick = () => {
        if (box.dataset.fertig) return;
        box.dataset.fertig = '1'; beantwortet++;
        liste.querySelectorAll('button').forEach(x => x.disabled = true);
        if (an.ok) { richtig++; b.classList.add('richtig'); rueck.replaceChildren(h('div', { class: 'meldung gut' }, 'Sehr gut.')); App.ton('gut'); }
        else { b.classList.add('fast'); rueck.replaceChildren(h('div', { class: 'meldung fast' }, h('span', null, 'Fast. Richtig ist: '), h('b', { lang: 'en' }, f.o[f.r]))); }
        if (beantwortet === a.fragen.length) abschluss();
      };
      return b;
    }));
    box.append(liste, rueck);
    return box;
  };

  function abschluss() {
    if ((App.S.gelesen[a.id] ?? -1) < richtig) { App.S.gelesen[a.id] = richtig; App.speichern(); }
    ergebnis.replaceChildren(
      h('div', { class: 'meldung ' + (richtig >= 2 ? 'gut' : 'info') }, richtig === a.fragen.length ? 'Alles richtig. Wunderbar!' : `${richtig} von ${a.fragen.length} richtig. Lies den Text gern noch einmal.`),
      h('div', { class: 'reihe' }, h('a', { class: 'knopf haupt', href: '#lesen' }, 'Weiter zum nächsten Text'), App.knopf('Noch einmal versuchen', () => App.zeigeArtikel(el, id))));
    ergebnis.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  const box = h('div', { class: 'wortbox', hidden: true, 'aria-live': 'polite' });
  let aktiv = null;
  const zeigen = (wort, span) => {
    if (aktiv) aktiv.classList.remove('gewaehlt-wort');
    aktiv = span; span.classList.add('gewaehlt-wort');
    const r = suche(wort, a);
    box.hidden = false;
    box.replaceChildren(
      h('div', { class: 'wortbox-wort', lang: 'en' }, wort),
      r ? h('div', { class: 'wortbox-de' }, r.de, r.grund ? h('span', { class: 'leise klein' }, ' (von „' + r.grund + '“)') : null)
        : h('div', { class: 'leise' }, 'Dieses Wort habe ich leider noch nicht im Wörterbuch. Du kannst es selbst eintragen.'),
      h('div', { class: 'reihe' },
        App.knopf('▶ Anhören', () => App.sprich(wort), 'zweit'),
        App.knopf('Ins Vokabelheft', async () => {
          const de = r ? r.de : '';
          if (App.S.eigene.some(x => x.en.toLowerCase() === wort.toLowerCase())) { App.hinweis('„' + wort + '“ ist schon in deinem Vokabelheft.'); return; }
          if (!de) { location.hash = 'woerter'; return; }
          App.S.eigene.push({ id: App.id(), en: wort.toLowerCase(), de, t: App.todayISO() }); App.speichern(); App.ton('gut');
          App.hinweis('„' + wort + '“ ist jetzt in deinem Vokabelheft und kommt ins Training.');
        }, 'zweit'),
        App.knopf('Schließen', () => { box.hidden = true; if (aktiv) aktiv.classList.remove('gewaehlt-wort'); }, 'leise')));
  };

  el.replaceChildren(
    h('p', { class: 'leise' }, 'Tippe auf ein Wort, dann siehst du die deutsche Übersetzung.'),
    h('div', { class: 'kachel artikel' },
      h('span', { class: 'niveau' }, a.niveau),
      h('h2', { lang: 'en' }, a.titel),
      a.absaetze.map(p => wortText(p, a, zeigen)),
      h('div', { class: 'reihe' }, App.knopf('▶ Vorlesen', () => App.sprich(a.absaetze.join(' ')), 'zweit')),
      a.quelle ? h('p', { class: 'leise klein' }, 'Nach einem Text von ', h('a', { href: a.quelle.url, target: '_blank', rel: 'noopener noreferrer' }, a.quelle.name), ' (' + a.quelle.lizenz + '), vereinfacht und gekürzt.') : null),
    h('div', { class: 'kachel' },
      h('h3', null, 'Diese Wörter helfen dir'),
      h('ul', { class: 'woerterliste' }, a.woerter.map(w => h('li', null, h('b', { lang: 'en' }, w.en), ' = ', w.de)))),
    h('h2', null, 'Drei Fragen'),
    a.fragen.map(frage), ergebnis, box);
};
}
