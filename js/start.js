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
  nachschlagen: { titel: 'Nachschlagen', nav: 'woerter', zeige: el => App.zeigeNachschlagen(el) },
  klassiker: { titel: 'Klassiker', zeige: el => App.zeigeKlassiker(el) },
  spiele: { titel: 'Englisch-Spiele', zeige: el => App.zeigeSpiele(el) },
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
  const foto = [
    ['nachschlagen', 'Nachschlagen', 'Wörterbuch ohne Internet', 'w-verben'],
    ['lesen', 'Lesen und Videos', 'Tippe auf ein Wort zum Übersetzen', 'l-tee'],
    ['grammatik', 'Grammatik', 'Kurz erklärt, mit Übungen', 'g-gleich'],
    ['spiele', 'Englisch-Spiele', 'Memory, Hör-Treffer und mehr', 'l-handeln'],
    ['klassiker', 'Klassiker', 'Sudoku, Solitär, Minensuche', 'g-usedto'],
    ['karte', 'Weltkarte', 'Reisen, Kalender, Reisepass', 'z11']];
  // Stunde und Festtag bestimmen Bild und Gruß
  const jetzt = new Date(), weihnachten = jetzt.getMonth() === 11 && jetzt.getDate() >= 24 && jetzt.getDate() <= 26;
  const abend = jetzt.getHours() >= 17 || jetzt.getHours() < 5;
  let nummer = 0, gesamt = 0;
  try { const zl = (await App.daten('ziele')).ziele; gesamt = zl.length; nummer = weiter ? zl.indexOf(weiter) + 1 : 0; } catch (e) {}
  // Zahlen der Woche, ohne Wertung
  const sicher = Object.values(App.S.karten).filter(c => c.f >= 2).length;
  const minuten = Math.round(w.reduce((n, t) => n + (App.S.sekunden[t.iso] || 0), 0) / 60);

  el.replaceChildren(
    h('section', { class: 'held', style: `background-image:url(bilder/${abend ? 'z08' : 'start'}.webp)` },
      h('div', { class: 'held-text' },
        h('h1', null, gruss()),
        h('p', { class: 'held-klein' }, weihnachten ? 'Frohe Weihnachten! Schön, dass du da bist.' : !App.S.tage.length ? 'Schön, dass du da bist. Bereit für die erste Etappe?' : anzahl >= 4 ? `${anzahl} Übungstage in dieser Woche. Das ist eine gute Reisewoche.` : anzahl ? `Diese Woche hast du an ${anzahl === 1 ? 'einem Tag' : anzahl + ' Tagen'} geübt.` : 'Wörter, Grammatik und eine kleine Situation warten auf dich.'),
        h('div', { class: 'reihe' },
          h('a', { class: 'knopf haupt gross', href: '#training' }, 'Heute üben: 12 Minuten'),
          h('a', { class: 'knopf zweit', href: '#training/kurz' }, 'Wenig Zeit: 5 Minuten')))),
    erinnerung,
    App.S.claudeWartet === App.todayISO() ? h('div', { class: 'kachel treffer-karte' }, h('div', { class: 'txt' }, h('h3', { style: 'margin:0' }, 'Hat dein Claude geantwortet?'), h('p', { style: 'margin:0' }, 'Kopiere die Antwort und hol sie in die App.')), h('a', { class: 'knopf zweit', href: '#mehr/claude' }, 'Antwort einfügen')) : null,
    !App.S.tage.length ? App.tipp(h('span', null, 'Wenn du magst, lies zuerst ', h('a', { href: '#mehr/anfang' }, 'So fängst du an'), '.')) : null,
    weiter ? h('a', { class: 'bordkarte', href: '#lektion/' + weiter.id },
      h('span', { class: 'bo-bild', style: `background-image:url(${weiter.bild})`, 'aria-hidden': 'true' }),
      h('div', { class: 'bo-text' },
        h('h2', null, weiter.titel), h('p', null, weiter.kurz),
        h('dl', { class: 'bo-felder' },
          h('div', null, h('dt', null, 'Station'), h('dd', null, `${nummer} von ${gesamt}`)),
          h('div', null, h('dt', null, 'Dauer'), h('dd', null, 'etwa 10 Min.')))),
      h('div', { class: 'bo-abriss' }, App.symbol('flug'),
        h('b', null, App.lektionStatus(weiter.id) === 'begonnen' ? 'Weiter geht’s' : 'Einsteigen'))) : null,
    h('div', { class: 'start-reihe' },
      await App.reiseKachel(),
      fakt ? h('a', { class: 'kachel klick fakt', href: '#lesen/' + fakt.id },
        h('span', { class: 'fakt-kopf' }, 'Schon gewusst?'),
        h('p', { class: 'fakt-text', lang: 'en' }, fakt.fakt),
        h('span', { class: 'status' }, 'Den ganzen Artikel lesen')) : null),
    h('h2', null, 'Was möchtest du machen?'),
    h('div', { class: 'schnell' }, foto.map(([r, t, u, b]) => h('a', { class: 'foto-kachel', href: '#' + r, style: `background-image:url(bilder/${b}.webp)` }, h('span', null, h('b', null, t), h('small', null, u))))),
    h('h2', { style: 'margin-top:40px' }, 'Meine Woche'),
    h('div', { class: 'kachel woche-kachel' },
      h('div', { class: 'woche', 'aria-label': `Diese Woche an ${anzahl} Tagen geübt` },
        w.map(t => h('div', { class: 'tag' + (t.ja ? ' ja' : '') + (t.heute ? ' heute' : '') }, h('i'), t.name))),
      h('dl', { class: 'bo-felder', style: 'margin:0;flex-wrap:wrap' },
        h('div', null, h('dt', null, 'Minuten geübt'), h('dd', null, String(minuten))),
        h('div', null, h('dt', null, 'Wörter sicher'), h('dd', null, String(sicher))),
        h('div', null, h('dt', null, 'Stationen'), h('dd', null, `${geschafft} von ${gesamt}`)))));
}

