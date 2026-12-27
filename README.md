# FocusDesk

Aufgaben, Fokus-Timer und Tagesnotizen auf einer Seite. Während du arbeitest, zieht die Sonne einmal über den Himmel: Geht sie unter, ist die Runde geschafft. FocusDesk läuft im Browser, braucht kein Konto und speichert alles nur auf deinem Gerät.

**[FocusDesk öffnen](https://goksuseyit537-ctrl.github.io/focusdesk/)** · [Code auf GitHub](https://github.com/goksuseyit537-ctrl/focusdesk)

[![Prüfen und veröffentlichen](https://github.com/goksuseyit537-ctrl/focusdesk/actions/workflows/deploy.yml/badge.svg)](https://github.com/goksuseyit537-ctrl/focusdesk/actions/workflows/deploy.yml)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/dunkel.webp">
  <img src="docs/hell.webp" alt="FocusDesk am Computer mit Beispieldaten: Begrüßung, Timer über einer Berglandschaft, Tagesverlauf und die drei wichtigsten Aufgaben">
</picture>

## Funktionen

**Aufgaben**
- Anlegen, bearbeiten, abhaken und löschen. Abhaken und Löschen lassen sich rückgängig machen.
- Die Eingabe versteht Text: `Angebot schreiben bis Freitag !hoch 2 Runden` setzt Fälligkeit, Priorität und geplante Fokusrunden.
- Die drei wichtigsten stehen groß oben. FocusDesk wählt sie nach Priorität und Fälligkeit, mit der Nadel legst du sie selbst fest.
- Der Rest lässt sich nach Priorität, Fälligkeit oder Alter sortieren.

**Fokus-Timer**
- Start, Pause, Zurücksetzen und Überspringen. Nach vier Runden kommt die lange Pause. Alle Zeiten sind einstellbar.
- Die Zeit läuft weiter, wenn du die Seite neu lädst.
- Du startest ihn direkt an einer Aufgabe und siehst, wie viele Runden sie schon gekostet hat.
- Die Fokusansicht zeigt nur Uhr und Himmel und hält den Bildschirm wach.
- Auf Wunsch laufen dazu Regen, Wellen oder Rauschen.

**Notizen und Rückblick**
- Tagesnotizen speichern sich beim Tippen. Über die Wochenleiste kommst du zu früheren Tagen.
- Der Tagesverlauf zeigt, wann du heute fokussiert warst.
- Tagesziel, Serie, die letzten sieben Tage und das ganze Jahr auf einen Blick, dazu dein stärkster Wochentag und deine beste Zeit.

**Und sonst**
- Helles und dunkles Design. Die Landschaft wechselt mit der Uhrzeit oder bleibt, wie du sie magst.
- Suche mit `Strg K` für Aufgaben und Befehle, dazu Tastenkürzel: Leertaste, `N`, `F` und `D`.
- Läuft nach dem ersten Besuch auch ohne Netz und lässt sich wie eine App installieren.
- Sicherung als Datei speichern und auf einem anderen Gerät wieder laden.

![Die Fokusansicht bei Nacht: große Uhr über einem See, der Mond wandert auf seinem Bogen](docs/fokusansicht.webp)

![Rückblick mit Wochendiagramm und Jahresübersicht, mit Beispieldaten](docs/rueckblick.webp)

<img src="docs/handy.webp" width="760" alt="FocusDesk am Handy: morgens, abends und in der Fokusansicht">

## Gut zu wissen

- Die Daten liegen im `localStorage` des Browsers. Wer die Browserdaten löscht, löscht auch FocusDesk. Es gibt keinen Abgleich zwischen Geräten, dafür ist die Sicherung da.
- Der Ton am Ende einer Runde kommt nur, wenn die Seite offen ist. In einem Tab im Hintergrund darf der Browser ihn bis zu einer Minute verzögern. War die Seite zu, zählt die Runde trotzdem.
- Ist das Handy gesperrt, hält der Browser die Seite an. FocusDesk meldet sich dann erst, wenn du es wieder öffnest. Die Fokusansicht verhindert, dass der Bildschirm von selbst ausgeht.
- Installieren: am Computer über das Symbol in der Adressleiste von Chrome oder Edge, am Handy über „Zum Startbildschirm“ oder „Zum Home-Bildschirm“ im Menü des Browsers.

## Technik

[React 19](https://react.dev), [TypeScript](https://www.typescriptlang.org) und [Vite](https://vite.dev), gestaltet mit CSS-Modulen. Symbole von [Lucide](https://lucide.dev), Schrift [Mona Sans](https://github.com/github/mona-sans) (SIL Open Font License), beides wird mit ausgeliefert. Landschaft und Klänge entstehen im Code, es gibt keine Bild- oder Tondateien. Getestet mit [Vitest](https://vitest.dev), [Testing Library](https://testing-library.com) und [Playwright](https://playwright.dev), in Chrome, Firefox und der Safari-Engine WebKit.

```
src/
  state/       Daten, Reducer, Auswertungen, Speichern und Laden
  features/    Landschaft, Timer, Aufgaben, Notizen, Rückblick, Suche, Einstellungen
  components/  Knöpfe, Auswahl, Hinweise
  lib/         Datum, Uhr, Ton, Bewegung
  styles/      Farben, Himmel, Grundregeln
pwa/           Service Worker für den Betrieb ohne Netz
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
| `npm run test:e2e` | Tests im Browser gegen den fertigen Build, vorher einmal `npx playwright install` |

Mit `BASE_URL=https://goksuseyit537-ctrl.github.io/focusdesk/ npm run test:e2e` laufen dieselben Browsertests gegen die veröffentlichte Seite.

## Ändern und veröffentlichen

1. Änderung machen und mit `npm run lint`, `npm test` und `npm run build` prüfen.
2. Committen und auf `main` pushen.
3. GitHub Actions prüft alles noch einmal und veröffentlicht die Seite. Schlägt ein Test fehl, bleibt die alte Version online.

Den Stand siehst du unter [Actions](https://github.com/goksuseyit537-ctrl/focusdesk/actions). Heißt das Repository einmal anders, muss der Pfad in `vite.config.ts` mitgeändert werden.
