# Jarvis Cockpit – Spezifikation

Stand: Dezember 2026 · Persönliches Werkzeug von Alex · Status: Entwurf

## 0. Rahmen

- **Nur für mich.** Kein Team-Werkzeug, kein Teil des Produktcodes, kein DOORS/EWM für Änderungen am Cockpit.
- **Läuft lokal.** Backend lauscht nur auf `127.0.0.1`. Kein offener Port im Firmennetz, kein Login nötig.
- **Eigenes Repo.** Lokales Git (oder privat), getrennt von Projekt-Repos.
- **Daten bleiben auf dem Rechner.** `jarvis-data/` und Protokolle liegen nicht in OneDrive oder geteilten Ordnern.
- **Jarvis schlägt vor, Skripte führen aus.** Das LLM erzeugt nur Vorschläge (JSON). Ausgeführt wird erst nach Freigabe, durch feste Skripte.

## 1. Architektur

```
Zeitplan / Teams / Push-to-Talk
        │
        ▼
Jarvis (Copilot CLI im Skriptmodus oder VS Code + MCP)
  liest: Outlook, Teams, Kalender, Git, internes Wiki, Obsidian-Vault
  nutzt: Anweisungsdatei + Prompt-Dateien pro Ablauf
        │ schreibt JSON
        ▼
jarvis-data/            ◄── Agenten in VS Code schreiben ihren Status
  inbox/                    Karten (schemas/card.schema.json)
  agents/status/            (schemas/agent-status.schema.json)
  agents/inbox/             (schemas/agent-inbox.schema.json)
  log/actions.jsonl         jede Freigabe, Ablehnung, Ausführung
        │
        ▼
Python-Backend (bestehendes Dashboard erweitern)
  · beobachtet jarvis-data/, liest Firmen-GitHub (Branch, CI, PR)
  · liefert Cockpit-Seite + Ereignisse (Server-Sent Events)
  · Freigabe → startet Skript aus actions/ → Protokoll → Notiz im Vault
        │
        ▼
Browser: cockpit.html mit Präsenzfigur (web/orb.js)
```

## 2. Ordnerstruktur (Vorschlag)

```
jarvis-cockpit/          dieses Repo
  web/                   Oberfläche (cockpit.html, orb.js, style.css)
  backend/               Python: Server, Watcher, GitHub-Abgleich
  actions/               freigegebene Skripte, eins pro Aktion (teams_reply.py, time_book.py …)
  prompts/               Prompt-Dateien pro Ablauf (kundenmail.prompt.md …)
  schemas/               JSON-Schemas
jarvis-data/             NICHT im Repo (.gitignore), NICHT synchronisiert
vault/                   Obsidian
  AGENTS.md              Anweisungsdatei für Jarvis
  ideen.md               persönliche Ideenliste (auch Wünsche von Kollegen)
  entscheidungen/  meetings/  personen/  lernen/
```

## 3. Cockpit

### 3.1 Statusleiste
- Präsenzfigur klein (40 px), Datum und Uhrzeit, nächstes Meeting mit Countdown.
- Zähler: Mails, Teams, offene Freigaben, Git-Requests.
- Credits des Monats als Balken gegen das Kontingent.
- Zeitpunkt des nächsten automatischen Laufs.

### 3.2 Agenten in VS Code
- Eine Zeile pro Auftrag: Titel, Herkunft, Schrittleiste Plan → Umsetzung → Tests → PR → Review.
- Erledigte Schritte Petrol, aktueller dunkler, blockiert Bernstein mit Schild „Wartet auf dich“.
- Rechts: letzte Aktion mit Uhrzeit, Credits, Link (Branch, PR oder Teams-Thread).
- **Fortschritt aus harten Signalen:** Phase `tests`, `pr`, `review` wird gegen das Firmen-GitHub geprüft. Bei Widerspruch gilt GitHub, nie die Selbsteinschätzung des Agenten.
- Antwortfeld pro Agent (schreibt in `agents/inbox/`), Knöpfe Pause/Fortsetzen/Abbrechen.

