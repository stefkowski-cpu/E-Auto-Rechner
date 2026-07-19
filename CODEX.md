\# CODEX.md – Kona LadeRechner



\## 1. Projektauftrag



Dieses Repository enthält die mobile Web-App \*\*„Kona LadeRechner“\*\*.



Die App dient als Lade-, Reichweiten- und Kostenrechner für einen Hyundai Kona Elektro mit 64-kWh-Akku. Sie soll auf Smartphones besonders gut funktionieren, als Progressive Web App installierbar sein und vollständig lokal im Browser laufen.



Repository:



```text

https://github.com/stefkowski-cpu/E-Auto-Rechner

```



Der lokale Projektordner ist bereits angelegt und in Visual Studio geöffnet. Arbeite ausschließlich innerhalb dieses Repository-Ordners.



\## 2. Arbeitsweise für Codex



Bevor du Änderungen vornimmst:



1\. Prüfe den aktuellen Inhalt des Repositorys.

2\. Prüfe den aktiven Git-Branch und den Status mit `git status`.

3\. Lies vorhandene Dateien vollständig, insbesondere:

&#x20;  - `README.md`

&#x20;  - `package.json`

&#x20;  - bestehende Konfigurationsdateien

&#x20;  - vorhandene Tests

&#x20;  - weitere `CODEX.md`- oder `AGENTS.md`-Dateien

4\. Überschreibe keine funktionierende bestehende Implementierung ohne fachlichen Grund.

5\. Falls das Repository leer ist, initialisiere das Projekt nach den Vorgaben dieser Datei.

6\. Verwende keine Platzhalter, Mock-Buttons oder sichtbar unfertigen Funktionen.

7\. Führe nach zusammenhängenden Änderungen Tests, Typecheck und Build aus.

8\. Behebe Fehler selbstständig, soweit sie aus den eigenen Änderungen resultieren.

9\. Nenne am Ende:

&#x20;  - geänderte Dateien

&#x20;  - umgesetzte Funktionen

&#x20;  - ausgeführte Prüfungen

&#x20;  - noch bestehende Einschränkungen



Arbeite iterativ in kleinen, nachvollziehbaren Schritten. Verändere nicht unnötig Dateien außerhalb des aktuellen Aufgabenbereichs.



\## 3. Technischer Zielzustand



Bevorzugter Stack:



\- React

\- TypeScript

\- Vite

\- responsives CSS

\- Local Storage

\- PWA-Manifest

\- Service Worker für Offline-Nutzung

\- Vitest für automatisierte Tests

\- React Testing Library für relevante UI-Tests

\- ESLint



Nutze möglichst wenige externe Abhängigkeiten. Verwende keine Cloud-Dienste, kein Backend, keine Registrierung, keine Werbung und keine Tracking-Dienste.



Die App muss vollständig lokal ausführbar sein.



Erwartete Befehle:



```bash

npm install

npm run dev

npm run test

npm run lint

npm run build

```



Falls das Projekt neu angelegt wird, ergänze geeignete Skripte in `package.json`.



\## 4. Architektur



Trenne Berechnungslogik, Datentypen, Speicherung und Darstellung klar voneinander.



Empfohlene Struktur:



```text

src/

&#x20; components/

&#x20; features/

&#x20;   dashboard/

&#x20;   settings/

&#x20;   charging/

&#x20;   quick-calculator/

&#x20;   comparison/

&#x20; hooks/

&#x20; lib/

&#x20;   calculations/

&#x20;   formatting/

&#x20;   validation/

&#x20;   storage/

&#x20; types/

&#x20; App.tsx

&#x20; main.tsx

&#x20; styles/

tests/

public/

```



Die genaue Struktur darf angepasst werden, wenn eine andere Aufteilung nachvollziehbar besser ist.



Wichtige Regeln:



\- Keine fachlichen Berechnungen direkt in JSX.

\- Reine Berechnungsfunktionen sollen unabhängig von React testbar sein.

\- Zentrale TypeScript-Typen für Einstellungen, Ladeort, Berechnungsmodus und Ergebnisse verwenden.

