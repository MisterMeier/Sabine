// Kleine Helfer für Bildschirme, Dialoge, Töne und Daten.
'use strict';

// Element bauen, ohne innerHTML (sicher auch für eigene Wörter)
App.h = (tag, attrs, ...kinder) => {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'onclick' || k === 'oninput' || k === 'onchange' || k === 'onsubmit') el[k] = v;
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kinder.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k)));
  return el;
};
const h = App.h;

// replaceChildren/append: leere Stellen (null, false) einfach weglassen, Listen auflösen
for (const name of ['replaceChildren', 'append']) {
  const orig = Element.prototype[name];
  Element.prototype[name] = function (...k) { return orig.apply(this, k.flat(2).filter(x => x != null && x !== false)); };
}

App.knopf = (text, onclick, art = 'zweit', extra = {}) => h('button', Object.assign({ class: 'knopf ' + art, type: 'button', onclick }, extra), text);

App.tipp = text => h('div', { class: 'tipp' }, h('b', null, 'Tipp von ' + App.BEGLEITERIN + ': '), text);

// Rückfrage statt window.confirm: groß, mit Text auf beiden Tasten
App.frage = (text, ja = 'Ja', nein = 'Abbrechen') => new Promise(res => {
  const d = document.getElementById('dialog');
  document.getElementById('dialog-text').textContent = text;
  const kn = document.getElementById('dialog-knoepfe');
  kn.replaceChildren(
    App.knopf(nein, () => { d.hidden = true; res(false); }, 'zweit'),
    App.knopf(ja, () => { d.hidden = true; res(true); }, 'haupt')
  );
  d.hidden = false;
  kn.lastChild.focus();
});
App.hinweis = (text, ok = 'Alles klar') => new Promise(res => {
  const d = document.getElementById('dialog');
  document.getElementById('dialog-text').textContent = text;
  document.getElementById('dialog-knoepfe').replaceChildren(App.knopf(ok, () => { d.hidden = true; res(true); }, 'haupt'));
  d.hidden = false;
});

// Daten-Dateien laden (einmal, dann im Speicher halten)
const cache = {};
App.daten = async name => {
  if (cache[name]) return cache[name];
  const r = await fetch('daten/' + name + '.json');
  if (!r.ok) throw new Error('Datei fehlt: ' + name);
  return (cache[name] = await r.json());
};

// Sanfte Töne (abschaltbar). Kein Ton spielt von selbst, nur nach einer Handlung.
let ac = null;
App.ton = (art = 'gut') => {
  if (!App.S.toene) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const noten = art === 'stempel' ? [523, 659, 784] : art === 'gut' ? [660, 880] : [440];
    noten.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.12;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.4);
    });
  } catch (e) {}
};
App.tonStopp = () => { try { if (ac && ac.state === 'running') ac.suspend(); } catch (e) {} };
App.tonWeiter = () => { try { if (ac && ac.state === 'suspended') ac.resume(); } catch (e) {} };

App.datumDE = iso => { if (!iso) return ''; const [j, m, t] = iso.split('-'); return `${+t}.${+m}.${j}`; };
App.mischen = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Kopfbild für Kacheln: fehlt die Datei, bleibt der Farbverlauf
// Vorhandene Stationsbilder werden mehrfach genutzt
App.BILD_VON = {
  w: {'cafe': 'z01', 'restaurant': 'z05', 'hotel': 'z02', 'flughafen': 'z03', 'schiff': 'z04', 'sightseeing': 'z06', 'einkaufen': 'z07', 'smalltalk': 'z08', 'bar': 'z20', 'gesundheit': 'z09', 'probleme': 'z10', 'verkehr': 'z17', 'notfall': 'z19', 'redewendungen': 'z08'}, l: {'kreuzfahrt': 'z04', 'hafentag': 'z06'}, g: {'bitten': 'z05', 'indirekt': 'z02', 'passiv': 'z13', 'indirekterede': 'z08', 'zukunft': 'z11', 'perfekt': 'z12'} };
App.kopfbild = (pfad, ton = 0) => {
  const m = /bilder\/([wlg])-(.+)\.webp$/.exec(pfad);
  // Pakete von Claude haben kein eigenes Foto: immer dasselbe passende Reisefoto je Paket
  const allg = ['w-verben', 'g-usedto', 'g-gleich', 'w-natur', 'g-relativ', 'start', 'g-thereis'];
  const eigen = m && m[2].startsWith('p-') && allg[[...m[2]].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % allg.length];
  const von = m && (App.BILD_VON[m[1]][m[2]] || eigen || (/^lek-(z\d+)$/.exec(m[2]) || [])[1]);
  return h('span', { class: 'kopfbild ton' + (ton % 5), style: `background-image:url(${von ? 'bilder/' + von + '.webp' : pfad})`, 'aria-hidden': 'true' });
};

