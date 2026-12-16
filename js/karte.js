// Meine Weltkarte: Flüge als Bögen, besuchte Länder leuchten. Sabine trägt selbst ein. Offline, ohne Server.
// Daten: daten/welt.json (Natural Earth), daten/flughaefen.json (OurAirports), beide gemeinfrei.
'use strict';
{
const h = App.h;
const ERDUMFANG = 40075;

// Deutsche Stadtnamen, damit die Suche „München“ oder „Kairo“ versteht
const ALIAS = {
  muenchen: 'munich', koeln: 'cologne', nuernberg: 'nuremberg', wien: 'vienna', zuerich: 'zurich', genf: 'geneva',
  rom: 'rome', mailand: 'milan', venedig: 'venice', neapel: 'naples', florenz: 'florence', lissabon: 'lisbon',
  kopenhagen: 'copenhagen', prag: 'prague', warschau: 'warsaw', athen: 'athens', kairo: 'cairo', moskau: 'moscow',
  bruessel: 'brussels', sevilla: 'seville', teneriffa: 'tenerife', mallorca: 'palma de mallorca', kreta: 'heraklion',
  rhodos: 'rhodes', korfu: 'corfu', zypern: 'larnaca', peking: 'beijing', neu: 'new', 'new york': 'new york',
  kapstadt: 'cape town', tokio: 'tokyo', singapur: 'singapore', mauritius: 'plaine magnien', malediven: 'male',
  kanaren: 'las palmas', 'gran canaria': 'las palmas', 'la palma': 'santa cruz de la palma', marrakesch: 'marrakech'
};
const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

let D = null;   // geladene Kartendaten
App.karteDaten = async () => {
  if (D) return D;
  const [welt, fl] = await Promise.all([App.daten('welt'), App.daten('flughaefen')]);
  const nachCode = {};
  const liste = fl.flughaefen.map(([iata, name, stadt, land, lat, lon, gr]) => {
    const a = { iata, name, stadt, land, lat, lon, gr, landName: fl.laenderNamen[land] || land };
    a.such = norm([iata, stadt, name, a.landName].join(' '));
    nachCode[iata] = a; return a;
  });
  return (D = { laender: welt.laender, namen: fl.laenderNamen, liste, nachCode });
};

// Einmalig: Flüge übernehmen, die vorab eingetragen wurden
App.vorabLaden = async () => {
  if (App.S.vorabGeladen) return;
  try {
    const v = await App.daten('vorab');
    App.S.fluege = App.S.fluege || []; App.S.laender = App.S.laender || [];
    (v.fluege || []).forEach(([von, nach, jahr, rueck]) => App.S.fluege.push({ id: App.id(), von, nach, jahr, rueck: rueck !== false }));
    (v.laender || []).forEach(l => { if (!App.S.laender.includes(l)) App.S.laender.push(l); });
    App.S.vorabGeladen = true; App.speichern();
  } catch (e) {}
};

// ---------- Rechnen ----------
const rad = d => d * Math.PI / 180;
const km = (a, b) => {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
};
// Projektion „Natural Earth“: ruhig und vertraut, ohne verzerrte Pole
const proj = (lon, lat) => {
  const l = rad(lon), p = rad(lat), p2 = p * p, p4 = p2 * p2;
  return [l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4))),
    p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))];
};
// Großkreis zwischen zwei Flughäfen (so fliegen Flugzeuge wirklich)
const bogen = (a, b, n = 64) => {
  const v = p => [Math.cos(rad(p.lat)) * Math.cos(rad(p.lon)), Math.cos(rad(p.lat)) * Math.sin(rad(p.lon)), Math.sin(rad(p.lat))];
  const A = v(a), B = v(b), w = Math.acos(Math.min(1, Math.max(-1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
  if (w < 1e-6) return [[a.lon, a.lat]];
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w);
    const x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2];
    pts.push([Math.atan2(y, x) * 180 / Math.PI, Math.atan2(z, Math.hypot(x, y)) * 180 / Math.PI]);
  }
  return pts;
};