\- Standardwerte an einer zentralen Stelle definieren.

\- Local-Storage-Zugriffe kapseln.

\- Ungültige oder veraltete gespeicherte Daten sicher auf Standardwerte zurückführen.

\- Ergebnisse dürfen niemals `NaN`, `Infinity` oder negative Werte enthalten.

\- UI-Komponenten klein und verständlich halten.

\- Barrierearme Formulare mit Labels, Fokuszuständen und großen Touch-Flächen verwenden.



\## 5. Sprache, Einheiten und Formatierung



Die Sprache der App ist Deutsch.



Fachlich korrekte Einheiten:



\- Akkukapazität: `kWh`

\- Energie: `kWh`

\- Verbrauch: `kWh/100 km`

\- Ladeleistung: `kW`

\- Strompreis: `€/kWh`

\- Ladedauer: Stunden und Minuten



Darstellung:



\- deutsche Dezimaldarstellung mit Komma

\- Währung immer mit zwei Nachkommastellen

\- kWh-Werte mit maximal zwei Nachkommastellen

\- Reichweiten auf ganze Kilometer runden

\- Ladedauer verständlich als Stunden und Minuten

\- intern mit numerischen Werten rechnen, nicht mit formatierten Strings

\- für die Ausgabe nach Möglichkeit `Intl.NumberFormat("de-DE")` verwenden



\## 6. App-Name



Titel:



```text

Kona LadeRechner

```



Untertitel:



```text

Reichweite, Ladezeit und Kosten auf einen Blick

```



\## 7. Standardwerte



Die Standardwerte sind zentral zu definieren und in den Einstellungen änderbar:



| Einstellung | Standardwert |

|---|---:|

| Akku-Kapazität | 64 kWh |

| Netzstrompreis zuhause | 0,30 €/kWh |

| PV-Einspeisevergütung bzw. Opportunitätskosten | 0,08 €/kWh |

| PV-Anteil beim Laden zuhause | 50 % |

| Verbrauch | 14 kWh/100 km |

| Benzinpreis | 2,00 €/Liter |

| Verbrauch Vergleichs-Benziner | 8,0 Liter/100 km |

| Preis öffentliche Ladestation | 0,59 €/kWh |

| Ladeleistung zuhause | 1,6 kW |

| AC-Ladeeffizienz zuhause | 90 % |

| DC-Ladeeffizienz unterwegs | 90 % |



Alle Einstellungen werden dauerhaft im Local Storage gespeichert.



Eine Funktion \*\*„Standardwerte wiederherstellen“\*\* ist vorzusehen. Vor dem Zurücksetzen muss eine Bestätigung erscheinen.



\## 8. Fachliche Berechnungen



\### 8.1 PV-Netz-Mischpreis



```text

Mischpreis =

(PV-Anteil × PV-Strompreis)

\+ ((1 − PV-Anteil) × Netzstrompreis)

```



Der PV-Anteil wird intern als Wert zwischen `0` und `1` verarbeitet.



Beispiel:



```text

0,50 × 0,08 € + 0,50 × 0,30 € = 0,19 €/kWh

```



\### 8.2 Aktuelle Energie im Akku



```text

aktuelle Energie =

Akkukapazität × aktueller Ladezustand / 100

```



\### 8.3 Zielenergie



```text

Zielenergie =

Akkukapazität × Ziel-Ladezustand / 100

```



\### 8.4 Energiebedarf im Akku



```text

Energiebedarf im Akku =

max(0, Zielenergie − aktuelle Energie)

```



\### 8.5 Bezogene Energie



```text

bezogene Energie =

Energiebedarf im Akku / Ladeeffizienz

```



Die Ladeeffizienz wird intern als Faktor verarbeitet, beispielsweise `0.90`.



\### 8.6 Ladedauer bei konstanter Leistung



```text

Ladedauer in Stunden =

bezogene Energie / Ladeleistung

```



\### 8.7 Ladekosten



```text

Kosten =

bezogene Energie × Preis pro kWh

```



\### 8.8 Reichweite



```text

Reichweite =

Energie im Akku / Verbrauch × 100

```



