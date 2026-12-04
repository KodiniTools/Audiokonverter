/**
 * ConversionSettings im Geräte-Look: Der Regler füllt sich bis zum Knopf,
 * die Skala markiert die aktuelle Stufe und der Ausgabe-Chip nennt Format und Qualität.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import ConversionSettings from '@/components/ConversionSettings.vue'
import { i18n } from '@/locales'
import { useAudioStore } from '@/stores/audioStore'

vi.mock('@/services/WasmAudioService', () => ({
  shouldProcessLocally: vi.fn(() => false),
  convertLocally: vi.fn(),
  loadFFmpeg: vi.fn(),
  terminateFFmpeg: vi.fn(),
}))

let app: App | null = null
let host: HTMLElement
let pinia: Pinia

function mountSettings(): void {
  host = document.createElement('div')
  document.body.appendChild(host)
  app = createApp(ConversionSettings).use(pinia).use(i18n)
  app.mount(host)
}

const slider = (): HTMLInputElement => {
  const el = host.querySelector<HTMLInputElement>('#quality-slider')
  if (!el) throw new Error('Qualitätsregler fehlt')
  return el
}

describe('ConversionSettings im Geräte-Look', () => {
  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    i18n.global.locale.value = 'de'
  })

  afterEach(() => {
    app?.unmount()
    app = null
    host.remove()
  })

  it('füllt den Regler bis zur gewählten Stufe', async () => {
    const store = useAudioStore()
    mountSettings()

    store.currentQuality = 1
    await nextTick()
    expect(slider().style.getPropertyValue('--fill')).toBe('0%')

    store.currentQuality = 10
    await nextTick()
    expect(slider().style.getPropertyValue('--fill')).toBe('100%')
  })

  it('markiert genau eine Stufe der Skala', async () => {
    const store = useAudioStore()
    store.currentQuality = 10
    mountSettings()
    await nextTick()

    const active = host.querySelectorAll('.eq-plate-scale .is-active')
    expect(active).toHaveLength(1)
    expect(active[0]?.textContent?.trim()).toBe('Maximum')
  })

  it('nennt im Ausgabe-Chip Format und Qualität', async () => {
    const store = useAudioStore()
    store.currentFormat = 'flac'
    store.currentQuality = 10
    mountSettings()
    await nextTick()

    expect(host.querySelector('.format-chip')?.textContent?.trim()).toBe('Ausgabe: FLAC · Maximum')
  })

  it('sperrt Format und Regler während der Konvertierung', async () => {
    const store = useAudioStore()
    mountSettings()
    store.isConverting = true
    await nextTick()

    expect(slider().disabled).toBe(true)
    expect(host.querySelector<HTMLSelectElement>('#format-select')?.disabled).toBe(true)
  })
})
