import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import axios from 'axios'
import {
  shouldProcessLocally,
  convertLocally,
  loadFFmpeg,
  terminateFFmpeg,
} from '@/services/WasmAudioService'
import { runPool } from '@/utils/runPool'
import {
  API_BASE,
  cancelServerJob,
  followServerJob,
  isServerJob,
  type ServerConvertResult,
  type ServerJobCreated,
} from '@/services/serverJob'
import type { AudioFile, AudioFormat, ConversionResult, SavedSettings } from '@/types'

/** Format und Qualität eines Laufs; beim Start festgehalten, damit Änderungen ihn nicht mischen. */
export interface RunSettings {
  format: AudioFormat
  quality: number
}

const STORAGE_KEY = 'audiokonverter_settings'

// Höchstens so viele Server-Konvertierungen gleichzeitig. Das Backend begrenzt
// zusätzlich die ffmpeg-Prozesse (FFMPEG_MAX_CONCURRENT in backend/server.js).
// Lokal (FFmpeg.wasm) läuft immer nur eine Datei: es gibt eine FFmpeg-Instanz
// und einen Fortschritts-Handler.
export const SERVER_CONCURRENCY = 3

/** Anteil des Uploads am Fortschritt einer Server-Konvertierung (in %); der Rest ist die Verarbeitung. */
export const UPLOAD_SHARE = 50

function loadSavedSettings(): SavedSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as SavedSettings) : {}
  } catch {
    return {}
  }
}

const saved = loadSavedSettings()

