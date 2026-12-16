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

  el.replaceChildren(
    erinnerung,
    !App.S.tage.length ? App.tipp(h('span', null, 'Schön, dass du da bist! Wenn du magst, lies zuerst ', h('a', { href: '#mehr/anfang' }, 'So fängst du an'), '.')) : null,
    h('div', { class: 'start-gitter' },
      h('div', { class: 'start-haupt' },
        h('a', { class: 'knopf haupt gross', href: '#training' }, 'Heute: 12 Minuten Englisch'),
        h('a', { class: 'knopf zweit breit', href: '#training/kurz' }, 'Wenig Zeit heute (5 Minuten)'),
        h('div', { class: 'kachel', style: 'margin-top:24px' },
          h('h3', null, 'Meine Woche'),
          h('p', { style: 'margin:0' }, anzahl >= 4 ? `${anzahl} Tage – eine gute Reisewoche!` : `${anzahl} von 4 Tagen`),
          h('div', { class: 'woche', 'aria-label': `Diese Woche an ${anzahl} Tagen geübt` },
            w.map(t => h('div', { class: 'tag' + (t.ja ? ' ja' : '') + (t.heute ? ' heute' : '') }, h('i'), t.name))))),
      h('div', null,
      await App.reiseKachel(),
      fakt ? h('a', { class: 'kachel klick fakt', href: '#lesen/' + fakt.id },
        h('span', { class: 'fakt-kopf' }, 'Fun fact of the day'),
        h('p', { class: 'fakt-text', lang: 'en' }, fakt.fakt),
        h('span', { class: 'status' }, 'Den ganzen Artikel lesen')) : null,
      h('a', { class: 'kachel klick reise-kachel', href: '#reise' },
        h('span', { class: 'reise-bild', style: 'background-image:url(bilder/start.webp)', 'aria-hidden': 'true' }),
        h('h3', null, 'Sabines Reise'),
        h('p', { style: 'margin:0' }, 'Café, Flughafen, Hotel – und was du tust, wenn etwas schiefgeht.'),
        h('p', { class: 'status', style: 'margin:8px 0 0' }, 'Situation aussuchen')),
      await App.karteKachel())
    )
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
  const r = ROUTEN[pfad] || (pfad.startsWith('lektion/') ? { titel: 'Sabines Reise', zurueck: 'reise', nav: 'reise', zeige: el => App.zeigeLektion(el, pfad.slice(8)) } : pfad.startsWith('karte/land/') ? { titel: 'Länder-Info', zurueck: 'karte/pass', nav: 'karte', zeige: el => App.zeigeLand(el, pfad.slice(10)) } : pfad.startsWith('grammatik/') ? { titel: 'So funktioniert’s', zurueck: 'grammatik', zeige: el => App.zeigeGrammatikThema(el, pfad.slice(10)) } : pfad.startsWith('woerter/') ? { titel: 'Vokabelheft', zurueck: 'woerter', zeige: el => App.zeigeThema(el, pfad.slice(8)) } : pfad.startsWith('lesen/') ? { titel: 'The Travel Times', zurueck: 'lesen', zeige: el => App.zeigeArtikel(el, pfad.slice(6)) } : ROUTEN.start);
  titel.textContent = typeof r.titel === 'function' ? r.titel() : r.titel;
  document.title = titel.textContent + ' · Englisch auf Reisen';
  zurueckZiel = r.zurueck || null;
  zurueck.hidden = !r.zurueck;
  const nav = r.nav || pfad.split('/')[0];
  document.querySelectorAll('#nav a').forEach(a => {
    const an = a.dataset.nav === nav || (!ROUTEN[pfad] && a.dataset.nav === 'start');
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
