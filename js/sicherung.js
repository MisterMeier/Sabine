// Sicherung: alles als eine Datei speichern (Teilen-Menü: iCloud Drive, Mail …) und zurückholen.
'use strict';

App.sicherung = {
  dateiname: () => 'englisch-sicherung-' + App.todayISO() + '.json',

  async speichern() {
    const daten = { app: 'englisch-auf-reisen', version: App.VERSION, datum: new Date().toISOString(), stand: App.S };
    const text = JSON.stringify(daten, null, 1);
    const name = App.sicherung.dateiname();
    let geteilt = false;
    try {
      const datei = new File([text], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [datei] })) {
        await navigator.share({ files: [datei], title: 'Sicherung Englisch' });
        geteilt = true;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return false;   // Sabine hat abgebrochen
    }
    if (!geteilt) {
      const a = App.h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
      document.body.append(a); a.click(); a.remove();
    }
    App.S.letzteSicherung = App.todayISO(); App.speichern();
    return true;
  },

  async zurueckholen(datei) {
    let d;
    try { d = JSON.parse(await datei.text()); } catch (e) { await App.hinweis('Diese Datei kann ich nicht lesen. Ist es eine Sicherung von dieser App?'); return false; }
    if (!d || d.app !== 'englisch-auf-reisen' || !d.stand) { await App.hinweis('Das ist keine Sicherung von dieser App.'); return false; }
    const ok = await App.frage('Sicherung vom ' + App.datumDE(String(d.datum).slice(0, 10)) + ' zurückholen? Dein jetziger Stand wird dabei ersetzt.', 'Ja, zurückholen');
    if (!ok) return false;
    App.S = Object.assign(App.standard(), d.stand);
    App.S.grund = Object.assign(App.standard().grund, App.S.grund);
    App.speichern();
    App.schriftSetzen();
    await App.hinweis('Fertig! Dein Lernstand ist wieder da.');
    return true;
  },

  // Sanfte Erinnerung: einmal im Monat
  erinnerungFaellig() {
    const heute = App.todayISO(), basis = App.S.letzteSicherung || App.S.erstesMal;
    const seit = iso => (new Date(heute) - new Date(iso)) / 864e5;
    return seit(basis) >= 30 && (!App.S.erinnertAm || seit(App.S.erinnertAm) >= 7);
  }
};