App.reiseZahlen = () => {
  const F = App.S.fluege || [], besucht = new Set(App.S.laender || []);
  let summe = 0, anzahl = 0;
  F.forEach(f => {
    const a = D.nachCode[f.von], b = D.nachCode[f.nach]; if (!a || !b) return;
    const k = km(a, b) * (f.rueck ? 2 : 1); summe += k; anzahl += f.rueck ? 2 : 1;
    besucht.add(a.land); besucht.add(b.land);
  });
  (App.S.reisen || []).forEach(r => { if (r.von <= App.todayISO()) besucht.add(r.land); });
  return { anzahl, km: Math.round(summe), besucht, runden: summe / ERDUMFANG };
};
const zahl = n => n.toLocaleString('de-DE');

// ---------- Zeichnen ----------
const FARBE = { meer: '#0a1b2a', land: '#1c3346', rand: '#2d4a60', besucht: '#2f7d8a', besuchtRand: '#5fb3bf', bogen: '#ffc94d', punkt: '#ffffff' };

function karteZeichnen(canvas, sicht) {
  const ctx = canvas.getContext('2d'), dpr = window.devicePixelRatio || 1;
  const W = canvas.clientWidth, H = canvas.clientHeight;
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const s = sicht.zoom * W / 5.6;   // 5.6 ≈ Breite der Welt in dieser Projektion
  const P = (lon, lat) => { const [x, y] = proj(lon, lat); return [W / 2 + (x - sicht.x) * s, H / 2 - (y - sicht.y) * s]; };
  const { besucht } = App.reiseZahlen();

  ctx.fillStyle = FARBE.meer; ctx.fillRect(0, 0, W, H);
  ctx.lineJoin = 'round';
  const klein = [];
  D.laender.forEach(l => {
    const an = besucht.has(l.id);
    ctx.beginPath();
    l.r.forEach(r => { for (let i = 0; i < r.length; i += 2) { const [x, y] = P(r[i] / 100, r[i + 1] / 100); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); });
    ctx.fillStyle = an ? FARBE.besucht : FARBE.land; ctx.fill();
    ctx.strokeStyle = an ? FARBE.besuchtRand : FARBE.rand; ctx.lineWidth = an ? 1.2 : 0.6; ctx.stroke();
    // Kleine Inselstaaten (Malta, Malediven …) sind sonst kaum zu sehen: Kreis drumherum
    if (an) {
      if (!l.box) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; l.r.forEach(r => { for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } }); l.box = [x0, y0, x1, y1]; }
      const [x0, y0, x1, y1] = l.box, [ax, ay] = P(x0 / 100, y0 / 100), [bx, by] = P(x1 / 100, y1 / 100);
      if ((x1 - x0) * (y1 - y0) < 100000 && Math.abs(bx - ax) < 30) { klein.push(P((x0 + x1) / 200, (y0 + y1) / 200)); }
    }
  });
  klein.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.strokeStyle = FARBE.besuchtRand; ctx.lineWidth = 2.5; ctx.stroke(); });

  const orte = new Map();
  ctx.save();
  ctx.strokeStyle = FARBE.bogen; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255,201,77,.8)'; ctx.shadowBlur = 8;
  (App.S.fluege || []).forEach(f => {
    const a = D.nachCode[f.von], b = D.nachCode[f.nach]; if (!a || !b) return;
    orte.set(a.iata, a); orte.set(b.iata, b);
    ctx.beginPath(); let vor = null;
    bogen(a, b).forEach(([lon, lat]) => {
      const [x, y] = P(lon, lat);
      if (vor && Math.abs(x - vor[0]) > W * sicht.zoom / 2) ctx.moveTo(x, y); else if (vor) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      vor = [x, y];
    });
    ctx.stroke();
  });
  ctx.restore();

  ctx.font = `700 ${Math.round(13 + sicht.zoom)}px -apple-system, system-ui, sans-serif`;
  orte.forEach(o => {
    const [x, y] = P(o.lon, o.lat);
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fillStyle = FARBE.punkt; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = FARBE.bogen; ctx.stroke();
    if (sicht.zoom >= 1.5) { ctx.fillStyle = '#ffffff'; ctx.fillText(o.iata, x + 8, y - 6); }
  });
}

