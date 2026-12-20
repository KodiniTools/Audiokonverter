import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import de from '@/locales/de'

const root = resolve(__dirname, '..')
const html = readFileSync(resolve(root, 'index.html'), 'utf8')
const pkg = readFileSync(resolve(root, 'package.json'), 'utf8')

/** Sichtbarer Teil der Landingpage ohne Kommentare. */
const landing = html
  .slice(html.indexOf('<main class="audio-landing'), html.indexOf('</main>'))
  .replace(/<!--[\s\S]*?-->/g, '')
/** Deutsche Texte des Inline-Übersetzers (bis zum englischen Block). */
const inlineDe = html.slice(html.indexOf('var translations = {'), html.indexOf('\n    en: {'))

const FORMAL = /\b(Sie|Ihnen|Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihres)\b/

describe('Landingpage-Texte', () => {
  it('spricht Besucher durchgängig mit „Du“ an', () => {
    expect(landing).not.toMatch(FORMAL)
    expect(inlineDe).not.toMatch(FORMAL)
    expect(JSON.stringify(de)).not.toMatch(FORMAL)
    expect(html.slice(0, html.indexOf('</head>'))).not.toMatch(/Konvertieren Sie/)
  })

  it('zeigt die FAQ direkt nach der Anleitung und die Tool-Karten als letzten Abschnitt', () => {
    const steps = landing.indexOf('id="how-it-works"')
    const faq = landing.indexOf('id="faq"')
    const cta = landing.indexOf('cta-section')
    const tools = landing.indexOf('data-i18n="tools.eyebrow"')
    expect(steps).toBeGreaterThan(-1)
    expect(faq).toBeGreaterThan(steps)
    expect(cta).toBeGreaterThan(faq)
    expect(tools).toBeGreaterThan(cta)
    // Zwischen Anleitung und FAQ liegt kein weiterer Abschnitt
    expect(landing.slice(steps, faq).match(/<section/g)).toHaveLength(1)
    expect(landing.slice(tools).match(/<section/g)).toBeNull()
  })

  it('benennt die Tools wie das Hauptmenü', () => {
    for (const name of [
      'Visualizer',
      'Audio-Normalizer',
      '19-Band Equalizer',
      'Ultimativer Musikplayer',
      'Wiedergabelisten-Generator',
      'Wiedergabelisten-Konverter',
    ]) {
      expect(landing).toContain(`>${name}</h3>`)
      expect(inlineDe).toContain(`title: '${name}'`)
    }
    expect(landing + inlineDe).not.toMatch(
      /Audio Normalisierer|Playlist Generator|Playlist Konverter|Equalizer 19/
    )
  })

  it('beschreibt in der Datenschutz-FAQ das tatsächliche Verhalten', () => {
    // Die Grenze ist allein die Dateigröße (WASM_THRESHOLD), nicht das Format.
    const service = readFileSync(resolve(root, 'src/services/WasmAudioService.ts'), 'utf8')
    expect(service).toMatch(/WASM_THRESHOLD = 20 \* 1024 \* 1024/)
    expect(service).toMatch(/return file\.size <= WASM_THRESHOLD/)
    const answer = de.faq.questions.privacy.a
    expect(answer).toContain('Dateien bis 20 MB')
    expect(answer).toContain('Server in Deutschland (DSGVO-konform)')
    expect(answer).toContain('spätestens nach 6 Stunden')
    expect(landing).toContain(answer)
    expect(inlineDe).toContain(answer)
  })

  it('zeigt in den Karten keine Symbole', () => {
    expect(landing).not.toMatch(/feature-card-icon|step-icon|tool-icon/)
    const cards = landing.match(
      /<(?:div|li|a)[^>]*class="(?:feature-card|step-card|tool-card)[\s\S]*?<h3/g
    )
    expect(cards).toHaveLength(15)
    for (const card of cards ?? []) expect(card).not.toContain('<svg')
  })

  it('kommt ohne Emojis und ohne Font Awesome aus', () => {
    expect(html).not.toMatch(/\p{Extended_Pictographic}/u)
    expect(html).not.toMatch(/font-?awesome|class="fa[srb]? |\bfa-[a-z]/i)
    expect(pkg).not.toMatch(/fortawesome/)
  })

  it('spielt das Hero-Video einmal ab, ohne Schleife und ohne Taste, in DE und EN', () => {
    expect(landing).toMatch(/<video[^>]*\sautoplay\s+muted\s+playsinline/)
    expect(landing).not.toMatch(/<video[^>]*\sloop/)
    const figure = landing.slice(landing.indexOf('<figure'), landing.indexOf('</figure>'))
    expect(figure).not.toMatch(/<button|media-toggle/)
    expect(landing).toMatch(/data-i18n-label="landing\.hero\.videoLabel"/)
    expect(landing).not.toMatch(/<img[^>]*audio-konverter-hero/)
    expect(html).toContain('(prefers-reduced-motion: reduce)')
    const en = html.slice(html.indexOf('\n    en: {'))
    expect(inlineDe).toContain('videoLabel:')
    expect(en).toContain('videoLabel:')
  })

  it('liefert ein echtes Video aus (nicht leer, WebM-Kennung)', () => {
    const video = readFileSync(resolve(root, 'public/audio-konverter-landingpage.webm'))
    expect(video.length).toBeGreaterThan(100_000)
    // EBML-Kopf jeder WebM-/Matroska-Datei
    expect([...video.subarray(0, 4)]).toEqual([0x1a, 0x45, 0xdf, 0xa3])
  })
})
