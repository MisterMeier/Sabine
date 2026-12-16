// Reisen: Kalender mit Reisen, Reisepass (besuchte Länder als Stempel), Länder-Infos, „Nächste Reise“ fürs Dashboard.
// Gehört zur Weltkarte. Daten: App.S.reisen [{id, land, titel, von, bis}], Länder-Infos in daten/laender-info.json.
'use strict';
{
const h = App.h;
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const datum = iso => { const [j, m, t] = iso.split('-').map(Number); return new Date(j, m - 1, t); };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const tageBis = i => Math.round((datum(i) - datum(App.todayISO())) / 864e5);
const kurz = i => { const d = datum(i); return d.getDate() + '.' + (d.getMonth() + 1) + '.'; };
const zeitraum = r => r.von === r.bis ? App.datumDE(r.von) : `${kurz(r.von)} bis ${App.datumDE(r.bis)}`;
const landName = (D, id) => D.namen[id] || id;

const sortiert = () => (App.S.reisen || []).slice().sort((a, b) => a.von.localeCompare(b.von));
const status = r => { const t = App.todayISO(); return r.bis < t ? 'vorbei' : r.von > t ? 'bald' : 'jetzt'; };
const naechste = () => sortiert().find(r => status(r) !== 'vorbei') || null;

// Reiter oben auf allen drei Seiten
function reiter(aktiv) {
  return h('div', { class: 'wahl', style: 'margin-bottom:20px', role: 'group', 'aria-label': 'Bereich wählen' },
    [['karte', 'Weltkarte'], ['karte/reisen', 'Reisen'], ['karte/pass', 'Reisepass']].map(([r, t]) =>
      h('button', { class: 'knopf zweit', type: 'button', 'aria-pressed': String(r === aktiv), onclick: () => { location.hash = r; } }, t)));
}
App.kartenReiter = reiter;

// ---------- Besuchte Länder (ohne Deutschland, das ist „zu Hause“) ----------
async function besuchte() {
  const D = await App.karteDaten(); await App.vorabLaden();
  const m = new Map(), setze = (l, jahr) => { if (!l || l === 'DE') return; const alt = m.get(l); if (!alt) m.set(l, { jahr: jahr || null }); else if (jahr && (!alt.jahr || jahr < alt.jahr)) alt.jahr = jahr; };
  (App.S.fluege || []).forEach(f => { const a = D.nachCode[f.von], b = D.nachCode[f.nach]; if (a) setze(a.land, f.jahr); if (b) setze(b.land, f.jahr); });
  (App.S.laender || []).forEach(l => setze(l, null));
  (App.S.reisen || []).forEach(r => { if (r.von <= App.todayISO()) setze(r.land, +r.von.slice(0, 4)); });
  return { D, m };
}

// ---------- Reisen und Kalender ----------
App.zeigeReisen = async el => {
  const D = await App.karteDaten();
  const heute = new Date(); let jahr = heute.getFullYear(), monat = heute.getMonth();
  const kalenderBox = h('div');
  const tagesStatus = {};
  sortiert().forEach(r => { for (let d = datum(r.von); iso(d) <= r.bis; d.setDate(d.getDate() + 1)) tagesStatus[iso(d)] = status(r) === 'vorbei' ? 'vorbei' : 'bald'; });

  const kalender = () => {
    const erster = new Date(jahr, monat, 1), tage = new Date(jahr, monat + 1, 0).getDate(), lueck = (erster.getDay() + 6) % 7;
    const zellen = [];
    for (let i = 0; i < lueck; i++) zellen.push(h('div', { class: 'kal-tag leer', 'aria-hidden': 'true' }));
    for (let t = 1; t <= tage; t++) {
      const i = jahr + '-' + String(monat + 1).padStart(2, '0') + '-' + String(t).padStart(2, '0');
      zellen.push(h('div', { class: 'kal-tag' + (tagesStatus[i] ? ' ' + tagesStatus[i] : '') + (i === App.todayISO() ? ' heute' : ''), 'aria-label': t + '. ' + MONATE[monat] + (tagesStatus[i] ? (tagesStatus[i] === 'bald' ? ', Reise geplant' : ', auf Reisen gewesen') : '') }, String(t)));
    }
    kalenderBox.replaceChildren(
      h('div', { class: 'kal-kopf' },
        App.knopf('Zurück', () => { monat--; if (monat < 0) { monat = 11; jahr--; } kalender(); }, 'zweit'),
        h('h3', { style: 'margin:0' }, MONATE[monat] + ' ' + jahr),
        App.knopf('Weiter', () => { monat++; if (monat > 11) { monat = 0; jahr++; } kalender(); }, 'zweit')),
      h('div', { class: 'kal-gitter' },
        ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(n => h('div', { class: 'kal-name' }, n)), zellen),
      h('div', { class: 'reihe kal-legende' }, h('span', { class: 'kal-chip bald' }, 'Geplant'), h('span', { class: 'kal-chip vorbei' }, 'Schon gewesen'), h('span', { class: 'kal-chip heute' }, 'Heute')));
  };

  const n = naechste();
  const reiseZeile = r => h('li', null,
    h('div', { class: 'txt' }, h('b', null, r.titel || landName(D, r.land)), h('br'),
      h('span', { class: 'leise' }, `${landName(D, r.land)} · ${zeitraum(r)}`)),
    h('div', { class: 'reihe' },
      h('a', { class: 'knopf zweit', href: '#karte/land/' + r.land }, 'Infos'),
      App.knopf('Löschen', async () => {
        if (!await App.frage(`Reise „${r.titel || landName(D, r.land)}“ löschen?`, 'Ja, löschen')) return;
        App.S.reisen = App.S.reisen.filter(x => x.id !== r.id); App.speichern(); App.zeigeReisen(el);
      }, 'leise')));
  const bald = sortiert().filter(r => status(r) !== 'vorbei'), vorbei = sortiert().filter(r => status(r) === 'vorbei').reverse();

  el.replaceChildren(
    reiter('karte/reisen'),
    n ? h('div', { class: 'kachel' }, h('h3', null, status(n) === 'jetzt' ? 'Du bist gerade unterwegs' : 'Deine nächste Reise'),
      h('p', { style: 'font-size:1.4em;font-weight:800;margin:4px 0' }, n.titel || landName(D, n.land)),
      h('p', { class: 'leise' }, `${landName(D, n.land)} · ${zeitraum(n)}` + (status(n) === 'bald' ? ` · ${tageBis(n.von) === 1 ? 'morgen' : 'in ' + tageBis(n.von) + ' Tagen'}` : '')),
      h('div', { class: 'reihe' }, h('a', { class: 'knopf zweit', href: '#karte/land/' + n.land }, 'Infos zu ' + landName(D, n.land)))) : null,
    h('div', { class: 'kachel' }, kalenderBox),
    h('div', { class: 'reihe', style: 'margin-bottom:28px' }, h('a', { class: 'knopf haupt', href: '#karte/reise-neu' }, 'Reise eintragen')),
    h('h2', null, 'Geplante Reisen'),
    bald.length ? h('ul', { class: 'liste' }, bald.map(reiseZeile)) : h('p', { class: 'leise' }, 'Noch nichts geplant. Trag deine nächste Reise ein, dann siehst du sie hier und auf der Startseite.'),
    h('h2', { style: 'margin-top:28px' }, 'Schon gewesen'),
    vorbei.length ? h('ul', { class: 'liste' }, vorbei.map(reiseZeile)) : h('p', { class: 'leise' }, 'Hier erscheinen deine vergangenen Reisen.'));
  kalender();
};

App.zeigeReiseNeu = async el => {
  const D = await App.karteDaten();
  let land = App._landVorgabe || null; App._landVorgabe = null;
  const box = h('div'), meldung = h('div');
  const titel = h('input', { type: 'text', id: 'r-titel', autocomplete: 'off', placeholder: 'z. B. Kreuzfahrt im Mittelmeer (freiwillig)' });
  const von = h('input', { type: 'date', id: 'r-von', style: 'max-width:260px' }), bis = h('input', { type: 'date', id: 'r-bis', style: 'max-width:260px' });
  von.onchange = () => { if (!bis.value || bis.value < von.value) bis.value = von.value; };

  const zeigeLand = () => {
    if (land) { box.replaceChildren(h('label', null, 'Wohin?'), h('div', { class: 'gewaehlt' }, h('div', { class: 'txt' }, h('b', null, landName(D, land))), App.knopf('Ändern', () => { land = null; zeigeLand(); }, 'leise'))); return; }
    const feld = h('input', { type: 'text', id: 'r-land', autocomplete: 'off', placeholder: 'Land suchen, z. B. Ägypten' }), treffer = h('div', { class: 'treffer' });
    const norm = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
    feld.oninput = () => {
      const q = norm(feld.value);
      const t = q.length < 2 ? [] : Object.entries(D.namen).filter(([, nm]) => norm(nm).startsWith(q) || norm(nm).includes(' ' + q)).slice(0, 6);
      treffer.replaceChildren(t.map(([id, nm]) => h('button', { class: 'knopf zweit treffer-knopf', type: 'button', onclick: () => { land = id; zeigeLand(); } }, nm)));
    };
    box.replaceChildren(h('label', { for: 'r-land' }, 'Wohin?'), feld, treffer);
  };
  zeigeLand();

  el.replaceChildren(h('div', { class: 'kachel' },
    h('h2', null, 'Reise eintragen'), box,
    h('label', { for: 'r-titel' }, 'Name der Reise'), titel,
    h('label', { for: 'r-von' }, 'Von (erster Tag)'), von,
    h('label', { for: 'r-bis' }, 'Bis (letzter Tag)'), bis, meldung,
    h('div', { class: 'reihe', style: 'margin-top:20px' }, App.knopf('Reise speichern', () => {
      if (!land) { meldung.replaceChildren(h('div', { class: 'meldung fast' }, 'Bitte wähle ein Land aus der Liste.')); return; }
      if (!von.value || !bis.value) { meldung.replaceChildren(h('div', { class: 'meldung fast' }, 'Bitte wähle den ersten und den letzten Tag der Reise.')); return; }
      if (bis.value < von.value) { meldung.replaceChildren(h('div', { class: 'meldung fast' }, 'Der letzte Tag liegt vor dem ersten. Bitte prüf das noch einmal.')); return; }
      App.S.reisen = App.S.reisen || [];
      App.S.reisen.push({ id: App.id(), land, titel: titel.value.trim(), von: von.value, bis: bis.value });
      App.speichern(); App.ton('stempel'); location.hash = 'karte/reisen';
    }, 'haupt'))));
};

// ---------- Reisepass ----------
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
App.zeigePass = async el => {
  const { D, m } = await besuchte();
  const heute = App.todayISO();
  const bald = sortiert().filter(r => status(r) !== 'vorbei' && !m.has(r.land)).map(r => r.land);
  const stempel = [...m.entries()].sort((a, b) => (a[1].jahr || 9999) - (b[1].jahr || 9999)).map(([id, x]) => {
    const k = hash(id), form = ['rund', 'eckig', 'oval'][k % 3], drehung = ((k >> 3) % 15) - 7, farbe = ['blau', 'rot', 'gruen'][(k >> 5) % 3];
    return h('a', { class: `pass-stempel ${form} ${farbe}`, href: '#karte/land/' + id, style: `transform:rotate(${drehung}deg)`, 'aria-label': landName(D, id) + (x.jahr ? ', ' + x.jahr : '') },
      h('span', { class: 'ps-land' }, landName(D, id)), x.jahr ? h('span', { class: 'ps-jahr' }, String(x.jahr)) : null);
  });
  const leer = [...new Set(bald)].map(id => h('a', { class: 'pass-stempel leer', href: '#karte/land/' + id }, h('span', { class: 'ps-land' }, landName(D, id)), h('span', { class: 'ps-jahr' }, 'Bald')));
  el.replaceChildren(
    reiter('karte/pass'),
    h('div', { class: 'pass' },
      h('div', { class: 'pass-deckel' }, h('img', { src: 'bilder/pass-deckel.webp', alt: 'Reisepass-Deckel mit goldenem Globus' })),
      h('div', { class: 'pass-seite' },
        h('h2', null, 'Reisepass von ' + App.S.name),
        h('p', null, m.size ? `${m.size} ${m.size === 1 ? 'Land' : 'Länder'} im Pass. Tippe auf einen Stempel für Infos zum Land.` : 'Noch keine Stempel. Trag einen Flug oder eine Reise ein, dann bekommst du hier den ersten Stempel.'),
        h('div', { class: 'pass-stempel-feld' }, stempel, leer))),
    h('div', { class: 'reihe', style: 'margin-top:20px' }, h('a', { class: 'knopf zweit', href: '#karte/neu' }, 'Flug oder Land eintragen'), h('a', { class: 'knopf zweit', href: '#karte/reise-neu' }, 'Reise eintragen')));
};

// ---------- Länder-Info ----------
App.zeigeLand = async (el, id) => {
  const D = await App.karteDaten();
  const info = ((await App.daten('laender-info')).laender || []).find(x => x.id === id);
  const name = landName(D, id);
  if (!info) {
    el.replaceChildren(h('div', { class: 'kachel' }, h('h2', null, name), h('p', null, 'Zu diesem Land habe ich noch keine Infos. Dein Claude kann dir welche schreiben.'),
      App.knopf('Auftrag für Claude kopieren', async () => {
        try { await navigator.clipboard.writeText(`Ich reise nach ${name}. Schreibe mir kurze Reiseinfos für Touristen (Hauptstadt, Sprache, Währung, Steckdose, Trinkgeld, beste Reisezeit, ein Kulturtipp) und drei nützliche englische Sätze. Du-Form, kurz, auf Deutsch. Weise darauf hin, dass ich Einreiseregeln selbst beim Auswärtigen Amt prüfe.`); App.hinweis('Kopiert.'); } catch (e) { App.hinweis('Kopieren hat nicht geklappt.'); }
      }, 'zweit')),
      h('div', { class: 'reihe' }, h('a', { class: 'knopf haupt', href: '#karte/reise-neu', onclick: () => { App._landVorgabe = id; } }, 'Reise nach ' + name + ' eintragen')));
    return;
  }
  const zeile = (k, v) => h('div', { class: 'info-zeile' }, h('dt', null, k), h('dd', null, v));
  el.replaceChildren(
    h('div', { class: 'kachel' }, h('h2', null, name),
      h('dl', { class: 'info-liste' },
        zeile('Hauptstadt', info.hauptstadt), zeile('Sprache', info.sprache), zeile('Währung', info.waehrung),
        zeile('Steckdose', info.steckdose), zeile('Trinkgeld', info.trinkgeld), zeile('Beste Reisezeit', info.reisezeit))),
    h('div', { class: 'kachel' }, h('h3', null, 'Dein Englisch dort'), h('p', null, info.englisch)),
    App.tipp(info.tipp),
    h('div', { class: 'kachel' }, h('h3', null, 'Drei Sätze für unterwegs'),
      h('ul', { class: 'liste' }, info.saetze.map(s => h('li', null, h('div', { class: 'txt', lang: 'en' }, s), App.knopf('▶ Anhören', () => App.sprich(s), 'zweit'))))),
    h('p', { class: 'leise klein' }, 'Einreise- und Visaregeln ändern sich. Schau vor der Reise beim Auswärtigen Amt nach. Preise, Trinkgeld und Reisezeiten sind Richtwerte.'),
    h('div', { class: 'reihe' }, h('a', { class: 'knopf haupt', href: '#karte/reise-neu', onclick: () => { App._landVorgabe = id; } }, 'Reise nach ' + name + ' eintragen')));
};

// ---------- Kachel fürs Dashboard ----------
App.reiseKachel = async () => {
  let D; try { D = await App.karteDaten(); } catch (e) { return null; }
  const n = naechste();
  if (!n) return h('a', { class: 'kachel klick', href: '#karte/reisen' }, h('h3', null, 'Deine nächste Reise'), h('p', null, 'Trag deine nächste Reise in den Kalender ein. Dann siehst du hier, wie lange es noch dauert.'), h('p', { class: 'status', style: 'margin:0' }, 'Zum Kalender'));
  const t = tageBis(n.von);
  return h('a', { class: 'kachel klick', href: '#karte/land/' + n.land },
    h('h3', null, status(n) === 'jetzt' ? 'Du bist gerade unterwegs' : 'Deine nächste Reise'),
    h('p', { style: 'font-size:1.5em;font-weight:800;margin:2px 0 4px' }, n.titel || landName(D, n.land)),
    h('p', { class: 'leise', style: 'margin:0 0 8px' }, `${landName(D, n.land)} · ${zeitraum(n)}`),
    status(n) === 'bald' ? h('p', { style: 'margin:0;font-weight:700' }, t === 1 ? 'Morgen geht es los!' : `Noch ${t} Tage`) : null,
    h('p', { class: 'status', style: 'margin:8px 0 0' }, 'Infos zum Land'));
};
}
