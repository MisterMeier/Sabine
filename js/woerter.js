// Meine Wörter: eigene Wörter und Sätze. Sie kommen automatisch ins Training.
'use strict';
{
const h = App.h;

const gelernt = (t) => t.woerter.filter(x => { const c = App.kk.zustand(x.id); return c && c.f >= 2; }).length;

App.zeigeThema = async (el, id) => {
  const { themen } = await App.daten('wortschatz');
  const t = themen.find(x => x.id === id);
  if (!t) { location.hash = 'woerter'; return; }
  const laeuft = !!App.S.themen[t.id];
  el.replaceChildren(
    h('p', { class: 'leise' }, t.untertitel + ' · ' + t.woerter.length + ' Einträge'),
    h('div', { class: 'reihe', style: 'margin-bottom:16px' }, laeuft
      ? h('span', { class: 'status' }, `Im Training · ${gelernt(t)} von ${t.woerter.length} sicher`)
      : App.knopf('Dieses Thema ins Training aufnehmen', () => { App.S.themen[t.id] = true; App.speichern(); App.zeigeThema(el, id); }, 'haupt')),
    h('ul', { class: 'liste' }, t.woerter.map(x => h('li', null,
      h('div', { class: 'txt' }, h('b', { lang: 'en' }, x.en), h('span', { class: 'niveau klein' }, x.n), h('br'), h('span', null, x.de),
        h('div', { class: 'leise klein', lang: 'en' }, x.b)),
      App.knopf('▶ Anhören', () => App.sprich(x.en), 'zweit')))));
};

App.zeigeWoerter = async el => {
  const { themen } = await App.daten('wortschatz');
  const en = h('input', { type: 'text', id: 'w-en', lang: 'en', autocapitalize: 'none', placeholder: 'z. B. sunscreen' });
  const de = h('input', { type: 'text', id: 'w-de', placeholder: 'z. B. Sonnencreme' });
  const liste = App.S.eigene.slice().reverse();

  el.replaceChildren(
    App.tipp('Hier ist dein Wortschatz. Wähle Themen für dein Training. Eigene Wörter schreibst du weiter unten auf.'),
    h('h2', null, 'Wortschatz nach Themen'),
    h('div', { class: 'gitter themen' }, themen.map(t => {
      const an = !!App.S.themen[t.id];
      return h('a', { class: 'kachel klick bildkachel', href: '#woerter/' + t.id },
        App.kopfbild(`bilder/w-${t.id}.webp`, themen.indexOf(t)),
        h('div', { class: 'bk-text' }, h('h3', null, t.titel),
        h('p', { class: 'leise klein' }, t.untertitel),
        h('span', { class: 'status' }, an ? `Im Training · ${gelernt(t)} von ${t.woerter.length} sicher` : `${t.woerter.length} Einträge · noch nicht gestartet`)));
    })),
    h('h2', { style: 'margin-top:32px' }, 'Eigene Wörter'),
    h('div', { class: 'kachel' },
      h('h2', null, 'Neues Wort'),
      h('label', { for: 'w-en' }, 'Auf Englisch'), en,
      h('label', { for: 'w-de' }, 'Auf Deutsch'), de,
      h('div', { class: 'reihe', style: 'margin-top:16px' },
        App.knopf('▶ Anhören', () => en.value.trim() && App.sprich(en.value.trim())),
        App.knopf('Speichern', () => {
          if (!en.value.trim()) { en.focus(); return; }
          if (!de.value.trim()) { de.focus(); return; }
          App.S.eigene.push({ id: App.id(), en: en.value.trim(), de: de.value.trim(), t: App.todayISO() });
          App.speichern(); App.ton('gut'); App.zeigeWoerter(el);
        }, 'haupt'))),
    h('h2', null, liste.length ? `Meine Wörter (${liste.length})` : 'Meine Wörter'),
    liste.length ? h('ul', { class: 'liste' }, liste.map(w => h('li', null,
      h('div', { class: 'txt' }, h('b', { lang: 'en' }, w.en), h('br'), h('span', { class: 'leise' }, w.de)),
      h('div', { class: 'reihe' },
        App.knopf('▶ Anhören', () => App.sprich(w.en)),
        App.knopf('Löschen', async () => {
          if (!await App.frage(`„${w.en}“ löschen?`, 'Ja, löschen')) return;
          App.S.eigene = App.S.eigene.filter(x => x.id !== w.id);
          delete App.S.karten['e-' + w.id];
          App.speichern(); App.zeigeWoerter(el);
        }, 'leise'))))) : h('p', { class: 'leise' }, 'Noch keine eigenen Wörter.')
  );
};
}
