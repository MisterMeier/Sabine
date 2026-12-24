// Mit Claude weiterbauen: fertige Aufträge zum Kopieren, Paket einfügen, eigene Pakete verwalten.
// Dazu „Mein Stand“ (was sie schon kann) als Text für ihren Claude.
'use strict';
{
const h = App.h;

const BASIS = `Du hilfst mir beim Englischlernen. Ich bin erwachsen und lerne Englisch für Reisen und Alltag (Kreuzfahrten, Hotels, Restaurants, Small Talk). Mein Niveau liegt zwischen A2 und B1, ich möchte bis B2 kommen. Ich nutze eine Lern-App, in die ich deine Antwort einfüge.

Regeln für alles, was du schreibst:
- Britisches Englisch, natürlich und alltagstauglich, so wie echte Menschen sprechen.
- Erklärungen und Übersetzungen auf Deutsch, in der du-Form, kurze Sätze, keine Fachwörter.
- Keine Inhalte aus Lehrbüchern oder Zeitungen abschreiben, alles neu formulieren.
- Antworte NUR mit dem fertigen Paket in einem einzigen Codeblock (json) direkt im Chat, ohne Text davor oder danach. Kein Artefakt, keine Datei.
- Prüfe vorher, dass das JSON gültig ist (Anführungszeichen, Kommas; innerhalb von Texten nur „deutsche“ oder einfache Anführungszeichen) und der Text zum Niveau passt.`;

const FORMATE = {
  wortschatz: {
    auftrag: 'Erstelle ein Wortschatz-Thema mit 20 Einträgen zum Thema: {THEMA}.',
    format: `{
  "typ": "wortschatz",
  "titel": "Am Strand",
  "untertitel": "Kurzer Satz, worum es geht",
  "woerter": [
    { "en": "sunscreen", "de": "Sonnencreme", "b": "Could I borrow your sunscreen?", "bd": "Könnte ich deine Sonnencreme ausleihen?", "n": "A2" }
  ]
}
n ist das Niveau: A1, A2, B1, B2 oder C1. Bei Verben und festen Wendungen sind ganze nützliche Sätze erlaubt.`
  },
  lesen: {
    auftrag: 'Schreibe einen kurzen Lesetext (120 bis 180 Wörter) zum Thema: {THEMA}. Niveau B1, mit 3 Fragen.',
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
    auftrag: 'Erkläre mir dieses Grammatikthema in einem Lernpaket mit 5 Übungen: {THEMA}.',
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
    auftrag: 'Nenne mir 3 bekannte, seriöse YouTube-Videos oder -Kanäle zum Thema {THEMA} für mein Niveau. Verwende nur Links, die du sicher kennst, und erfinde keine. Wenn du dir bei einem Link nicht sicher bist, lass das Video weg.',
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

App.weiterbauenPrompt = (typ, thema, stand = '') => {
  const f = FORMATE[typ];
  return `${BASIS}\n\nAUFTRAG:\n${f.auftrag.replace('{THEMA}', () => `„${thema}“`)}\n\nSO MUSS DAS PAKET AUSSEHEN (Format genau einhalten, Inhalte neu schreiben):\n${f.format}${stand ? '\n\n' + stand : ''}`;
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
  let mueh = [];
  try { mueh = (await App.alleKarten()).filter(x => { const c = App.S.karten[x.id]; return c && c.n >= 3 && c.f <= 1; }).slice(0, 15).map(x => x.en); } catch (e) {}
  const sicher = k.filter(c => c.f >= 4).length, schwer = k.filter(c => c.n >= 3 && c.f <= 1).length;
  const gr = Object.keys(App.S.grammatik || {}).length, le = Object.keys(App.S.gelesen || {}).length;
  return `Mein aktueller Stand in der Englisch-App:
- Wortschatz-Themen im Training: ${themen.join(', ') || 'noch keine'}
- Karten: ${k.length} begonnen, ${sicher} schon sicher, ${schwer} machen mir noch Mühe
- Grammatik-Themen geübt: ${gr}
- Lesetexte gelesen: ${le}
- Tage mit Training: ${(App.S.tage || []).length}${mueh.length ? '\n- Diese Wörter fallen mir noch schwer: ' + mueh.join(', ') : ''}
Bitte stimme neue Inhalte darauf ab und wiederhole behutsam, was mir noch schwerfällt.`;
};

// Text kopieren. Klappt das nicht, zeigen wir ihn zum Selbstkopieren an.
async function kopieren(t, platz) {
  try { await navigator.clipboard.writeText(t); return true; }
  catch (e) {
    const feld = h('textarea', { rows: 6, readonly: true, style: 'width:100%;font-size:1em' }); feld.value = t;
    platz.replaceChildren(h('div', { class: 'meldung info' }, 'Das Kopieren hat nicht von selbst geklappt. Halte den Finger auf den Text, tippe auf „Alles auswählen“ und dann auf „Kopieren“.'), feld);
    feld.focus(); feld.select(); return false;
  }
}
const claudeOeffnen = (art = 'haupt') => h('a', { class: 'knopf ' + art, href: 'https://claude.ai/new', target: '_blank', rel: 'noopener' }, 'Claude öffnen');

const ARTEN = [
  ['wortschatz', 'Neue Wörter', 'Zu welchem Thema?', ['Beim Friseur', 'Weinprobe', 'Wellness und Massage', 'Im Garten', 'Kochen und Backen']],
  ['lesen', 'Lesetext', 'Worüber möchtest du lesen?', ['Englische Gärten', 'Leben an Bord', 'Schottland', 'Die Royal Family', 'Kleopatra']],
  ['grammatik', 'Grammatik', 'Was möchtest du üben?', ['some und any', 'much und many', 'since und for', 'Wortstellung im Satz', 'Zeiten im Überblick']],
  ['video', 'Videotipps', 'Zu welchem Thema?', ['Britische Aussprache', 'Small Talk', 'Englisch im Restaurant', 'Langsames Englisch']]
];
const ORT = { wortschatz: p => ['#woerter/' + p, 'Wörter ansehen'], lesen: p => ['#lesen/' + p + '-0', 'Text lesen'], grammatik: p => ['#grammatik/' + p + '-0', 'Thema öffnen'], video: () => ['#lesen', 'Zu den Videos'] };

App.zeigeWeiterbauen = el => {
  let art = ARTEN[0];
  const wahl = h('div', { class: 'reihe wahl' }), frage = h('label', { for: 'c-thema', style: 'display:block;font-weight:700;margin:20px 0 8px' }), ideen = h('div', { class: 'chips', style: 'margin:14px 0 20px' });
  const thema = h('input', { type: 'text', id: 'c-thema', autocomplete: 'off', maxlength: '100', style: 'width:100%', placeholder: 'Dein Thema' });
  const nach = h('div', { 'aria-live': 'polite' }), rueck = h('div', { 'aria-live': 'polite' }), liste = h('div');

  const zeigeArt = () => {
    wahl.replaceChildren(...ARTEN.map(a => h('button', { class: 'knopf zweit', type: 'button', 'aria-pressed': String(a === art), onclick: () => { art = a; thema.value = ''; nach.replaceChildren(); zeigeArt(); } }, a[1])));
    frage.textContent = art[2];
    ideen.replaceChildren(...art[3].map(t => h('button', { class: 'knopf leise', type: 'button', onclick: () => { thema.value = t; } }, t)));
  };
  const auftrag = async () => {
    const t = thema.value.trim();
    if (!t) { nach.replaceChildren(h('div', { class: 'meldung info' }, 'Schreib zuerst ein Thema oder tippe auf einen Vorschlag.')); return; }
    const ok = await kopieren(App.weiterbauenPrompt(art[0], t, STAND), nach);
    App.S.claudeWartet = App.todayISO(); App.speichern();
    const weiter = h('div', null, ok ? h('div', { class: 'meldung gut' }, 'Der Auftrag ist kopiert.') : null,
      h('ol', { class: 'schritte' }, h('li', null, 'Öffne Claude.'), h('li', null, 'Halte den Finger auf das Textfeld, tippe auf „Einsetzen“ und schick es ab.'),
        h('li', null, 'Claude schreibt einen Kasten. Tippe dort auf das Kopieren-Zeichen.'), h('li', null, 'Komm hierher zurück und tippe auf „Antwort einfügen“.')),
      h('div', { class: 'reihe' }, claudeOeffnen()));
    ok ? nach.replaceChildren(weiter) : nach.append(weiter);
  };

  const feld = h('textarea', { id: 'paket', rows: 5, 'aria-label': 'Antwort von Claude', placeholder: 'Hier die Antwort von Claude einsetzen', style: 'width:100%;font-size:1em' });
  const vonHand = h('div', { hidden: true, style: 'margin-top:16px' }, feld, h('div', { class: 'reihe', style: 'margin-top:12px' }, App.knopf('Hinzufügen', () => aufnehmen(feld.value), 'zweit')));
  const aufnehmen = roh => {
    try {
      const p = App.pakete.einlesen(roh), r = App.pakete.hinzufuegen(p), [ziel, text] = ORT[p.typ](r.id);
      feld.value = ''; vonHand.hidden = true; App.S.claudeWartet = ''; App.speichern(); App.ton('gut');
      rueck.replaceChildren(h('div', { class: 'meldung gut' }, `Geschafft! „${p.titel}“ ist ${r.ersetzt ? 'aktualisiert' : 'jetzt in deiner App'}.`), h('div', { class: 'reihe' }, h('a', { class: 'knopf haupt', href: ziel }, text)));
      zeigeListe();
    } catch (e) {
      const platz = h('div');
      rueck.replaceChildren(h('div', { class: 'meldung info' }, e.message), e.fuerClaude ? h('div', { class: 'reihe' },
        App.knopf('Meldung für Claude kopieren', async () => { if (await kopieren(`In deinem Paket stimmt etwas nicht: ${e.fuerClaude}. Bitte korrigiere es und schicke mir das ganze Paket noch einmal in einem einzigen Codeblock (json), ohne Text davor oder danach.`, platz)) platz.replaceChildren(h('div', { class: 'meldung gut' }, 'Kopiert. Setze die Meldung im selben Gespräch in Claude ein.')); }, 'zweit'), claudeOeffnen('zweit')) : null, platz);
    }
  };
  const einfuegen = async () => {
    let t = '';
    try { t = await navigator.clipboard.readText(); }
    catch (e) { vonHand.hidden = false; rueck.replaceChildren(h('div', { class: 'meldung info' }, 'Halte den Finger auf das Feld und tippe auf „Einsetzen“. Danach auf „Hinzufügen“.')); feld.focus(); return; }
    aufnehmen(t);
  };

  const zeigeListe = () => {
    const ps = App.pakete.alle();
    liste.replaceChildren(ps.length ? h('h2', { style: 'margin-top:36px' }, 'Von dir dazugeholt') : '', ps.length ?
      h('ul', { class: 'liste' }, ps.map(p => h('li', null,
        h('div', { class: 'txt' }, h('b', null, p.titel), h('br'), h('span', { class: 'leise klein' }, `${App.pakete.NAMEN[p.typ]}, ${App.datumDE(p.datum)}`)),
        h('a', { class: 'knopf zweit', href: ORT[p.typ](p.id)[0] }, 'Öffnen'),
        App.knopf('Entfernen', async () => { if (await App.frage(`„${p.titel}“ wirklich entfernen?`, 'Ja, entfernen', 'Behalten')) { App.pakete.entfernen(p.id); zeigeListe(); } }, 'leise')))) : '');
  };

  // Den Stand vorab laden: Kopieren klappt auf dem iPad nur direkt nach dem Tippen
  let STAND = ''; App.meinStand().then(t => { STAND = t; });
  const nachKorr = h('div', { 'aria-live': 'polite' });
  el.replaceChildren(
    App.tipp('Dein Claude schreibt dir neue Wörter, Texte und Übungen, zu allem, was dich interessiert. Such dir ein Thema aus.'),
    h('div', { class: 'kachel' }, h('h2', null, '1. Was wünschst du dir?'), wahl, frage, thema, ideen,
      h('div', { class: 'reihe' }, App.knopf('Auftrag kopieren', auftrag, 'haupt')), nach),
    h('div', { class: 'kachel', id: 'antwort' }, h('h2', null, '2. Antwort holen'),
      h('p', null, 'Hast du die Antwort in Claude kopiert? Dann tippe hier. Fragt dein iPad nach, tippe auf „Einsetzen“.'),
      h('div', { class: 'reihe' }, App.knopf('Antwort einfügen', einfuegen, 'haupt'), App.knopf('Von Hand einsetzen', () => { vonHand.hidden = !vonHand.hidden; }, 'leise')), vonHand, rueck),
    liste,
    h('h2', { style: 'margin-top:36px' }, 'Einen Text verbessern lassen'),
    h('div', { class: 'kachel' }, h('p', null, 'Schreib etwas auf Englisch, zum Beispiel eine Postkarte. Claude korrigiert es und erklärt dir alles auf Deutsch.'),
      h('textarea', { id: 'c-text', rows: 4, lang: 'en', 'aria-label': 'Dein englischer Text', style: 'width:100%;font-size:1em' }),
      h('div', { class: 'reihe', style: 'margin-top:12px' }, App.knopf('Für Claude kopieren', async () => {
        const t = document.getElementById('c-text').value.trim();
        if (!t) { nachKorr.replaceChildren(h('div', { class: 'meldung info' }, 'Schreib zuerst einen kurzen Text.')); return; }
        if (await kopieren(KORREKTUR.replace('[HIER DEINEN ENGLISCHEN TEXT EINFÜGEN]', () => t), nachKorr)) nachKorr.replaceChildren(h('div', { class: 'meldung gut' }, 'Kopiert. Setze den Text in Claude ein und schick ihn ab.'), h('div', { class: 'reihe' }, claudeOeffnen('zweit')));
      }, 'zweit')), nachKorr));
  zeigeArt(); zeigeListe();
};
}
