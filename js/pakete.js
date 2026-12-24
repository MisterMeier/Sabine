// Pakete: Inhalte, die Sabines eigener Claude erzeugt und die sie hier einfügt.
// Typen: wortschatz (ein Thema), lesen (Artikel), grammatik (Themen), video (Link + Fragen).
// Alles bleibt auf dem Gerät. Die Daten werden beim Laden mit den mitgelieferten Daten zusammengeführt.
'use strict';
{
const h = App.h;

const text = (v, max = 600) => typeof v === 'string' && v.trim() && v.length <= max;
const liste = (v, min = 1) => Array.isArray(v) && v.length >= min;
const slug = t => String(t).toLowerCase().replace(/[äöüß]/g, c => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }[c])).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'x';
const NIVEAUS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const niveau = (n, std) => NIVEAUS.includes(n) ? n : std;
const fehler = (wo, was) => { throw new Error(wo + ': ' + was); };

// ---- Prüfen und glätten: gibt das saubere Paket zurück oder wirft eine verständliche Meldung ----
const PRUEFER = {
  wortschatz(d) {
    if (!text(d.titel, 60)) fehler('Titel', 'fehlt oder ist zu lang');
    if (!liste(d.woerter)) fehler('woerter', 'es fehlen die Wörter');
    return {
      titel: d.titel.trim(), untertitel: text(d.untertitel, 120) ? d.untertitel.trim() : 'Von deinem Claude',
      woerter: d.woerter.map((w, i) => {
        if (!text(w.en, 120) || !text(w.de, 120)) fehler('Wort ' + (i + 1), 'en und de sind nötig');
        return { en: w.en.trim(), de: w.de.trim(), b: text(w.b, 200) ? w.b.trim() : '', bd: text(w.bd, 200) ? w.bd.trim() : '', n: niveau(w.n, 'A2') };
      })
    };
  },
  lesen(d) {
    if (!liste(d.artikel)) fehler('artikel', 'es fehlen die Artikel');
    return {
      artikel: d.artikel.map((a, i) => {
        const nr = 'Artikel ' + (i + 1);
        if (!text(a.titel, 100)) fehler(nr, 'Titel fehlt');
        if (!liste(a.absaetze) || !a.absaetze.every(x => text(x, 1500))) fehler(nr, 'absaetze fehlen');
        if (!liste(a.fragen)) fehler(nr, 'fragen fehlen');
        return {
          titel: a.titel.trim(), niveau: niveau(a.niveau, 'B1'),
          fakt: text(a.fakt, 220) ? a.fakt.trim() : a.absaetze[0].split(/(?<=[.!?])\s/)[0],
          absaetze: a.absaetze.map(x => x.trim()),
          woerter: (a.woerter || []).filter(w => text(w.en, 60) && text(w.de, 80)).map(w => ({ en: w.en.trim(), de: w.de.trim() })),
          fragen: a.fragen.map((f, k) => {
            if (!text(f.f, 200) || !liste(f.o, 2) || f.o.length > 4 || !f.o.every(o => text(o, 200)) || !Number.isInteger(f.r) || f.r < 0 || f.r >= f.o.length)
              fehler(nr + ', Frage ' + (k + 1), 'f, o (2 bis 4 Antworten) und r (Nummer der richtigen Antwort, ab 0) sind nötig');
            return { f: f.f.trim(), o: f.o.map(o => o.trim()), r: f.r };
          })
        };
      })
    };
  },
  grammatik(d) {
    if (!liste(d.themen)) fehler('themen', 'es fehlen die Themen');
    return {
      themen: d.themen.map((t, i) => {
        const nr = 'Thema ' + (i + 1);
        if (!text(t.titel, 80) || !text(t.frage, 200)) fehler(nr, 'titel und frage sind nötig');
        if (!liste(t.regel) || !t.regel.every(x => text(x, 800))) fehler(nr, 'regel fehlt');
        if (!liste(t.uebungen)) fehler(nr, 'uebungen fehlen');
        return {
          niveau: niveau(t.niveau, 'B1'), titel: t.titel.trim(), frage: t.frage.trim(), regel: t.regel,
          beispiele: (t.beispiele || []).filter(b => text(b.en, 200) && text(b.de, 200)).map(b => ({ en: b.en, de: b.de })),
          fehler: (t.fehler || []).filter(f => text(f.falsch, 200) && text(f.richtig, 200)).map(f => ({ falsch: f.falsch, richtig: f.richtig, warum: text(f.warum, 300) ? f.warum : '' })),
          merke: text(t.merke, 300) ? t.merke : '',
          uebungen: t.uebungen.map((u, k) => {
            const w = nr + ', Übung ' + (k + 1);
            if (u.typ === 'wahl') {
              if (!text(u.satz, 200) || !u.satz.includes('___') || !liste(u.optionen, 2) || u.optionen.length > 4 || !Number.isInteger(u.r) || u.r < 0 || u.r >= u.optionen.length) fehler(w, 'wahl braucht satz mit ___, optionen und r');
              return { typ: 'wahl', satz: u.satz, optionen: u.optionen, r: u.r };
            }
            if (u.typ === 'luecke') {
              if (!text(u.satz, 200) || !u.satz.includes('___') || !text(u.loesung, 100)) fehler(w, 'luecke braucht satz mit ___ und loesung');
              return { typ: 'luecke', satz: u.satz, loesung: u.loesung };
            }
            if (u.typ === 'ordnen') {
              if (!text(u.satz, 200) || u.satz.split(' ').length < 3) fehler(w, 'ordnen braucht einen Satz mit mindestens 3 Wörtern');
              return { typ: 'ordnen', satz: u.satz };
            }
            return fehler(w, 'typ muss wahl, luecke oder ordnen sein');
          })
        };
      })
    };
  },
  video(d) {
    if (!liste(d.videos)) fehler('videos', 'es fehlen die Videos');
    return {
      videos: d.videos.map((v, i) => {
        const nr = 'Video ' + (i + 1);
        if (!text(v.titel, 120) || !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(String(v.url || ''))) fehler(nr, 'titel und ein YouTube-Link (https://…) sind nötig');
        return {
          titel: v.titel.trim(), url: v.url.trim(), kanal: text(v.kanal, 80) ? v.kanal.trim() : '', niveau: niveau(v.niveau, 'B1'),
          warum: text(v.warum, 300) ? v.warum.trim() : '',
          fragen: (v.fragen || []).filter(f => text(f.f, 200) && liste(f.o, 2) && Number.isInteger(f.r) && f.r >= 0 && f.r < f.o.length).map(f => ({ f: f.f, o: f.o, r: f.r }))
        };
      })
    };
  }
};

