# FocusDesk

**Dein persönliches Dashboard für Aufgaben, Fokus und tägliche Notizen.**

FocusDesk hilft dir, deinen Tag bewusst zu planen: Behalte Aufgaben im Blick, wähle deine drei wichtigsten Prioritäten und arbeite mit einem integrierten Fokus-Timer.

## Features

- **Tagesübersicht:** offene und erledigte Aufgaben, Fokus-Sessions und Fortschritt.
- **Aufgabenverwaltung:** Aufgaben hinzufügen, priorisieren, abhaken und entfernen.
- **Top 3 Fokus:** hefte bis zu drei wichtige Aufgaben an deinen Tagesfokus.
- **Pomodoro-Timer:** 25 Minuten Fokus, 5 Minuten Kurzpause und 15 Minuten Langpause.
- **Daily Notes:** Gedanken und Ideen direkt im Dashboard festhalten.
- **Dark & Light Mode:** wähle die passende Arbeitsumgebung.
- **Responsive:** nutzbar auf Desktop, Tablet und Smartphone.
- **Privat by default:** Aufgaben und Notizen bleiben lokal im Browser (LocalStorage); es gibt kein Backend.

## Live-Demo

Nach erfolgreichem GitHub-Pages-Deployment ist die Anwendung hier erreichbar:

https://goksuseyit537-ctrl.github.io/focusdesk/

## Lokal starten

Es ist kein Build-Schritt und keine Installation erforderlich.

1. Repository klonen:
   ```bash
   git clone https://github.com/goksuseyit537-ctrl/focusdesk.git
   cd focusdesk
   ```
2. `index.html` im Browser öffnen oder einen lokalen Webserver starten:
   ```bash
   python -m http.server 8000
   ```
3. Öffne http://localhost:8000.

## Deployment

Jeder Push auf `main` startet automatisch den Workflow unter `.github/workflows/deploy.yml`.

Der Workflow prüft die JavaScript-Syntax, erstellt das statische Veröffentlichungsartefakt und deployt es zu GitHub Pages.

## Daten & Datenschutz

FocusDesk speichert Aufgaben, Timer-Einstellungen, Theme und Notizen in der LocalStorage des verwendeten Browsers. Es werden keine Daten an einen eigenen Server übertragen. Beim Löschen der Browserdaten können lokale Inhalte verloren gehen. Verwende deshalb einen eigenen Export/Backup, bevor du den Browser zurücksetzt.

## Tech-Stack

- HTML
- CSS
- Vanilla JavaScript
- Browser LocalStorage
- GitHub Actions & GitHub Pages

---

Made with focus. ✦