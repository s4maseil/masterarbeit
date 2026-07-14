# Breath & Cold Tracker

Eine moderne, mobile-first Web-App für Atemarbeit (Breathwork), Retention-Tracking und
Kälteexposition – inspiriert von bekannten Atem- und Kältetrainingsmethoden, aber als
**eigenständige App** entwickelt. Sie ist **keine offizielle App einer Person oder Marke**
(insbesondere keine offizielle Wim-Hof-App) und verwendet keine geschützten Namen, Logos,
Sounds oder Designs.

**Alle Daten bleiben lokal in deinem Browser** (LocalStorage). Es gibt keine Accounts,
keine Cloud und keine externen APIs.

## Features

- **Breathwork Session Builder**: Runden (1–10), Atemzüge pro Runde (10–60),
  Ein-/Ausatemdauer, Atemrhythmus-Presets (ruhig/normal/intensiv/eigen),
  Retention-Modus (manuell, Zielzeit, freier Timer), Erholungsatem, Countdown.
- **Geführter Session-Modus**: Atemkreis-Animation, großer Timer, Fortschrittsbalken
  für Runde und Session, Pause/Fortsetzen, präzise Zeitmessung über `performance.now()`.
- **Retention-Tracking**: Retention per Button oder **Double Tap** beenden,
  Retention-Zeiten je Runde, längste Retention, persönlicher Rekord.
- **Session-Summary** mit subjektivem Feedback (Energie, Fokus, Stress, Stimmung) und Notizen.
- **Cold Exposure Timer**: kalte Dusche, Eisbad, Kältespaziergang; Zielzeit, Temperatur,
  Schwierigkeit und Gefühl danach.
- **Dashboard**: KPIs, SVG-Diagramme (Retention-Entwicklung, Sessions pro Woche),
  Streaks, Verlauf mit Detailansicht und Löschen.
- **Challenges**: 7-Tage Breathwork, 14-Tage Cold Shower, 30-Tage Consistency, eigene
  Challenges; Tage zählen automatisch anhand gespeicherter Sessions oder per Checkbox.
- **Sounds** komplett über die **Web Audio API** synthetisiert (kein Audiomaterial Dritter),
  deaktivierbar, mit Lautstärkeregler. **Vibration** optional, mit sauberem Fallback.
- **PWA**: Manifest, SVG-Icons, Service Worker für Offline-Grundfunktionalität –
  auf dem Smartphone installierbar.
- **Einstellungen**: Standardwerte, Theme (hell/dunkel/system), Export/Import als JSON,
  alle Daten löschen, Sicherheitshinweis erneut anzeigen/zurücksetzen.

## Sicherheitshinweise

- Breathwork nur im Sitzen oder Liegen durchführen.
- Niemals im oder am Wasser, beim Autofahren, Radfahren oder in gefährlichen Situationen.
- Intensive Atemarbeit und Kältebad nicht kombinieren; keine Atemübungen im Wasser.
- Eisbäder nie alleine; langsam steigern.
- Bei Schwangerschaft, Herz-Kreislauf-Problemen, Epilepsie oder Unsicherheit vorher
  medizinisch abklären.
- Bei Schwindel, Schmerzen, Taubheit, Panik oder Unwohlsein sofort abbrechen.
- Die App gibt **keine medizinischen Heilversprechen** und ersetzt keine medizinische Beratung.

Der Sicherheitshinweis muss beim ersten Start bestätigt werden; die Bestätigung wird lokal
gespeichert und kann in den Einstellungen zurückgesetzt werden.

## Lokale Entwicklung

Voraussetzung: Node.js ≥ 20.

```bash
cd breath-cold-tracker
npm install
npm run dev      # Dev-Server (http://localhost:5173)
npm run build    # Produktions-Build nach dist/
npm run preview  # Build lokal testen
```

## Deployment über GitHub Pages

Der Workflow [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) baut die App
bei jedem Push auf den Branch `masterarbeit` und deployt `dist/` über die offiziellen
GitHub-Actions (`configure-pages`, `upload-pages-artifact`, `deploy-pages`).

Einmalig in den Repository-Einstellungen aktivieren:
**Settings → Pages → Source: „GitHub Actions“**.

Die Vite-`base` ist auf `/masterarbeit/` (Repository-Name) gesetzt; das Routing läuft über
Hash-URLs und ist damit GitHub-Pages-kompatibel. Bei einem anderen Repo-Namen kann die Basis
über die Umgebungsvariable `VITE_BASE` überschrieben werden.

## Datenexport / -import

- **Export**: Einstellungen → „Daten exportieren (JSON)“ lädt eine Datei mit allen Sessions,
  Kälte-Einträgen, Challenges und Einstellungen herunter.
- **Import**: Einstellungen → „Daten importieren“ und die zuvor exportierte JSON-Datei
  auswählen. Fehlerhafte oder fremde Dateien werden mit einer verständlichen Meldung abgelehnt.

## Technik

React 18 + TypeScript + Vite, ohne Backend und ohne Chart-/UI-Bibliotheken
(Diagramme als leichtgewichtige SVGs). Zeitmessung über `performance.now()` mit korrektem
Pause/Resume-Verhalten; Double-Tap-Erkennung über Pointer Events (nur während der
Retention-Phase aktiv).
