// Sabines Reise: die 19 Reiseziele und der Reisepass mit Stempeln.
'use strict';
{
const h = App.h;

App.zeigeReise = async el => {
  const { ziele } = await App.daten('ziele');
  const reihen = [];
  ziele.forEach(z => {
    let r = reihen.find(x => x.name === z.reihe);
    if (!r) reihen.push(r = { name: z.reihe, ziele: [] });
    r.ziele.push(z);
  });

  const karte = (z, band, r, wahl) => {
    const fertig = z.fertig;
    const stempel = [1, 2, 3, 4].filter(i => App.S.stempel[z.id + '-l' + i]).length;
    const b = h('button', { class: 'bk r' + (r % 5), type: 'button', 'aria-label': z.titel },
      h('span', { class: 'bk-bild', style: z.bild ? `background-image:url(${z.bild})` : '' },
        z.bild ? null : h('span', { class: 'bk-nr' }, z.nr),
        h('span', { class: 'bk-marke' }, stempel ? `${stempel} von 4 Stempeln` : (fertig ? 'Bereit' : 'In Vorbereitung'))),
      h('span', { class: 'bk-titel' }, z.titel));
    b.onclick = () => wahl(z, b);
    return b;
  };

  el.replaceChildren(
    h('p', { class: 'einleitung' }, 'Such dir eine Situation aus. Tippe auf ein Bild, dann siehst du, was du dort übst.'),
    h('div', { class: 'reihe', style: 'margin-bottom:8px' }, h('a', { class: 'knopf zweit', href: '#reise/pass' }, 'Mein Reisepass')),
    reihen.map((r, ri) => {
      const band = h('div', { class: 'band' });
      const detail = h('div', { class: 'detail', hidden: true });
      let offen = null;
      const wahl = (z, b) => {
        band.querySelectorAll('.bk.bk-offen').forEach(x => x.classList.remove('bk-offen'));
        if (offen === z.id) { offen = null; detail.hidden = true; return; }
        offen = z.id; b.classList.add('bk-offen');
        detail.hidden = false;
        detail.replaceChildren(
          h('div', { class: 'detail-bild', style: z.bild ? `background-image:url(${z.bild})` : '', 'aria-hidden': 'true' }),
          h('div', { class: 'detail-text' },
            h('h3', null, z.titel),
            h('p', { class: 'problem' }, z.kurz),
            h('p', { class: 'ueb' }, 'Das übst du:'),
            h('ul', null, z.lernt.map(t => h('li', null, t))),
            h('div', { class: 'reihe' },
              z.fertig
                ? h('a', { class: 'knopf haupt', href: '#lektion/' + z.id }, 'Los geht’s')
                : App.knopf('Los geht’s', () => App.hinweis('Diese Situation wird gerade vorbereitet. Such dir bitte eine andere aus.'), 'haupt'),
              App.knopf('Schließen', () => { offen = null; detail.hidden = true; b.classList.remove('bk-offen'); }, 'zweit'))));
        b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        setTimeout(() => detail.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
      };
      r.ziele.forEach(z => band.append(karte(z, band, ri, wahl)));
      const schieben = r => band.scrollBy({ left: r * Math.max(300, band.clientWidth * 0.8), behavior: 'smooth' });
      return h('section', { class: 'reise-reihe' },
        h('div', { class: 'reihen-kopf' },
          h('h2', null, r.name),
          r.ziele.length > 2 ? h('div', { class: 'reihe' },
            App.knopf('Zurück', () => schieben(-1), 'leise'),
            App.knopf('Weiter', () => schieben(1), 'leise')) : null),
        band, detail);
    })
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
