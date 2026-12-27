/**
 * audioStore: Verhalten aus B1 (Lokal/Server zuverlässig, Rückfall sichtbar),
 * B6 (Einstellungen gelten für den ganzen Lauf) und B8 (Entfernen/Leeren bricht ab).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import axios from 'axios'
import * as wasm from '@/services/WasmAudioService'
import { useAudioStore } from '@/stores/audioStore'
import { audioFile, byId, flush, pendingUntilAborted, serverOk } from './storeTestUtils'

vi.mock('axios', () => ({
  default: { post: vi.fn(), isCancel: vi.fn() },
}))

vi.mock('@/services/WasmAudioService', () => ({
  shouldProcessLocally: vi.fn(),
  convertLocally: vi.fn(),
  loadFFmpeg: vi.fn(),
  terminateFFmpeg: vi.fn(),
}))

const post = vi.mocked(axios.post)
const shouldProcessLocally = vi.mocked(wasm.shouldProcessLocally)
const convertLocally = vi.mocked(wasm.convertLocally)
const loadFFmpeg = vi.mocked(wasm.loadFFmpeg)
const terminateFFmpeg = vi.mocked(wasm.terminateFFmpeg)

type Loaded = Awaited<ReturnType<typeof wasm.loadFFmpeg>>

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  post.mockReset()
  vi.mocked(axios.isCancel).mockReset().mockReturnValue(false)
  shouldProcessLocally.mockReset().mockReturnValue(false)
  convertLocally.mockReset()
  loadFFmpeg.mockReset().mockResolvedValue({} as Loaded)
  terminateFFmpeg.mockReset()
  URL.createObjectURL = vi.fn(() => 'blob:converted')
  URL.revokeObjectURL = vi.fn()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('B1: Lokal/Server', () => {
  it('wartet vor dem Lauf auf FFmpeg.wasm, statt kleine Dateien still zum Server zu schicken', async () => {
    shouldProcessLocally.mockReturnValue(true)
    let finishLoad: () => void = () => {}
    loadFFmpeg.mockImplementation(
      () => new Promise<Loaded>((r) => (finishLoad = () => r({} as Loaded)))
    )
    convertLocally.mockResolvedValue(new Blob([new Uint8Array(8)]))
    const store = useAudioStore()
    const [file] = store.addFiles([audioFile()])

    const run = store.convertAllFiles()
    await flush()
    expect(store.isPreparing).toBe(true)
    expect(post).not.toHaveBeenCalled()

    finishLoad()
    await run

    expect(store.isPreparing).toBe(false)
    expect(post).not.toHaveBeenCalled()
    expect(byId(store.audioFiles, file.id).processedLocally).toBe(true)
    expect(store.lastRunServerFallbacks).toBe(0)
  })

  it('zeigt „Server“, wenn FFmpeg.wasm nicht geladen werden kann', async () => {
    shouldProcessLocally.mockReturnValue(true)
    loadFFmpeg.mockRejectedValue(new Error('wasm_load_timeout'))
    const store = useAudioStore()
    const [file] = store.addFiles([audioFile()])
    await flush()

    expect(store.wasmFailed).toBe(true)
    expect(byId(store.audioFiles, file.id).processedLocally).toBe(false)
    const [later] = store.addFiles([audioFile('b.wav')])
    expect(later.processedLocally).toBe(false)
  })

  it('zählt Dateien, die nach einem lokalen Fehler auf dem Server umgewandelt wurden', async () => {
    shouldProcessLocally.mockReturnValue(true)
    convertLocally.mockRejectedValue(new Error('wasm_exec_timeout'))
    post.mockResolvedValue(serverOk())
    const store = useAudioStore()
    store.addFiles([audioFile('a.wav'), audioFile('b.wav')])
    await flush()

    await store.convertAllFiles()

    expect(store.lastRunServerFallbacks).toBe(2)
    expect(store.audioFiles.every((f) => !f.processedLocally)).toBe(true)
  })

  it('zählt nur erfolgreiche Rückfälle: scheitert auch der Server, zählt die Datei nicht mit', async () => {
    shouldProcessLocally.mockReturnValue(true)
    convertLocally.mockRejectedValue(new Error('wasm_empty_output'))
    post.mockRejectedValueOnce(new Error('conversion_failed'))
    post.mockResolvedValueOnce(serverOk())
    const store = useAudioStore()
    const [broken, ok] = store.addFiles([audioFile('kaputt.mp3'), audioFile('b.wav')])
    await flush()

    await store.convertAllFiles()

    expect(byId(store.audioFiles, broken.id).status).toBe('error')
    expect(byId(store.audioFiles, ok.id).status).toBe('completed')
    expect(store.lastRunServerFallbacks).toBe(1)
  })

  it('zählt einen Rückfall nicht mit, der auf dem Server abgebrochen wurde', async () => {
    shouldProcessLocally.mockReturnValue(true)
    convertLocally.mockRejectedValue(new Error('wasm_empty_output'))
    post.mockImplementation((_url, _data, config) =>
      pendingUntilAborted(config?.signal as AbortSignal)
    )
    const store = useAudioStore()
    const [file] = store.addFiles([audioFile()])
    await flush()

    const run = store.convertAllFiles()
    await flush()
    expect(post).toHaveBeenCalledTimes(1)
    store.cancelConversion()

    expect(await run).toEqual({ cancelled: true })
    expect(byId(store.audioFiles, file.id).status).toBe('pending')
    expect(store.lastRunServerFallbacks).toBe(0)
  })

  it('„Abbrechen“ beendet auch das Warten auf FFmpeg.wasm', async () => {
    shouldProcessLocally.mockReturnValue(true)
    loadFFmpeg.mockImplementation(() => new Promise<Loaded>(() => {}))
    const store = useAudioStore()
    store.addFiles([audioFile()])

    const run = store.convertAllFiles()
    await flush()
    store.cancelConversion()

    expect(await run).toEqual({ cancelled: true })
    expect(store.isPreparing).toBe(false)
    expect(post).not.toHaveBeenCalled()
  })
})

describe('B6: Einstellungen gelten für den ganzen Lauf', () => {
  it('ein Formatwechsel während des Laufs ändert weder Ziel noch Dateiendung', async () => {
    const store = useAudioStore()
    store.setFormat('mp3')
    let resolveFirst: (v: ReturnType<typeof serverOk>) => void = () => {}
    post.mockImplementationOnce(() => new Promise((r) => (resolveFirst = r)))
    post.mockResolvedValue(serverOk('b-1.mp3'))
    const [a] = store.addFiles([audioFile('a.wav')])

    const run = store.convertAllFiles()
    await flush()
    store.setFormat('ogg')
    resolveFirst(serverOk('a-1.mp3'))
    await run

    const sent = post.mock.calls[0][1] as FormData
    expect(sent.get('format')).toBe('mp3')
    expect(byId(store.audioFiles, a.id).convertedName).toBe('a.mp3')
  })
})

describe('B8: Entfernen und Leeren brechen laufende Umwandlungen ab', () => {
  it('Entfernen einer laufenden Server-Datei bricht ihre Anfrage ab', async () => {
    const store = useAudioStore()
    post.mockImplementation((_url, _data, config) =>
      pendingUntilAborted((config as { signal?: AbortSignal }).signal)
    )
    const [file] = store.addFiles([audioFile()])

    const run = store.convertAllFiles()
    await flush()
    const signal = (post.mock.calls[0][2] as { signal: AbortSignal }).signal
    store.removeFile(file.id)

    expect(signal.aborted).toBe(true)
    await run
    expect(store.audioFiles).toHaveLength(0)
    expect(store.isConverting).toBe(false)
  })

  it('Entfernen der gerade lokal laufenden Datei beendet FFmpeg.wasm', async () => {
    shouldProcessLocally.mockReturnValue(true)
    let rejectLocal: (e: Error) => void = () => {}
    convertLocally.mockImplementation(
      () => new Promise<Blob>((_, reject) => (rejectLocal = reject))
    )
    terminateFFmpeg.mockImplementation(() => rejectLocal(new Error('terminated')))
    const store = useAudioStore()
    const [file] = store.addFiles([audioFile()])
    await flush()

    const run = store.convertAllFiles()
    await flush()
    store.removeFile(file.id)
    await run

    expect(terminateFFmpeg).toHaveBeenCalled()
    expect(post).not.toHaveBeenCalled()
  })

  it('„Alle löschen“ bricht den Lauf ab und startet keine weitere Datei', async () => {
    const store = useAudioStore()
    post.mockImplementation((_url, _data, config) =>
      pendingUntilAborted((config as { signal?: AbortSignal }).signal)
    )
    store.addFiles([audioFile('a.wav'), audioFile('b.wav'), audioFile('c.wav'), audioFile('d.wav')])

    const run = store.convertAllFiles()
    await flush()
    const calls = post.mock.calls.length
    store.clearAllFiles()
    expect(await run).toEqual({ cancelled: true })

    expect(post.mock.calls.length).toBe(calls)
    expect(store.audioFiles).toHaveLength(0)
    expect(store.isConverting).toBe(false)
  })
})
