// Karteikasten: Fächer mit Tagesabständen, tolerante Antwortprüfung.
// Fächer bis 180 Tage, tolerante Antwortprüfung.
'use strict';

App.FAECHER = [0, 1, 3, 7, 14, 30, 90, 180];
App.FACH_NAME = ['Neu', '1 Tag', '3 Tage', '1 Woche', '2 Wochen', '1 Monat', '3 Monate', 'Gelernt'];

App.kk = {
  zustand: id => App.S.karten[id] || null,
  faellig: c => !!c && (!c.due || c.due <= App.todayISO()),
  richtig(id) {
    const alt = App.S.karten[id], c = alt || { f: 0, n: 0 };
    c.n = (c.n || 0) + 1;
    // Nur fällige Karten steigen auf. Sonst wäre ein Wort nach fünf Runden am selben Tag schon „gelernt“.
    if (!alt || App.kk.faellig(alt)) {
      c.f = Math.min((c.f || 0) + 1, App.FAECHER.length - 1);
      c.due = App.dayISO(App.FAECHER[c.f]);
    }
    App.S.karten[id] = c; App.speichern();
  },
  // „Kenne ich schon gut“: gleich in das Fach „2 Wochen“
  bekannt(id) {
    App.S.karten[id] = { f: 4, due: App.dayISO(App.FAECHER[4]), n: 1 }; App.speichern();
  },
  falsch(id) {
    const c = App.S.karten[id] || { f: 0, n: 0 };
    c.f = Math.floor((c.f || 0) / 2); c.due = App.todayISO();   // nicht ganz von vorn: halbes Fach zurück
    c.n = (c.n || 0) + 1;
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

// Jeden Trainingstag kommen ein paar neue Wörter aus dem Grundwortschatz dazu.
// Es sind immer die nächsten, die sie noch nie geübt hat. Liegengebliebene kommen also zuerst.
App.grundOffen = async () => {
  const w = await App.grundwortschatz();
  const { themen } = await App.daten('wortschatz');
  const schon = new Set(themen.flatMap(t => t.woerter).filter(x => App.S.karten[x.id]).map(x => App.vokNorm(x.en)));
  return w.filter(x => !App.S.karten[x.id] && !schon.has(App.vokNorm(x.en)));
};
App.grundWeiter = async () => {
  const g = App.S.grund, heute = App.todayISO();
  if (g.datum !== heute || g.heutePro !== g.pro) {
    const fertig = g.datum === heute ? g.heute.filter(id => App.S.karten[id]) : [];
    g.heute = fertig.concat((await App.grundOffen()).slice(0, Math.max(0, g.pro - fertig.length)).map(x => x.id));
    g.datum = heute; g.heutePro = g.pro;
    App.speichern();
  }
  return g;
};
// Ersatz für ein Wort, das sie schon gut kennt
App.grundErsatz = async () => {
  const g = App.S.grund, x = (await App.grundOffen()).find(k => !g.heute.includes(k.id));
  if (x) { g.heute.push(x.id); App.speichern(); }
  return x || null;
};

App.alleKarten = async () => {
  let karten = [];
  try { karten = (await App.themenGestartet()).flatMap(t => t.woerter); } catch (e) {}
  try { karten = karten.concat((await App.grundwortschatz()).filter(x => App.S.karten[x.id] || App.S.grund.heute.includes(x.id))); } catch (e) {}
  const eigene = App.S.eigene.map(w => ({ id: 'e-' + w.id, en: w.en, de: w.de, eigen: true }));
  return [...karten, ...eigene];
};

// ---- Tolerante Antwortprüfung (Artikel, „to“, Satzzeichen egal; mehrere Bedeutungen) ----
// „…“ in Satzmustern muss man nicht mitschreiben. Kurzformen (I'd) und amerikanische Schreibweisen (color) zählen auch.
App.vokNorm = t => String(t || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[’`´]/g, "'")
  .replace(/…|\.{2,}/g, ' ').replace(/[.!?¡¿,"„“”]/g, '').replace(/[-–]/g, ' ').replace(/\s+/g, ' ').trim()
  .replace(/^(to|the|a|an|der|die|das|ein|eine)\s+(?=\S)/, '').trim();
App.vokSplit = t => String(t || '').split(/[\/;]/);
App.vokAlts = t => [App.vokNorm(t), ...App.vokSplit(t).map(App.vokNorm)].filter(Boolean);
const vokLang = t => enLong(App.vokNorm(t)).toLowerCase().replace(/\s+/g, ' ')
  .replace(/(\w{2})our(s|ed|ing|ful|ite|hood)?\b/g, '$1or$2').replace(/(\w{3})is(e|ed|es|ing|ation)\b/g, '$1iz$2')
  .replace(/(\w)ll(ed|ing|er)\b/g, '$1l$2').replace(/(\w{2})tre\b/g, '$1ter').replace(/ /g, '');
App.vokOk = (loesung, antwort) => {
  const a = App.vokNorm(antwort); if (!a) return false;
  return App.vokAlts(loesung).includes(a) || App.vokAlts(loesung).some(x => vokLang(x) === vokLang(a));
};
// Nur ein Tippfehler? (ab fünf Buchstaben, ein Buchstabe daneben)
App.vokTipp = (loesung, antwort) => {
  const a = App.vokNorm(antwort);
  return a.length >= 5 && App.vokAlts(loesung).some(x => x.length >= 5 && (levD(x, a) === 1 || (x.length === a.length && levD(x, a) === 2 && [...x].sort().join('') === [...a].sort().join(''))));
};
// Teilen sich zwei Karten eine Bedeutung? (sure / certain = sicher)
App.vokGleich = (x, y) => { const s = new Set(App.vokAlts(x)); return App.vokAlts(y).some(v => s.has(v)); };
