// Klassiker: Sudoku, Minensuche, Solitär, 2048. Kein Zeitdruck, nichts wird gewertet, nichts wird gespeichert.
'use strict';
{
const h = App.h;
const LISTE = [
  ['sudoku', 'Sudoku', 'Zahlen von 1 bis 9 eintragen'],
  ['minen', 'Minensuche', 'Felder aufdecken, Minen meiden'],
  ['solitaer', 'Solitär', 'Karten nach Farbe ordnen'],
  ['2048', '2048', 'Gleiche Zahlen zusammenschieben']
];
const mischen = App.mischen;
const zufall = n => Math.floor(Math.random() * n);

App.zeigeKlassiker = el => el.replaceChildren(
  App.tipp('Spiele zum Entspannen. Hier gibt es keine Zeit und keine Punkte.'),
  h('div', { class: 'gitter' }, LISTE.map(([k, t, u]) =>
    h('a', { class: 'kachel klick bildkachel', href: '#klassiker/' + k }, App.spielbild(k), h('div', { class: 'bk-text' }, h('h3', null, t), h('p', { class: 'leise', style: 'margin:0' }, u))))),
  h('div', { class: 'reihe', style: 'margin-top:24px' }, h('a', { class: 'knopf zweit', href: '#spiele' }, 'Zu den Englisch-Spielen')));

App.zeigeKlassikerSpiel = (el, key) => {
  const f = { sudoku, minen, solitaer, '2048': zwei048 }[key];
  if (!f) { location.hash = 'klassiker'; return; }
  const box = h('div', { class: 'kl' });
  el.replaceChildren(box);
  f(box);
};

const leiste = (...k) => h('div', { class: 'kl-leiste' }, k);
const knopf = (t, fn, art = 'zweit', extra) => App.knopf(t, fn, art, extra);
const meldung = (t, ok) => h('p', { class: 'kl-meldung' + (ok ? ' gut' : ''), 'aria-live': 'polite' }, t);

/* ---------------- Sudoku ---------------- */
function sudoku(box) {
  const zeilen = (g, i) => { const r = Math.floor(i / 9), c = i % 9, out = [];
    for (let k = 0; k < 9; k++) { out.push(r * 9 + k, k * 9 + c); }
    const br = r - r % 3, bc = c - c % 3;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) out.push((br + a) * 9 + bc + b);
    return out; };
  const nachbarn = Array.from({ length: 81 }, (_, i) => [...new Set(zeilen(null, i))].filter(x => x !== i));
  const moeglich = (g, i) => { const s = new Set(nachbarn[i].map(x => g[x])); return [1,2,3,4,5,6,7,8,9].filter(n => !s.has(n)); };
  function waehle(g) { let best = -1, bm = null; for (let i = 0; i < 81; i++) if (!g[i]) { const m = moeglich(g, i); if (!bm || m.length < bm.length) { best = i; bm = m; if (m.length <= 1) break; } } return [best, bm]; }
  function fuelle(g) { const [i, m] = waehle(g); if (i < 0) return true; for (const v of mischen(m)) { g[i] = v; if (fuelle(g)) return true; } g[i] = 0; return false; }
  function zaehle(g, grenze) { const [i, m] = waehle(g); if (i < 0) return 1; let n = 0; for (const v of m) { g[i] = v; n += zaehle(g, grenze - n); if (n >= grenze) break; } g[i] = 0; return n; }
  function neu(luecken) {
    const voll = Array(81).fill(0); fuelle(voll);
    const g = voll.slice();
    for (const i of mischen([...Array(81).keys()])) {
      if (g.filter(x => !x).length >= luecken) break;
      const alt = g[i]; g[i] = 0;
      if (zaehle(g.slice(), 2) !== 1) g[i] = alt;
    }
    return { voll, start: g };
  }
  let S, wahl = null, stufe = 42, msg = '';
  function los() { S = neu(stufe); S.g = S.start.slice(); wahl = null; msg = ''; zeichne(); }
  const fehler = i => S.g[i] && S.g[i] !== S.voll[i];
  function setze(n) {
    if (wahl == null || S.start[wahl]) return;
    S.g[wahl] = n; msg = '';
    if (S.g.every((v, i) => v === S.voll[i])) msg = 'Geschafft! Das Rätsel ist gelöst.';
    zeichne();
  }
  function zeichne() {
    const fertig = S.g.every((v, i) => v === S.voll[i]);
    const gleich = wahl != null && S.g[wahl] ? S.g[wahl] : 0;
    const brett = h('div', { class: 'su-brett', role: 'grid' }, S.g.map((v, i) => {
      const r = Math.floor(i / 9), c = i % 9;
      const cls = ['su-z', S.start[i] ? 'fest' : '', i === wahl ? 'ausgew' : '', gleich && v === gleich && i !== wahl ? 'gleich' : '', fehler(i) ? 'fehl' : '', c % 3 === 2 && c < 8 ? 'rr' : '', r % 3 === 2 && r < 8 ? 'ru' : ''].join(' ');
      return h('button', { class: cls, type: 'button', 'aria-label': `Zeile ${r + 1}, Spalte ${c + 1}` + (v ? ', ' + v : ', leer'), onclick: () => { wahl = i; zeichne(); } }, v || '');
    }));
    const ziffern = h('div', { class: 'su-ziffern' }, [1,2,3,4,5,6,7,8,9].map(n => h('button', { class: 'knopf zweit', type: 'button', onclick: () => setze(n) }, String(n))));
    box.replaceChildren(
      leiste(knopf('Neues Rätsel', () => los(), 'haupt'),
        knopf(stufe === 42 ? 'Stufe: leicht' : 'Stufe: mittel', () => { stufe = stufe === 42 ? 50 : 42; los(); }),
        knopf('Feld löschen', () => { if (wahl != null && !S.start[wahl]) { S.g[wahl] = 0; zeichne(); } }),
        knopf('Tipp für dieses Feld', () => { if (wahl != null && !S.start[wahl]) { S.g[wahl] = S.voll[wahl]; msg = ''; zeichne(); } else msg = 'Tippe zuerst ein leeres Feld an.', zeichne(); })),
      h('div', { class: 'su-feld' }, brett, ziffern),
      meldung(msg || (fertig ? '' : 'Tippe ein Feld an, dann eine Zahl. Gelb markierte Zahlen passen noch nicht.'), fertig));
  }
  los();
}

