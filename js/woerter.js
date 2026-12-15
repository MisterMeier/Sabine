// Meine Wörter: eigene Wörter und Sätze. Sie kommen automatisch ins Training.
'use strict';
{
const h = App.h;

App.zeigeWoerter = el => {
  const en = h('input', { type: 'text', id: 'w-en', lang: 'en', autocapitalize: 'none', placeholder: 'z. B. sunscreen' });
  const de = h('input', { type: 'text', id: 'w-de', placeholder: 'z. B. Sonnencreme' });
  const liste = App.S.eigene.slice().reverse();

  el.replaceChildren(
    App.tipp('Schreib hier Wörter auf, die dir im Urlaub begegnen. Sie kommen von allein in dein Training.'),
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
