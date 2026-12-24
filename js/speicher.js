// Speicher: Lernstand, Reisepass, eigene Wörter. Alles bleibt auf dem Gerät (localStorage, ein Schlüssel).
'use strict';
const App = window.App = {};

App.KEY = 'sabine-v1';
App.VERSION = '0.19.0';
App.BEGLEITERIN = 'Emma';

const pad2 = n => String(n).padStart(2, '0');
App.dayISO = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
App.todayISO = () => App.dayISO(0);

App.standard = () => ({
  v: 1,
  name: 'Sabine',
  schrift: 1,          // 1 normal, 2 groß, 3 sehr groß
  toene: true,
  karten: {},          // id → {f: Fach 0–7, due: 'JJJJ-MM-TT', n: Anzahl Antworten}
  eigene: [],          // eigene Wörter {id, en, de, t}
  eigeneZK: [],        // (nicht mehr genutzt, bleibt wegen alter Sicherungen)
  themen: {},          // gestartete Wortschatz-Themen: ID → true
  grammatik: {},       // Grammatik: Thema-ID → beste Punktzahl
  lektionen: {},       // Sabines Reise: Ziel-ID → {schritte, fertig}
  reisen: [],          // Reisekalender {id, land (ISO), titel, von, bis}
  grund: { datum: '', heute: [], pro: 8 },   // Grundwortschatz: heutiger Tag, seine neuen Wörter, Anzahl pro Tag
  situationen: {},     // Training „Situation“: ID → {n: Versuche, gut: gelungen}
  claudeWartet: '',    // Tag, an dem ein Auftrag kopiert wurde (Hinweis auf der Startseite)
  pakete: [],          // von ihrem Claude erzeugte Inhalte {id, typ, titel, datum, inhalt}
  gelesen: {},         // Lesen: Artikel-ID → beste Punktzahl
  tage: [],            // Tage mit Training ['JJJJ-MM-TT']
  sekunden: {},        // Lernzeit je Tag in Sekunden
  stempel: {},         // Lektion-ID → Datum
  kann: {},            // Kann-Liste: Satz-ID → true
  fluege: [],          // Weltkarte: {id, von: IATA, nach: IATA, jahr, rueck}
  laender: [],         // Länder ohne Flug (ISO-Code), z. B. mit dem Schiff
  vorabGeladen: false, // vorab eingetragene Flüge übernommen?
  letzteSicherung: null,
  erinnertAm: null,
  erstesMal: App.todayISO()
});

App.laden = () => {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(App.KEY) || 'null'); } catch (e) { s = null; }
  const neu = Object.assign(App.standard(), s && typeof s === 'object' ? s : {});
  neu.grund = Object.assign(App.standard().grund, neu.grund);
  return neu;
};

App.S = App.laden();

App.speichern = () => {
  try { localStorage.setItem(App.KEY, JSON.stringify(App.S)); return true; }
  catch (e) { console.warn('Speichern fehlgeschlagen', e); return false; }
};

// Beim Öffnen um dauerhaften Speicher bitten (schützt vor automatischem Löschen)
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

App.id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
