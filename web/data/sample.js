/*
 * Beispieldaten (Platzhalter) für cockpit.html.
 * Im echten Aufbau liefert das Python-Backend diese Daten aus jarvis-data/
 * (Formate: siehe schemas/). Hier als JS-Datei, damit die Seite ohne Server
 * direkt per Doppelklick läuft.
 */
window.SAMPLE = {
  status: { meeting: 'Daily SW-Integration · in 18 min', mails: 7, teams: 3, git: 2, credits: 412, creditsMax: 1900, naechsterLauf: '12:00' },
  cards: [
    { id: 'c1', typ: 'teams', titel: 'Antwort an Kollegen: Build-Fehler BSW', zusammenfassung: 'Fragt, warum der Nightly-Build seit gestern rot ist.', entwurf: 'Hi, der Fehler kommt vom geänderten Port-Mapping im Integrations-JSON.\nFix ist auf Branch fix/port-mapping, Merge heute Vormittag.', quelle: { art: 'Teams-Chat' }, erstellt: '07:31', prioritaet: 'mittel', kunde: false, sicherheit: 'belegt', begruendung: 'Commit-Historie und CI-Log zeigen die Ursache.', aktion: { label: 'Senden' } },
    { id: 'c2', typ: 'mail', titel: 'Kundenanfrage: Ruhestrom 12-V-Batterie', zusammenfassung: 'Kunde meldet erhöhten Ruhestrom im Feldtest. Vorschlag: Eintrag in der OPL plus Eingangsbestätigung.', entwurf: 'OPL: Ruhestrom 12 V im Feldtest erhöht\nPriorität: hoch · Zuständig: BSW\nAntwort an Kunde: Eingang bestätigt, Analyse bis [DATUM].', quelle: { art: 'Outlook' }, erstellt: '07:12', prioritaet: 'hoch', kunde: true, sicherheit: 'rueckfrage', begruendung: 'Welcher SW-Stand war im Feldtest? Nicht in der Mail genannt.', aktion: { label: 'Anlegen' } },
    { id: 'c3', typ: 'zeit', titel: 'Zeitnachweis Woche 49', zusammenfassung: '38,5 h aus Kalender und Commits abgeleitet, auf 3 Projekte verteilt.', entwurf: 'Projekt A – Projektleitung: 16 h\nProjekt A – BSW/Integration: 15,5 h\nPlattform-Abstimmung: 7 h', quelle: { art: 'Kalender' }, erstellt: 'fällig heute', prioritaet: 'hoch', kunde: false, sicherheit: 'unsicher', begruendung: 'Dienstag 2 h ohne Termin und ohne Commit, geschätzt.', aktion: { label: 'Buchen' } },
    { id: 'c4', typ: 'git', titel: 'Pull Request: Komponente CellMonitor v2.3', zusammenfassung: 'Komponente eingecheckt, Hash und Status in die Nachweis-JSON geschrieben. PR an main vorbereitet.', entwurf: 'Titel: CellMonitor v2.3 – Schwellwerte angepasst\nReviewer: 2 aus dem BSW-Team', quelle: { art: 'Firmen-GitHub' }, erstellt: '06:58', prioritaet: 'mittel', kunde: false, sicherheit: 'belegt', begruendung: 'Tests grün, Diff klein.', aktion: { label: 'PR erstellen' } },
    { id: 'c5', typ: 'idee', titel: 'Wunsch von M. Weber: Excel-Export Nightly-Tests', zusammenfassung: 'Kam über Teams, während du weg warst. In der Ideenliste notiert.', entwurf: 'Ideenliste (Vault): Excel-Export der Nightly-Testergebnisse für M. Weber', quelle: { art: 'Teams' }, erstellt: 'gestern', prioritaet: 'niedrig', kunde: false, sicherheit: 'belegt', begruendung: 'Kein Code betroffen, nur Notiz.', aktion: { label: 'Behalten' } }
  ],
  agents: [
    { auftrag_id: 'a1', titel: 'Fix Port-Mapping Nightly', herkunft: 'Teams · Kollege BSW', phase: 'tests', blockiert: false, letzte_aktion: '09:31 Unit-Tests laufen (42/57 grün)', credits: 38, link: 'fix/port-mapping' },
    { auftrag_id: 'a2', titel: 'CellMonitor v2.3 Schwellwerte', herkunft: 'Inbox', phase: 'review', blockiert: false, letzte_aktion: '09:12 Draft-PR geöffnet, Review angefordert', credits: 71, link: 'PR #318' },
    { auftrag_id: 'a3', titel: 'Release-Notes 48 V B-Muster', herkunft: 'Teams · Plattform-PL', phase: 'plan', blockiert: true, rueckfrage: 'Welcher SW-Stand ist Basis?', letzte_aktion: '08:55 Rückfrage gestellt', credits: 6, link: 'Teams-Thread' }
  ],
  briefing: [
    { zeit: '08:30', titel: 'Daily SW-Integration', notiz: '2 Merge-Konflikte auf main offen' },
    { zeit: '10:00', titel: 'Kunden-Call ECU 48 V', notiz: 'Vorbereitung: 3 offene Punkte aus der OPL' },
    { zeit: '14:00', titel: 'Abstimmung Plattform-PL', notiz: 'Internes Wiki: FOTA-Konzept v0.3' }
  ],
  kacheln: [
    { label: 'Awarding Req.', wert: '90 %' },
    { label: 'Kundenpunkte offen', wert: '6' },
    { label: 'Letzter Build', wert: 'grün', farbe: '#7fd1c7' },
    { label: 'Req. ohne Git-Link', wert: '14', farbe: '#e0a458' }
  ],
  log: [
    { t: '07:45', text: 'Morgenlauf: 7 Mails, 3 Teams-Erwähnungen gelesen' },
    { t: '07:46', text: '5 Vorschläge erstellt' },
    { t: '07:46', text: 'Briefing aus Kalender und Wiki gebaut' }
  ]
};
