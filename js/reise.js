// Meine Reise: die 12 Reiseziele und der Reisepass mit Stempeln.
'use strict';
{
const h = App.h;

App.zeigeReise = async el => {
  const { ziele } = await App.daten('ziele');
  el.replaceChildren(
    App.tipp('Jedes Reiseziel hat 4 kurze Lektionen. Für jede Lektion bekommst du einen Stempel in deinen Reisepass.'),
    h('div', { class: 'reihe', style: 'margin-bottom:24px' }, h('a', { class: 'knopf zweit', href: '#reise/pass' }, 'Mein Reisepass')),
    h('div', { class: 'gitter' }, ziele.map(z => {
      const offen = z.frei && z.frei <= App.todayISO() && z.fertig;
      return h('div', { class: 'kachel ziel' + (offen ? '' : ' zu') },
        h('span', { class: 'nr' }, z.nr), h('span', { class: 'status' }, offen ? 'Bereit' : z.hinweis),
        h('h3', null, z.titel),
        h('p', { class: 'leise klein' }, z.situationen));
    }))
  );
};

App.zeigePass = async el => {
  const { ziele } = await App.daten('ziele');
  const stempel = App.S.stempel;
  el.replaceChildren(
    h('p', null, `Hier sammelst du deine Stempel, ${App.S.name}. Eine Seite für jedes Reiseziel.`),
    h('div', { class: 'gitter' }, ziele.map(z => h('div', { class: 'kachel' },
      h('span', { class: 'nr' }, z.nr), h('b', null, z.titel),
      h('div', { class: 'stempel-reihe' }, [1, 2, 3, 4].map(i => {
        const id = z.id + '-l' + i, da = stempel[id];
        return h('div', { class: 'stempel' + (da ? ' da' : ''), title: da ? 'Gestempelt am ' + App.datumDE(da) : 'Noch offen' }, da ? '✓' : i);
      }))
    )))
  );
};
}