const NAMEN = { wortschatz: 'Wortschatz-Thema', lesen: 'Lesetext', grammatik: 'Grammatik', video: 'Videotipp' };
const einzeltitel = (typ, d) => typ === 'wortschatz' ? d.titel : typ === 'lesen' ? d.artikel[0].titel + (d.artikel.length > 1 ? ' + ' + (d.artikel.length - 1) : '')
  : typ === 'grammatik' ? d.themen[0].titel + (d.themen.length > 1 ? ' + ' + (d.themen.length - 1) : '') : d.videos[0].titel + (d.videos.length > 1 ? ' + ' + (d.videos.length - 1) : '');

App.pakete = {
  NAMEN,
  alle: () => App.S.pakete || [],

  // Text (aus dem Chat kopiert) einlesen. Wirft eine verständliche Meldung, wenn etwas nicht stimmt.
  einlesen(roh) {
    const ganz = String(roh || '').trim();
    if (!ganz) throw new Error('Da ist noch nichts. Kopiere zuerst die Antwort von Claude.');
    if (ganz.startsWith('Du hilfst mir beim Englischlernen')) throw new Error('Das ist noch dein Auftrag, nicht die Antwort. Füge ihn in Claude ein, schicke ihn ab und kopiere dann, was Claude schreibt.');
    // Kandidaten: jeder Codeblock, dann alles zwischen der ersten { und der letzten }
    const kand = [...ganz.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map(m => m[1].trim());
    const i = ganz.indexOf('{'), j = ganz.lastIndexOf('}');
    if (i >= 0 && j > i) kand.push(ganz.slice(i, j + 1));
    // Erst unverändert lesen: „Anführungszeichen“ in deutschen Sätzen sind erlaubt. Nur wenn das scheitert, reparieren.
    const versuche = [t => t, t => t.replace(/,(\s*[}\]])/g, '$1'),
      t => t.replace(/,(\s*[}\]])/g, '$1').replace(/([{\[,:]\s*)[“”„]/g, '$1"').replace(/[“”](\s*[,:}\]])/g, '"$1')];
    let d = null;
    for (const t of kand) { for (const f of versuche) { try { const x = JSON.parse(f(t)); if (x && PRUEFER[x.typ]) { d = x; break; } d = d || x; } catch (e) {} } if (d && PRUEFER[d.typ]) break; }
    if (!d) throw new Error('Das ist noch kein vollständiges Paket. Tippe in Claude am Kasten mit der Antwort auf „Kopieren“ und versuche es noch einmal.');
    if (!d || typeof d !== 'object' || !PRUEFER[d.typ]) throw new Error('Ich erkenne den Typ nicht. Er muss wortschatz, lesen, grammatik oder video sein.');
    let inhalt;
    try { inhalt = PRUEFER[d.typ](d); } catch (e) { throw Object.assign(new Error('Da stimmt noch etwas nicht. Claude kann es selbst korrigieren.'), { fuerClaude: e.message }); }
    return { typ: d.typ, titel: einzeltitel(d.typ, inhalt), inhalt };
  },

  hinzufuegen(p) {
    const id = 'p-' + p.typ + '-' + slug(p.titel);
    const alt = App.S.pakete.findIndex(x => x.id === id);
    const eintrag = { id, typ: p.typ, titel: p.titel, datum: App.todayISO(), inhalt: p.inhalt };
    if (alt >= 0) App.S.pakete[alt] = eintrag; else App.S.pakete.push(eintrag);
    if (p.typ === 'wortschatz') App.S.themen[id] = true;   // geht direkt ins Training
    App.speichern();
    return { id, ersetzt: alt >= 0 };
  },

  entfernen(id) {
    App.S.pakete = App.S.pakete.filter(x => x.id !== id);
    delete App.S.themen[id];
    App.speichern();
  }
};

