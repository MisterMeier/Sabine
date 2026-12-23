// Startseite und Wegweiser (wird als Letztes geladen).
'use strict';
{
const h = App.h;

const ROUTEN = {
  start: { titel: () => gruss(), zeige: el => startseite(el) },
  reise: { titel: 'Sabines Reise', zeige: el => App.zeigeReise(el) },
  training: { titel: 'Training', zeige: el => App.zeigeTraining(el, false) },
  'training/kurz': { titel: 'Training', nav: 'training', zeige: el => App.zeigeTraining(el, true) },
  karte: { titel: 'Weltkarte', zeige: el => App.zeigeKarte(el) },
  'karte/reisen': { titel: 'Meine Reisen', nav: 'karte', zeige: el => App.zeigeReisen(el) },
  'karte/pass': { titel: 'Mein Reisepass', nav: 'karte', zeige: el => App.zeigePass(el) },
  'karte/reise-neu': { titel: 'Reise eintragen', zurueck: 'karte/reisen', nav: 'karte', zeige: el => App.zeigeReiseNeu(el) },
  'karte/neu': { titel: 'Eintragen', zurueck: 'karte', zeige: el => App.zeigeKarteNeu(el) },
  grammatik: { titel: 'So funktioniert’s', zeige: el => App.zeigeGrammatik(el) },
  lesen: { titel: 'The Travel Times', zeige: el => App.zeigeLesen(el) },
  klassiker: { titel: 'Klassiker', zeige: el => App.zeigeKlassiker(el) },
  spiele: { titel: 'Spiele', zeige: el => App.zeigeSpiele(el) },
  woerter: { titel: 'Mein Vokabelheft', zeige: el => App.zeigeWoerter(el) },
  mehr: { titel: 'Mehr', zeige: el => App.zeigeMehr(el) }
};
Object.entries(App.UNTERSEITEN).forEach(([id, name]) => {
  ROUTEN['mehr/' + id] = { titel: name, zurueck: 'mehr', zeige: el => App.zeigeUnterseite(el, id) };
});

function gruss() {
  const s = new Date().getHours();
  return (s < 11 ? 'Guten Morgen' : s < 18 ? 'Guten Tag' : 'Guten Abend') + ', ' + App.S.name + '!';
}

// Wochenziel ohne Strafe: 4 Tage pro Woche sind eine gute Reisewoche
function woche() {
  const heute = new Date(), mo = new Date(heute);
  mo.setDate(heute.getDate() - ((heute.getDay() + 6) % 7));
  const tage = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(mo); d.setDate(mo.getDate() + i);
    const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    tage.push({ iso, name: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][i], ja: App.S.tage.includes(iso), heute: iso === App.todayISO() });
  }
  return tage;
}

async function startseite(el) {
  const w = woche(), anzahl = w.filter(t => t.ja).length;
  let ziel = null;
  let fakt = null;
  try { const l = (await App.daten('lesen')).artikel; fakt = l[Math.floor(Date.now() / 864e5) % l.length]; } catch (e) {}

  const erinnerung = App.sicherung.erinnerungFaellig() ? h('div', { class: 'meldung info' },
    h('p', null, 'Kleine Erinnerung: Magst du eine Sicherung machen? Dann geht dein Lernstand nie verloren.'),
    h('div', { class: 'reihe' },
      h('a', { class: 'knopf haupt', href: '#mehr/sicherung' }, 'Jetzt sichern'),
      App.knopf('Später', () => { App.S.erinnertAm = App.todayISO(); App.speichern(); startseite(el); }))) : null;

  // Nächste Station auf Sabines Reise: erst angefangene, sonst die erste neue
  let weiter = null;
  try {
    const zl = (await App.daten('ziele')).ziele;
    weiter = zl.find(z => App.lektionStatus(z.id) === 'begonnen') || zl.find(z => z.fertig && App.lektionStatus(z.id) !== 'fertig');
  } catch (e) {}
  const geschafft = Object.values(App.S.lektionen || {}).filter(x => x.fertig).length;
  const kurz = [['lesen', 'Lesen', 'Texte mit Übersetzung per Tippen'], ['grammatik', 'Grammatik', 'Kurz erklärt, mit Übungen'], ['woerter', 'Vokabelheft', 'Deine Wörter und Themen'], ['spiele', 'Englisch-Spiele', 'Memory, Hör-Treffer und mehr'], ['klassiker', 'Klassiker', 'Sudoku, Solitär, Minensuche, 2048'], ['karte', 'Weltkarte', 'Reisen, Kalender, Reisepass']];

  el.replaceChildren(
    erinnerung,
    h('section', { class: 'held', style: 'background-image:url(bilder/start.webp)' },
      h('div', { class: 'held-text' },
        h('p', { class: 'held-klein' }, !App.S.tage.length ? 'Schön, dass du da bist!' : anzahl >= 4 ? `${anzahl} Tage in dieser Woche – eine gute Reisewoche!` : `Diese Woche: ${anzahl} von 4 Tagen`),
        h('h2', null, 'Bereit für heute?'),
        h('p', null, 'Wörter, Grammatik und eine Situation – etwa zwölf Minuten.'),
        h('div', { class: 'reihe' },
          h('a', { class: 'knopf haupt gross', href: '#training' }, 'Heute: 12 Minuten Englisch'),
          h('a', { class: 'knopf zweit', href: '#training/kurz' }, 'Wenig Zeit (5 Minuten)')))),
    !App.S.tage.length ? App.tipp(h('span', null, 'Wenn du magst, lies zuerst ', h('a', { href: '#mehr/anfang' }, 'So fängst du an'), '.')) : null,
    h('div', { class: 'start-reihe' },
      weiter ? h('a', { class: 'kachel klick weiter-kachel', href: '#lektion/' + weiter.id },
        h('span', { class: 'weiter-bild', style: `background-image:url(${weiter.bild})`, 'aria-hidden': 'true' }),
        h('div', { class: 'weiter-text' },
          h('span', { class: 'fakt-kopf', style: 'color:var(--haupt-dunkel)' }, App.lektionStatus(weiter.id) === 'begonnen' ? 'Da machst du weiter' : 'Als Nächstes auf Sabines Reise'),
          h('h3', null, weiter.titel), h('p', { class: 'leise', style: 'margin:0' }, weiter.kurz),
          h('p', { class: 'status', style: 'margin:8px 0 0' }, geschafft ? `${geschafft} Stationen geschafft` : 'Station starten'))) : null,
      await App.reiseKachel(),
      fakt ? h('a', { class: 'kachel klick fakt', href: '#lesen/' + fakt.id },
        h('span', { class: 'fakt-kopf' }, 'Fun fact of the day'),
        h('p', { class: 'fakt-text', lang: 'en' }, fakt.fakt),
        h('span', { class: 'status' }, 'Den ganzen Artikel lesen')) : null),
    h('h2', { style: 'margin-top:12px' }, 'Mehr zum Üben'),
    h('div', { class: 'schnell' }, kurz.map(([r, t, u]) => h('a', { class: 'kachel klick schnell-kachel', href: '#' + r }, h('h3', null, t), h('p', { class: 'leise', style: 'margin:0' }, u)))),
    h('h2', { style: 'margin-top:28px' }, 'Meine Woche'),
    h('div', { class: 'kachel' },
      h('div', { class: 'woche', 'aria-label': `Diese Woche an ${anzahl} Tagen geübt` },
        w.map(t => h('div', { class: 'tag' + (t.ja ? ' ja' : '') + (t.heute ? ' heute' : '') }, h('i'), t.name))))
  );
}

