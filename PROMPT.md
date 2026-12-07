# Master-Prompt für Jarvis

Diesen Text in den Chat mit Jarvis kopieren, mit diesem Repo als geöffnetem Arbeitsbereich in VS Code.

---

Du hilfst mir, mein persönliches Jarvis-Cockpit zu bauen. Es ist nur für mich, läuft lokal auf meinem Rechner und gehört nicht zum Produktcode.

**Lies zuerst** `SPEC.md`, die Schemas in `schemas/` und öffne `web/cockpit.html` sowie `web/orb-demo.html`. Die beiden HTML-Seiten sind die Gestaltungsvorlage mit Beispieldaten aus `web/data/sample.js`. Bilder davon liegen in `screenshots/`.

**Regeln für dich:**
- Arbeite in kleinen Schritten. Nach jedem Schritt: kurz zeigen, was du geändert hast, und auf mein OK warten.
- Ändere nichts an `web/orb.js`, außer ich bitte darum. Binde es nur ein.
- Backend nur auf `127.0.0.1`. Keine Daten aus `jarvis-data/` ins Repo (`.gitignore`).
- Keine neuen Abhängigkeiten ohne Rückfrage. Bevorzugt Python-Standardbibliothek plus das, was mein bestehendes Dashboard schon nutzt.
- Wenn etwas in `SPEC.md` unklar ist: fragen, nicht raten.

**Reihenfolge (Ausbaustufe 1 aus SPEC.md, Abschnitt 9):**
1. Schau dir mein bestehendes Python-Dashboard an und schlage vor, wie das Cockpit dort als eigene Seite hineinpasst. Noch nichts bauen.
2. Backend: `jarvis-data/inbox/*.json` einlesen (gegen `schemas/card.schema.json` prüfen) und als JSON-Endpunkt liefern.
3. `web/cockpit.html` so umbauen, dass es die Karten vom Endpunkt lädt statt aus `sample.js`.
4. Freigabe-Endpunkt: setzt `status`, schreibt eine Zeile in `jarvis-data/log/actions.jsonl`. Skripte in `actions/` vorerst nur als Platzhalter, die protokollieren statt auszuführen.
5. Ein erster echter Ablauf: neue Kundenmail → Karte mit Entwurf, Begründung, Sicherheit und Rückfragen. Lege dafür `prompts/kundenmail.prompt.md` an.

Erst wenn das zwei Wochen gut läuft, gehen wir an Agenten-Status, Präsenzfigur-Ereignisse und Teams.
