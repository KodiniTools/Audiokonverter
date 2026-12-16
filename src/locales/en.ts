import type { MessageSchema } from './de'

// `satisfies` meldet fehlende und überzählige Schlüssel gegenüber de.ts beim Type-Check.
const en = {
  app: {
    title: 'Audio Converter',
    subtitle: 'Convert MP3 to WAV, FLAC to MP3 and more',
    titleLead: 'Audio',
    titleAccent: 'Converter',
  },
  console: {
    input: 'Input',
    uploadHeading: 'Upload files',
    maxSize: 'up to {size} MB',
    playlist: 'Playlist',
    empty: 'No files selected yet',
    ready: 'Ready – select audio files',
    output: 'Output: {format} · {quality}',
  },
  nav: {
    home: 'Home',
    toggleTheme: 'Theme',
    language: 'Language',
  },
  upload: {
    title: 'Upload',
    dragDrop: 'Drop files here or click to browse',
    supportedFormats: 'MP3 • WAV • FLAC • OGG • AAC • M4A • OPUS • AIFF • WMA • WEBM • ZIP',
    selectFiles: 'Choose files',
    selectFolder: 'Choose folder',
    pasteHint: 'or paste from clipboard (Ctrl + V)',
    filesSelected: '{count} file | {count} files',
    extracting: 'Extracting ZIP …',
    skipped:
      '{count} file skipped (not a supported audio format) | {count} files skipped (not a supported audio format)',
  },
  zip: {
    extracted: '{count} audio file extracted. | {count} audio files extracted.',
    skipped: '{count} other file skipped. | {count} other files skipped.',
    noAudio: 'Contains no supported audio files',
    archiveTooLarge: 'Archive too large (max. 500MB)',
    tooManyEntries: 'Archive has too many entries (max. 1000)',
    invalid: 'Not a valid ZIP archive, or it is encrypted',
    entryFailed: 'Could not be extracted',
    limitReached: 'Extraction limit of 2GB reached, remaining files skipped',
  },
  player: {
    noTrack: 'No track selected – click a file in the list',
    playHint: 'Click to play',
    seek: 'Seek position',
  },
  conversion: {
    title: 'Settings',
    format: 'Format',
    formatHints: {
      mp3: 'Small & universally compatible — ideal for music and podcasts',
      wav: 'Lossless & uncompressed — for professional editing',
      flac: 'Lossless & compressed — perfect for archiving',
      ogg: 'Open-source alternative to MP3, good quality at small file sizes',
      aac: 'Better quality than MP3 at the same file size — standard on Apple devices',
      m4a: 'AAC in an Apple container — ideal for iTunes and iOS',
      opus: 'Most modern codec, best quality at low bitrates — ideal for streaming',
      aiff: "Lossless — Apple's professional studio format",
      wma: 'Windows Media Audio — for older Windows devices',
    },
    quality: 'Quality',
    qualityLevels: {
      low: 'Low',
      medium: 'Medium',
      high: 'High',
      maximum: 'Maximum',
    },
    convert: 'Convert',
    converting: 'Converting...',
    preparing: 'Preparing\u2026',
    cancel: 'Cancel',
    cancelling: 'Cancelling...',
    progress: 'Progress',
  },
  fileList: {
    title: 'Files',
    empty: 'No files yet',
    remove: 'Remove',
    size: 'Size',
  },
  actions: {
    clearAll: 'Clear',
    downloadAll: 'Download All',
    downloading: 'Downloading...',
    downloadAllAsZip: 'ZIP Download',
    creatingZip: 'Creating ZIP...',
    downloadOptions: 'Download',
    exportMetadata: 'Metadata',
    download: 'Download',
    retry: 'Retry',
    confirm: 'Confirm',
    cancel: 'Cancel',
    confirmDeleteAll: 'Are you sure you want to delete all files?',
    play: 'Play',
    pause: 'Pause',
    volume: 'Volume',
  },
  status: {
    processing: 'Processing...',
    converting: 'Processing...',
    completed: 'Done',
    error: 'Error',
    ready: 'Ready',
    waiting: 'Waiting...',
    completedOf: '{completed} of {total} files converted',
    local: 'Local',
    server: 'Server',
  },
  toast: {
    success: 'Success',
    error: 'Error',
    warning: 'Warning',
    info: 'Info',
    fileAdded: 'Added',
    fileRemoved: 'Removed',
    conversionComplete: 'Done!',
    conversionFailed: 'Failed',
    conversionCancelled: 'Conversion cancelled',
    allFilesCleared: 'All cleared',
    unsupportedFormat: 'Format not supported',
    noFilesToDownload: 'No files to download',
    zipDownloadStarted: 'ZIP download started',
    zipDownloadFailed: 'ZIP download failed',
    allFilesDownloaded: 'All files downloaded',
    downloadFailed: 'Download failed',
    fileExpired:
      'The file is no longer on the server (results are deleted after 6 hours). Please convert it again.',
    serverFallback:
      '{count} file was converted on the server instead of in the browser. | {count} files were converted on the server instead of in the browser.',
  },
  errors: {
    uploadFailed: 'Upload failed',
    conversionFailed: 'Conversion failed',
    noFiles: 'No files',
    fileTooLarge: 'Too large (max. 300MB)',
    networkError: 'Network error',
    serverError: 'Server error',
    unsupportedFile: 'Not supported',
  },
  conversionErrors: {
    serverBusy: 'The server is busy right now. Please click “Retry” in a minute.',
    timeout: 'The conversion took too long.',
    network: 'Network error. Please check your connection and click “Retry”.',
    tooLarge: 'Too large (max. 300MB)',
    expired:
      'The file is no longer on the server (results are deleted after 6 hours). Please convert it again.',
    failed: 'The file could not be converted. Is it damaged or not a supported audio format?',
  },
  tools: {
    title: 'Our Audio Tools',
    visitTool: 'Open Tool',
    visualizer: {
      title: 'Visualizer',
      description:
        'Turn your finished audio files into a music video with reactive audio visualization, text and images right in the browser.',
    },
    normalizer: {
      title: 'Audio Normalizer',
      description:
        'Bring your audio files to a consistent loudness (LUFS), one by one or as a batch.',
    },
    equalizer: {
      title: '19-Band Equalizer',
      description:
        'Shape the sound of your audio files before or after converting with 19 frequency bands and a compressor right in the browser.',
    },
    musicPlayer: {
      title: 'Ultimate Music Player',
      description:
        'Play MP3, WAV, FLAC and more right in your browser, with visualization, playlist management and an equalizer. Your files stay on your device.',
    },
    playlistGenerator: {
      title: 'Audio Playlist Generator',
      description:
        'Create M3U, XSPF or JSON playlists from your MP3, WAV or FLAC files: sort and name the tracks, then download.',
    },
    playlistConverter: {
      title: 'Audio Playlist Converter',
      description:
        'Merge multiple MP3 or WAV files into a single audio file, as WebM, MP3 or OGG with selectable quality.',
    },
  },
  import: {
    received: '{count} handed-over file added | {count} handed-over files added',
    failed: 'Handed-over files could not be read',
  },
  wizard: {
    title: "What's next?",
    playlist: 'Create Playlist',
    playlistDesc: 'Generate a playlist from converted files',
    visualizer: 'View in Visualizer',
    visualizerDesc: 'Real-time visualization of your audio',
    normalizer: 'Normalize volume',
    normalizerDesc: 'Consistent volume for all files',
    equalizer: 'Adjust in Equalizer',
    equalizerDesc: 'Precise frequency control',
    newFiles: 'Convert new files',
    preparing: 'Preparing\u2026',
    shareSuccess: '{count} file handed over | {count} files handed over',
    shareFailed: 'Could not hand over files',
  },
  share: {
    facebook: 'Share on Facebook',
    file: 'Share',
    all: 'Share all',
    sharing: 'Preparing...',
    done: '{count} file shared | {count} files shared',
    ready: 'Files are ready to share',
    shareNow: 'Share now',
    unsupported: 'Sharing not available here',
    downloadInstead: 'This browser cannot share the file, so it will be downloaded instead.',
    failed: 'Sharing failed',
  },
  faq: {
    title: 'FAQ',
    questions: {
      formats: {
        q: 'Which formats are supported?',
        a: 'MP3, WAV, FLAC, OGG, AAC, M4A, OPUS, AIFF and WMA are supported. WebM files (e.g. browser recordings) can also be used as a source and converted to any of these formats.',
      },
      quality: {
        q: 'What does the quality setting mean?',
        a: 'The slider sets one of 10 levels, from “Low” to “Maximum” (default: level 7). Below the slider you see what the level means for the chosen format, e.g. 256 kbps for MP3 or 24-bit for WAV. A higher level means better sound and a larger file; for FLAC only the compression changes and the sound stays lossless.',
      },
      privacy: {
        q: 'Are my files safe?',
        a: 'Files up to 20 MB are converted directly in your browser and do not leave your device, whatever the format (WMA included). Larger files are sent encrypted to our server; your file list then shows “Server”. Smaller files only go to the server if the conversion in the browser fails, for example because the converter cannot be loaded there. Processing takes place on our server in Germany (GDPR-compliant). There your original is deleted right after the conversion, the finished result after 6 hours at the latest.',
      },
      batch: {
        q: 'Can I convert multiple files at once?',
        a: 'Yes. Choose several files, a whole folder or a ZIP archive. “Convert” turns them all into the chosen format; then download them one by one, with “Download All” or as a “ZIP Download”.',
      },
    },
  },
} satisfies MessageSchema

export default en
