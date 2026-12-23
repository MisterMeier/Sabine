// Korrektur: hilft bei kurzen englischen Sätzen. Prüft Tippfehler (Wortliste) und typische Fehler (Regeln).
// Das ist keine vollständige Grammatikprüfung. Für alles andere gibt es den Auftrag an ihren eigenen Claude.
'use strict';
{
let WORTE = null, LISTE = null;

const GROSS = /(^|[.!?]\s+)([a-z])/g;

// Typische Fehler deutschsprachiger Lernender: [Muster, Hinweis, Besser]
const REGELN = [
  [/\bi want (a|an|the|some|to|my)\b/i, '„I want“ klingt wie ein Befehl.', 'I\'d like … / Could I have …?'],
  [/\b(could|can|would|will|should|must) (i|you|we|he|she|they) to\b/i, 'Nach „could“, „can“ und „would“ steht kein „to“.', 'Could you help me?'],
  [/\b(could|can|would|will|should|must) to\b/i, 'Nach „could“, „can“ und „would“ steht kein „to“.', 'I can help. / I could help.'],
  [/\bi am agree\b/i, 'Im Englischen heißt es nicht „am agree“.', 'I agree.'],
  [/\bi have (\d+|[a-z]+-?[a-z]*) years?\b/i, 'Das Alter sagt man mit „to be“, nicht mit „have“.', 'I am 62 (years old).'],
  [/^(?!.*\b(do|does|did|can|could|will|would|should|must|may|might|let|make|help|see|if)\b).*\b(he|she|it) (go|have|do|like|live|work|want|need|come|speak|eat|drink|know|think)\b/i, 'Bei he, she, it kommt ein -s ans Verb.', 'He goes. / She likes. / It works.'],
  [/\b(i|you|we|they) (goes|has|does|likes|lives|works|wants|needs|comes|speaks)\b/i, 'Bei I, you, we, they bleibt das Verb ohne -s.', 'I go. / We like.'],
  [/\bdo you can\b|\bdo you must\b|\bdo you should\b/i, 'Bei „can“, „must“, „should“ braucht man kein „do“.', 'Can you …?'],
  [/\bmore (better|cheaper|bigger|faster|older|nicer|easier)\b/i, 'Das Wort ist schon die Steigerung.', 'better, cheaper, bigger …'],
  [/\bi am (live|work|come|go)\b/i, 'Kein „am“ vor diesem Verb.', 'I live / I work / I come …'],
  [/\b(in|at) (monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i, 'Vor Wochentagen steht „on“.', 'on Monday'],
  [/\bi am (very )?interesting in\b/i, '„interesting“ = interessant, „interested“ = interessiert.', 'I am interested in …'],
  [/\bi am (very )?boring\b/i, '„bored“ = gelangweilt, „boring“ = langweilig.', 'I am bored.'],
  [/\bi look forward to (see|meet|go|visit|have)\b/i, 'Nach „look forward to“ steht die -ing-Form.', 'I look forward to seeing you.'],
  [/\bmake a (photo|picture|foto)\b/i, 'Fotos „macht“ man im Englischen mit „take“.', 'take a photo'],
  [/\bsay me\b/i, 'Mit „me“ sagt man „tell“.', 'Tell me …'],
  [/\bwhat means\b/i, 'Bei Fragen braucht man „does“.', 'What does … mean?'],
  [/\bit gives\b/i, '„Es gibt“ heißt im Englischen „there is / there are“.', 'There is a bus at ten.'],
  [/\bi have (hunger|thirst)\b/i, 'Hunger und Durst sagt man mit „to be“.', 'I am hungry. / I am thirsty.'],
  [/\bi become (a|an|the|some)\b/i, '„become“ heißt „werden“. „bekommen“ ist „get“ oder „have“.', 'I\'d like a coffee. / I get a coffee.'],
  [/\b(yesterday|last (night|week|year|month))\b.*\b(go|eat|see|buy|have|take|come|make)\b(?!\w*ed)/i, 'Bei „yesterday“ oder „last week“ steht die Vergangenheit.', 'I went / I saw / I bought …'],
  [/\bhow much (people|persons|tickets|bags)\b/i, 'Bei zählbaren Dingen sagt man „how many“.', 'How many people?'],
  [/\bi (didn't|did not) (went|saw|had|ate|came|bought|took)\b/i, 'Nach „didn\'t“ bleibt das Verb in der Grundform.', 'I didn\'t go.'],
  [/\bwe are (3|4|5|6|two|three|four) persons\b/i, 'Bei Zahlen sagt man „people“.', 'We are three people.'],
  [/\b(dont|didnt|cant|wont|isnt|doesnt|im|ive|youre)\b/i, 'Bei Kurzformen fehlt der Apostroph.', 'don\'t, didn\'t, can\'t, I\'m, I\'ve …'],
  [/\bi'd like to (becoming|having|going)\b/i, 'Nach „I\'d like to“ steht die Grundform.', 'I\'d like to have …']
];

const ed = (a, b) => {   // Abstand zwischen zwei Wörtern (Levenshtein)
  if (Math.abs(a.length - b.length) > 2) return 9;
  let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = v[0]; v[0] = i; let min = v[0];
    for (let j = 1; j <= b.length; j++) {
      const t = v[j];
      v[j] = Math.min(v[j] + 1, v[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t; if (v[j] < min) min = v[j];
    }
    if (min > 2) return 9;
  }
  return v[b.length];
};

const bekannt = w => {
  if (WORTE.has(w)) return true;
  const stamm = [w.replace(/'s$/, ''), w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ed$/, ''), w.replace(/ed$/, 'e'), w.replace(/ing$/, ''), w.replace(/ing$/, 'e'),
    w.replace(/ly$/, ''), w.replace(/ies$/, 'y'), w.replace(/ied$/, 'y'), w.replace(/er$/, ''), w.replace(/est$/, ''), w.replace(/(.)\1ing$/, '$1'), w.replace(/(.)\1ed$/, '$1')];
  return stamm.some(s => s !== w && s.length > 2 && WORTE.has(s));
};

App.korrektur = {
  async laden() {
    if (WORTE) return;
    try { LISTE = (await App.daten('rechtschreibung')).w; } catch (e) { LISTE = []; }
    WORTE = new Set(LISTE);
  },

  // gibt eine Liste einfacher Hinweise zurück: { art: 'tippfehler' | 'regel' | 'gross', text, besser }
  pruefe(text) {
    const hinweise = [];
    const t = String(text || '').replace(/[’`´]/g, "'");
    if (WORTE) {
      const gesehen = new Set();
      const re = /[A-Za-z]+(?:'[A-Za-z]+)?/g; let m;
      while ((m = re.exec(t))) {
        const roh = m[0], w = roh.toLowerCase();
        const satzanfang = m.index === 0 || /[.!?]\s*$/.test(t.slice(0, m.index));
        if (gesehen.has(w) || w.length < 3) continue; gesehen.add(w);
        if (/^[A-Z]/.test(roh) && !satzanfang) continue;        // Namen
        if (bekannt(w)) continue;
        let beste = null, bd = 9;
        for (let i = 0; i < LISTE.length; i++) {
          const c = LISTE[i];
          const d = ed(w, c);
          if (d < bd && d <= (w.length <= 5 ? 1 : 2)) { bd = d; beste = c; if (d === 1) break; }
        }
        if (beste) hinweise.push({ art: 'tippfehler', text: `„${roh}“ – meintest du „${beste}“?` });
      }
    }
    if (/(^|[\s(])i(?=[\s',.!?]|$)/.test(t)) hinweise.push({ art: 'gross', text: 'Das Wort „I“ (ich) schreibt man immer groß.' });
    REGELN.forEach(([re, hinweis, besser]) => { if (re.test(t)) hinweise.push({ art: 'regel', text: hinweis, besser }); });
    if (t.trim().length > 3 && /^[a-z]/.test(t.trim()) && !/^i(?=[\s',.!?]|$)/.test(t.trim())) hinweise.push({ art: 'gross', text: 'Ein Satz beginnt mit einem Großbuchstaben.' });
    return hinweise;
  },

  // Auftrag an ihren eigenen Claude, zum Kopieren
  auftrag(situation, text) {
    return `Du bist meine freundliche Englischlehrerin. Ich übe Englisch (Niveau A2 bis B1).\nSituation: ${situation}\nMeine Antwort: ${text}\n\nBitte:\n1. Zeige meine Antwort mit Korrekturen.\n2. Erkläre jeden Fehler auf Deutsch in einem Satz.\n3. Gib mir eine natürlichere Version (britisch).\n4. Lobe, was schon gut ist.`;
  }
};
}
