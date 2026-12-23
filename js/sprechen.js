// Hören, Sprechen, Aufnehmen. Robust für iPad und Safari (bestVoice, srListen, Aussprache-Check).
'use strict';

// ---------- Vorlesen ----------
// Beste Gerätestimme wählen: bevorzugt „Premium/Erweitert“, meidet Spaßstimmen.
App.bestVoice = lang => {
  let vs = []; try { vs = speechSynthesis.getVoices(); } catch (e) {}
  const l2 = lang.slice(0, 2), reg = lang.slice(3).toUpperCase();
  const sc = v => {
    const n = v.name || '', L = (v.lang || '').replace('_', '-');
    if (!L.toLowerCase().startsWith(l2)) return -99;
    let x = 0;
    if (L.toUpperCase().endsWith(reg)) x += 4;
    if (/natural|neural|premium|enhanced|erweitert|siri|online/i.test(n)) x += 10;
    if (/google/i.test(n)) x += 3;
    if (/compact|eloquence|espeak|grandma|grandpa|rocko|shelley|sandy|reed|flo|eddy|bad news|bells|bubbles|boing|jester|organ|whisper|zarvox|trinoids|albert|cellos|wobble/i.test(n)) x -= 20;
    return x;
  };
  return vs.map(v => [sc(v), v]).filter(a => a[0] > -50).sort((a, b) => b[0] - a[0]).map(a => a[1])[0] || null;
};
try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; } catch (e) {}

let aktuellesAudio = null;
// Spielt eine Aufnahme (MP3), sonst die Gerätestimme. Nur nach Antippen aufrufen.
App.sprich = (text, { lang = 'en-GB', audio = null, langsam = false } = {}) => new Promise(res => {
  App.leise();
  if (audio) {
    const a = new Audio(audio); aktuellesAudio = a;
    a.playbackRate = langsam ? 0.8 : 1;
    a.onended = () => res(true);
    a.onerror = () => App.sprich(text, { lang, langsam }).then(res);
    a.play().catch(() => App.sprich(text, { lang, langsam }).then(res));
    return;
  }
  try {
    const u = new SpeechSynthesisUtterance(String(text).replace(/…/g, ' ').replace(/[()]/g, ',').replace(/\s*\/\s*/g, ', '));
    u.lang = lang; const v = App.bestVoice(lang); if (v) u.voice = v;
    u.rate = langsam ? 0.75 : 0.95;
    u.onend = () => res(true); u.onerror = () => res(false);
    speechSynthesis.speak(u);
  } catch (e) { res(false); }
});

// Alles anhalten. Läuft noch ein Ton, startet die Erkennung am iPad oft taub.
App.leise = () => {
  try { speechSynthesis.cancel(); } catch (e) {}
  try { if (aktuellesAudio) aktuellesAudio.pause(); } catch (e) {}
};

// ---------- Spracherkennung (robust für iPad/Safari) ----------
let SR_OFF = '';
const nsSR = () => SR_OFF ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);
App.kannErkennen = () => !!nsSR();
const SR_HARD = ['service-not-allowed', 'not-allowed', 'audio-capture', 'network', 'language-not-supported', 'hang', 'start'];