// ---------- Wegweiser ----------
const inhalt = document.getElementById('inhalt'), titel = document.getElementById('titel'), zurueck = document.getElementById('zurueck');
let zurueckZiel = null;
zurueck.onclick = () => { location.hash = zurueckZiel || 'start'; };

async function zeigen() {
  App.leise();
    document.getElementById('dialog').hidden = true;
  const pfad = (location.hash || '#start').slice(1);
  const r = ROUTEN[pfad] || (pfad.startsWith('lektion/') ? { titel: 'Sabines Reise', zurueck: 'reise', nav: 'reise', zeige: el => App.zeigeLektion(el, pfad.slice(8)) } : pfad.startsWith('karte/land/') ? { titel: 'Länder-Info', zurueck: 'karte/pass', nav: 'karte', zeige: el => App.zeigeLand(el, pfad.slice(11)) } : pfad.startsWith('grammatik/') ? { titel: 'So funktioniert’s', zurueck: 'grammatik', zeige: el => App.zeigeGrammatikThema(el, pfad.slice(10)) } : pfad.startsWith('klassiker/') ? { titel: 'Klassiker', zurueck: 'klassiker', zeige: el => App.zeigeKlassikerSpiel(el, pfad.slice(10)) } : pfad.startsWith('spiele/') ? { titel: 'Spiele', zurueck: 'spiele', zeige: el => App.zeigeSpiel(el, pfad.slice(7)) } : pfad.startsWith('woerter/') ? { titel: 'Vokabelheft', zurueck: 'woerter', zeige: el => App.zeigeThema(el, pfad.slice(8)) } : pfad.startsWith('lesen/') ? { titel: 'The Travel Times', zurueck: 'lesen', zeige: el => App.zeigeArtikel(el, pfad.slice(6)) } : ROUTEN.start);
  titel.textContent = typeof r.titel === 'function' ? r.titel() : r.titel;
  document.title = titel.textContent + ' · Englisch auf Reisen';
  zurueckZiel = r.zurueck || null;
  zurueck.hidden = !r.zurueck;
  document.body.dataset.seite = ROUTEN[pfad] ? pfad.split('/')[0] : r === ROUTEN.start ? 'start' : 'unter';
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