\### 8.9 Zusätzliche Reichweite



```text

zusätzliche Reichweite =

Energiebedarf im Akku / Verbrauch × 100

```



\### 8.10 Stromkosten pro 100 km



```text

Stromkosten pro 100 km =

Verbrauch × Strompreis / Ladeeffizienz

```



\### 8.11 Benzinkosten pro 100 km



```text

Benzinkosten pro 100 km =

Benzinverbrauch × Benzinpreis

```



\### 8.12 Ersparnis gegenüber Benzin



```text

Ersparnis pro 100 km =

Benzinkosten pro 100 km − Stromkosten pro 100 km

```



\## 9. Dashboard



Das Dashboard ist mobile-first umzusetzen und gliedert sich in verständliche Karten oder Abschnitte.



\### 9.1 Aktueller Fahrzeugzustand



Eingaben:



\#### Aktueller Ladezustand



\- Eingabe in Prozent

\- Wertebereich 0 bis 100 %

\- Zahlenfeld und Schieberegler

\- standardmäßig leer oder zuletzt verwendeter Wert



\#### Aktuelle Energie im Akku



\- automatisch aus Ladezustand und Akkukapazität berechnen

\- optional manuell überschreibbar

\- Prozent- und kWh-Feld müssen synchronisiert sein

\- bei manueller Änderung des kWh-Werts den Prozentwert entsprechend aktualisieren

\- niemals mehr als die Akkukapazität zulassen



\#### Angezeigte Reichweite laut Kona



\- standardmäßig rechnerisch ermitteln

\- manuell überschreibbar

\- manuell geänderter Wert wird sichtbar als \*\*„manuelle Fahrzeugangabe“\*\* gekennzeichnet

\- Schaltfläche \*\*„Rechnerischen Wert wiederherstellen“\*\*



\## 10. Ladeort



Deutlich sichtbarer Umschalter:



\- Zuhause

\- Unterwegs



\### 10.1 Zuhause



Standardmäßig verwenden:



\- PV-Netz-Mischpreis

\- Ladeleistung zuhause

\- AC-Ladeeffizienz



Der tatsächliche PV-Anteil des aktuellen Ladevorgangs kann geändert werden.



Schnellauswahl:



\- 0 % PV – nur Netzstrom

\- 25 % PV

\- 50 % PV

\- 75 % PV

\- 100 % PV



Der aktuelle Mischpreis wird sofort angezeigt.



Der Preis darf für den aktuellen Ladevorgang manuell überschrieben werden, ohne den Standardwert in den Einstellungen zu verändern.



\### 10.2 Unterwegs



Standardmäßig verwenden:



\- Preis der öffentlichen Ladestation

\- DC-Ladeeffizienz



Schnellauswahl Ladeleistung:



\- 11 kW AC

\- 22 kW AC

\- 50 kW DC

\- 75 kW DC

\- 100 kW DC

\- 150 kW DC

\- Benutzerdefiniert



Hinweis anzeigen:



```text

Die vom Fahrzeug tatsächlich aufgenommene Ladeleistung kann deutlich niedriger als die maximale Leistung der Ladestation sein.

```



Zusätzlich darauf hinweisen, dass die Ladeleistung des Hyundai Kona bei hohem Akkustand sinkt.



\## 11. Verbrauch



Eingabefeld:



```text

Verbrauch in kWh/100 km

```



Schnellauswahl:



\- 14 kWh/100 km – sparsam

\- 16 kWh/100 km – normal

\- 18 kWh/100 km – Autobahn

\- 20 kWh/100 km – schnell oder kalt

\- Benutzerdefiniert



Diese Beschriftungen sind nur Orientierungshilfen und keine festen technischen Aussagen.



\## 12. Berechnungsmodi



\### Modus A: Bis zu Ziel-Ladezuständen laden



Ergebnis-Karten gleichzeitig berechnen für:



\- 50 %

\- 80 %

\- 90 %

\- 100 %



Liegt ein Ziel unterhalb oder auf Höhe des aktuellen Ladezustands:



\- Status \*\*„bereits erreicht“\*\*

\- keine negativen Werte