/* ---------------- Minensuche ---------------- */
function minen(box) {
  const B = 9, H = 9, M = 10;
  let f, offen, flagge, vorbei, gewonnen, modus = 'auf', erster;
  const nb = i => { const r = Math.floor(i / B), c = i % B, o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const rr = r + a, cc = c + b; if (rr >= 0 && rr < H && cc >= 0 && cc < B) o.push(rr * B + cc); } return o; };
  function los() { f = Array(B * H).fill(0); offen = Array(B * H).fill(false); flagge = Array(B * H).fill(false); vorbei = gewonnen = false; erster = true; zeichne(); }
  function verteile(sicher) {
    const frei = [...Array(B * H).keys()].filter(i => i !== sicher && !nb(sicher).includes(i));
    mischen(frei).slice(0, M).forEach(i => f[i] = -1);
    for (let i = 0; i < B * H; i++) if (f[i] !== -1) f[i] = nb(i).filter(x => f[x] === -1).length;
  }
  function auf(i) {
    if (offen[i] || flagge[i]) return;
    offen[i] = true;
    if (f[i] === 0) nb(i).forEach(auf);
  }
  function tipp(i) {
    if (vorbei || gewonnen) return;
    if (modus === 'flagge') { if (!offen[i]) flagge[i] = !flagge[i]; zeichne(); return; }
    if (flagge[i] || offen[i]) return;
    if (erster) { verteile(i); erster = false; }
    if (f[i] === -1) { vorbei = true; offen = offen.map(() => true); }
    else { auf(i); if (offen.filter(Boolean).length === B * H - M) gewonnen = true; }
    zeichne();
  }
  function zeichne() {
    const brett = h('div', { class: 'mi-brett', style: `--b:${B}` }, f.map((v, i) => {
      const o = offen[i];
      const inh = o ? (v === -1 ? '✹' : v || '') : flagge[i] ? '⚑' : '';
      return h('button', { class: `mi-z ${o ? 'offen' : ''} ${o && v > 0 ? 'n' + v : ''} ${o && v === -1 ? 'mine' : ''}`, type: 'button', disabled: o && !vorbei ? true : null, 'aria-label': o ? (v === -1 ? 'Mine' : v ? v + ' Minen in der Nähe' : 'leer') : flagge[i] ? 'Fahne' : 'verdeckt', onclick: () => tipp(i) }, inh);
    }));
    const frei = M - flagge.filter(Boolean).length;
    box.replaceChildren(
      leiste(knopf('Neues Spiel', () => los(), 'haupt'),
        knopf('Aufdecken', () => { modus = 'auf'; zeichne(); }, modus === 'auf' ? 'haupt' : 'zweit', { 'aria-pressed': String(modus === 'auf') }),
        knopf('Fahne setzen', () => { modus = 'flagge'; zeichne(); }, modus === 'flagge' ? 'haupt' : 'zweit', { 'aria-pressed': String(modus === 'flagge') })),
      h('p', { class: 'leise' }, `${M} Minen im Feld · noch ${frei} Fahnen übrig`),
      brett,
      meldung(gewonnen ? 'Geschafft! Alle sicheren Felder sind offen.' : vorbei ? 'Das war eine Mine. Macht nichts, probier es noch mal.' : 'Die Zahl sagt, wie viele Minen direkt neben dem Feld liegen. Dein erster Tipp ist immer sicher.', gewonnen));
  }
  los();
}

