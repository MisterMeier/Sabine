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
  const von = m && (App.BILD_VON[m[1]][m[2]] || (/^lek-(z\d+)$/.exec(m[2]) || [])[1]);
  return h('span', { class: 'kopfbild ton' + (ton % 5), style: `background-image:url(${von ? 'bilder/' + von + '.webp' : pfad})`, 'aria-hidden': 'true' });
};
