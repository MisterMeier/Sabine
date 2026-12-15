# Englisch auf Reisen

Englisch-Lern-App (A2 → B1, Reisen und Alltag) für eine erwachsene Lernerin, vor allem fürs iPad (Querformat), auch Handy.
Ergänzung zu Duolingo: ganze Situationen, laut sprechen, Rollenspiele, Reisepass mit Stempeln, Zeigekarten, Weltkarte der eigenen Reisen.

## Arbeitsweise
- Antworten auf Deutsch, kurz, mit **klarer Empfehlung**. Der Besitzer ist Lehrer, kein Entwickler.
- **Immer nur eine Sache auf einmal.** Ein PR pro Testrunde, dazu eine Zeile, was sich ändert, und **ein** nächster Schritt.
- Was am iPad zu prüfen ist: `hq/testen.md`. Gefundene Fehler: `hq/bugs.md`.
- Bilder werden vom Besitzer in Google Flow erzeugt. Prompts dafür liefern (ein kopierbarer Text, Dateiname vor jedem Prompt, keine Schrift im Bild), siehe `hq/bilder-prompts.md`.

## Technik
- PWA aus HTML, CSS und JavaScript. **Kein Framework, kein Build-Schritt.** Klassische Skripte, ein globales `App`.
- Ladereihenfolge in `index.html`: speicher → ui → karteikasten → sprechen → sicherung → training → reise → karte → zeigekarten → woerter → mehr → start (Wegweiser, zuletzt).
- Speicher: `localStorage`, Schlüssel `sabine-v1` (`App.S`, immer `App.speichern()`). **Den Schlüssel nie ändern**, sonst ist der Lernstand weg. Neue Felder immer mit Standardwert in `App.standard()`.
- Inhalte sind **nur Daten** (`daten/*.json`). Ein neues Reiseziel heißt neue Datendatei, kein neuer Code.
- Offline: `sw.js`. **Bei jeder Lieferung `VERSION` in `sw.js` und `App.VERSION` in `js/speicher.js` erhöhen**, neue Dateien in `DATEIEN` eintragen.
- Veröffentlichen: GitHub Action `.github/workflows/pages.yml` (GitHub Pages), nur App-Dateien.
- Prüfen: `python3 tools/pruefen.py` (Screenshots iPad quer/hoch und Handy, Kontrast, Schriftgrößen, Tastenhöhe, Konsolenfehler).
- Kartendaten neu bauen: `tools/kartendaten.py` (Natural Earth 50m und OurAirports, beide gemeinfrei).

## Bedienregeln (für jeden Bildschirm)
- Fließtext ≥ 22 px, Überschriften ≥ 32 px, Zeigekarten ≥ 48 px. Größen in `em` relativ zum body (`--z` = Schriftgröße in der App).
- Kontrast Text ≥ 7:1. Heller Modus. Farben nur aus den Variablen in `css/app.css`.
- Tasten ≥ 60 px hoch, **immer mit Text**. Eine Hauptaktion (`.knopf.haupt`) pro Bildschirm.
- Höchstens zwei Ebenen. „Zurück“ oben links, Start immer in der Leiste.
- Kein Wischen als einziger Weg, kein Doppeltipp, kein Zeitdruck. **Nichts spielt von selbst.**
- Sprache: du-Form, kurze Sätze, keine Fachwörter. Grammatik heißt „So funktioniert's“.
- Rückmeldung freundlich: „Sehr gut“, „Fast, hör noch mal“. Nie rot, nie „falsch“. Löschen nur mit `App.frage`.
- Erwachsen und warm: kein Konfetti, keine Kinderfiguren, keine Serien, Herzen oder Ranglisten.
- Begleiterin: „Tipp von Emma“ (`App.tipp`, Name in `App.BEGLEITERIN`).

## Inhalte
- Alles für Erwachsene, natürlich, britisches Englisch als Grundlage, Niveau A2 → B1.
- Vor jeder Lieferung **Zweitprüfung**: Englisch, Niveau, Natürlichkeit, Tippfehler.
- Multiple Choice: richtige Antwort an zufälliger Stelle.

## Niemals
- Keine Zugangsdaten im Code. Keine Schul- oder Schülerdaten, keine Lehrbuch-Inhalte, keine privaten Fotos.
- Kein Tracking, keine fremden Skripte oder Schriften, kein Server, kein Konto.
- Nichts von der Nutzerin geht an Dienste. Stimmen werden vorab aus eigenen Sätzen erzeugt.
