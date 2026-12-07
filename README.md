# Jarvis Cockpit

Persönliches Dashboard für meinen KI-Assistenten: Freigabe-Inbox, Status der Agenten aus VS Code und eine Präsenzfigur, die zeigt, was Jarvis gerade tut.

Nur für mich, läuft lokal, nicht Teil des Produktcodes. Alle Inhalte in `web/data/sample.js` sind Platzhalter.

## Schnell ansehen

Kein Server nötig, einfach im Browser öffnen:

- `web/cockpit.html` – das Cockpit mit Beispieldaten
- `web/orb-demo.html` – die Präsenzfigur zum Durchschalten (mit „Mikrofon als Pegel“ zum Testen der Audio-Reaktion)

## Inhalt

| Datei | Zweck |
|---|---|
| `SPEC.md` | Anforderungen: Cockpit, Präsenzfigur, Teams-Regeln, Rechte, Prüfkriterien, Ausbaustufen |
| `PROMPT.md` | Master-Prompt für Jarvis zum Weiterbauen |
| `schemas/` | JSON-Formate: Karte, Agenten-Status, Agenten-Inbox, Figur-Ereignis |
| `web/orb.js` | Präsenzfigur, reines JavaScript (Canvas), keine Abhängigkeiten |
| `web/cockpit.html`, `web/style.css` | Gestaltungsvorlage des Cockpits |
| `screenshots/` | Bilder der Vorlage |

## Weiterbauen

1. Repo auf den Arbeitsrechner holen, in VS Code öffnen.
2. `PROMPT.md` in den Chat mit Jarvis kopieren.
3. Schritt für Schritt nach `SPEC.md`, Abschnitt 9.