// Ausschnitte zum Antippen (Wischen und Zwei-Finger-Zoom gehen auch, sind aber nie nötig)
const AUSSCHNITTE = { welt: { x: 0.25, y: 0.2, zoom: 1 }, europa: { lon: 15, lat: 48, zoom: 4.2 }, mittelmeer: { lon: 22, lat: 35, zoom: 4.5 } };
const ausschnitt = name => {
  const a = AUSSCHNITTE[name]; if (a.lon == null) return Object.assign({}, a);
  const [x, y] = proj(a.lon, a.lat); return { x, y, zoom: a.zoom };
};

function bedienbar(canvas, sicht, neu) {
  const zeiger = new Map(); let start = null;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); zeiger.set(e.pointerId, [e.clientX, e.clientY]); start = null; });
  canvas.addEventListener('pointermove', e => {
    if (!zeiger.has(e.pointerId)) return;
    const alt = zeiger.get(e.pointerId); zeiger.set(e.pointerId, [e.clientX, e.clientY]);
    const s = sicht.zoom * canvas.clientWidth / 5.6;
    if (zeiger.size === 1) { sicht.x -= (e.clientX - alt[0]) / s; sicht.y += (e.clientY - alt[1]) / s; }
    else if (zeiger.size === 2) {
      const [p, q] = [...zeiger.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (start) sicht.zoom = Math.min(30, Math.max(0.8, sicht.zoom * d / start)); start = d;
    }
    neu();
  });
  const los = e => { zeiger.delete(e.pointerId); start = null; };
  canvas.addEventListener('pointerup', los); canvas.addEventListener('pointercancel', los);
  canvas.addEventListener('wheel', e => { e.preventDefault(); sicht.zoom = Math.min(30, Math.max(0.8, sicht.zoom * (e.deltaY < 0 ? 1.15 : 0.87))); neu(); }, { passive: false });
}

// ---------- Bildschirm: Karte ----------
App.zeigeKarte = async el => {
  el.replaceChildren(h('p', { class: 'leise' }, 'Die Karte wird geladen …'));
  await App.karteDaten(); await App.vorabLaden();
  const z = App.reiseZahlen();
  const sicht = ausschnitt('welt');
  const canvas = h('canvas', { class: 'weltkarte', role: 'img', 'aria-label': `Weltkarte mit ${z.anzahl} Flügen und ${z.besucht.size} Ländern` });
  const neu = () => requestAnimationFrame(() => karteZeichnen(canvas, sicht));
  const zoom = f => { sicht.zoom = Math.min(30, Math.max(0.8, sicht.zoom * f)); neu(); };
  const zu = name => { Object.assign(sicht, ausschnitt(name)); neu(); };

  const fluege = (App.S.fluege || []).slice().sort((a, b) => (b.jahr || 0) - (a.jahr || 0));
  const flugZeile = f => {
    const a = D.nachCode[f.von], b = D.nachCode[f.nach];
    if (!a || !b) return null;
    return h('li', null,
      h('div', { class: 'txt' }, h('b', null, `${a.stadt} → ${b.stadt}`), h('br'),
        h('span', { class: 'leise' }, `${f.jahr || ''}${f.rueck ? ' · mit Rückflug' : ''} · ${zahl(Math.round(km(a, b)))} km`)),
      App.knopf('Löschen', async () => {
        if (!await App.frage(`Flug ${a.stadt} → ${b.stadt} löschen?`, 'Ja, löschen')) return;
        App.S.fluege = App.S.fluege.filter(x => x.id !== f.id); App.speichern(); App.zeigeKarte(el);
      }, 'leise'));
  };

  el.replaceChildren(
    App.kartenReiter('karte'),
    h('div', { class: 'zahlen' },
      h('div', null, h('b', null, zahl(z.anzahl)), h('span', null, z.anzahl === 1 ? 'Flug' : 'Flüge')),
      h('div', null, h('b', null, zahl(z.km)), h('span', null, 'Kilometer')),
      h('div', null, h('b', null, zahl(z.besucht.size)), h('span', null, z.besucht.size === 1 ? 'Land' : 'Länder')),
      h('div', null, h('b', null, z.runden.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + '×'), h('span', null, 'um die Welt'))),
    h('div', { class: 'karten-rahmen' }, canvas),
    h('div', { class: 'reihe', style: 'margin:16px 0 28px' },
      App.knopf('Ganze Welt', () => zu('welt')), App.knopf('Europa', () => zu('europa')), App.knopf('Mittelmeer', () => zu('mittelmeer')),
      App.knopf('＋ Näher', () => zoom(1.6)), App.knopf('− Weiter weg', () => zoom(1 / 1.6))),
    h('div', { class: 'reihe', style: 'margin-bottom:28px' }, h('a', { class: 'knopf haupt', href: '#karte/neu' }, 'Flug oder Land eintragen')),
    h('h2', null, 'Meine Flüge'),
    fluege.length ? h('ul', { class: 'liste' }, fluege.map(flugZeile)) : h('p', { class: 'leise' }, 'Noch keine Flüge. Trag deinen ersten Flug ein, dann erscheint er als Bogen auf der Karte.'),
    (App.S.laender || []).length ? h('div', null, h('h2', { style: 'margin-top:28px' }, 'Länder ohne Flug'),
      h('ul', { class: 'liste' }, App.S.laender.map(l => h('li', null, h('div', { class: 'txt' }, D.namen[l] || l),
        App.knopf('Entfernen', async () => {
          if (!await App.frage(`${D.namen[l] || l} entfernen?`, 'Ja, entfernen')) return;
          App.S.laender = App.S.laender.filter(x => x !== l); App.speichern(); App.zeigeKarte(el);
        }, 'leise'))))) : null
  );
  bedienbar(canvas, sicht, neu);
  neu();
  new ResizeObserver(neu).observe(canvas);
};