\- Ladedauer 0

\- Energiebedarf 0

\- Kosten 0



\### Modus B: Für eine bestimmte Zeit laden



Eingabe:



\- Stunden

\- Minuten



Berechnen:



\- bezogene Energie

\- im Akku gespeicherte Energie

\- neuen Ladezustand

\- zusätzliche Reichweite

\- Gesamtreichweite

\- Kosten



Die Akkukapazität darf nicht überschritten werden. Überschüssige rechnerische Ladezeit oder Energie darf nicht als tatsächlich gespeichert oder berechnet dargestellt werden.



\## 13. Ergebnis-Karten



Vier Ergebnis-Karten:



\- Laden bis 50 %

\- Laden bis 80 %

\- Laden bis 90 %

\- Laden bis 100 %



Jede Karte zeigt:



\- Ziel-Ladezustand

\- Energie im Akku beim Ziel

\- noch zu ladende Energie im Akku

\- bezogene Energie

\- geschätzte Ladedauer

\- zusätzliche Reichweite

\- Gesamtreichweite

\- geschätzte Kosten

\- Kosten pro zusätzlichem Kilometer



Darstellung:



\- 50 %: neutral

\- 80 %: als empfehlenswerter Alltagswert hervorheben

\- 90 %: Reisevorbereitung

\- 100 %: maximale Reichweite



Keine dramatischen Warnfarben. Die Darstellung bleibt freundlich und sachlich.



\## 14. Vereinfachte Kona-DC-Ladekurve



Beim Laden unterwegs ist standardmäßig der Schalter aktiviert:



```text

Vereinfachte Kona-Ladekurve berücksichtigen

```



Vereinfachtes Modell:



| Ladezustand | angenommene maximale Ladeleistung |

|---|---:|

| 0–50 % | 70 kW |

| 50–60 % | 60 kW |

| 60–70 % | 50 kW |

| 70–80 % | 35 kW |

| 80–90 % | 20 kW |

| 90–100 % | 10 kW |



Berechnungsregeln:



\- Ladezeit abschnittsweise über die tatsächlich berührten SOC-Bereiche berechnen.

\- Pro Abschnitt gilt die kleinere Leistung aus:

&#x20; - ausgewählter bzw. eingegebener Ladeleistung

&#x20; - maximaler Leistung des jeweiligen Ladekurvenabschnitts

\- Ladeverluste konsistent berücksichtigen.

\- Nicht pauschal mit der maximalen Säulenleistung bis 100 % rechnen.

\- Bei deaktivierter Ladekurve mit konstanter eingegebener Leistung rechnen.



Hinweis anzeigen:



```text

Schätzwert auf Basis einer vereinfachten Ladekurve. Temperatur, Säule und Batteriezustand können die tatsächliche Ladezeit beeinflussen.

```



Dieses Modell ist eine vereinfachte Schätzung und darf nicht als garantierte technische Ladeleistung bezeichnet werden.



\## 15. Schnellrechner



Unterhalb des Hauptbereichs einen Schnellrechner anbieten.



Eingabe:



```text

geladene Energiemenge in kWh

```



Auswahl, ob die Eingabe bedeutet:



\- im Akku gespeicherte Energie

\- von Steckdose bzw. Ladesäule bezogene Energie



Ausgaben:



\- zusätzliche Reichweite

\- Kosten zuhause mit aktuellem PV-Netz-Mix

\- Kosten bei reinem Netzstrom

\- Kosten unterwegs

\- benötigte Zeit zuhause

\- benötigte Zeit bei ausgewählter öffentlicher Ladeleistung



Ladeverluste müssen abhängig von der ausgewählten Bezugsart korrekt behandelt werden.



\## 16. Preisvergleich



Kompakter dynamischer Vergleich für 10 kWh bezogene Energie:



\- PV-Strom

\- PV-Netz-Mix

\- reiner Netzstrom

\- öffentliche Ladestation

\- Benzinkosten für dieselbe rechnerische Strecke



Alle Werte werden aus den aktuellen Einstellungen berechnet.



\## 17. Einstellungen