/* ---------------- Solitär (Klondike, eine Karte ziehen) ---------------- */
function solitaer(box) {
  const FARBE = ['♠', '♥', '♦', '♣'], ROT = s => s === 1 || s === 2;
  const RANG = r => ({ 1: 'A', 11: 'B', 12: 'D', 13: 'K' }[r] || String(r));
  let G, auswahl = null, verlauf = [], msg = '';
  function los() {
    const k = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) k.push({ s, r, auf: false });
    const m = mischen(k), T = [];
    for (let c = 0; c < 7; c++) { const sp = m.splice(0, c + 1); sp[c].auf = true; T.push(sp); }
    G = { T, stock: m, waste: [], F: [[], [], [], []] }; auswahl = null; verlauf = []; msg = ''; zeichne();
  }
  const sichern = () => { verlauf.push(JSON.stringify(G)); if (verlauf.length > 200) verlauf.shift(); };
  const kannFund = (k, F) => k.r === (F.length ? F[F.length - 1].r + 1 : 1) && (!F.length || F[0].s === k.s);
  const kannSpalte = (k, sp) => !sp.length ? k.r === 13 : (() => { const o = sp[sp.length - 1]; return o.auf && ROT(o.s) !== ROT(k.s) && o.r === k.r + 1; })();
  function karten(a) { if (a.t === 'w') return G.waste.slice(-1); if (a.t === 'f') return G.F[a.i].slice(-1); return G.T[a.i].slice(a.j); }
  function entnehmen(a) { const k = karten(a); if (a.t === 'w') G.waste.pop(); else if (a.t === 'f') G.F[a.i].pop(); else { G.T[a.i].splice(a.j); const sp = G.T[a.i]; if (sp.length) sp[sp.length - 1].auf = true; } return k; }
  function zug(ziel) {
    const k = karten(auswahl); if (!k.length) return false;
    if (ziel.t === 'f') { if (k.length !== 1 || !kannFund(k[0], G.F[ziel.i])) return false; sichern(); entnehmen(auswahl); G.F[ziel.i].push(k[0]); }
    else { if (!kannSpalte(k[0], G.T[ziel.i]) || (auswahl.t === 't' && auswahl.i === ziel.i)) return false; sichern(); entnehmen(auswahl); G.T[ziel.i].push(...k); }
    return true;
  }
  function antippen(a) {
    msg = '';
    if (auswahl) {
      if (a.t === 'f' || a.t === 't') { if (zug(a)) { auswahl = null; zeichne(); return; } }
    }
    // neue Auswahl (nur offene Karten)
    if (a.t === 't') { const sp = G.T[a.i]; if (!sp.length || a.j == null || !sp[a.j].auf) { if (auswahl) msg = 'Dieser Zug geht nicht. Wähle eine andere Karte oder einen anderen Platz.'; auswahl = null; zeichne(); return; } }
    if (a.t === 'w' && !G.waste.length) { auswahl = null; zeichne(); return; }
    if (a.t === 'f' && !G.F[a.i].length) { if (auswahl) msg = 'Dort darf nur ein Ass beginnen.'; auswahl = null; zeichne(); return; }
    if (auswahl && JSON.stringify(auswahl) === JSON.stringify(a)) auswahl = null;
    else { if (auswahl) msg = 'Dieser Zug geht nicht.'; auswahl = a; }
    zeichne();
  }
  function ziehen() {
    sichern(); auswahl = null; msg = '';
    if (G.stock.length) { const k = G.stock.pop(); k.auf = true; G.waste.push(k); }
    else { G.stock = G.waste.reverse().map(k => ({ ...k, auf: false })); G.waste = []; }
    zeichne();
  }
  function hoch() { // Auswahl nach oben legen
    if (!auswahl) return;
    for (let i = 0; i < 4; i++) if (zug({ t: 'f', i })) { auswahl = null; zeichne(); return; }
    msg = 'Diese Karte kann noch nicht nach oben.'; zeichne();
  }
  const karte = (k, extra = {}) => h('button', { type: 'button', class: `so-k ${k.auf ? 'auf' : 'zu'} ${ROT(k.s) ? 'rot' : ''} ${extra.sel ? 'sel' : ''}`, 'aria-label': k.auf ? `${RANG(k.r)} ${['Pik', 'Herz', 'Karo', 'Kreuz'][k.s]}` : 'verdeckte Karte', style: extra.style, onclick: extra.onclick }, k.auf ? h('span', null, RANG(k.r) + FARBE[k.s]) : '');
  function zeichne() {
    const sel = (a) => auswahl && auswahl.t === a.t && auswahl.i === a.i && (a.t !== 't' || a.j >= auswahl.j) && (a.t !== 'f' || true);
    const gewonnen = G.F.every(f => f.length === 13);
    const oben = h('div', { class: 'so-oben' },
      h('div', { class: 'so-reihe' },
        G.stock.length ? h('button', { type: 'button', class: 'so-k zu stapel', 'aria-label': 'Karte ziehen', onclick: ziehen }, String(G.stock.length)) : h('button', { type: 'button', class: 'so-platz', 'aria-label': 'Stapel neu mischen', onclick: ziehen }, G.waste.length ? '↻' : ''),
        G.waste.length ? karte(G.waste[G.waste.length - 1], { sel: auswahl && auswahl.t === 'w', onclick: () => antippen({ t: 'w' }) }) : h('div', { class: 'so-platz leer' })),
      h('div', { class: 'so-reihe' }, G.F.map((fd, i) => fd.length ? karte(fd[fd.length - 1], { sel: auswahl && auswahl.t === 'f' && auswahl.i === i, onclick: () => antippen({ t: 'f', i }) }) : h('button', { type: 'button', class: 'so-platz', 'aria-label': 'Ablage', onclick: () => antippen({ t: 'f', i }) }, 'A'))));
    const unten = h('div', { class: 'so-unten' }, G.T.map((sp, i) => h('div', { class: 'so-spalte' },
      sp.length ? sp.map((k, j) => karte(k, { style: `top:${sp.slice(0, j).reduce((s, x) => s + (x.auf ? 40 : 14), 0)}px`, sel: auswahl && auswahl.t === 't' && auswahl.i === i && j >= auswahl.j, onclick: () => antippen({ t: 't', i, j }) }))
        : h('button', { type: 'button', class: 'so-platz', 'aria-label': 'Leere Spalte', onclick: () => antippen({ t: 't', i, j: null }) }, 'K'),
      h('div', { class: 'so-hoehe', style: `height:${sp.reduce((s, x) => s + (x.auf ? 40 : 14), 0) + 96}px` }))));
    box.replaceChildren(
      leiste(knopf('Neues Spiel', () => los(), 'haupt'),
        knopf('Zug zurück', () => { if (verlauf.length) { G = JSON.parse(verlauf.pop()); auswahl = null; msg = ''; zeichne(); } }, 'zweit', { disabled: verlauf.length ? null : true }),
        knopf('Nach oben legen', hoch, 'zweit', { disabled: auswahl ? null : true })),
      oben, unten,
      meldung(gewonnen ? 'Geschafft! Alle Karten liegen oben.' : msg || 'Tippe eine Karte an, dann den Platz, wohin sie soll. Karte ziehen: Stapel links oben.', gewonnen));
  }
  los();
}