// ---------- Bildschirm: Flug oder Land eintragen ----------
function flughafenSuche(beschriftung, gewaehlt, setzen) {
  const id = 'f-' + Math.random().toString(36).slice(2, 7);
  const box = h('div');
  const zeigen = () => {
    if (gewaehlt) {
      box.replaceChildren(h('label', null, beschriftung),
        h('div', { class: 'gewaehlt' }, h('div', { class: 'txt' }, h('b', null, `${gewaehlt.stadt} (${gewaehlt.iata})`), h('br'), h('span', { class: 'leise' }, `${gewaehlt.name}, ${gewaehlt.landName}`)),
          App.knopf('Ändern', () => { gewaehlt = null; setzen(null); zeigen(); box.querySelector('input').focus(); }, 'leise')));
      return;
    }
    const feld = h('input', { type: 'text', id, autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: 'Stadt oder Flughafen, z. B. Hurghada' });
    const treffer = h('div', { class: 'treffer' });
    feld.oninput = () => {
      const q = norm(feld.value); treffer.replaceChildren();
      if (q.length < 2) return;
      const q2 = ALIAS[q] || q;
      const t = D.liste.filter(a => a.such.includes(q) || a.such.includes(q2))
        .map(a => [a, (a.iata.toLowerCase() === q ? 100 : 0) + (norm(a.stadt).startsWith(q2) || norm(a.stadt).startsWith(q) ? 20 : 0) + a.gr * 5])
        .sort((x, y) => y[1] - x[1]).slice(0, 6).map(x => x[0]);
      treffer.replaceChildren(t.length ? t.map(a => h('button', { class: 'knopf zweit treffer-knopf', type: 'button', onclick: () => { gewaehlt = a; setzen(a); zeigen(); } },
        h('span', null, h('b', null, `${a.stadt || a.name} (${a.iata})`), h('br'), h('span', { class: 'klein' }, `${a.name}, ${a.landName}`))))
        : h('p', { class: 'leise' }, 'Nichts gefunden. Probier den Namen auf Englisch oder nur den Anfang.'));
    };
    box.replaceChildren(h('label', { for: id }, beschriftung), feld, treffer);
  };
  zeigen();
  return box;
}

