# Kona LadeRechner

Mobile-first Web-App fuer den Hyundai Kona Elektro mit 64-kWh-Akku. Die App berechnet Reichweite, Ladezeit und Kosten lokal im Browser und ist als Offline-PWA installierbar.

## Technik

- React, TypeScript und Vite
- Responsives CSS ohne Backend
- Local Storage mit versionierten Schluesseln
- Web-App-Manifest und Service Worker
- Vitest, React Testing Library und ESLint

## Funktionen

- Dashboard mit aktuellem Ladezustand, Akkuenergie, Reichweite und aktivem Strompreis
- Synchronisierte Eingabe von Ladezustand in Prozent und Energie in kWh
- Manuell ueberschreibbare Kona-Reichweitenanzeige mit Wiederherstellung des rechnerischen Werts
- Ladeort-Umschalter fuer Zuhause und Unterwegs
- PV-Netz-Mischpreis mit Schnellwahl 0 %, 25 %, 50 %, 75 % und 100 % PV
- Manueller Preis fuer den aktuellen Ladevorgang ohne Aenderung der Standardwerte
- Unterwegs-Ladeleistung mit Schnellwahl 11, 22, 50, 75, 100 und 150 kW sowie benutzerdefiniertem Wert
- Vier Zielkarten fuer 50 %, 80 %, 90 % und 100 % inklusive Energiebedarf, Netzbezug, Dauer, Reichweite und Kosten
- Zeitmodus mit Begrenzung auf die Akkukapazitaet
- Vereinfachte Kona-DC-Ladekurve nach SOC-Segmenten
- Schnellrechner fuer geladene kWh, wahlweise bezogene oder im Akku gespeicherte Energie
- Preisvergleich fuer 10 kWh gegen PV-Strom, PV-Netz-Mix, Netzstrom, oeffentliche Ladestation und Benzin
- Light Mode, Dark Mode und Systemeinstellung
- Vollstaendige Eingabevalidierung mit deutschen Fehlermeldungen

## Standardwerte

- Akku-Kapazitaet: 64 kWh
- Netzstrompreis zuhause: 0,30 EUR/kWh
- PV-Preis: 0,08 EUR/kWh
- PV-Anteil zuhause: 50 %
- Verbrauch: 14 kWh/100 km
- Benzinpreis: 2,00 EUR/Liter
- Vergleichs-Benziner: 8,0 Liter/100 km
- Oeffentliche Ladestation: 0,59 EUR/kWh
- Ladeleistung zuhause: 1,6 kW
- AC-Ladeeffizienz zuhause: 90 %
- DC-Ladeeffizienz unterwegs: 90 %

## Wichtige Formeln

PV-Netz-Mischpreis:

```text
(PV-Anteil * PV-Preis) + ((1 - PV-Anteil) * Netzstrompreis)
```

Bezogene Energie:

```text
Energiebedarf im Akku / Ladeeffizienz
```

Ladedauer bei konstanter Leistung:

```text
bezogene Energie / Ladeleistung
```

Reichweite:

```text
Energie im Akku / Verbrauch * 100
```

Stromkosten pro 100 km:

```text
Verbrauch * Strompreis / Ladeeffizienz
```

Alle Ladezeiten und Reichweiten sind Schaetzwerte. Temperatur, Ladestation, Fahrzeugzustand und Batteriezustand koennen die realen Werte veraendern.

## Installation

```bash
npm install
```

## Entwicklungsmodus

```bash
npm run dev
```

Vite zeigt die lokale Adresse an, normalerweise `http://localhost:5173`.

Die `index.html` im Projektstamm ist die Vite-Quelldatei und nicht als direkt per Doppelklick gestartete App gedacht. Fuer eine lokale Datei- oder Serverpruefung zuerst den Produktions-Build erzeugen und dann `dist/index.html` beziehungsweise `npm run preview` verwenden.

## Tests und Pruefungen

```bash
npm run test
npm run lint
npm run typecheck
npm run build
```

## PWA

Der Produktions-Build enthaelt Manifest, App-Icon und Service Worker. Nach dem ersten Laden kann die App offline aus dem Browser-Cache genutzt und je nach Browser ueber das Browser-Menue installiert werden.

## GitHub Pages

Der Workflow `.github/workflows/deploy-pages.yml` baut und veroeffentlicht die App automatisch auf GitHub Pages, sobald die Dateien auf den Branch `main` gepusht werden. Die App ist fuer Projektseiten vorbereitet: Build-Assets, Manifest, Icon und Service Worker verwenden relative beziehungsweise scope-basierte Pfade, damit der Aufruf unter `/E-Auto-Rechner/` funktioniert.
