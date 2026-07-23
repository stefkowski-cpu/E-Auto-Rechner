# E-Auto-Rechner

Mobile-first PWA zur Planung und lokalen Auswertung von Ladevorgängen. Die App läuft statisch im Browser, ist für GitHub Pages vorbereitet und nutzt keine Cloud-Datenbank.

## Funktionen

- Dashboard nach mobilem Wireframe mit kompaktem Kopfbereich
- Anheftbarer Ergebnisbereich mit Pin-Schalter
- Kompakte KPI-Kacheln für Reichweite, Kosten, Ersparnis und Ladevolumen
- Mini-Kacheln mit den aktuell gewählten Einstellungen direkt unter dem Speicherbutton
- CSV-Export per `Vorgang speichern` mit Dateiname nach Schema `KOna-Rechner_yymmddhhmm.csv`
- Speicherort-Abfrage über den nativen Dateidialog, wenn vom Browser unterstützt
- Download-Fallback für Browser ohne nativen Dateidialog
- Fahrzeugbereich mit Ladezustand, berechneter Akkuenergie, Reichweite und Kilometerstand
- Ziel-Ladezustand über Prozent-Auswahl oder individuelle zusätzliche Prozentpunkte
- Ladeeinstellungen mit Presets und individuellen Werten für Ladevolumen und Strompreis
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
- CSV-Dateiexport für gespeicherte Ladevorgänge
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
