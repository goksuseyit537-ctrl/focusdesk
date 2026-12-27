# FocusDesk

Aufgaben, Fokus-Timer und Tagesnotizen auf einer Seite. FocusDesk läuft im Browser, braucht kein Konto und speichert alles nur auf deinem Gerät.

**[FocusDesk öffnen](https://goksuseyit537-ctrl.github.io/focusdesk/)** · [Code auf GitHub](https://github.com/goksuseyit537-ctrl/focusdesk)

[![Prüfen und veröffentlichen](https://github.com/goksuseyit537-ctrl/focusdesk/actions/workflows/deploy.yml/badge.svg)](https://github.com/goksuseyit537-ctrl/focusdesk/actions/workflows/deploy.yml)

![FocusDesk am Computer, helles Design, mit Beispieldaten](docs/desktop.png)

<img src="docs/handy.png" width="300" alt="FocusDesk am Handy, dunkles Design, mit Beispieldaten">

## Funktionen

- **Begrüßung und Datum**, auf Wunsch mit deinem Namen
- **Aufgaben** anlegen, bearbeiten, abhaken und löschen, mit Priorität und Fälligkeit. Abhaken und Löschen lassen sich rückgängig machen.
- **Sortieren** nach Priorität, Fälligkeit oder Alter
- **Die drei wichtigsten Aufgaben** stehen groß oben. FocusDesk wählt sie nach Priorität und Fälligkeit, mit der Nadel legst du sie selbst fest.
- **Pomodoro-Timer** mit Start, Pause und Zurücksetzen. Nach vier Runden kommt die lange Pause. Die Zeit läuft weiter, wenn du die Seite neu lädst.
- **Tagesnotizen**, die beim Tippen gespeichert werden. Mit den Pfeilen blätterst du zu früheren Tagen.
- **Fortschritt**: Fokusminuten gegen dein Tagesziel, erledigte Aufgaben, Serie und die letzten sieben Tage
- **Helles und dunkles Design**, von selbst passend zum Gerät oder fest eingestellt
- **Sicherung** als Datei speichern und wieder laden, auch auf einem anderen Gerät

## Gut zu wissen

- Die Daten liegen im `localStorage` des Browsers. Wer die Browserdaten löscht, löscht auch FocusDesk. Es gibt keinen Abgleich zwischen Geräten, dafür ist die Sicherung da.
- Der Ton am Ende einer Runde kommt nur, wenn der Tab offen ist. Im Hintergrund darf der Browser ihn bis zu einer Minute verzögern. War der Tab zu, zählt die Runde trotzdem.
- Benachrichtigungen funktionieren am Computer. Chrome auf Android lässt sie für Webseiten dieser Art nicht zu.

## Technik

[React 19](https://react.dev), [TypeScript](https://www.typescriptlang.org) und [Vite](https://vite.dev), gestaltet mit CSS-Modulen. Symbole von [Lucide](https://lucide.dev), Schrift [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk), beides wird mit ausgeliefert. Getestet mit [Vitest](https://vitest.dev), [Testing Library](https://testing-library.com) und [Playwright](https://playwright.dev).

```
src/
  state/       Daten, Reducer, Auswertungen, Speichern und Laden
  features/    Aufgaben, Timer, Notizen, Fortschritt, Einstellungen, Rahmen
  components/  Knöpfe, Auswahl, Hinweise
  lib/         Datum, Uhr, Ton
  styles/      Farben, Radien, Grundregeln
e2e/           Tests im echten Browser
```

## Lokal starten

Du brauchst [Node.js](https://nodejs.org) ab Version 22.

```bash
git clone https://github.com/goksuseyit537-ctrl/focusdesk.git
cd focusdesk
npm install
npm run dev
```

Danach öffnest du <http://localhost:5173/focusdesk/>.

| Befehl | Was er macht |
| --- | --- |
| `npm run dev` | Entwicklungsserver mit sofortiger Aktualisierung |
| `npm run build` | prüft die Typen und baut die fertige Seite nach `dist` |
| `npm run preview` | zeigt den fertigen Build lokal |
| `npm run lint` | ESLint |
| `npm test` | Tests für Logik und Oberfläche |
| `npm run test:e2e` | Tests im Browser gegen den fertigen Build, vorher einmal `npx playwright install chromium` |

Mit `BASE_URL=https://goksuseyit537-ctrl.github.io/focusdesk/ npm run test:e2e` laufen dieselben Browsertests gegen die veröffentlichte Seite.

## Ändern und veröffentlichen

1. Änderung machen und mit `npm run lint`, `npm test` und `npm run build` prüfen.
2. Committen und auf `main` pushen.
3. GitHub Actions prüft alles noch einmal und veröffentlicht die Seite. Schlägt ein Test fehl, bleibt die alte Version online.

Den Stand siehst du unter [Actions](https://github.com/goksuseyit537-ctrl/focusdesk/actions). Heißt das Repository einmal anders, muss der Pfad in `vite.config.ts` mitgeändert werden.
