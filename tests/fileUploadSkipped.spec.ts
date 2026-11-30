/**
 * FileUpload (B9): Nicht unterstützte Dateien, z. B. Cover-Bilder in einem
 * Ordner, ergeben eine einzige Sammelmeldung; die ganze Fläche öffnet die Auswahl.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, type App } from 'vue'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import FileUpload from '@/components/FileUpload.vue'
import { i18n } from '@/locales'
import { useAudioStore } from '@/stores/audioStore'
import { useToast } from '@/composables/useToast'

vi.mock('@/services/WasmAudioService', () => ({
  shouldProcessLocally: vi.fn(() => false),
  convertLocally: vi.fn(),
  loadFFmpeg: vi.fn(),
  terminateFFmpeg: vi.fn(),
}))

let app: App | null = null
let host: HTMLElement
let pinia: Pinia

function mountUpload(): void {
  host = document.createElement('div')
  document.body.appendChild(host)
  app = createApp(FileUpload).use(pinia).use(i18n)
  app.mount(host)
}

function selectFiles(files: File[]): void {
  const input = host.querySelector<HTMLInputElement>('input[type="file"]:not([webkitdirectory])')
  if (!input) throw new Error('Kein Datei-Eingabefeld')
  Object.defineProperty(input, 'files', { value: files, configurable: true })
  input.dispatchEvent(new Event('change'))
}

const file = (name: string, type = '') => new File([new Uint8Array([1])], name, { type })

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  useToast().toasts.value = []
  i18n.global.locale.value = 'de'
})

afterEach(() => {
  app?.unmount()
  host.remove()
  app = null
})

describe('FileUpload – übersprungene Dateien (B9)', () => {
  it('meldet mehrere nicht unterstützte Dateien in einer einzigen Meldung', async () => {
    mountUpload()
    selectFiles([
      file('01.mp3', 'audio/mpeg'),
      file('cover.jpg', 'image/jpeg'),
      file('folder.png', 'image/png'),
      file('playlist.m3u'),
    ])
    const store = useAudioStore()
    await vi.waitFor(() => expect(store.audioFiles).toHaveLength(1))

    const toasts = useToast().toasts.value
    const skipped = toasts.filter((t) => String(t.message ?? '').includes('übersprungen'))
    expect(skipped).toHaveLength(1)
    expect(skipped[0].message).toBe('3 Dateien übersprungen (kein unterstütztes Audioformat)')
    expect(toasts.filter((t) => t.type === 'error')).toHaveLength(0)
  })

  it('ein Klick auf die Fläche öffnet die Dateiauswahl', () => {
    mountUpload()
    const input = host.querySelector<HTMLInputElement>('input[type="file"]:not([webkitdirectory])')
    const area = host.querySelector<HTMLElement>('.drop-area')
    if (!input || !area) throw new Error('Eingabefeld oder Fläche fehlt')
    const click = vi.spyOn(input, 'click').mockImplementation(() => {})
    area.click()
    expect(click).toHaveBeenCalledTimes(1)
  })
})
