// Lesen: „The Travel Times“ – kurze englische Texte mit Fragen. Alle Texte sind eigens geschrieben.
'use strict';
{
const h = App.h;

// Videotipps (nur eigene Pakete): Link öffnet YouTube, Fragen bleiben in der App. Nichts wird eingebettet.
const videos = () => App.pakete.alle().filter(p => p.typ === 'video').flatMap(p => p.inhalt.videos);
const videoKachel = v => {
  const fragen = h('div', { class: 'stapel' });
  const zeigen = () => fragen.replaceChildren(...v.fragen.map((f, i) => {
    const rueck = h('p', { class: 'leise' });
    return h('div', { class: 'kachel frage' }, h('h3', { lang: 'en' }, `${i + 1}. ${f.f}`),
      App.mischen(f.o.map((t, k) => ({ t, ok: k === f.r }))).map(a => App.knopf(a.t, () => { rueck.textContent = a.ok ? 'Sehr gut.' : 'Fast – sieh das Video noch einmal an.'; }, 'zweit')), rueck);
  }));
  return h('div', { class: 'kachel' }, h('span', { class: 'niveau' }, v.niveau), h('h3', null, v.titel),
    h('p', { class: 'leise klein' }, [v.kanal, v.warum].filter(Boolean).join(' · ')),
    h('div', { class: 'reihe' }, h('a', { class: 'knopf haupt', href: v.url, target: '_blank', rel: 'noopener noreferrer' }, 'Video auf YouTube öffnen'),
      v.fragen.length ? App.knopf('Fragen dazu', zeigen) : null), fragen);
};

App.zeigeLesen = async el => {
  const { artikel } = await App.daten('lesen');
  el.replaceChildren(
    App.tipp('Lies in Ruhe. Du darfst jedes Wort nachschauen und dir den Text vorlesen lassen. Danach gibt es drei kurze Fragen.'),
    h('div', { class: 'gitter' }, artikel.map(a => {
      const punkte = App.S.gelesen[a.id];
      return h('a', { class: 'kachel klick lesekachel', href: '#lesen/' + a.id },
        h('span', { class: 'niveau' }, a.niveau),
        h('h3', { lang: 'en' }, a.titel),
        h('p', { class: 'leise klein', lang: 'en' }, a.fakt),
        h('span', { class: 'status' }, punkte != null ? `Gelesen · ${punkte} von 3 Fragen richtig` : 'Jetzt lesen'));
    })),
    videos().length ? [h('h2', { style: 'margin-top:32px' }, 'Videotipps'), videos().map(videoKachel)] : null);
};

App.zeigeArtikel = async (el, id) => {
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

  el.replaceChildren(
    h('div', { class: 'kachel artikel' },
      h('span', { class: 'niveau' }, a.niveau),
      h('h2', { lang: 'en' }, a.titel),
      a.absaetze.map(p => h('p', { class: 'text-en', lang: 'en' }, p)),
      h('div', { class: 'reihe' }, App.knopf('▶ Vorlesen', () => App.sprich(a.absaetze.join(' ')), 'zweit'))),
    h('div', { class: 'kachel' },
      h('h3', null, 'Diese Wörter helfen dir'),
      h('ul', { class: 'woerterliste' }, a.woerter.map(w => h('li', null, h('b', { lang: 'en' }, w.en), ' = ', w.de)))),
    h('h2', null, 'Drei Fragen'),
    a.fragen.map(frage), ergebnis);
};
}