// ---- Eigene Pakete mit den mitgelieferten Daten zusammenführen ----
const laden = App.daten;
App.daten = async name => {
  const d = await laden(name);
  let eigene = App.pakete.alle().filter(p => p.typ === name);
  if (name === 'wortschatz') {   // Sätze aus den Lektionen von „Sabines Reise“ als eigene Themen
    try {
      const [{ ziele }, { lektionen }] = await Promise.all([laden('ziele'), laden('lektionen')]);
      eigene = ziele.filter(z => lektionen[z.id]).map(z => ({ id: 'lek-' + z.id, typ: 'wortschatz', inhalt: { titel: z.titel, untertitel: 'Sätze aus Sabines Reise',
        woerter: lektionen[z.id].woerter.map(w => ({ en: w.en, de: w.de, b: '', bd: '', n: 'A2' })) } })).concat(eigene);
    } catch (e) {}
  }
  if (!eigene.length) return d;
  if (name === 'wortschatz') return { ...d, themen: d.themen.concat(eigene.map(p => ({ id: p.id, titel: p.inhalt.titel, untertitel: p.inhalt.untertitel, eigen: true,
    woerter: p.inhalt.woerter.map((w, i) => ({ id: p.id + '-' + i, ...w })) }))) };
  if (name === 'lesen') return { ...d, artikel: d.artikel.concat(eigene.flatMap(p => p.inhalt.artikel.map((a, i) => ({ ...a, id: p.id + '-' + i, eigen: true })))) };
  if (name === 'grammatik') return { ...d, themen: d.themen.concat(eigene.flatMap(p => p.inhalt.themen.map((t, i) => ({ ...t, id: p.id + '-' + i, eigen: true })))) };
  return d;
};
}
