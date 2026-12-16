// Karteikasten: Fächer mit Tagesabständen, tolerante Antwortprüfung.
// Fächer bis 180 Tage, tolerante Antwortprüfung.
'use strict';

App.FAECHER = [0, 1, 3, 7, 14, 30, 90, 180];
App.FACH_NAME = ['Neu', '1 Tag', '3 Tage', '1 Woche', '2 Wochen', '1 Monat', '3 Monate', 'Gelernt'];

App.kk = {
  zustand: id => App.S.karten[id] || null,
  faellig: c => !!c && (!c.due || c.due <= App.todayISO()),
  richtig(id) {
    const c = App.S.karten[id] || { f: 0, n: 0 };
    c.f = Math.min((c.f || 0) + 1, App.FAECHER.length - 1);
    c.due = App.dayISO(App.FAECHER[c.f]);
    c.n = (c.n || 0) + 1;
    App.S.karten[id] = c; App.speichern();
  },
  falsch(id) {
    const c = App.S.karten[id] || { f: 0, n: 0 };
    c.f = 0; c.due = App.todayISO(); c.n = (c.n || 0) + 1;
    App.S.karten[id] = c; App.speichern();
  }
};

// Alle Karten, die du lernen kannst: Wörter der gestarteten Themen + eigene Wörter.
// Ist noch kein Thema gestartet, beginnen „Höflich sein“ und „Café“ von allein.
App.themenGestartet = async () => {
  const { themen } = await App.daten('wortschatz');
  if (!Object.keys(App.S.themen).length) { ['hoeflich', 'cafe'].forEach(i => App.S.themen[i] = true); App.speichern(); }
  return themen.filter(t => App.S.themen[t.id]);
};
App.grundwortschatz = async () => (await App.daten('grundwortschatz')).woerter;

// Jeden Trainingstag kommen ein paar neue Wörter aus dem Grundwortschatz dazu
App.grundWeiter = async () => {
  const g = App.S.grund, heute = App.todayISO();
  const w = await App.grundwortschatz();
  if (g.datum !== heute) {
    const von = Math.min(g.pos, w.length);
    g.pos = Math.min(w.length, von + g.pro);
    g.heute = w.slice(von, g.pos).map(x => x.id);
    g.datum = heute;
    App.speichern();
  }
  return g;
};

App.alleKarten = async () => {
  let karten = [];
  try { karten = (await App.themenGestartet()).flatMap(t => t.woerter); } catch (e) {}
  try { karten = karten.concat((await App.grundwortschatz()).slice(0, App.S.grund.pos)); } catch (e) {}
  const eigene = App.S.eigene.map(w => ({ id: 'e-' + w.id, en: w.en, de: w.de, eigen: true }));
  return [...karten, ...eigene];
};

// ---- Tolerante Antwortprüfung (Artikel, „to“, Satzzeichen egal; mehrere Bedeutungen) ----
App.vokNorm = t => String(t || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[’`´]/g, "'")
  .replace(/[.!?¡¿,"„“”]/g, '').replace(/^\s*(to|the|a|an|der|die|das|ein|eine)\s+/, '').replace(/\s+/g, ' ').trim();
App.vokSplit = t => String(t || '').split(/[\/;]/);
App.vokAlts = t => [App.vokNorm(t), ...App.vokSplit(t).map(App.vokNorm)].filter(Boolean);
App.vokOk = (loesung, antwort) => { const a = App.vokNorm(antwort); return !!a && App.vokAlts(loesung).includes(a); };
