# E-Auto-Rechner

Mobile-first PWA zur Planung und Speicherung von Ladevorgaengen. Die App laeuft lokal im Browser, bleibt fuer GitHub Pages vorbereitet und nutzt keine Cloud-Datenbank.

## Funktionen

- Dashboard nach mobilem Wireframe mit kompaktem Kopfbereich
- Sticky-Ergebnisbereich mit KPIs fuer Reichweite, Kosten, Ersparnis, Ladezeit und Ladevolumen
- Primaerer CTA `Vorgang speichern` mit Lade-, Erfolgs- und Fehlerzustand
- Speicherung von Ladevorgaengen in IndexedDB
- Fahrzeugbereich mit Ladezustand, berechneter Akkuenergie, Reichweite und Kilometerstand
- Ziel-Ladezustand ueber Prozent-Auswahl oder individuelle zusaetzliche Prozentpunkte
- Ladeeinstellungen mit Presets und individuellen Werten fuer Ladevolumen, Ladeleistung und Strompreis
- Verbrauchsauswahl mit Presets und individuellem Wert
- Einstellungsseite zum Bearbeiten, Hinzufuegen und Entfernen von Preset-Werten
- Standardwerte wiederherstellen mit Bestaetigung
- Persistente lokale Einstellungen und Dashboard-Eingaben
- Bottom-Navigation fuer Dashboard und Einstellungen
- PWA-Manifest und Service Worker fuer Offline-Nutzung nach dem ersten Laden

## Technik

- React
- TypeScript
- Vite
- Vitest
- ESLint
- Local Storage fuer Einstellungen und Eingaben
- IndexedDB fuer gespeicherte Ladevorgaenge
- GitHub Actions Deployment nach GitHub Pages

## Entwicklung

```bash
npm install
npm run dev
```

## Pruefung

```bash
npm run test
npm run lint
npm run typecheck
npm run build
```

## GitHub Pages

Die Vite-Konfiguration verwendet `base: './'`, damit Assets unter der Projekt-URL von GitHub Pages geladen werden. Der Workflow `.github/workflows/deploy-pages.yml` baut `dist` und veroeffentlicht es ueber GitHub Pages.

Erwartete Pages-URL:

```text
https://stefkowski-cpu.github.io/E-Auto-Rechner/
```
