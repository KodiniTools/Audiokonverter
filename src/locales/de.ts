/** Deutsch ist die Referenz: Ihre Struktur ist das Schema für alle anderen Sprachen. */
const de = {
  app: {
    title: 'Audio Konverter',
    subtitle: 'MP3 in WAV umwandeln, FLAC in MP3 und mehr',
    titleLead: 'Audio',
    titleAccent: 'Konverter',
  },
  console: {
    input: 'Eingang',
    uploadHeading: 'Dateien hochladen',
    maxSize: 'bis {size} MB',
    playlist: 'Playliste',
    empty: 'Noch keine Dateien ausgewählt',
    ready: 'Bereit – Audiodateien auswählen',
    output: 'Ausgabe: {format} · {quality}',
  },
  nav: {
    home: 'Start',
    toggleTheme: 'Design',
    language: 'Sprache',
  },
  upload: {
    title: 'Upload',
    dragDrop: 'Dateien hierher ziehen oder klicken',
    supportedFormats: 'MP3 • WAV • FLAC • OGG • AAC • M4A • OPUS • AIFF • WMA • WEBM • ZIP',
    selectFiles: 'Dateien wählen',
    selectFolder: 'Ordner wählen',
    pasteHint: 'oder aus der Zwischenablage einfügen (Strg + V)',
    filesSelected: '{count} Datei | {count} Dateien',
    extracting: 'ZIP wird entpackt …',
    skipped:
      '{count} Datei übersprungen (kein unterstütztes Audioformat) | {count} Dateien übersprungen (kein unterstütztes Audioformat)',
  },
  zip: {
    extracted: '{count} Audiodatei entpackt. | {count} Audiodateien entpackt.',
    skipped: '{count} andere Datei übersprungen. | {count} andere Dateien übersprungen.',
    noAudio: 'Enthält keine unterstützten Audiodateien',
    archiveTooLarge: 'Archiv zu groß (max. 500MB)',
    tooManyEntries: 'Archiv enthält zu viele Einträge (max. 1000)',
    invalid: 'Kein gültiges oder ein verschlüsseltes ZIP-Archiv',
    entryFailed: 'Konnte nicht entpackt werden',
    limitReached: 'Entpack-Limit von 2GB erreicht, restliche Dateien übersprungen',
  },
  player: {
    noTrack: 'Kein Titel ausgewählt – Datei in der Liste anklicken',
    playHint: 'Zum Abspielen anklicken',
    seek: 'Wiedergabeposition',
  },
  conversion: {
    title: 'Einstellungen',
    format: 'Format',
    formatHints: {
      mp3: 'Klein & überall kompatibel — ideal für Musik und Podcasts',
      wav: 'Verlustfrei & unkomprimiert — für professionelle Bearbeitung',
      flac: 'Verlustfrei & komprimiert — perfekt für Archivierung',
      ogg: 'Open-Source-Alternative zu MP3, gute Qualität bei kleiner Dateigröße',
      aac: 'Bessere Qualität als MP3 bei gleicher Dateigröße — Standard auf Apple-Geräten',
      m4a: 'AAC in Apple-Verpackung — ideal für iTunes und iOS',
      opus: 'Modernster Codec, beste Qualität bei niedrigen Bitraten — ideal für Streaming',
      aiff: 'Verlustfrei — Apples professionelles Studio-Format',
      wma: 'Windows Media Audio — für ältere Windows-Geräte',
    },
    quality: 'Qualität',
    qualityLevels: {
      low: 'Niedrig',
      medium: 'Mittel',
      high: 'Hoch',
      maximum: 'Maximum',
    },
    convert: 'Konvertieren',
    converting: 'Läuft...',
    preparing: 'Wird vorbereitet\u2026',
    cancel: 'Abbrechen',
    cancelling: 'Wird abgebrochen...',
    progress: 'Fortschritt',
  },
  fileList: {
    title: 'Dateien',
    empty: 'Noch keine Dateien',
    remove: 'Entfernen',
    size: 'Größe',
  },
  actions: {
    clearAll: 'Leeren',
    downloadAll: 'Alle laden',
    downloading: 'Lädt...',
    downloadAllAsZip: 'ZIP Download',
    creatingZip: 'Erstelle ZIP...',
    downloadOptions: 'Download',
    exportMetadata: 'Metadaten',
    download: 'Download',
    retry: 'Wiederholen',
    confirm: 'Bestätigen',
    cancel: 'Abbrechen',
    confirmDeleteAll: 'Möchten Sie wirklich alle Dateien löschen?',
    play: 'Abspielen',
    pause: 'Pause',
    volume: 'Lautstärke',
  },
  status: {
    processing: 'Läuft...',
    converting: 'Läuft...',
    completed: 'Fertig',
    error: 'Fehler',
    ready: 'Bereit',
    waiting: 'Wartet...',
    completedOf: '{completed} von {total} Dateien konvertiert',
    local: 'Lokal',
    server: 'Server',
  },
  toast: {
    success: 'Erfolg',
    error: 'Fehler',
    warning: 'Warnung',
    info: 'Info',
    fileAdded: 'Hinzugefügt',
    fileRemoved: 'Entfernt',
    conversionComplete: 'Fertig!',
    conversionFailed: 'Fehlgeschlagen',
    conversionCancelled: 'Konvertierung abgebrochen',
    allFilesCleared: 'Alle gelöscht',
    unsupportedFormat: 'Format nicht unterstützt',
    noFilesToDownload: 'Keine Dateien zum Download',
    zipDownloadStarted: 'ZIP-Download gestartet',
    zipDownloadFailed: 'ZIP-Download fehlgeschlagen',
    allFilesDownloaded: 'Alle Dateien heruntergeladen',
    downloadFailed: 'Download fehlgeschlagen',
    fileExpired:
      'Die Datei liegt nicht mehr auf dem Server (Ergebnisse werden nach 6 Stunden gelöscht). Bitte erneut konvertieren.',
    serverFallback:
      '{count} Datei wurde auf dem Server statt im Browser umgewandelt. | {count} Dateien wurden auf dem Server statt im Browser umgewandelt.',
  },
  errors: {
    uploadFailed: 'Upload fehlgeschlagen',
    conversionFailed: 'Konvertierung fehlgeschlagen',
    noFiles: 'Keine Dateien',
    fileTooLarge: 'Zu groß (max. 300MB)',
    networkError: 'Netzwerkfehler',
    serverError: 'Serverfehler',
    unsupportedFile: 'Nicht unterstützt',
  },
  /** Verständliche Meldungen zu fehlgeschlagenen Konvertierungen (siehe utils/conversionErrors.ts). */
  conversionErrors: {
    serverBusy:
      'Der Server ist gerade ausgelastet. Bitte klicken Sie in einer Minute auf „Wiederholen“.',
    timeout: 'Die Umwandlung hat zu lange gedauert.',
    network: 'Netzwerkfehler. Bitte prüfen Sie die Verbindung und klicken Sie auf „Wiederholen“.',
    tooLarge: 'Zu groß (max. 300MB)',
    expired:
      'Die Datei liegt nicht mehr auf dem Server (Ergebnisse werden nach 6 Stunden gelöscht). Bitte erneut konvertieren.',
    failed:
      'Die Datei konnte nicht umgewandelt werden. Ist sie beschädigt oder kein unterstütztes Audioformat?',
  },
  tools: {
    title: 'Unsere Audio-Tools',
    visitTool: 'Zum Tool',
    visualizer: {
      title: 'Audio Visualizer',
      description:
        'Verwandeln Sie Ihre Musik in ein visuelles Erlebnis! Dieses moderne Tool bietet eine professionelle Echtzeit-Visualisierung Ihrer Audiodaten direkt im Browser.',
    },
    normalizer: {
      title: 'Audio Normalisierer',
      description:
        'Mit dem Audio Normalizer bringen Sie Ihre gesamte Musikbibliothek auf ein einheitliches Lautstärkeniveau, ohne die Klangqualität zu beeinträchtigen.',
    },
    equalizer: {
      title: 'Equalizer 19',
      description:
        'Der Equalizer 19 ist ein leistungsstarker 19-Band-Equalizer, der auf der Web Audio API basiert und eine chirurgisch genaue Frequenzkontrolle ermöglicht.',
    },
    musicPlayer: {
      title: 'Ultimativer Musikplayer',
      description:
        'Spielen Sie MP3, WAV, FLAC und mehr direkt im Browser ab – mit Visualisierung, Playlist-Verwaltung und Equalizer. Ihre Dateien bleiben auf Ihrem Gerät.',
    },
    playlistGenerator: {
      title: 'Playlist Generator',
      description:
        'Erstellen Sie aus Ihren MP3-, WAV- oder FLAC-Dateien Playlists im Format M3U, XSPF oder JSON – Titel sortieren, benennen und herunterladen.',
    },
    playlistConverter: {
      title: 'Playlist Konverter',
      description:
        'Fügen Sie mehrere MP3- oder WAV-Dateien zu einer einzigen Audiodatei zusammen – als WebM, MP3 oder OGG in wählbarer Qualität.',
    },
  },
  import: {
    received: '{count} übergebene Datei übernommen | {count} übergebene Dateien übernommen',
    failed: 'Übergebene Dateien konnten nicht gelesen werden',
  },
  wizard: {
    title: 'Wie geht es weiter?',
    playlist: 'Playlist erstellen',
    playlistDesc: 'Playlist aus konvertierten Dateien generieren',
    visualizer: 'Im Visualizer ansehen',
    visualizerDesc: 'Echtzeit-Visualisierung Ihrer Audiodaten',
    normalizer: 'Lautstärke normalisieren',
    normalizerDesc: 'Einheitliches Level für alle Dateien',
    equalizer: 'Im Equalizer anpassen',
    equalizerDesc: 'Präzise Frequenzkontrolle',
    newFiles: 'Neue Dateien konvertieren',
    preparing: 'Wird vorbereitet\u2026',
    shareSuccess: '{count} Datei übergeben | {count} Dateien übergeben',
    shareFailed: 'Dateien konnten nicht übergeben werden',
  },
  share: {
    facebook: 'Auf Facebook teilen',
    file: 'Teilen',
    all: 'Alle teilen',
    sharing: 'Wird vorbereitet...',
    done: '{count} Datei geteilt | {count} Dateien geteilt',
    ready: 'Dateien sind bereit zum Teilen',
    shareNow: 'Jetzt teilen',
    unsupported: 'Teilen hier nicht möglich',
    downloadInstead:
      'Dieser Browser kann die Datei nicht teilen, sie wird stattdessen heruntergeladen.',
    failed: 'Teilen fehlgeschlagen',
  },
  faq: {
    title: 'FAQ',
    questions: {
      formats: {
        q: 'Welche Formate werden unterstützt?',
        a: 'MP3, WAV, FLAC, OGG, AAC, M4A, OPUS, AIFF und WMA werden unterstützt. Zusätzlich lassen sich WebM-Dateien (z. B. Aufnahmen aus dem Browser) als Quelle in jedes dieser Formate umwandeln.',
      },
      quality: {
        q: 'Was bedeutet die Qualitätseinstellung?',
        a: 'Mit dem Regler wählen Sie eine von 10 Stufen, von „Niedrig“ bis „Maximum“ (Standard: Stufe 7). Unter dem Regler steht, was die Stufe beim gewählten Format bedeutet, etwa 256 kbps bei MP3 oder 24 Bit bei WAV. Höhere Stufe heißt besserer Klang und größere Datei; bei FLAC ändert sich nur die Kompression, der Klang bleibt verlustfrei.',
      },
      privacy: {
        q: 'Sind meine Dateien sicher?',
        a: 'Dateien bis 20 MB werden direkt in Ihrem Browser umgewandelt und verlassen Ihr Gerät nicht. Größere Dateien, und kleine nur dann, wenn die Umwandlung im Browser nicht möglich ist, werden auf den KodiniTools-Server übertragen; die Dateiliste zeigt dann „Server“. Dort wird die Originaldatei direkt nach der Umwandlung gelöscht, das Ergebnis spätestens nach 6 Stunden.',
      },
      batch: {
        q: 'Kann ich mehrere Dateien gleichzeitig konvertieren?',
        a: 'Ja. Wählen Sie mehrere Dateien, einen ganzen Ordner oder ein ZIP-Archiv. „Konvertieren“ wandelt alle in das gewählte Format um; danach laden Sie sie einzeln, mit „Alle laden“ oder als „ZIP Download“ herunter.',
      },
    },
  },
}

/** Struktur der Übersetzungen; en.ts wird per `satisfies` dagegen geprüft. */
export type MessageSchema = typeof de

export default de
