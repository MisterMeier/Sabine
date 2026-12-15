// Mit Claude weiterbauen: fertige Aufträge zum Kopieren, Paket einfügen, eigene Pakete verwalten.
// Dazu „Mein Stand“ (was sie schon kann) als Text für ihren Claude.
'use strict';
{
const h = App.h;

const BASIS = `Du hilfst mir beim Englischlernen. Ich bin Sabine, Anfang 60, und lerne Englisch für Reisen und Alltag (Kreuzfahrten, Hotels, Restaurants, Small Talk). Mein Niveau liegt zwischen A2 und B1, ich möchte bis B2 kommen. Ich nutze eine Lern-App, in die ich deine Antwort einfüge.

Regeln für alles, was du schreibst:
- Britisches Englisch, natürlich und alltagstauglich, so wie echte Menschen sprechen.
- Erklärungen und Übersetzungen auf Deutsch, in der du-Form, kurze Sätze, keine Fachwörter.
- Keine Inhalte aus Lehrbüchern oder Zeitungen abschreiben, alles neu formulieren.
- Antworte NUR mit dem fertigen Paket in einem einzigen Codeblock (json), ohne Text davor oder danach.
- Prüfe vorher, dass das JSON gültig ist (Anführungszeichen, Kommas) und der Text zum Niveau passt.`;

const FORMATE = {
  wortschatz: {
    auftrag: 'Erstelle ein Wortschatz-Thema mit 20 Einträgen zum Thema: [HIER DEIN THEMA, z. B. „Am Strand“].',
    format: `{
  "typ": "wortschatz",
  "titel": "Am Strand",
  "untertitel": "Kurzer Satz, worum es geht",
  "woerter": [
    { "en": "sunscreen", "de": "Sonnencreme", "b": "Could I borrow your sunscreen?", "bd": "Könnte ich deine Sonnencreme ausleihen?", "n": "A2" }
  ]
}
n ist das Niveau: A1, A2, B1 oder B2. Bei Verben und festen Wendungen sind ganze nützliche Sätze erlaubt.`
  },
  lesen: {
    auftrag: 'Schreibe einen kurzen Lesetext (120 bis 180 Wörter) zum Thema: [HIER DEIN THEMA, z. B. „Warum Briten über das Wetter reden“], Niveau B1, mit 3 Fragen.',
    format: `{
  "typ": "lesen",
  "artikel": [
    {
      "titel": "Why the British talk about the weather",
      "niveau": "B1",
      "fakt": "Ein kurzer, überraschender Satz auf Englisch",
      "absaetze": ["Erster Absatz …", "Zweiter Absatz …"],
      "woerter": [{ "en": "drizzle", "de": "Nieselregen" }],
      "fragen": [
        { "f": "Frage auf Englisch?", "o": ["Antwort 1", "Antwort 2", "Antwort 3", "Antwort 4"], "r": 2 }
      ]
    }
  ]
}
r ist die Nummer der richtigen Antwort, gezählt ab 0. Lege die richtige Antwort an wechselnde Stellen.`
  },
  grammatik: {
    auftrag: 'Erkläre mir dieses Grammatikthema in einem Lernpaket mit 5 Übungen: [HIER DEIN THEMA, z. B. „some und any“].',
    format: `{
  "typ": "grammatik",
  "themen": [
    {
      "niveau": "A2",
      "titel": "some und any",
      "frage": "Wann sage ich some, wann any?",
      "regel": ["Erster Absatz der Erklärung mit **fettem** Wort und *englischem Beispiel*.", "Zweiter Absatz."],
      "beispiele": [{ "en": "I'd like some water.", "de": "Ich hätte gern etwas Wasser." }],
      "fehler": [{ "falsch": "I haven't some money.", "richtig": "I haven't any money.", "warum": "In Verneinungen steht any." }],
      "merke": "Ein Satz zum Merken.",
      "uebungen": [
        { "typ": "wahl", "satz": "Do you have ___ milk?", "optionen": ["any", "some", "a"], "r": 0 },
        { "typ": "luecke", "satz": "I'd like ___ tea, please.", "loesung": "some" },
        { "typ": "ordnen", "satz": "Could I have some water?" }
      ]
    }
  ]
}
Übungstypen: wahl (Satz mit ___, 2 bis 4 optionen, r ab 0), luecke (Satz mit ___, loesung, mehrere Möglichkeiten mit / trennen), ordnen (ein ganzer englischer Satz, den ich aus Wörtern zusammensetze).`
  },
  video: {
    auftrag: 'Nenne mir 3 bekannte, seriöse YouTube-Videos oder -Kanäle zum Thema [HIER DEIN THEMA, z. B. „britische Aussprache“] für mein Niveau. Verwende nur Links, die du sicher kennst, und erfinde keine. Wenn du dir bei einem Link nicht sicher bist, lass das Video weg.',
    format: `{
  "typ": "video",
  "videos": [
    {
      "titel": "Titel des Videos",
      "url": "https://www.youtube.com/watch?v=…",
      "kanal": "Name des Kanals",
      "niveau": "B1",
      "warum": "Ein Satz auf Deutsch: Was lerne ich dabei?",
      "fragen": [{ "f": "Frage auf Englisch?", "o": ["A", "B", "C"], "r": 1 }]
    }
  ]
}`
  }
};

const PRUEFEN = `Das Paket wird in der App geprüft. Wenn dort ein Fehler gemeldet wird, kopiere die Meldung zu mir zurück, dann korrigiere ich es.`;

App.weiterbauenPrompt = typ => {
  const f = FORMATE[typ];
  return `${BASIS}\n\nAUFTRAG:\n${f.auftrag}\n\nSO MUSS DAS PAKET AUSSEHEN (Format genau einhalten):\n${f.format}`;
};

const KORREKTUR = `Du bist meine freundliche Englischlehrerin. Ich schreibe dir gleich einen kurzen englischen Text. Bitte:
1. Zeige mir meinen Text mit den Korrekturen (Fehler markiert).
2. Erkläre jeden Fehler auf Deutsch in einem Satz.
3. Schreibe eine natürlichere Version.
4. Lobe mich für das, was schon gut ist.
Mein Niveau: A2 bis B1. Antworte in der du-Form, kurz und freundlich.

Mein Text:
[HIER DEINEN ENGLISCHEN TEXT EINFÜGEN]`;

// Mein Stand: kurzer Text, damit ihr Claude weiß, wo sie steht.
App.meinStand = async () => {
  let themen = [], k = Object.values(App.S.karten || {});
  try { themen = (await App.daten('wortschatz')).themen.filter(t => App.S.themen[t.id]).map(t => t.titel); } catch (e) {}
  const sicher = k.filter(c => c.f >= 4).length, schwer = k.filter(c => c.n >= 3 && c.f <= 1).length;
  const gr = Object.keys(App.S.grammatik || {}).length, le = Object.keys(App.S.gelesen || {}).length;
  return `Mein aktueller Stand in der Englisch-App:
- Wortschatz-Themen im Training: ${themen.join(', ') || 'noch keine'}
- Karten: ${k.length} begonnen, ${sicher} schon sicher, ${schwer} machen mir noch Mühe
- Grammatik-Themen geübt: ${gr}
- Lesetexte gelesen: ${le}
- Tage mit Training: ${(App.S.tage || []).length}
Bitte stimme neue Inhalte darauf ab und wiederhole behutsam, was mir noch schwerfällt.`;
};

async function kopieren(t, meldung) {
  try { await navigator.clipboard.writeText(t); App.hinweis(meldung); }
  catch (e) {
    const feld = h('textarea', { rows: 8, readonly: true, style: 'width:100%' }, t);
    App.hinweis('Dein iPad hat das Kopieren nicht erlaubt. Halte den Text unten gedrückt, wähle „Alles auswählen“ und dann „Kopieren“.').then(() => {});
    document.getElementById('dialog-text').append(feld); feld.select();
  }
}

App.zeigeWeiterbauen = el => {
  const paste = h('textarea', { id: 'paket', rows: 8, placeholder: 'Hier die Antwort von Claude einfügen …', style: 'width:100%;font-size:1em' });
  const rueck = h('div');
  const liste = h('div');

  const pruefen = () => {
    try {
      const p = App.pakete.einlesen(paste.value);
      const r = App.pakete.hinzufuegen(p);
      paste.value = '';
      rueck.replaceChildren(h('div', { class: 'meldung gut' }, `Sehr gut: „${p.titel}“ (${App.pakete.NAMEN[p.typ]}) ist ${r.ersetzt ? 'aktualisiert' : 'jetzt in deiner App'}.`));
      App.ton('gut'); zeigeListe();
    } catch (e) { rueck.replaceChildren(h('div', { class: 'meldung info' }, e.message)); }
  };

  const zeigeListe = () => {
    const ps = App.pakete.alle();
    liste.replaceChildren(h('h2', null, 'Deine eigenen Inhalte'),
      !ps.length ? h('p', { class: 'leise' }, 'Noch nichts hinzugefügt.') :
        h('ul', { class: 'liste' }, ps.map(p => h('li', null,
          h('div', { class: 'txt' }, h('b', null, p.titel), h('br'), h('span', { class: 'leise klein' }, `${App.pakete.NAMEN[p.typ]} · ${App.datumDE(p.datum)}`)),
          App.knopf('Entfernen', async () => { if (await App.frage(`„${p.titel}“ wirklich entfernen?`, 'Ja, entfernen', 'Behalten')) { App.pakete.entfernen(p.id); zeigeListe(); } }, 'zweit')))));
  };

  const auftrag = (typ, name, was) => h('div', { class: 'kachel' }, h('h3', null, name), h('p', { class: 'leise' }, was),
    App.knopf('Auftrag kopieren', () => kopieren(App.weiterbauenPrompt(typ), 'Kopiert. Öffne jetzt deinen Claude, füge den Text ein und ändere den Teil in den eckigen Klammern auf dein Thema.')));

  el.replaceChildren(
    App.tipp('Dein Claude kann diese App mit neuen Inhalten füllen. Du kopierst einen Auftrag, Claude schreibt das Paket, und du fügst es unten wieder ein. Es geht nichts ins Internet.'),
    h('h2', null, '1. Auftrag an Claude'),
    auftrag('wortschatz', 'Neues Wortschatz-Thema', 'Zum Beispiel „Am Strand“ oder „Beim Arzt“. Die Wörter kommen direkt ins Training.'),
    auftrag('lesen', 'Neuer Lesetext', 'Ein kurzer Text mit Fragen, zu einem Thema, das dich interessiert.'),
    auftrag('grammatik', 'Neues Grammatik-Thema', 'Erklärung mit Beispielen und Übungen.'),
    auftrag('video', 'Videotipps', 'Claude nennt dir YouTube-Videos zum Üben. Links prüfst du bitte selbst.'),
    h('div', { class: 'kachel' }, h('h3', null, 'Mein Text soll korrigiert werden'),
      h('p', { class: 'leise' }, 'Du schreibst einen kurzen englischen Text, Claude korrigiert ihn und erklärt dir die Fehler.'),
      App.knopf('Korrektur-Auftrag kopieren', () => kopieren(KORREKTUR, 'Kopiert. Füge den Text in deinen Claude ein und schreibe deinen englischen Text an die markierte Stelle.'))),
    h('div', { class: 'kachel' }, h('h3', null, 'Mein Stand'),
      h('p', { class: 'leise' }, 'Ein kurzer Text darüber, was du schon kannst. Füge ihn vor einem Auftrag in dein Gespräch ein, dann passt Claude die Inhalte an dich an.'),
      App.knopf('Mein Stand kopieren', async () => kopieren(await App.meinStand(), 'Kopiert.'))),
    h('h2', { style: 'margin-top:32px' }, '2. Antwort einfügen'),
    h('div', { class: 'kachel' }, paste, h('p', { class: 'leise klein' }, PRUEFEN),
      h('div', { class: 'reihe', style: 'margin-top:12px' }, App.knopf('Prüfen und hinzufügen', pruefen, 'haupt')), rueck),
    liste);
  zeigeListe();
};
}