// Kleine Zeichnungen (Linien in Messing), als feste Vorlagen im Code
const SYM = {
  weiter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
  flug: '<svg viewBox="0 0 24 24" fill="none" stroke="#e6c68b" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>'
};
const M = '#e6c68b', N = '#0f2438', K = (x, y, w, hh, f = 'none', r = 6, dreh = '') => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${r}" fill="${f}" stroke="${M}" stroke-width="2" ${dreh}/>`;
const W = (x, y, t, f = M, g = 24, s = 'Lora') => `<text x="${x}" y="${y}" fill="${f}" font-family="${s}, serif" font-weight="600" font-size="${g}" text-anchor="middle">${t}</text>`;
const SPIELBILD = {
  memory: K(10, 20, 56, 80) + W(38, 70, '?') + K(76, 20, 56, 80, M) + W(104, 68, 'sea', N, 22) + K(142, 20, 56, 80, M) + W(170, 68, 'Meer', N, 19),
  werkstatt: [...'BEA_H'].map((b, i) => K(6 + i * 40, 40, 34, 44, b === '_' ? 'none' : M) + (b === '_' ? '' : W(23 + i * 40, 71, b, N))).join('') + K(126, 0, 34, 34, M, 6, 'transform="rotate(8 143 17)"') + `<g transform="rotate(8 143 17)">${W(143, 26, 'C', N)}</g>`,
  hoertreffer: `<path d="M62 48h20l26-22v68L82 72H62z" fill="${M}"/><path d="M122 44c9 9 9 23 0 32M136 32c16 16 16 40 0 56" fill="none" stroke="${M}" stroke-width="4" stroke-linecap="round"/>`,
  satzbau: K(4, 18, 44, 36, M) + W(26, 43, 'I', N) + K(54, 18, 70, 36, M) + W(89, 43, 'would', N, 21) + K(130, 18, 70, 36) + K(30, 70, 60, 36) + W(60, 95, 'love', M, 21) + K(98, 70, 80, 36) + W(138, 95, 'coffee', M, 21),
  verben: W(36, 70, 'go', M, 34) + W(102, 70, 'went', M, 34) + W(174, 70, 'gone', M, 34) + `<path d="M16 88h40M66 88h72M136 88h72" stroke="${M}" stroke-width="2" stroke-dasharray="4 6"/>`,
  sudoku: K(48, 6, 108, 108, 'none', 4) + `<path d="M84 6v108M120 6v108M48 42h108M48 78h108" stroke="${M}" stroke-width="2"/>` + W(66, 33, '5') + W(138, 33, '8') + W(102, 69, '3') + W(66, 105, '1') + W(138, 105, '9'),
  minen: [0, 1, 2, 3].map(i => [0, 1, 2].map(j => K(30 + i * 37, 6 + j * 37, 31, 31, (i + j) % 3 ? 'none' : M, 5)).join('')).join('') + `<path d="M77 14v18M77 15l12 5-12 5" stroke="${M}" stroke-width="2.500" fill="${M}"/>` + W(119, 66, '2'),
  solitaer: K(50, 22, 56, 82, N, 6, 'transform="rotate(-14 78 100)"') + K(74, 16, 56, 82, N) + K(98, 22, 56, 82, M, 6, 'transform="rotate(14 126 100)"') + `<g transform="rotate(14 126 100)">${W(126, 74, '♠', N, 36, 'Nunito')}</g>` + W(86, 40, 'K', M, 20),
  zahlen: [['2', 0, 0], ['4', 1, 0], ['8', 0, 1], ['16', 1, 1]].map(([t, x, y]) => K(46 + x * 58, 4 + y * 58, 52, 52, (x + y) % 2 ? M : 'none') + W(72 + x * 58, 39 + y * 58, t, (x + y) % 2 ? N : M, 25)).join('')
};
const zeichnung = (html, klasse) => { const s = h('span', { class: klasse, 'aria-hidden': 'true' }); s.innerHTML = html; return klasse ? s : s.firstChild; };
App.symbol = name => zeichnung(SYM[name], '');
App.spielbild = name => zeichnung(`<svg viewBox="0 0 208 120">${SPIELBILD[name === '2048' ? 'zahlen' : name]}</svg>`, 'spielbild');