// ---------- Wegweiser ----------
const inhalt = document.getElementById('inhalt'), titel = document.getElementById('titel'), zurueck = document.getElementById('zurueck');
let zurueckZiel = null;
zurueck.onclick = () => { location.hash = zurueckZiel || 'start'; };

async function zeigen() {
  App.leise();
    document.getElementById('dialog').hidden = true;
  const pfad = (location.hash || '#start').slice(1);
  const r = ROUTEN[pfad] || (pfad.startsWith('lektion/') ? { titel: 'Sabines Reise', zurueck: 'reise', nav: 'reise', zeige: el => App.zeigeLektion(el, pfad.slice(8)) } : pfad.startsWith('karte/land/') ? { titel: 'Länder-Info', zurueck: 'karte/pass', nav: 'karte', zeige: el => App.zeigeLand(el, pfad.slice(10)) } : pfad.startsWith('grammatik/') ? { titel: 'So funktioniert’s', zurueck: 'grammatik', zeige: el => App.zeigeGrammatikThema(el, pfad.slice(10)) } : pfad.startsWith('klassiker/') ? { titel: 'Klassiker', zurueck: 'klassiker', zeige: el => App.zeigeKlassikerSpiel(el, pfad.slice(10)) } : pfad.startsWith('spiele/') ? { titel: 'Spiele', zurueck: 'spiele', zeige: el => App.zeigeSpiel(el, pfad.slice(7)) } : pfad.startsWith('woerter/') ? { titel: 'Vokabelheft', zurueck: 'woerter', zeige: el => App.zeigeThema(el, pfad.slice(8)) } : pfad.startsWith('lesen/') ? { titel: 'The Travel Times', zurueck: 'lesen', zeige: el => App.zeigeArtikel(el, pfad.slice(6)) } : ROUTEN.start);
  titel.textContent = typeof r.titel === 'function' ? r.titel() : r.titel;
  document.title = titel.textContent + ' · Englisch auf Reisen';
  zurueckZiel = r.zurueck || null;
  zurueck.hidden = !r.zurueck;
  const nav = r.nav || pfad.split('/')[0];
  document.querySelectorAll('#nav a').forEach(a => {
    const an = a.dataset.nav === ({ spiele: 'start', klassiker: 'start' }[nav] || nav);
    a.classList.toggle('aktiv', an);
    if (an) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  try { await r.zeige(inhalt); }
  catch (e) {
    console.error(e);
    inhalt.replaceChildren(h('div', { class: 'meldung info' }, 'Das hat gerade nicht geklappt. Bitte schließe die App und öffne sie noch einmal.'));
  }
  window.scrollTo(0, 0);
}

App.schriftSetzen();
window.addEventListener('hashchange', zeigen);
zeigen();

// Offline-Betrieb
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline nicht bereit', e));
}
}