App.zeigeKarteNeu = async el => {
  await App.karteDaten();
  let von = null, nach = null, rueck = true;
  const jahr = h('input', { type: 'text', id: 'f-jahr', inputmode: 'numeric', value: String(new Date().getFullYear()), maxlength: '4', style: 'max-width:200px' });
  const rueckWahl = h('div');
  const rueckZeigen = () => rueckWahl.replaceChildren(h('div', { class: 'wahl' },
    [[true, 'Mit Rückflug'], [false, 'Nur hin']].map(([w, t]) => h('button', { class: 'knopf zweit', type: 'button', 'aria-pressed': String(rueck === w), onclick: () => { rueck = w; rueckZeigen(); } }, t))));
  rueckZeigen();
  const meldung = h('div');

  // Land ohne Flug (z. B. mit dem Schiff besucht)
  const landFeld = h('input', { type: 'text', id: 'l-name', autocomplete: 'off', placeholder: 'z. B. Malta' });
  const landTreffer = h('div', { class: 'treffer' });
  landFeld.oninput = () => {
    const q = norm(landFeld.value);
    const t = q.length < 2 ? [] : Object.entries(D.namen).filter(([, n]) => norm(n).startsWith(q)).slice(0, 6);
    landTreffer.replaceChildren(t.map(([id, n]) => h('button', { class: 'knopf zweit treffer-knopf', type: 'button', onclick: () => {
      App.S.laender = App.S.laender || [];
      if (!App.S.laender.includes(id)) App.S.laender.push(id);
      App.speichern(); App.ton('stempel'); location.hash = 'karte';
    } }, n)));
  };

  el.replaceChildren(
    h('div', { class: 'kachel' },
      h('h2', null, 'Flug eintragen'),
      flughafenSuche('Von', null, a => { von = a; }),
      flughafenSuche('Nach', null, a => { nach = a; }),
      h('label', { for: 'f-jahr' }, 'Jahr'), jahr,
      h('label', null, 'Rückflug'), rueckWahl,
      meldung,
      h('div', { class: 'reihe', style: 'margin-top:20px' }, App.knopf('Flug speichern', () => {
        const j = parseInt(jahr.value, 10);
        if (!von || !nach) { meldung.replaceChildren(h('div', { class: 'meldung fast' }, 'Bitte wähle bei „Von“ und „Nach“ einen Flughafen aus der Liste.')); return; }
        if (von.iata === nach.iata) { meldung.replaceChildren(h('div', { class: 'meldung fast' }, 'Start und Ziel sind gleich. Bitte prüf das noch einmal.')); return; }
        App.S.fluege = App.S.fluege || [];
        App.S.fluege.push({ id: App.id(), von: von.iata, nach: nach.iata, jahr: j > 1900 && j < 2100 ? j : null, rueck });
        App.speichern(); App.ton('stempel'); location.hash = 'karte';
      }, 'haupt'))),
    h('div', { class: 'kachel' },
      h('h2', null, 'Land ohne Flug'),
      h('p', { class: 'leise' }, 'Zum Beispiel mit dem Schiff, dem Auto oder dem Zug besucht.'),
      h('label', { for: 'l-name' }, 'Land'), landFeld, landTreffer)
  );
};

// Kleine Kachel für die Startseite
App.karteKachel = async () => {
  try { await App.karteDaten(); await App.vorabLaden(); } catch (e) { return null; }
  const z = App.reiseZahlen();
  return h('a', { class: 'kachel klick', href: '#karte' },
    h('h3', null, 'Meine Weltkarte'),
    z.anzahl || z.besucht.size
      ? h('p', null, `${zahl(z.anzahl)} Flüge · ${zahl(z.km)} km · ${z.besucht.size} Länder`)
      : h('p', null, 'Trag deine Reisen ein und sieh, wo du schon überall warst.'),
    h('p', { class: 'status', style: 'margin:0' }, 'Zur Karte'));
};
}