export const useAudioStore = defineStore('audio', () => {
  // State
  const audioFiles = ref<AudioFile[]>([])
  const convertedFiles = ref<AudioFile[]>([])
  const isConverting = ref(false)
  // True, sobald der Nutzer auf Abbrechen geklickt hat (bis der Lauf endet)
  const isCancelling = ref(false)
  const currentFormat = ref<AudioFormat>((saved.format as AudioFormat) ?? 'mp3')
  const currentQuality = ref<number>(saved.quality ?? 7)
  const conversionProgress = ref<Record<string, number>>({})
  const wasmReady = ref(false)
  const wasmLoading = ref(false)
  // FFmpeg.wasm ließ sich nicht laden: kleine Dateien gehen ab dann direkt an den Server
  const wasmFailed = ref(false)
  // „Konvertieren“ wartet auf das Laden von FFmpeg.wasm
  const isPreparing = ref(false)
  // Dateien bis 20 MB, die im letzten Lauf statt im Browser auf dem Server umgewandelt wurden
  const lastRunServerFallbacks = ref(0)
  // Ergebnis des letzten Laufs; abgebrochene und entfernte Dateien zählen in keinem von beiden
  const lastRunCompleted = ref(0)
  const lastRunFailed = ref(0)

  // Steuert den Abbruch des laufenden Konvertierungslaufs (Server + WASM)
  let abortController: AbortController | null = null
  // Abbruch je Datei (Entfernen während der Umwandlung); folgt dem Lauf-Abbruch
  const fileAborts = new Map<string, AbortController>()
  // Datei, die gerade lokal (FFmpeg.wasm) umgewandelt wird
  let localRunningId: string | null = null
  let wasmPromise: Promise<void> | null = null
  let serverFallbacks = 0

  // Computed
  const hasFiles = computed(() => audioFiles.value.length > 0)
  const hasConvertedFiles = computed(() => convertedFiles.value.length > 0)
  const fileCount = computed(() => audioFiles.value.length)
  const totalSize = computed(() => audioFiles.value.reduce((sum, f) => sum + f.size, 0))

  function getConvertedFileName(originalName: string, newFormat: AudioFormat): string {
    const lastDotIndex = originalName.lastIndexOf('.')
    const baseName = lastDotIndex > 0 ? originalName.substring(0, lastDotIndex) : originalName
    return `${baseName}.${newFormat}`
  }

  function addFiles(files: FileList | File[]): AudioFile[] {
    const newFiles: AudioFile[] = Array.from(files).map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'pending',
      progress: 0,
      convertedUrl: null,
      convertedName: null,
      convertedSize: null,
      convertedFormat: null,
      processedLocally: shouldProcessLocally(file) && !wasmFailed.value,
      error: null,
    }))

    audioFiles.value.push(...newFiles)

    if (newFiles.some((f) => f.processedLocally) && !wasmReady.value) {
      void preloadWasm()
    }

    return newFiles
  }

  /**
   * Lädt FFmpeg.wasm (einmal; parallele Aufrufe teilen sich das Laden). Scheitert
   * es, werden wartende kleine Dateien als „Server“ gekennzeichnet.
   */
  function preloadWasm(): Promise<void> {
    if (wasmReady.value || wasmFailed.value) return Promise.resolve()
    if (wasmPromise) return wasmPromise
    wasmLoading.value = true
    wasmPromise = (async () => {
      try {
        await loadFFmpeg()
        wasmReady.value = true
      } catch (err) {
        console.warn('FFmpeg.wasm konnte nicht geladen werden, Fallback auf Server:', err)
        wasmFailed.value = true
        for (const f of audioFiles.value) {
          if (f.status !== 'completed') f.processedLocally = false
        }
      } finally {
        wasmLoading.value = false
        wasmPromise = null
      }
    })()
    return wasmPromise
  }

  // Lokal (FFmpeg.wasm) erzeugte Ergebnisse liegen als Blob-URL im Speicher und
  // müssen freigegeben werden. Server-Ergebnisse sind normale Pfade.
  // Aufrufer stoppen vorher den Player, falls er die URL gerade abspielt.
  function revokeConvertedUrl(file: AudioFile): void {
    if (file.convertedUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(file.convertedUrl)
      file.convertedUrl = null
    }
  }

  /** Bricht die Umwandlung einer einzelnen Datei ab (falls sie gerade läuft oder wartet). */
  function abortFile(fileId: string): void {
    fileAborts.get(fileId)?.abort()
    if (localRunningId === fileId) terminateFFmpeg()
  }

  function removeFile(fileId: string): void {
    const index = audioFiles.value.findIndex((f) => f.id === fileId)
    if (index === -1) return
    abortFile(fileId)
    revokeConvertedUrl(audioFiles.value[index])
    audioFiles.value.splice(index, 1)
    convertedFiles.value = convertedFiles.value.filter((f) => f.id !== fileId)
  }

  function clearAllFiles(): void {
    // Laufende Umwandlungen abbrechen; der Lauf setzt isConverting selbst zurück
    cancelConversion()
    audioFiles.value.forEach(revokeConvertedUrl)
    audioFiles.value = []
    convertedFiles.value = []
    conversionProgress.value = {}
  }

  function updateFileProgress(
    fileId: string,
    progress: number,
    status?: AudioFile['status']
  ): void {
    const file = audioFiles.value.find((f) => f.id === fileId)
    if (file) {
      file.progress = progress
      if (status) file.status = status
    }
    conversionProgress.value[fileId] = progress
  }

  async function convertFileLocally(
    fileData: AudioFile,
    settings: RunSettings,
    signal?: AbortSignal
  ): Promise<ConversionResult> {
    updateFileProgress(fileData.id, 0, 'converting')
    localRunningId = fileData.id

    try {
      const blob = await convertLocally(
        fileData.file,
        settings.format,
        settings.quality,
        (progress) => updateFileProgress(fileData.id, Math.min(progress, 99))
      )

      updateFileProgress(fileData.id, 100, 'completed')
      const file = audioFiles.value.find((f) => f.id === fileData.id)

      if (file) {
        file.convertedUrl = URL.createObjectURL(blob)
        file.convertedName = getConvertedFileName(fileData.name, settings.format)
        file.convertedFormat = settings.format.toUpperCase()
        file.convertedSize = blob.size
        file.status = 'completed'
        file.processedLocally = true
        convertedFiles.value.push(file)
      }

      return { success: true }
    } catch (error) {
      // Abbruch durch den Nutzer: nicht auf den Server ausweichen, sondern die
      // Datei sauber zurücksetzen (die hochgeladene Datei bleibt erhalten).
      if (signal?.aborted) {
        resetCancelledFile(fileData.id)
        return { success: false, error: 'cancelled' }
      }
      console.warn('Lokale Konvertierung fehlgeschlagen, Fallback auf Server:', error)
      // Sichtbar machen: Die Datei geht jetzt doch auf den Server
      const file = audioFiles.value.find((f) => f.id === fileData.id)
      if (file) file.processedLocally = false
      localRunningId = null
      const result = await convertFileRemotely(fileData, settings, signal)
      // Erst nach dem Ergebnis zählen: Die Meldung gilt nur für Dateien, die der
      // Server wirklich umgewandelt hat, nicht für gescheiterte oder abgebrochene.
      if (result.success) serverFallbacks++
      return result
    } finally {
      if (localRunningId === fileData.id) localRunningId = null
    }
  }

  async function convertFileRemotely(
    fileData: AudioFile,
    settings: RunSettings,
    signal?: AbortSignal
  ): Promise<ConversionResult> {
    const formData = new FormData()
    formData.append('file', fileData.file)
    formData.append('format', settings.format)
    formData.append('quality', String(settings.quality))
    // Job-Modus: echter Fortschritt per Server-Sent Events. Ein Backend ohne
    // Job-Modus ignoriert das Feld und antwortet wie bisher synchron.
    formData.append('mode', 'job')

    updateFileProgress(fileData.id, 0, 'converting')
    let jobId: string | null = null

    try {
      const response = await axios.post<ServerConvertResult | ServerJobCreated>(
        `${API_BASE}/convert`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 600000,
          signal,
          // Upload belegt 0–50 %, die Verarbeitung auf dem Server 50–100 %
          onUploadProgress: (progressEvent) => {
            const total = progressEvent.total ?? 1
            const percent = Math.round((progressEvent.loaded * UPLOAD_SHARE) / total)
            updateFileProgress(fileData.id, Math.min(percent, UPLOAD_SHARE))
          },
        }
      )

      let data: ServerConvertResult = response.data
      if (isServerJob(data)) {
        jobId = data.jobId
        updateFileProgress(fileData.id, UPLOAD_SHARE)
        data = await followServerJob(
          data.jobId,
          (percent) => {
            const total = UPLOAD_SHARE + Math.round((percent * (100 - UPLOAD_SHARE)) / 100)
            updateFileProgress(fileData.id, Math.min(total, 99))
          },
          signal
        )
        jobId = null
      }
      if (!data?.ok) throw new Error(data?.error ?? 'Konvertierung fehlgeschlagen')
      if (!data.url) throw new Error('Server-Antwort unvollständig: url fehlt')
      if (!data.filename) throw new Error('Server-Antwort unvollständig: filename fehlt')

      updateFileProgress(fileData.id, 100, 'completed')
      const file = audioFiles.value.find((f) => f.id === fileData.id)

      if (file) {
        const urlPath = data.url.startsWith('/') ? data.url : `/${data.url}`
        file.convertedUrl = `/audiokonverter${urlPath}`
        file.convertedName = getConvertedFileName(fileData.name, settings.format)
        file.convertedFormat = settings.format.toUpperCase()
        file.convertedSize = data.size ?? null
        file.status = 'completed'
        file.processedLocally = false
        convertedFiles.value.push(file)
      }

      return {
        success: true,
        data: { ok: true, url: data.url, filename: data.filename, size: data.size },
      }
    } catch (error) {
      // Abbruch durch den Nutzer ist kein Fehler: Datei sauber zurücksetzen,
      // die hochgeladene Datei bleibt in der Liste erhalten.
      if (signal?.aborted || axios.isCancel(error)) {
        if (jobId) cancelServerJob(jobId)
        resetCancelledFile(fileData.id)
        return { success: false, error: 'cancelled' }
      }
      updateFileProgress(fileData.id, 0, 'error')
      const file = audioFiles.value.find((f) => f.id === fileData.id)
      if (file) {
        const axiosError = error as { response?: { data?: { error?: string } }; message?: string }
        file.error = axiosError.response?.data?.error ?? (error as Error).message
        file.status = 'error'
      }
      return { success: false, error: (error as Error).message }
    }
  }

  // Setzt eine wegen Abbruch unterbrochene Datei zurück auf 'pending'.
  // Die hochgeladene Quelldatei bleibt dabei vollständig erhalten.
  function resetCancelledFile(fileId: string): void {
    const file = audioFiles.value.find((f) => f.id === fileId)
    if (file && file.status !== 'completed') {
      file.status = 'pending'
      file.progress = 0
      file.error = null
    }
    delete conversionProgress.value[fileId]
  }

  /** Eigenes Abbruch-Signal je Datei, das auch beim Abbruch des ganzen Laufs auslöst. */
  function fileSignal(fileId: string, runSignal: AbortSignal): AbortSignal {
    const controller = new AbortController()
    if (runSignal.aborted) controller.abort()
    else runSignal.addEventListener('abort', () => controller.abort(), { once: true })
    fileAborts.set(fileId, controller)
    return controller.signal
  }

  function isLocal(fileData: AudioFile): boolean {
    return wasmReady.value && fileData.processedLocally && shouldProcessLocally(fileData.file)
  }

  async function convertFile(
    fileData: AudioFile,
    settings: RunSettings,
    runSignal: AbortSignal
  ): Promise<ConversionResult> {
    const signal = fileSignal(fileData.id, runSignal)
    try {
      if (signal.aborted) return { success: false, error: 'cancelled' }
      const result = isLocal(fileData)
        ? await convertFileLocally(fileData, settings, signal)
        : await convertFileRemotely(fileData, settings, signal)
      if (result.success) lastRunCompleted.value++
      else if (!signal.aborted) lastRunFailed.value++
      return result
    } finally {
      fileAborts.delete(fileData.id)
    }
  }

  /** Neuer Versuch einer Datei: zuerst wieder im Browser, wenn sie klein genug ist. */
  function resetRoute(fileData: AudioFile): void {
    if (fileData.status === 'error') {
      fileData.processedLocally = shouldProcessLocally(fileData.file) && !wasmFailed.value
    }
  }

  /** Wartet vor dem Lauf auf FFmpeg.wasm, wenn kleine Dateien im Browser umgewandelt werden sollen. */
  async function waitForWasm(files: AudioFile[], signal: AbortSignal): Promise<void> {
    if (wasmReady.value || wasmFailed.value || signal.aborted) return
    if (!files.some((f) => f.processedLocally && shouldProcessLocally(f.file))) return
    isPreparing.value = true
    try {
      // „Abbrechen“ beendet auch das Warten; das Laden selbst läuft im Hintergrund weiter.
      await new Promise<void>((resolve) => {
        signal.addEventListener('abort', () => resolve(), { once: true })
        preloadWasm().then(resolve, resolve)
      })
    } finally {
      isPreparing.value = false
    }
  }

  /**
   * Führt einen Konvertier-Lauf exklusiv aus: setzt isConverting, legt den
   * Abbruch-Controller an, den cancelConversion() auslöst, und setzt nach einem
   * Abbruch noch laufende Dateien auf 'pending' zurück. Läuft bereits eine
   * Konvertierung, gibt es null zurück und es passiert nichts.
   */
  async function runExclusive<T>(
    task: (signal: AbortSignal, settings: RunSettings) => Promise<T>
  ): Promise<T | null> {
    if (isConverting.value) return null

    isConverting.value = true
    isCancelling.value = false
    serverFallbacks = 0
    lastRunCompleted.value = 0
    lastRunFailed.value = 0
    // Frischen Abbruch-Controller für diesen Lauf erstellen
    abortController = new AbortController()
    const signal = abortController.signal
    // Format und Qualität gelten für den ganzen Lauf (die Auswahl ist währenddessen gesperrt)
    const settings: RunSettings = { format: currentFormat.value, quality: currentQuality.value }

    try {
      return await task(signal, settings)
    } finally {
      lastRunServerFallbacks.value = serverFallbacks
      // Falls abgebrochen: noch als 'converting' markierte Dateien sauber
      // zurücksetzen. Die hochgeladenen Dateien bleiben immer erhalten.
      if (signal.aborted) {
        for (const f of audioFiles.value) {
          if (f.status === 'converting') resetCancelledFile(f.id)
        }
      }
      isConverting.value = false
      isCancelling.value = false
      abortController = null
    }
  }

  async function convertAllFiles(): Promise<{ cancelled: boolean }> {
    const outcome = await runExclusive(async (signal, settings) => {
      const pendingFiles = audioFiles.value.filter(
        (f) => f.status === 'pending' || f.status === 'error'
      )
      pendingFiles.forEach(resetRoute)
      await waitForWasm(pendingFiles, signal)
      if (signal.aborted) return { cancelled: true }

      const localFiles: AudioFile[] = []
      const serverFiles: AudioFile[] = []
      for (const fileData of pendingFiles) {
        if (isLocal(fileData)) localFiles.push(fileData)
        else serverFiles.push(fileData)
      }

      // Beide Warteschlangen laufen nebeneinander; nach einem Abbruch startet
      // keine von beiden eine neue Datei. Entfernte Dateien werden übersprungen.
      const stillListed = (f: AudioFile) => audioFiles.value.some((x) => x.id === f.id)
      await Promise.all([
        runPool(localFiles, 1, signal, (f) =>
          stillListed(f) ? convertFile(f, settings, signal) : Promise.resolve()
        ),
        runPool(serverFiles, SERVER_CONCURRENCY, signal, (f) =>
          stillListed(f) ? convertFile(f, settings, signal) : Promise.resolve()
        ),
      ])

      return { cancelled: signal.aborted }
    })
    return outcome ?? { cancelled: false }
  }

  /**
   * Konvertiert eine fehlgeschlagene Datei erneut. Läuft nur, wenn gerade
   * keine Konvertierung aktiv ist, und lässt sich wie convertAllFiles() über
   * cancelConversion() abbrechen. `started: false`, wenn sie nicht lief
   * (Konvertierung aktiv, Datei unbekannt oder nicht im Status 'error').
   */
  async function retryFile(
    fileId: string
  ): Promise<{ started: boolean; cancelled: boolean; result?: ConversionResult }> {
    const fileData = audioFiles.value.find((f) => f.id === fileId)
    if (!fileData || fileData.status !== 'error') return { started: false, cancelled: false }

    const outcome = await runExclusive(async (signal, settings) => {
      resetRoute(fileData)
      fileData.error = null
      await waitForWasm([fileData], signal)
      const result = await convertFile(fileData, settings, signal)
      return { started: true, cancelled: signal.aborted, result }
    })
    return outcome ?? { started: false, cancelled: false }
  }

  // Laufende Konvertierung sauber abbrechen (Nutzer-Aktion).
  // Bricht sowohl die Server- (axios) als auch die lokale WASM-Konvertierung ab.
  // Bereits fertige Ergebnisse und alle hochgeladenen Dateien bleiben erhalten.
  function cancelConversion(): void {
    if (!isConverting.value) return
    isCancelling.value = true
    abortController?.abort()
    // Laufende lokale FFmpeg-Konvertierung sofort beenden
    terminateFFmpeg()
  }

  function setFormat(format: AudioFormat): void {
    currentFormat.value = format
  }

  function setQuality(quality: number): void {
    currentQuality.value = quality
  }

  watch([currentFormat, currentQuality], ([format, quality]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ format, quality }))
    } catch {}
  })

  return {
    audioFiles,
    convertedFiles,
    isConverting,
    isCancelling,
    currentFormat,
    currentQuality,
    conversionProgress,
    wasmReady,
    wasmLoading,
    wasmFailed,
    isPreparing,
    lastRunServerFallbacks,
    lastRunCompleted,
    lastRunFailed,
    hasFiles,
    hasConvertedFiles,
    fileCount,
    totalSize,
    addFiles,
    removeFile,
    clearAllFiles,
    updateFileProgress,
    convertAllFiles,
    retryFile,
    cancelConversion,
    setFormat,
    setQuality,
  }
})