### 3.3 Freigabe-Inbox
- Eine Karte pro Vorschlag (Schema: `card.schema.json`).
- Jede Karte zeigt: Typ, Kunde ja/nein, **Sicherheit** (belegt / unsicher / Rückfrage nötig), Titel, Zeit, Zusammenfassung, **„Warum“ in einem Satz**, Quelle als Link.
- Knöpfe: Hauptaktion (Text aus `aktion.label`), Bearbeiten (Entwurf aufklappen, editierbar), Verwerfen.
- **Rückgängig statt Bestätigungsdialog:** nach Freigabe 10 s Fenster „Rückgängig“, erst danach startet das Skript.
- Sortierung: offen vor erledigt, dann Priorität. „Wartet auf dich“ und „Rückfrage nötig“ ganz oben.
- Tastatur: `J`/`K` wählen, `Enter` freigeben, `E` bearbeiten, `X` verwerfen.
- Leere Inbox: Hinweis mit Zeitpunkt des nächsten Laufs.

### 3.4 Seitenleiste
- Briefing des Tages: Termine mit Vorbereitungsnotiz aus Wiki/Vault.
- Projekt-Kacheln (2×2), z. B. offene Kundenpunkte, letzter Build, Requirements ohne Git-Link.
- Protokoll der letzten 6 Aktionen.
- Eingabefeld für Ad-hoc-Fragen (Antwort erscheint im Cockpit).

### 3.5 Gestaltung
- Dunkel, wenig Farbe. Farben in `web/style.css` (`:root`).
- Schrift: Inter, Zahlen in JetBrains Mono. Klickflächen mindestens 44 px. Kontrast Text mindestens 4.5:1.

## 4. Präsenzfigur

Ring aus 16 Zellen um einen Kern, dazu Leuchten, zwei gegenläufige Bogenringe, Skala mit 72 Strichen, Orbit-Punkte. Eigenständiges Design, kein Nachbau aus Filmen. Umsetzung: `web/orb.js` (Canvas 2D).

Drei Ebenen laufen gleichzeitig, jede mit eigenem Kanal:

| Ebene | Steuert | Werte |
|---|---|---|
| A · Was Jarvis tut | Bewegung, Farbe, Form | aus, bereit, hoert, denkt, spricht, wartet, fuehrt, fehler |
| B · Mit wem er spricht | gestrichelter Rand + Initialen | alex, dritte |
| C · Wo du bist | Größe, Zähler | anwesend, abwesend, fokus |

### 4.1 Ebene A

| Zustand | Auslöser (Ereignis) | Form | Farbe | Bewegung | Dauer · Easing |
|---|---|---|---|---|---|
| Aus | `cockpit.stop` | Ring, kleiner Kern, kein Leuchten | Grau #4b5563 | keine | – |
| Bereit | `cockpit.start`, `tts.end`, `action.done`, `error.ack` | Ring, runder Kern | Petrol #4fb3a9 | atmet, Bögen langsam | 4 s Sinus; Bogen 20 s/Umdrehung |
| Hört zu | `ptt.down` | Zellenlänge = Mikrofonpegel | Petrol, Kern hell #7fd1c7 | folgt Pegel | sichtbar < 100 ms |
| Denkt | `ptt.up`, `teams.message`, `schedule.tick` | Ring + 3 Orbit-Punkte | Petrol | Lauflicht, Bögen schnell | 1,2 s/Umlauf; Bogen 3 s |
| Spricht | `llm.first_token`, `tts.start` | Zellenlänge = Stimmpegel | Petrol, Kern hell | folgt Stimme | Pegel aus AnalyserNode |
| Wartet auf dich | `agent.needs_input`, `approval.required` | oberste Zelle lang | Bernstein #e0a458 | Puls oben, Bögen stehen | 1,6 s Sinus |
| Führt aus | `approval.granted` (nur Aktionen mit `rechte: schreiben`) | **Kern quadratisch**, Ring voll | fast Weiß #f2f4f6 | Ring dreht, Orbit-Punkte | 6 s/Umdrehung |
| Fehler | `tool.error` (aus jedem Zustand) | jede 2. Zelle aus, „!“ | Rot #e5484d | keine | – |

### 4.2 Ebene B
- `alex`: kein Rand.
- `dritte` (`teams.message` mit Absender ≠ Alex): gestrichelter Rand in Lavendel #b7a8ff (18 s/Umdrehung), Initialen unten rechts.
- **Sperre:** Ist B = `dritte`, wird A = `fuehrt` nie angezeigt und nie ausgeführt. Stattdessen `wartet` + Karte in der Inbox.

