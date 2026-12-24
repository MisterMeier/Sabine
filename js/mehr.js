// Mehr: Einstellungen, Sicherung, Sprechen testen, So fängst du an, Datenschutz.
'use strict';
{
const h = App.h;

App.schriftSetzen = () => document.documentElement.style.setProperty('--z', [1, 1.15, 1.3][(App.S.schrift || 1) - 1] || 1);

App.UNTERSEITEN = {
  einstellungen: 'Einstellungen',
  sicherung: 'Sicherung',
  sprechtest: 'Sprechen testen',
  claude: 'Mit Claude weiterbauen',
  anfang: 'So fängst du an',
  datenschutz: 'Datenschutz',
  quellen: 'Quellen und Dank'
};

const WOZU = {
  einstellungen: 'Schriftgröße, Töne und dein Name',
  sicherung: 'Deinen Lernstand speichern und zurückholen',
  sprechtest: 'Funktionieren Stimme und Mikrofon?',
  claude: 'Neue Themen, Texte und Übungen dazuholen',
  anfang: 'Die App in wenigen Schritten erklärt',
  datenschutz: 'Was gespeichert wird und wo',
  quellen: 'Woher Texte, Sätze und Schriften kommen'
};
App.zeigeMehr = el => {
  el.replaceChildren(h('div', { class: 'kachel mehr-kasten' },
    Object.entries(App.UNTERSEITEN).map(([id, name]) => h('a', { class: 'mehr-reihe', href: '#mehr/' + id }, h('b', null, name), h('span', null, WOZU[id]), App.symbol('weiter')))),
    h('p', { class: 'leise klein', style: 'margin-top:24px' }, 'Version ' + App.VERSION));
};

App.zeigeUnterseite = (el, id) => {
  const f = { einstellungen, sicherung, sprechtest, anfang, datenschutz, quellen, claude: App.zeigeWeiterbauen }[id];
  if (f) f(el); else App.zeigeMehr(el);
};

function wahl(optionen, aktiv, setzen) {
  return h('div', { class: 'wahl' }, optionen.map(([wert, text]) =>
    h('button', { class: 'knopf zweit', type: 'button', 'aria-pressed': String(wert === aktiv), onclick: () => setzen(wert) }, text)));
}

function einstellungen(el) {
  const name = h('input', { type: 'text', id: 'e-name', value: App.S.name, autocomplete: 'off' });
  name.onchange = () => { App.S.name = name.value.trim() || 'Sabine'; App.speichern(); };
  el.replaceChildren(
    h('div', { class: 'kachel' }, h('h2', null, 'Schriftgröße'),
      h('p', { class: 'leise' }, 'Probier aus, was sich für dich am angenehmsten liest.'),
      wahl([[1, 'Normal'], [2, 'Groß'], [3, 'Sehr groß']], App.S.schrift, w => { App.S.schrift = w; App.speichern(); App.schriftSetzen(); einstellungen(el); })),
    h('div', { class: 'kachel' }, h('h2', null, 'Töne'),
      h('p', { class: 'leise' }, 'Ein leiser Klang, wenn etwas gut geklappt hat.'),
      wahl([[true, 'Töne an'], [false, 'Töne aus']], App.S.toene, w => { App.S.toene = w; App.speichern(); if (w) App.ton('gut'); einstellungen(el); })),
    h('div', { class: 'kachel' }, h('label', { for: 'e-name' }, 'Wie soll die App dich begrüßen?'), name,
      h('div', { class: 'reihe', style: 'margin-top:16px' }, App.knopf('Speichern', () => { name.onchange(); App.hinweis('Gespeichert.'); }, 'haupt')))
  );
}

function sicherung(el) {
  const datei = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  datei.onchange = async () => { if (datei.files[0]) { await App.sicherung.zurueckholen(datei.files[0]); sicherung(el); } };
  el.replaceChildren(
    App.tipp('Alles, was du lernst, ist nur auf diesem iPad gespeichert. Mach ab und zu eine Sicherung, zum Beispiel in iCloud Drive. Dann geht nichts verloren, auch nicht bei einem neuen iPad.'),
    h('div', { class: 'kachel' },
      h('h2', null, 'Sicherung speichern'),
      h('p', null, App.S.letzteSicherung ? 'Letzte Sicherung: ' + App.datumDE(App.S.letzteSicherung) : 'Du hast noch keine Sicherung gemacht.'),
      h('p', { class: 'leise' }, 'Es öffnet sich das Teilen-Menü. Wähle dort „In Dateien sichern“ und dann iCloud Drive.'),
      App.knopf('Sicherung speichern', async () => { if (await App.sicherung.speichern()) sicherung(el); }, 'haupt')),
    h('div', { class: 'kachel' },
      h('h2', null, 'Sicherung zurückholen'),
      h('p', { class: 'leise' }, 'Zum Beispiel auf einem neuen iPad. Dein jetziger Stand wird dabei ersetzt.'),
      App.knopf('Sicherungsdatei wählen', () => datei.click()), datei)
  );
}

function sprechtest(el) {
  const satz = 'Could I have a coffee, please?';
  const ergebnis = h('div');
  const installiert = window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const zeile = (ok, text) => h('li', null, h('div', { class: 'txt' }, (ok ? '✓ ' : '– ') + text));

  const sprechen = h('button', { class: 'knopf haupt', type: 'button' }, '🎤 Ich spreche');
  sprechen.onclick = () => {
    sprechen.disabled = true; sprechen.textContent = 'Ich höre zu …';
    ergebnis.replaceChildren();
    App.hoeren('en-GB', alts => {
      const r = App.ausspracheBeste(satz, alts);
      ergebnis.replaceChildren(h('div', { class: 'meldung ' + (r.level === 'gut' ? 'gut' : 'fast') }, App.rueckmeldung(r)),
        h('p', { class: 'leise' }, 'Verstanden habe ich: „' + r.gehoert + '“'));
      if (r.level === 'gut') App.ton('gut');
      sprechen.disabled = false; sprechen.textContent = '🎤 Noch einmal';
    }, err => {
      ergebnis.replaceChildren(h('div', { class: 'meldung info' }, App.srFehler(err)), h('p', { class: 'leise klein' }, 'Technischer Hinweis: ' + err));
      sprechen.disabled = false; sprechen.textContent = '🎤 Noch einmal';
    });
  };

  const aufnehmen = h('button', { class: 'knopf zweit', type: 'button' }, '● Aufnehmen');
  const abspielen = h('div');
  aufnehmen.onclick = async () => {
    if (App.aufnahme.rec) {
      const url = await App.aufnahme.stopp();
      aufnehmen.textContent = '● Noch einmal aufnehmen';
      abspielen.replaceChildren(url ? App.knopf('▶ Meine Aufnahme anhören', () => { App.leise(); new Audio(url).play(); }) : '');
      return;
    }
    try { await App.aufnahme.start(); aufnehmen.textContent = '■ Aufnahme beenden'; abspielen.replaceChildren(h('p', null, 'Sprich jetzt den Satz …')); }
    catch (e) { abspielen.replaceChildren(h('div', { class: 'meldung info' }, App.micFehler(e))); }
  };

  el.replaceChildren(
    App.tipp('Hier kannst du ausprobieren, ob das Sprechen auf diesem iPad klappt.'),
    h('div', { class: 'kachel' },
      h('p', { class: 'leise' }, 'Sprich diesen Satz:'),
      h('p', { lang: 'en', style: 'font-size:1.5em;font-weight:700' }, satz),
      h('div', { class: 'reihe' },
        App.knopf('▶ Anhören', () => App.sprich(satz)),
        App.knopf('Langsam', () => App.sprich(satz, { langsam: true }), 'leise'),
        App.kannErkennen() ? sprechen : null),
      ergebnis),
    h('div', { class: 'kachel' },
      h('h2', null, 'Selbst aufnehmen'),
      h('p', { class: 'leise' }, 'Nimm dich auf und hör dir an, wie es klingt.'),
      App.aufnahme.kann() ? aufnehmen : h('p', null, 'Aufnehmen geht auf diesem Gerät leider nicht.'), abspielen),
    h('div', { class: 'kachel' },
      h('h2', null, 'Geräte-Check (zur Fehlersuche)'),
      h('ul', { class: 'liste klein' },
        zeile(App.kannErkennen(), 'Spracherkennung vorhanden'),
        zeile(App.aufnahme.kann(), 'Aufnehmen möglich'),
        zeile(!!App.bestVoice('en-GB'), 'Englische Stimme: ' + ((App.bestVoice('en-GB') || {}).name || 'keine gefunden')),
        zeile(installiert, 'Als App auf dem Home-Bildschirm geöffnet'),
        zeile(!!(navigator.serviceWorker && navigator.serviceWorker.controller), 'Offline bereit'),
        zeile(true, 'Version ' + App.VERSION + ' · ' + (navigator.userAgent.match(/OS [\d_]+/) || [''])[0].replace(/_/g, '.'))))
  );
}

function anfang(el) {
  el.replaceChildren(h('div', { class: 'kachel' },
    h('h2', null, `Willkommen, ${App.S.name}!`),
    h('p', null, 'Diese App ist deine Begleiterin für Englisch auf Reisen. Jeden Tag ein bisschen, ganz ohne Druck.'),
    h('h3', null, 'So geht es'),
    h('ol', null,
      h('li', null, 'Tippe auf der Startseite auf „Heute: 12 Minuten Englisch“.'),
      h('li', null, 'Hör zu, sprich nach und sag, ob du es schon wusstest.'),
      h('li', null, 'Was du noch übst, kommt von allein wieder. Was du kannst, seltener.'),
      h('li', null, 'Unter „Sabines Reise“ findest du die Reiseziele. Für jede Lektion gibt es einen Stempel.'),
      h('li', null, 'Unter „Lesen“ findest du kurze Texte mit Fragen, wie eine kleine Zeitung.')),
    h('h3', null, 'Gut zu wissen'),
    h('p', null, 'Es gibt keine Punkte und keine Strafen. Vier Tage pro Woche sind schon eine gute Reisewoche.'),
    h('p', null, 'Die App funktioniert auch ohne Internet, zum Beispiel im Flugzeug oder auf dem Schiff.')));
}

function quellen(el) {
  const q = (titel, text, lizenz, url) => h('div', { class: 'kachel' }, h('h3', null, titel), h('p', null, text),
    h('p', { class: 'leise klein' }, lizenz, url ? [' · ', h('a', { href: url, target: '_blank', rel: 'noopener' }, 'Zur Quelle')] : null));
  el.replaceChildren(
    App.tipp('Die App ist selbst geschrieben. Für ein paar Hilfen durften wir freie Quellen nutzen. Dafür sagen wir Danke.'),
    q('Wikivoyage', 'Vier Lesetexte (Kabine, Hafentag, Jetlag, Handeln) sind frei nach Wikivoyage-Artikeln gekürzt und vereinfacht.', 'Lizenz CC BY-SA 4.0', 'https://en.wikivoyage.org'),
    q('CEFR-J Wordlist und Grammar Profile', 'Hilfe bei der Einordnung von Wortschatz und Grammatik nach Niveau und für die Rechtschreibhilfe. Tono Laboratory, Tokyo University of Foreign Studies.', 'Freie Nutzung mit Quellenangabe', 'https://www.cefr-j.org'),
    q('Tatoeba', 'Eine Wortliste für die Rechtschreibhilfe und die Beispielsätze im Grundwortschatz stammen aus dem Tatoeba-Projekt (die deutschen Übersetzungen der Sätze auch, teils angepasst).', 'Lizenz CC BY 2.0 FR', 'https://tatoeba.org'),
    q('Videotipps', 'BBC Learning English, English with Lucy, Pronunciation with Emma, ETJ English und Rachel’s English. Die Videos laufen auf YouTube und gehören ihren Machern.', 'Nur Verweise, nichts eingebettet', null),
    q('Schriften', 'Lora, Baloo 2 und Nunito liegen als Dateien in der App. Es wird nichts aus dem Internet geladen. Das Flugzeug-Symbol stammt aus der Sammlung Lucide (ISC-Lizenz).', 'Open Font License', null),
    h('p', { class: 'leise klein' }, 'Alle anderen Texte, Dialoge und Aufgaben sind eigens für diese App geschrieben.'));
}

function datenschutz(el) {
  el.replaceChildren(h('div', { class: 'kachel' },
    h('h2', null, 'Deine Daten bleiben bei dir'),
    h('ul', null,
      h('li', null, 'Es gibt kein Konto und keinen Server.'),
      h('li', null, 'Dein Lernstand bleibt nur auf diesem Gerät.'),
      h('li', null, 'Die App zählt nichts mit und schickt nichts weg.'),
      h('li', null, 'Das Mikrofon läuft nur, wenn du auf „Ich spreche“ oder „Aufnehmen“ tippst. Die Spracherkennung macht Apple. Die App speichert keine Aufnahmen.'),
      h('li', null, 'Eine Sicherungsdatei gibt es nur, wenn du selbst eine machst. Sie gehört dir.'))));
}
}