// Safari liefert oft kein Endergebnis, sondern beendet nur. Dann zählt das letzte Zwischenergebnis.
App.hoeren = (lang, done, fail, ms) => {
  const SR = nsSR(); if (!SR) { fail('api'); return null; }
  App.leise();
  const rc = new SR(); rc.lang = lang; rc.interimResults = true; rc.continuous = false; rc.maxAlternatives = 3;
  let alts = [], over = false, err = '', on = false;
  const end = () => {
    if (over) return; over = true; clearTimeout(rc._t); clearTimeout(rc._w);
    if (alts.length) { done(alts); return; }
    if (!on && (!err || err === 'aborted')) err = 'hang';
    if (SR_HARD.includes(err)) SR_OFF = err;
    fail(err || 'no-speech');
  };
  rc.onstart = rc.onaudiostart = () => { on = true; clearTimeout(rc._w); };
  rc.onresult = e => {
    const R = e.results[e.results.length - 1]; if (!R) return;
    const a = [...R].map(x => String(x.transcript || '').trim()).filter(Boolean);
    if (a.length) alts = a;
    if (R.isFinal) { try { rc.stop(); } catch (x) {} end(); }
  };
  rc.onerror = e => {
    err = e.error || 'x';
    if (err === 'no-speech' || err === 'aborted') err = alts.length ? '' : err || 'no-speech';
    if (err === 'not-allowed' || err === 'service-not-allowed' || !alts.length) end();
  };
  rc.onend = end;
  rc.finish = () => { try { rc.stop(); } catch (x) {} clearTimeout(rc._t); rc._t = setTimeout(end, 900); };
  rc.onspeechend = () => { try { rc.stop(); } catch (x) {} };
  try { rc.start(); } catch (e) { SR_OFF = 'start'; fail('start'); return null; }
  rc._w = setTimeout(() => { if (!on && !over) { err = 'hang'; try { rc.abort(); } catch (x) {} end(); } }, 4000);
  rc._t = setTimeout(() => rc.finish(), ms || 7000);
  return rc;
};

// Freundliche Texte, wenn etwas nicht klappt
App.MIC_NO = 'Das iPad lässt die App noch nicht ans Mikrofon. So geht es: 1. Öffne die Einstellungen des iPads. 2. Tippe auf „Safari“ und dann auf „Mikrofon“. 3. Wähle „Erlauben“. Danach die App schließen und neu öffnen.';
App.SR_NO = 'Die automatische Prüfung ist auf diesem iPad ausgeschaltet. Du kannst dich stattdessen selbst aufnehmen und vergleichen. (Einschalten: Einstellungen → Allgemein → Tastatur → „Diktierfunktion aktivieren“.)';
App.srFehler = e => e === 'not-allowed' ? App.MIC_NO
  : e === 'service-not-allowed' ? App.SR_NO
  : ['hang', 'start', 'audio-capture', 'language-not-supported', 'api'].includes(e) ? 'Die automatische Prüfung startet auf diesem Gerät nicht. Du kannst dich stattdessen selbst aufnehmen und vergleichen.'
  : e === 'network' ? 'Die Spracherkennung braucht gerade Internet. Bitte schau, ob das WLAN an ist.'
  : e === 'no-speech' ? 'Ich habe nichts gehört. Tippe auf „Ich spreche“ und sprich gleich los.'
  : 'Das hat gerade nicht geklappt. Versuch es einfach noch einmal.';
App.micFehler = e => {
  const n = String(e && (e.name || e) || '');
  return /NotAllowed|Security|not-allowed/i.test(n) ? App.MIC_NO
    : /NotFound|Overconstrained/i.test(n) ? 'Ich finde kein Mikrofon. Sind Kopfhörer mit Mikrofon richtig eingesteckt?'
    : /NotReadable|Abort/i.test(n) ? 'Das Mikrofon wird gerade von einer anderen App benutzt. Schließe sie und versuch es noch einmal.'
    : 'Die Aufnahme hat nicht geklappt. Versuch es noch einmal.';
};