/* ---------------- 2048 ---------------- */
function zwei048(box) {
  let g, punkte, msg = '';
  const leer = () => Array.from({ length: 4 }, () => Array(4).fill(0));
  function neueKachel() { const fr = []; g.forEach((z, r) => z.forEach((v, c) => !v && fr.push([r, c]))); if (!fr.length) return; const [r, c] = fr[zufall(fr.length)]; g[r][c] = Math.random() < .9 ? 2 : 4; }
  function los() { g = leer(); punkte = 0; msg = ''; neueKachel(); neueKachel(); zeichne(); }
  const zeile = z => { const a = z.filter(Boolean), o = []; for (let i = 0; i < a.length; i++) { if (a[i] === a[i + 1]) { o.push(a[i] * 2); punkte += a[i] * 2; i++; } else o.push(a[i]); } while (o.length < 4) o.push(0); return o; };
  function dreh(m) { return m[0].map((_, c) => m.map(r => r[c]).reverse()); }
  function schiebe(richtung) { // 0 links, 1 oben, 2 rechts, 3 unten
    let m = g.map(r => r.slice()), n = [0, 3, 2, 1][richtung];
    for (let i = 0; i < n; i++) m = dreh(m);
    m = m.map(zeile);
    for (let i = 0; i < (4 - n) % 4; i++) m = dreh(m);
    return m;
  }
  function zug(d) {
    const m = schiebe(d);
    if (JSON.stringify(m) === JSON.stringify(g)) return;
    g = m; neueKachel();
    msg = g.flat().includes(2048) ? 'Du hast 2048 erreicht! Spiel gern weiter.' : [0, 1, 2, 3].every(x => JSON.stringify(schiebe(x)) === JSON.stringify(g)) ? 'Keine Züge mehr. Probier es gern noch mal.' : '';
    zeichne();
  }
  function zeichne() {
    box.replaceChildren(
      leiste(knopf('Neues Spiel', () => los(), 'haupt'), h('span', { class: 'status' }, 'Summe: ' + punkte)),
      h('div', { class: 'zw-brett', tabindex: '0', 'aria-label': '2048 Spielfeld' }, g.flat().map(v => h('div', { class: 'zw-k w' + Math.min(v, 4096) }, v || ''))),
      h('div', { class: 'zw-pfeile' },
        knopf('↑ Hoch', () => zug(1), 'zweit'),
        h('div', { class: 'zw-mitte' }, knopf('← Links', () => zug(0), 'zweit'), knopf('Rechts →', () => zug(2), 'zweit')),
        knopf('↓ Runter', () => zug(3), 'zweit')),
      meldung(msg || 'Schiebe die Zahlen. Wenn zwei gleiche zusammenstoßen, werden sie zu einer. Du kannst auch wischen oder die Pfeiltasten nehmen.', msg.startsWith('Du hast')));
    const b = box.querySelector('.zw-brett');
    let x0, y0;
    b.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    b.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return; zug(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : (dy < 0 ? 1 : 3)); }, { passive: true });
  }
  const taste = e => { if (!document.body.contains(box)) { document.removeEventListener('keydown', taste); return; } const d = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 }[e.key]; if (d != null) { e.preventDefault(); zug(d); } };
  document.addEventListener('keydown', taste);
  los();
}
}