Oben rechts ein deutlich sichtbares Zahnrad-Symbol.



Einstellbar sind alle Standardwerte aus Abschnitt 7.



Zusätzliche Anforderungen:



\- PV-Anteil über Schieberegler von 0 bis 100 %

\- verständliche Labels und Hilfetexte

\- Änderungen unmittelbar speichern

\- Einstellungsebene klar vom aktuellen Ladevorgang unterscheiden

\- Zurücksetzen auf Standardwerte mit Bestätigung

\- Dark Mode und Light Mode

\- Theme-Auswahl lokal speichern

\- vorzugsweise auch Einstellung „Systemeinstellung verwenden“



\## 18. Bedienung und Design



Mobile-first umsetzen.



Anforderungen:



\- keine horizontale Scrollbar

\- große Touch-Flächen

\- gute Lesbarkeit

\- numerische Smartphone-Tastatur für Zahlenfelder

\- klare visuelle Hierarchie

\- Karten und dezente Icons

\- sofortige Aktualisierung bei Eingaben

\- optionaler Button \*\*„Neu berechnen“\*\*, aber nicht als Voraussetzung

\- Light Mode und Dark Mode

\- installierbare PWA

\- Offline-Nutzung nach erstem Laden

\- keine Cloud-Verbindung

\- keine Registrierung

\- keine Werbung

\- keine externen Tracking-Dienste



Icons dürfen aus einer schlanken Icon-Bibliothek stammen oder als eigene, zugängliche SVG-Komponenten umgesetzt werden.



Benötigte Symbolthemen:



\- Akku

\- Steckdose

\- Sonne

\- Stromnetz

\- öffentliche Ladestation

\- Uhr

\- Reichweite

\- Euro

\- Verbrauch

\- Benzinvergleich

\- Einstellungen



\## 19. Validierung



Mindestens folgende Regeln umsetzen:



\- Ladezustand nur zwischen 0 und 100 %

\- Akkuenergie nie größer als Akkukapazität

\- Verbrauch größer als 0

\- Ladeleistung größer als 0

\- Preise nicht negativ

\- Ladeeffizienz zwischen 50 und 100 %

\- PV-Anteil zwischen 0 und 100 %

\- Stunden und Minuten nicht negativ

\- Minuten sinnvoll normalisieren oder auf 0 bis 59 begrenzen

\- Ziel unter aktuellem Ladezustand als „bereits erreicht“

\- keine negativen Ergebnisse

\- kein `NaN`

\- kein `Infinity`

\- verständliche deutsche Fehlermeldungen

\- Eingabefehler möglichst direkt am jeweiligen Feld anzeigen



\## 20. Persistenz



Im Local Storage speichern:



\- geänderte Standardwerte

\- Theme

\- optional zuletzt verwendete Dashboard-Eingaben

\- aktuelle Auswahl des Ladeorts

\- aktuelle Verbrauchseinstellung



Speicherschlüssel versionieren, zum Beispiel:



```text

kona-laderechner.settings.v1

kona-laderechner.session.v1

kona-laderechner.theme.v1

```



Beim Einlesen:



\- JSON sicher parsen

\- Werte validieren

\- fehlende Felder mit Standardwerten ergänzen

\- beschädigte Daten ignorieren

\- zukünftige Migrationen ermöglichen



\## 21. PWA



Mindestens erforderlich:



\- Web-App-Manifest

\- Name und Kurzname

\- Theme- und Hintergrundfarbe

\- geeignete App-Icons

\- `display: standalone`

\- Service Worker

\- Offline-Fallback für die App-Shell

\- korrekte Registrierung des Service Workers

\- installierbarer Build



Keine externen Laufzeitressourcen verwenden, die die Offline-Funktion verhindern.



\## 22. Tests



Automatisierte Tests mindestens für:



1\. PV-Netz-Mischpreis

2\. Synchronisierung Ladezustand und Akkuenergie

3\. aktuelle Reichweite

4\. Energiebedarf bis Ziel-SOC

5\. Ladeverluste und bezogene Energie

6\. Kostenberechnung

7\. konstante Ladedauer

8\. abschnittsweise Kona-Ladekurve