// ---------- Aussprache prüfen ----------
const levD = (a, b) => {
  const m = a.length, n = b.length; let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = a[i - 1] === b[j - 1] ? p[j - 1] : 1 + Math.min(p[j], c[j - 1], p[j - 1]); p = c; }
  return p[n];
};
const sayNorm = s => String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
// Gleich klingende Schreibweisen zählen gleich
const enLaut = w => w.replace(/(.)\1/g, '$1').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/(ie|ee|ea|y)\b/g, 'i').replace(/(ie|ee|ea)/g, 'i').replace(/([^aeiou])e\b/g, '$1').replace(/gh/g, '').replace(/wh/g, 'w').replace(/kn/g, 'n');
const saySim = (a, b) => { const x = enLaut(a), y = enLaut(b); return 1 - levD(x, y) / Math.max(x.length, y.length, 1); };
const enLong = t => String(t).replace(/[’]/g, "'").replace(/\b(I)'m\b/gi, '$1 am').replace(/\bcan't\b/gi, 'cannot').replace(/\bwon't\b/gi, 'will not').replace(/n't\b/gi, ' not').replace(/'re\b/gi, ' are').replace(/'ve\b/gi, ' have').replace(/'ll\b/gi, ' will').replace(/'d\b/gi, ' would').replace(/\b(it|that|what|there|he|she)'s\b/gi, '$1 is');
const zahlen = { '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten' };

// Ergebnis: level gut / fast / nochmal, dazu fehlende Wörter
App.ausspracheCheck = (ziel, gehoert) => {
  const T = sayNorm(enLong(ziel)), H = sayNorm(enLong(gehoert)).split(' ').map(w => zahlen[w] || w).join(' ');
  if (T === H) return { level: 'gut', score: 1, fehlt: [] };
  const tw = T.split(' '), hw = H.split(' ').filter(Boolean), used = [];
  const sims = tw.map(t => {
    let bi = -1, bs = -1;
    hw.forEach((x, j) => { if (used[j]) return; const s = saySim(t, x); if (s > bs) { bs = s; bi = j; } });
    if (bi >= 0 && bs >= 0.6) { used[bi] = 1; return bs; }
    return 0;
  });
  const orig = String(enLong(ziel)).replace(/[^\p{L}0-9\s]/gu, ' ').split(/\s+/).filter(Boolean);
  const fehlt = tw.map((x, i) => sims[i] ? null : (orig.length === tw.length ? orig[i] : x)).filter(Boolean);
  const score = sims.reduce((a, b) => a + b, 0) / tw.length;
  const level = score >= 0.85 ? 'gut' : score >= 0.55 ? 'fast' : 'nochmal';
  return { level, score, fehlt };
};
// Beste von mehreren Erkennungs-Vorschlägen nehmen
App.ausspracheBeste = (ziel, alts) => alts.map(a => Object.assign(App.ausspracheCheck(ziel, a), { gehoert: a })).sort((a, b) => b.score - a.score)[0];

App.rueckmeldung = r => r.level === 'gut' ? 'Sehr gut! Das klang richtig.'
  : r.level === 'fast' ? 'Fast! Hör es dir noch einmal an und probier es noch mal.' + (r.fehlt.length ? ' Achte auf: ' + r.fehlt.slice(0, 3).join(', ') + '.' : '')
  : 'Hör es dir noch einmal in Ruhe an, am besten langsam, und sprich dann mit.';

// ---------- Selbst aufnehmen (wenn die Erkennung nicht geht) ----------
App.aufnahme = {
  rec: null, teile: [], url: null,
  kann: () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder),
  async start() {
    App.leise();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const typ = ['audio/mp4', 'audio/webm', ''].find(t => !t || (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)));
    this.rec = new MediaRecorder(stream, typ ? { mimeType: typ } : undefined);
    this.teile = [];
    this.rec.ondataavailable = e => { if (e.data && e.data.size) this.teile.push(e.data); };
    this.rec.start();
  },
  stopp() {
    return new Promise(res => {
      if (!this.rec) return res(null);
      this.rec.onstop = () => {
        this.rec.stream.getTracks().forEach(t => t.stop());
        if (this.url) URL.revokeObjectURL(this.url);
        const blob = new Blob(this.teile, { type: this.rec.mimeType || 'audio/mp4' });
        this.url = URL.createObjectURL(blob); this.rec = null; res(this.url);
      };
      this.rec.stop();
    });
  }
};
