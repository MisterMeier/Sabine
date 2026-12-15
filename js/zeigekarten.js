// Zeigekarten: wichtige Sätze bildschirmfüllend zum Zeigen. Antippen spielt den Satz vor. Offline.
'use strict';
{
const h = App.h;

function vollbild(k) {
  App.leise();
  const box = h('div', { id: 'zk-voll', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'en', lang: 'en' }, k.en),
    h('div', { class: 'de' }, k.de),
    h('div', { class: 'reihe mitte' },
      App.knopf('▶ Vorlesen', () => App.sprich(k.en, { audio: k.audio }), 'haupt'),
      App.knopf('Langsam', () => App.sprich(k.en, { audio: k.audio, langsam: true })),
      App.knopf('Schließen', () => { App.leise(); box.remove(); })));
  document.body.append(box);
}

App.zeigeZeigekarten = async el => {
  let karten = [];
  try { karten = (await App.daten('zeigekarten')).karten; } catch (e) {}
  const eigene = App.S.eigeneZK;
  const gruppen = {};
  karten.forEach(k => (gruppen[k.gruppe] = gruppen[k.gruppe] || []).push(k));

  const kachel = (k, eigen) => h('div', null,
    h('button', { class: 'zk', type: 'button', onclick: () => vollbild(k) }, h('b', { lang: 'en' }, k.en), h('span', null, k.de)),
    eigen ? App.knopf('Löschen', async () => {
      if (!await App.frage('Diese Karte löschen?', 'Ja, löschen')) return;
      App.S.eigeneZK = App.S.eigeneZK.filter(x => x.id !== k.id); App.speichern(); App.zeigeZeigekarten(el);
    }, 'leise', { style: 'margin-top:8px' }) : null);

  const en = h('input', { type: 'text', id: 'zk-en', lang: 'en', autocapitalize: 'sentences', placeholder: 'z. B. Where is the beach?' });
  const de = h('input', { type: 'text', id: 'zk-de', placeholder: 'z. B. Wo ist der Strand?' });

  el.replaceChildren(
    App.tipp('Tippe eine Karte an. Dann ist sie groß, und du kannst sie deinem Gegenüber zeigen oder vorlesen lassen.'),
    ...Object.entries(gruppen).map(([g, ks]) => h('section', { style: 'margin-bottom:28px' }, h('h2', null, g), h('div', { class: 'zk-gitter' }, ks.map(k => kachel(k, false))))),
    h('section', { style: 'margin-bottom:28px' },
      h('h2', null, 'Meine eigenen Karten'),
      eigene.length ? h('div', { class: 'zk-gitter' }, eigene.map(k => kachel(k, true))) : h('p', { class: 'leise' }, 'Hier kannst du eigene Sätze anlegen.'),
      h('div', { class: 'kachel', style: 'margin-top:20px' },
        h('h3', null, 'Neue Karte'),
        h('label', { for: 'zk-en' }, 'Auf Englisch'), en,
        h('label', { for: 'zk-de' }, 'Auf Deutsch'), de,
        h('div', { class: 'reihe', style: 'margin-top:16px' }, App.knopf('Karte speichern', () => {
          if (!en.value.trim()) { en.focus(); return; }
          App.S.eigeneZK.push({ id: App.id(), en: en.value.trim(), de: de.value.trim() }); App.speichern();
          App.zeigeZeigekarten(el);
        }, 'haupt'))))
  );
};
}