9\. Begrenzung auf Akkukapazität im Zeitmodus

10\. Stromkosten pro 100 km

11\. Benzinkosten und Ersparnis

12\. Ziele unter aktuellem SOC

13\. ungültige Eingaben

14\. Schutz vor `NaN`, `Infinity` und negativen Ergebnissen

15\. Local-Storage-Fallback bei beschädigten Daten



Tests sollen fachliche Grenzfälle enthalten, insbesondere:



\- 0 % und 100 % Ladezustand

\- Ziel entspricht aktuellem Ladezustand

\- Laden von 49 % bis 51 %

\- Laden über mehrere DC-Ladekurvenabschnitte

\- Säulenleistung unterhalb der Ladekurvenleistung

\- 100 % PV und 0 % PV

\- Wirkungsgrad 50 % und 100 %

\- Zeitmodus mit rechnerischer Überladung



\## 23. Qualitätssicherung



Vor Abschluss einer Aufgabe ausführen:



```bash

npm run test

npm run lint

npm run build

```



Falls ein Typecheck nicht im Build enthalten ist, ergänze und nutze:



```bash

npm run typecheck

```



Prüfe außerdem manuell:



\- Smartphone-Breite ab ca. 320 px

\- Tablet- und Desktop-Darstellung

\- keine horizontale Scrollbar

\- Light Mode und Dark Mode

\- Local-Storage-Persistenz

\- Zurücksetzen der Einstellungen

\- Offline-Verhalten des Produktions-Builds

\- Tastaturbedienbarkeit

\- verständliche Fehlermeldungen

\- alle Buttons besitzen eine echte Funktion



\## 24. README



Pflege eine `README.md` mit:



\- Zweck der App

\- Funktionsübersicht

\- verwendeter Technik

\- Voraussetzungen

\- Installation

\- Start im Entwicklungsmodus

\- Tests

\- Produktions-Build

\- PWA-Hinweisen

\- Beschreibung der wichtigsten Formeln

\- Hinweis, dass Ladezeiten und Reichweiten Schätzwerte sind



\## 25. Git und Repository



Remote-Repository:



```text

origin: https://github.com/stefkowski-cpu/E-Auto-Rechner

```



Regeln:



\- Vor Änderungen aktiven Branch prüfen.

\- Keine Force-Pushes.

\- Keine Zugangsdaten, Tokens oder lokalen Umgebungsdateien committen.

\- Geeignete `.gitignore` verwenden.

\- `node\_modules`, Build-Ausgaben und Editor-Dateien nicht committen.

\- Bestehende Branch-Struktur respektieren.

\- Commits klein und verständlich halten.

\- Commit-Nachrichten auf Deutsch oder in klarem technischem Englisch formulieren.

\- Nur committen oder pushen, wenn der Nutzer dies ausdrücklich beauftragt.

\- Keine Git-Historie umschreiben.



\## 26. Definition of Done



Eine Funktion gilt erst als fertig, wenn:



\- sie sichtbar und vollständig bedienbar ist

\- Berechnungen fachlich korrekt sind

\- Eingaben validiert werden

\- mobile Darstellung funktioniert

\- keine Platzhalter vorhanden sind

\- relevante Tests bestehen

\- Lint und Build erfolgreich sind

\- keine offensichtlichen Konsolenfehler auftreten

\- Dokumentation bei Bedarf aktualisiert wurde



\## 27. Priorisierung bei widersprüchlichen Anforderungen



Bei Konflikten gilt folgende Reihenfolge:



1\. mathematische und fachliche Korrektheit

2\. Schutz vor fehlerhaften oder irreführenden Ergebnissen

3\. bestehende ausdrücklich bestätigte Nutzeranforderungen

4\. mobile Bedienbarkeit

5\. Barrierearmut

6\. Wartbarkeit und Tests

7\. visuelle Verfeinerung



Triff bei kleinen technischen Detailfragen selbstständig eine vernünftige Entscheidung. Ändere jedoch keine fachlichen Annahmen stillschweigend. Dokumentiere relevante Annahmen im Abschlussbericht oder im README.

