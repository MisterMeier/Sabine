# Weiterentwickeln mit Claude

Diese App ist so gebaut, dass sie sich ohne Programmierkenntnisse erweitern lässt. Es gibt zwei Wege.

## Weg 1: Inhalte per Paket (ohne Code, empfohlen)

In der App unter **Mehr → Mit Claude weiterbauen**:

1. Auftrag kopieren (Wortschatz, Lesetext, Grammatik, Videotipps, Korrektur, „Mein Stand“).
2. In ein Gespräch mit Claude einfügen und das Thema eintragen.
3. Die Antwort (ein JSON-Paket) kopieren und in der App einfügen. Die App prüft das Paket und sagt verständlich, was fehlt.

Pakete bleiben auf dem Gerät (`localStorage`, Feld `pakete`) und sind Teil der Sicherung. Ein Paket mit gleichem Titel ersetzt das alte.

### Formate
Die genauen Formate stehen in `js/weiterbauen.js` (`FORMATE`) und werden von `js/pakete.js` geprüft:

| typ | Inhalt |
|---|---|
| `wortschatz` | `titel`, `untertitel`, `woerter[]` mit `en`, `de`, `b`, `bd`, `n` (A1–B2). Kommt direkt ins Training. |
| `lesen` | `artikel[]` mit `titel`, `niveau`, `fakt`, `absaetze[]`, `woerter[]`, `fragen[]` (`f`, `o[]`, `r` ab 0). |
| `grammatik` | `themen[]` wie `daten/grammatik.json`: `regel[]`, `beispiele[]`, `fehler[]`, `merke`, `uebungen[]` (`wahl`, `luecke`, `ordnen`). |
| `video` | `videos[]` mit `titel`, YouTube-`url`, `kanal`, `warum`, `fragen[]`. Es wird nichts eingebettet, nur ein Link geöffnet. |

## Weg 2: Eigene Kopie der App (mit Claude Code)

Für größere Änderungen (neue Seiten, neues Aussehen):

1. Dieses Repository auf GitHub kopieren („Fork“ oder „Use this template“) und GitHub Pages aktivieren.
2. Den Ordner mit Claude Code öffnen. Claude liest `CLAUDE.md` und kennt dann die Regeln.
3. Änderungen testen mit `python3 tools/pruefen.py`.

### Aufbau in Kürze
- PWA aus HTML, CSS, JavaScript. Kein Framework, kein Build. Ein globales `App`.
- Inhalte sind Daten in `daten/*.json`. Neue Inhalte = neue Daten, kein neuer Code.
- Lernstand: `localStorage`, Schlüssel `sabine-v1`. **Den Schlüssel nie ändern.** Neue Felder immer mit Standardwert in `App.standard()` (`js/speicher.js`).
- Offline: `sw.js`. Bei jeder Änderung `VERSION` in `sw.js` und `App.VERSION` in `js/speicher.js` erhöhen und neue Dateien in `DATEIEN` eintragen.

### Regeln, die bleiben sollen
Große Schrift (≥ 22 px), Kontrast ≥ 7:1, Tasten ≥ 60 px mit Text, freundliche Rückmeldung (nie „falsch“), kein Tracking, keine fremden Skripte, kein Server, nichts spielt von selbst.

## Qualität
Inhalte von Claude sind Vorschläge. Eine Lehrkraft sollte sie auf Richtigkeit, Niveau und Natürlichkeit prüfen, bevor sie fest in `daten/` übernommen werden.

## Quellen und Lizenzen
Wortschatz-Niveaus: CEFR-J Vocabulary Profile (Tono Laboratory, TUFS). Beispielsätze angelehnt an Tatoeba (CC BY 2.0 FR). Texte, die auf Wikivoyage oder Wikinews beruhen, nennen die Quelle und Lizenz im jeweiligen Eintrag.