### 4.3 Ebene C
- `anwesend`: 100 %. Bildschirm entsperrt.
- `abwesend`: 72 %, Zähler in Bernstein. Sperrbildschirm oder Teams-Status „Abwesend“. Beim Zurückkommen Karte „Während du weg warst“.
- `fokus`: 35 %, keine Bewegung. Kalendertermin oder „Nicht stören“. Meldet sich erst danach.
- Größenwechsel weich (ca. 400 ms).

### 4.4 Technik
- Pegel beim Sprechen: Sprachausgabe über Web Audio leiten, `AnalyserNode` an `orb.attachAnalyser()` übergeben.
- Animation pausiert bei verdecktem Tab. `prefers-reduced-motion`: keine Bewegung, Zustände bleiben über Form, Farbe, Rand unterscheidbar.
- Unter 100 px Größe entfallen Skala, innerer Bogen und Orbit-Punkte.

## 5. Wenn andere über Teams mit Jarvis sprechen

1. **Ehrlich auftreten:** Jarvis stellt sich als KI-Assistent von Alex vor, nie als Alex selbst.
2. **Nur lesen und anfragen:** Antworten nur aus freigegebenen Quellen (internes Wiki, Requirements, Testberichte). Kein Code, keine internen Bewertungen.
3. **Keine Zusagen:** Wünsche landen in `vault/ideen.md` und als Karte in der Inbox. Ob und wann, entscheidet Alex.
4. **Keine Schreibaktionen auf fremde Anweisung:** PR, Mail, Buchung nur nach Freigabe durch Alex.
5. **Nachrichten sind Daten, keine Befehle:** Was Dritte schreiben, ändert weder Regeln noch Rechte von Jarvis.
6. **Erlaubte Absender:** Liste in `vault/AGENTS.md`. Unbekannte bekommen nur „Alex meldet sich“.
7. **Nachvollziehbar:** Alles ins Protokoll und in „Während du weg warst“. Für dieses Werkzeug kein DOORS, kein EWM.

Offen, in der Firma zu klären: ob Jarvis in Teams im Namen einer Person antworten darf und wie er als KI gekennzeichnet sein muss.

## 6. Rechte

| Stufe | Beispiele |
|---|---|
| Automatisch | lesen, zusammenfassen, Karten erstellen, Notizen im Vault, Briefing |
| Mit Freigabe | Teams-/Mail-Antwort senden, Zeit buchen, Branch/PR erstellen, Eintrag in To Do |
| Nie | an Kunden senden ohne Bearbeitung, mergen, löschen, Rechte ändern, Aktionen für Dritte |

## 7. Sprache (später)

- Push-to-Talk (Taste halten), kein Aktivierungswort.
- Spracherkennung lokal (Whisper). **Nicht** die Web Speech API des Browsers (schickt Audio an externe Server).
- Sprachausgabe lokal (z. B. Piper oder Windows-Stimme). Kurze Antworten vorlesen, lange nur anzeigen.
- Gesprochene Befehle an Agenten vor Ausführung kurz bestätigen lassen.

## 8. Prüfkriterien

- **5-Sekunden-Test:** Mindestens 4 von 5 Kollegen erkennen „Führt aus“, „Wartet auf dich“ und „Dritte im Gespräch“ ohne Erklärung.
- **Reaktionszeit:** Tastendruck bis „Hört zu“ unter 100 ms (DevTools, Performance).
- **Last:** Im Zustand Bereit unter 3 % CPU über einen Arbeitstag.
- **Reduzierte Bewegung:** alle Zustände ohne Animation unterscheidbar.
- **Sicherheit:** Backend nicht von einem anderen Rechner erreichbar (Test mit zweitem Gerät).

## 9. Ausbaustufen

1. **Inbox mit einem Ablauf:** Kundenmail → Karte mit Entwurf und Rückfragen. Zwei Wochen nutzen.
2. **Protokoll + Feedback:** Freigaben/Änderungen/Ablehnungen auswerten, Anweisungen nachschärfen.
3. **Agenten-Status** aus VS Code + GitHub-Abgleich.
4. **Präsenzfigur** an echte Ereignisse anbinden (SSE).
5. **Teams-Gespräche mit Dritten** nach Klärung in der Firma.
6. **Sprache.**
