/**
 * Abschlussmeldung nach „Konvertieren“: „Fertig!“ nur, wenn alle Dateien des Laufs
 * gelungen sind; sonst „x von y Dateien konvertiert“ bzw. „Fehlgeschlagen“.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, type App } from 'vue'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import axios from 'axios'
import ConversionSettings from '@/components/ConversionSettings.vue'
import { i18n } from '@/locales'
import { useAudioStore } from '@/stores/audioStore'
import { useToast } from '@/composables/useToast'
import { audioFile, flush, pendingUntilAborted, serverOk } from './storeTestUtils'

vi.mock('axios', () => ({
  default: { post: vi.fn(), isCancel: vi.fn(() => false) },
}))

vi.mock('@/services/WasmAudioService', () => ({
  shouldProcessLocally: vi.fn(() => false),
  convertLocally: vi.fn(),
  loadFFmpeg: vi.fn(),
  terminateFFmpeg: vi.fn(),
}))

const post = vi.mocked(axios.post)
const { toasts } = useToast()

let app: App | null = null
let host: HTMLElement
let pinia: Pinia

function clickConvert(): void {
  const button = host.querySelector<HTMLButtonElement>('.btn-convert')
  if (!button) throw new Error('Knopf „Konvertieren“ fehlt')
  button.click()
}

async function runWith(...files: File[]): Promise<void> {
  useAudioStore().addFiles(files)
  await flush()
  clickConvert()
  await flush()
  await flush()
}

const shown = () => toasts.value.map(({ type, title }) => ({ type, title }))

beforeEach(() => {
  localStorage.clear()
  toasts.value = []
  post.mockReset()
  pinia = createPinia()
  setActivePinia(pinia)
  i18n.global.locale.value = 'de'
  host = document.createElement('div')
  document.body.appendChild(host)
  app = createApp(ConversionSettings).use(pinia).use(i18n)
  app.mount(host)
})

afterEach(() => {
  app?.unmount()
  app = null
  host.remove()
})

describe('Abschlussmeldung der Konvertierung', () => {
  it('meldet „Fertig!“, wenn alle Dateien gelungen sind', async () => {
    post.mockResolvedValue(serverOk())
    await runWith(audioFile('a.wav'), audioFile('b.wav'))
    expect(shown()).toEqual([{ type: 'success', title: 'Fertig!' }])
  })

  it('nennt bei einem Teilerfolg, wie viele Dateien gelungen sind', async () => {
    post.mockRejectedValueOnce(new Error('conversion_failed'))
    post.mockResolvedValue(serverOk())
    await runWith(audioFile('kaputt.wav'), audioFile('b.wav'), audioFile('c.wav'))
    expect(shown()).toEqual([{ type: 'warning', title: '2 von 3 Dateien konvertiert' }])
  })

  it('meldet „Fehlgeschlagen“, wenn keine Datei gelungen ist', async () => {
    post.mockRejectedValue(new Error('conversion_failed'))
    await runWith(audioFile('a.wav'), audioFile('b.wav'))
    expect(shown()).toEqual([{ type: 'error', title: 'Fehlgeschlagen' }])
  })

  it('zählt nur die Dateien des aktuellen Laufs, nicht früher fertige', async () => {
    post.mockResolvedValueOnce(serverOk())
    await runWith(audioFile('a.wav'))
    toasts.value = []

    post.mockRejectedValue(new Error('conversion_failed'))
    await runWith(audioFile('kaputt.wav'))
    expect(shown()).toEqual([{ type: 'error', title: 'Fehlgeschlagen' }])
  })

  it('meldet nach einem Abbruch nur den Abbruch', async () => {
    post.mockImplementation((_url, _data, config) =>
      pendingUntilAborted((config as { signal?: AbortSignal }).signal)
    )
    await runWith(audioFile('a.wav'))
    useAudioStore().cancelConversion()
    await flush()
    expect(shown()).toEqual([{ type: 'info', title: 'Konvertierung abgebrochen' }])
  })
})
