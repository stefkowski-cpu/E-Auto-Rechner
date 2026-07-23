# E-Auto-Rechner

Mobile-first PWA zur Planung und Speicherung von Ladevorgängen. Die App läuft lokal im Browser, bleibt für GitHub Pages vorbereitet und nutzt keine Cloud-Datenbank.

## Funktionen

- Dashboard nach mobilem Wireframe mit kompaktem Kopfbereich
- Sticky-Ergebnisbereich mit KPIs für Reichweite, Kosten, Ersparnis, Ladezeit und Ladevolumen
- Primärer CTA `Vorgang speichern` mit Lade-, Erfolgs- und Fehlerzustand
- Speicherung von Ladevorgängen in IndexedDB
- Fahrzeugbereich mit Ladezustand, berechneter Akkuenergie, Reichweite und Kilometerstand
- Ziel-Ladezustand über Prozent-Auswahl oder individuelle zusätzliche Prozentpunkte
- Ladeeinstellungen mit Presets und individuellen Werten für Ladevolumen, Ladeleistung und Strompreis
- Verbrauchsauswahl mit Presets und individuellem Wert
- Einstellungsseite zum Bearbeiten, Hinzufügen und Entfernen von Preset-Werten
- Standardwerte wiederherstellen mit Bestätigung
- Persistente lokale Einstellungen und Dashboard-Eingaben
- Bottom-Navigation für Dashboard und Einstellungen
- PWA-Manifest und Service Worker für Offline-Nutzung nach dem ersten Laden

## Technik

- React
- TypeScript
- Vite
- Vitest
- ESLint
- Local Storage für Einstellungen und Eingaben
- IndexedDB für gespeicherte Ladevorgänge
- GitHub Actions Deployment nach GitHub Pages

## Entwicklung

```bash
npm install
npm run dev
```

## Prüfung

```bash
npm run test
npm run lint
npm run typecheck
npm run build
```

## GitHub Pages

Die Vite-Konfiguration verwendet `base: './'`, damit Assets unter der Projekt-URL von GitHub Pages geladen werden. Der Workflow `.github/workflows/deploy-pages.yml` baut `dist` und veröffentlicht es über GitHub Pages.

Erwartete Pages-URL:

```text
https://stefkowski-cpu.github.io/E-Auto-Rechner/
```
