# Audio-Konverter

Audiodateien zwischen MP3, WAV, FLAC, OGG, AAC, M4A, OPUS, AIFF und WMA umwandeln.
Live: <https://kodinitools.com/audiokonverter/> (App: `/audiokonverter/app`).

## Funktionen

- **Eingabe:** MP3, WAV, FLAC, OGG, AAC, M4A, OPUS, AIFF (`.aiff`, `.aif`), WMA, WebM (`.webm`, `.weba`)
  sowie ZIP-Archive mit solchen Dateien (im Browser entpackt). Hinzufügen per Auswahl,
  Ordner, Drag & Drop oder Strg+V.
- **Ausgabe:** MP3, WAV, FLAC, OGG, AAC, M4A, OPUS, AIFF, WMA.
- **Qualität:** Regler mit 10 Stufen (Standard 7). Die Werte je Format stehen in
  [`backend/codecProfiles.json`](backend/codecProfiles.json), z. B. MP3 64–320 kbps,
  OPUS 32–256 kbps, WAV 16/24/32 Bit, FLAC Kompressionsstufe 0–8.
- **Cover und Tags:** Tags werden übernommen. Eingebettete Cover bleiben nur bei MP3 und FLAC
  erhalten; bei allen anderen Formaten wird die Bildspur verworfen (`-vn`). WMA wird immer
  mit 44,1 kHz gespeichert.
- **Download:** einzeln, „Alle laden“ oder „ZIP Download“; Teilen (Web Share API) und
  Übergabe an andere KodiniTools-Werkzeuge über IndexedDB (`?source=audiokonverter`).
- Format und Qualität werden in `localStorage` (`audiokonverter_settings`) gespeichert und
  sind während einer laufenden Umwandlung gesperrt.

## Verarbeitung: Browser oder Server

| Datei | Weg | Anzeige in der Liste |
| --- | --- | --- |
| bis 20 MB | FFmpeg.wasm im Browser, kein Upload | „Lokal“ |
| über 20 MB | Upload an `backend/server.js` | „Server“ |
| bis 20 MB, Browser-Umwandlung nicht möglich | Server (Rückfall) | „Server“ + Hinweis mit Anzahl |

- Vor dem ersten lokalen Lauf wartet die App, bis FFmpeg.wasm geladen ist („Wird vorbereitet…“).
  Scheitert das Laden, gehen die Dateien sichtbar an den Server.
- Lokal läuft eine Datei nach der anderen, auf dem Server bis zu 3 gleichzeitig.
- Server: Originaldatei wird nach der Umwandlung gelöscht, Ergebnisse nach 6 Stunden
  (`CONVERT_TTL_MS`). Zeitlimit: 2 Minuten plus Länge der Aufnahme, höchstens 30 Minuten.
- Limits: 300 MB pro Datei; ZIP höchstens 500 MB, 1.000 Einträge, 2 GB entpackt.

Details zum Backend (Endpunkte, Umgebungsvariablen, Deploy): [`backend/README.md`](backend/README.md).

## Technik

Vue 3 (Composition API, `<script setup>`), TypeScript, Pinia, Vue Router, vue-i18n (DE/EN),
Vite mit PWA-Plugin, FFmpeg.wasm (`@ffmpeg/core` 0.12.6). Backend: Node/Express mit ffmpeg.

```
src/
  components/     Oberfläche (FileUpload, FileList, ConversionSettings, GlobalActions, StatusDisplay …)
  config/         codecProfiles.ts (liest backend/codecProfiles.json)
  services/       WasmAudioService (FFmpeg.wasm), serverJob (Fortschritt per SSE)
  stores/         audioStore (Warteschlange, Lokal/Server, Abbruch)
  utils/          Dateitypen, ZIP, Fehlerzuordnung, Download
  locales/        de.ts, en.ts
backend/          server.js, codecArgs.js, jobs.js, Tests
tests/            Vitest
```

## Entwicklung

```bash
npm install
npm run dev          # Vite; /api und /files gehen an http://localhost:3001
PORT=3001 node backend/server.js   # Backend lokal (ffmpeg und ffprobe im PATH)

npm test             # Vitest
npm run type-check
npm run lint
cd backend && PORT=9105 FILES_DIR=$(mktemp -d) node test/convert.test.cjs
```

Deploy: `deploy.sh` (Linux) bzw. `deploy.ps1` (Windows).

## Lizenz

MIT. Autor: Dinko Ramić, [KodiniTools](https://kodinitools.com).
