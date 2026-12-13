/**
 * Tokens v2 (unveränderte Kopie aus dem Collage Maker).
 * Portierung von KodiniTools/Collage-Maker (src/design-system/__tests__/tokens-v2.spec.ts),
 * angepasst an die Einbindung über src/main.ts statt Tailwind.
 */
import { describe, expect, it } from 'vitest'
import tokens from '../../src/design-system/tokens-v2.json'
import {
  breakpointsV2,
  colorCssVarV2,
  colorTokenV2,
  controlSizesV2,
  cssVarV2,
  themeColorsV2,
} from '../../src/design-system/tokens-v2'
import {
  collectTokens,
  contrastRatio,
  normalize,
  parseBlock,
  readRelative,
  type TokenLeaf,
} from './tokenTestUtils'

const base = import.meta.url
const v2Css = readRelative(base, '../../src/design-system/tokens-v2.css')
const mainTs = readRelative(base, '../../src/main.ts')

const rootBlock = parseBlock(v2Css, ':root', 'tokens-v2.css')
const lightBlock = parseBlock(v2Css, '.light-theme', 'tokens-v2.css')
const dataThemeLightBlock = parseBlock(v2Css, ":root[data-theme='light']", 'tokens-v2.css')
const allTokens = collectTokens(tokens)
const withCss = allTokens.filter(
  (token): token is TokenLeaf & { cssVar: string } => token.cssVar !== undefined
)

const THEMES = ['dark', 'light'] as const
const TEXT_TOKENS = ['text', 'text2', 'text3'] as const
const SURFACE_TOKENS = ['surface0', 'surface1', 'surface2'] as const
const STATUS_TOKENS = ['success', 'warning', 'danger', 'info', 'link'] as const
const AA = 4.5

describe('tokens-v2.json ↔ tokens-v2.css', () => {
  it('definiert jedes Token mit CSS-Variable im passenden Block mit identischem Wert', () => {
    expect(withCss.length).toBeGreaterThan(80)
    const mismatches = withCss.flatMap((token) => {
      const block = token.path.includes('light') ? lightBlock : rootBlock
      const actual = block[token.cssVar]
      const expected = normalize(token.value)
      return actual === expected
        ? []
        : [`${token.path} (${token.cssVar}): css=${actual} json=${expected}`]
    })
    expect(mismatches).toEqual([])
  })

  it('hat in :root keine Variable ohne JSON-Eintrag', () => {
    const declared = new Set(withCss.map((token) => token.cssVar))
    expect(Object.keys(rootBlock).filter((variable) => !declared.has(variable))).toEqual([])
  })

  it('hat für Dark und Light dieselben Farb- und Effekt-Tokens', () => {
    expect(Object.keys(tokens.color.light).sort()).toEqual(Object.keys(tokens.color.dark).sort())
    expect(Object.keys(tokens.effect.light).sort()).toEqual(Object.keys(tokens.effect.dark).sort())
  })

  it('spiegelt html[data-theme=light] vollständig aus .light-theme', () => {
    expect(dataThemeLightBlock).toEqual(lightBlock)
  })

  it('deklariert Composite-Tokens mit var(--ds-…) auch in .light-theme', () => {
    const composites = Object.entries(rootBlock).filter(([, value]) => value.includes('var(--ds-'))
    expect(composites.length).toBeGreaterThan(0)
    const missingInLight = composites
      .filter(([variable]) => lightBlock[variable] === undefined)
      .map(([variable]) => variable)
    expect(missingInLight).toEqual([])
  })
})

describe('Namespace und Einbindung', () => {
  it('nutzt ausschließlich --ds-* Variablen', () => {
    const variables = [...Object.keys(rootBlock), ...Object.keys(lightBlock)]
    expect(variables.filter((variable) => !variable.startsWith('--ds-'))).toEqual([])
  })

  it('lädt Tokens vor main.css und beide vor den Komponenten in src/main.ts', () => {
    const tokensIndex = mainTs.indexOf("import './design-system/tokens-v2.css'")
    const stylesIndex = mainTs.indexOf("import './assets/styles/main.css'")
    const layoutIndex = mainTs.indexOf("import './assets/styles/audio-layout.css'")
    const headerIndex = mainTs.indexOf("import './assets/styles/audio-header.css'")
    expect(headerIndex).toBeGreaterThan(layoutIndex)
    const controlsIndex = mainTs.indexOf("import './assets/styles/audio-controls.css'")
    expect(controlsIndex).toBeGreaterThan(headerIndex)
    const workspaceIndex = mainTs.indexOf("import './assets/styles/audio-workspace.css'")
    expect(workspaceIndex).toBeGreaterThan(controlsIndex)
    const consoleIndex = mainTs.indexOf("import './assets/styles/audio-console.css'")
    expect(consoleIndex).toBeGreaterThan(workspaceIndex)
    const appIndex = mainTs.indexOf("import('./App.vue')")
    expect(tokensIndex).toBeGreaterThanOrEqual(0)
    expect(stylesIndex).toBeGreaterThan(tokensIndex)
    expect(layoutIndex).toBeGreaterThan(stylesIndex)
    expect(appIndex).toBeGreaterThan(layoutIndex)
  })
})

describe('Kontrast (WCAG AA, mindestens 4.5:1)', () => {
  it.each(THEMES)('%s: Text 1–3 auf Fläche 0–2', (theme) => {
    const colors = themeColorsV2(theme)
    const failures = TEXT_TOKENS.flatMap((text) =>
      SURFACE_TOKENS.flatMap((surface) => {
        const ratio = contrastRatio(colors[text], colors[surface])
        return ratio >= AA ? [] : [`${text} auf ${surface}: ${ratio.toFixed(2)}`]
      })
    )
    expect(failures).toEqual([])
  })

  it.each(THEMES)('%s: Text auf Akzent und Akzent-Hover', (theme) => {
    const colors = themeColorsV2(theme)
    expect(contrastRatio(colors.onAccent, colors.accent)).toBeGreaterThanOrEqual(AA)
    expect(contrastRatio(colors.onAccent, colors.accentHover)).toBeGreaterThanOrEqual(AA)
    if (theme === 'light') {
      // Weiße Button-Schrift auf Hellgold: den Kontrast trägt der dunkle Umriss
      expect(colors.onButton).toBe('#ffffff')
      expect(contrastRatio(colors.onButton, colors.onButtonOutline)).toBeGreaterThanOrEqual(AA)
    } else {
      // Dunkelmodus (KodiniTools-Design): dunkle Schrift direkt auf Hellgold, ohne Umriss
      expect(contrastRatio(colors.onButton, '#000000')).toBeLessThan(1.5)
    }
    expect(contrastRatio(colors.headingAccent, colors.surface0)).toBeGreaterThanOrEqual(AA)
  })

  it.each(THEMES)('%s: Status- und Linkfarben als Text auf Panel', (theme) => {
    const colors = themeColorsV2(theme)
    const failures = STATUS_TOKENS.flatMap((status) => {
      const ratio = contrastRatio(colors[status], colors.surface1)
      return ratio >= AA ? [] : [`${status} auf surface1: ${ratio.toFixed(2)}`]
    })
    expect(failures).toEqual([])
  })
})

describe('tokens-v2.ts', () => {
  it('liefert Farbwerte, Variablennamen und var()-Ausdrücke', () => {
    expect(colorTokenV2('dark', 'accent')).toBe('#d4a257')
    expect(colorTokenV2('light', 'accent')).toBe('#c9984d')
    expect(colorCssVarV2('text2')).toBe('--ds-text-2')
    expect(cssVarV2('text2')).toBe('var(--ds-text-2)')
    expect(cssVarV2('surface1', '#111d33')).toBe('var(--ds-surface-1, #111d33)')
  })

  it('liefert eine flache Farbkarte je Theme', () => {
    expect(Object.keys(themeColorsV2('dark'))).toEqual(Object.keys(tokens.color.dark))
    expect(themeColorsV2('light').surface0).toBe('#f6f5f1')
  })

  it('liefert Größen und Breakpoints als Zahlen', () => {
    expect(controlSizesV2).toEqual({ sm: 28, md: 36, lg: 40, row: 44 })
    expect(breakpointsV2).toEqual({ phone: 480, tablet: 768, desktop: 1024 })
  })
})

describe('Verlauf der Buttons (Hellgold; hell weiße Schrift mit Umriss, dunkel dunkle Schrift)', () => {
  const stopsOf = (block: Record<string, string>): string[] =>
    ['--ds-button-grad', '--ds-button-grad-hover'].flatMap((name) => {
      const stops = block[name]?.match(/#[0-9a-f]{6}/gi) ?? []
      expect(stops).toHaveLength(3)
      return stops
    })

  it.each([
    ['light (.light-theme)', lightBlock],
    ["light ([data-theme='light'])", dataThemeLightBlock],
  ] as const)('%s: jede Stufe ist hell und hält mit dem Umriss AA', (_name, block) => {
    const outline = block['--ds-on-button-outline'] ?? ''
    expect(outline).toMatch(/^#[0-9a-f]{6}$/i)
    expect(block['--ds-on-button']).toBe('#ffffff')
    expect(block['--ds-button-text-outline']).toContain('var(--ds-on-button-outline)')
    expect(block['--ds-button-icon-outline']).toContain('var(--ds-on-button-outline)')
    for (const stop of stopsOf(block)) {
      // hell: kein Dunkelgold mehr
      expect(contrastRatio('#ffffff', stop)).toBeLessThan(2.5)
      expect(contrastRatio(outline, stop)).toBeGreaterThanOrEqual(AA)
    }
  })

  it('dark: dunkle Schrift ohne Umriss hält auf jeder Stufe AA', () => {
    const text = rootBlock['--ds-on-button'] ?? ''
    expect(rootBlock['--ds-button-text-outline']).toBe('none')
    expect(rootBlock['--ds-button-icon-outline']).toBe('none')
    for (const stop of stopsOf(rootBlock)) {
      expect(contrastRatio('#ffffff', stop)).toBeLessThan(2.5)
      expect(contrastRatio(text, stop)).toBeGreaterThanOrEqual(AA)
    }
  })

  it.each(THEMES)('%s: Button-Kante hebt sich von Fläche 0–2 ab (mindestens 3:1)', (theme) => {
    const colors = themeColorsV2(theme)
    const failures = SURFACE_TOKENS.flatMap((surface) =>
      (['buttonBg', 'buttonBgHover'] as const).flatMap((edge) => {
        const ratio = contrastRatio(colors[edge], colors[surface])
        return ratio >= 3 ? [] : [`${edge} auf ${surface}: ${ratio.toFixed(2)}`]
      })
    )
    expect(failures).toEqual([])
  })
})

describe('Konsole (Werkzeugseite): Kontraste nach WCAG 2.2 AA', () => {
  /** Letzter Farbstopp eines Verlaufs bzw. die Farbe selbst (für Verläufe der dunklere Endstopp). */
  const solid = (value: string | undefined): string => {
    const hexes = value?.match(/#[0-9a-f]{6}/gi) ?? []
    const last = hexes[hexes.length - 1]
    if (last === undefined) throw new Error(`Keine Farbe in ${value}`)
    return last
  }
  const blocks = { dunkel: rootBlock, hell: lightBlock } as const
  const TEXT_PAIRS: ReadonlyArray<[string, string]> = [
    ['--ds-eq-console-text', '--ds-eq-console-bg'],
    ['--ds-eq-console-text', '--ds-eq-lcd-bg'],
    ['--ds-eq-console-text', '--ds-eq-console-btn'],
    ['--ds-eq-console-text', '--ds-eq-console-btn-hover'],
    ['--ds-eq-console-muted', '--ds-eq-console-bg'],
    ['--ds-eq-console-muted', '--ds-eq-screen-bg'],
    ['--ds-eq-console-muted', '--ds-eq-lcd-bg'],
    ['--ds-eq-console-gold', '--ds-eq-screen-bg'],
    ['--ds-eq-console-gold', '--ds-eq-lcd-bg'],
    ['--ds-eq-console-gold', '--ds-eq-console-btn'],
    ['--ds-eq-console-gold', '--ds-eq-plate-foot'],
    ['--ds-eq-danger-text', '--ds-eq-console-btn'],
    ['--ds-eq-danger-text', '--ds-eq-console-btn-hover'],
    ['--ds-eq-plate-scale-text', '--ds-eq-plate-foot'],
  ]
  const UI_PAIRS: ReadonlyArray<[string, string]> = [
    ['--ds-eq-focus', '--ds-eq-console-bg'],
    ['--ds-eq-focus', '--ds-eq-lcd-bg'],
    ['--ds-eq-hover-border', '--ds-eq-lcd-bg'],
  ]

  it.each(Object.keys(blocks) as Array<keyof typeof blocks>)(
    '%s: Texte auf der Konsole mindestens 4.5:1',
    (theme) => {
      const block = { ...rootBlock, ...blocks[theme] }
      const failures = TEXT_PAIRS.flatMap(([fg, bg]) => {
        // Die Leiste unter der Platte ist ein Verlauf mit der Leistenfarbe als erstem Stopp
        const background =
          bg === '--ds-eq-plate-foot'
            ? (block[bg]?.match(/#[0-9a-f]{6}/i)?.[0] ?? '')
            : solid(block[bg])
        const ratio = contrastRatio(solid(block[fg]), background)
        return ratio >= AA ? [] : [`${fg} auf ${bg}: ${ratio.toFixed(2)}`]
      })
      expect(failures).toEqual([])
    }
  )

  it.each(Object.keys(blocks) as Array<keyof typeof blocks>)(
    '%s: Fokus- und Hover-Kanten mindestens 3:1',
    (theme) => {
      const block = { ...rootBlock, ...blocks[theme] }
      const failures = UI_PAIRS.flatMap(([fg, bg]) => {
        const ratio = contrastRatio(solid(block[fg]), solid(block[bg]))
        return ratio >= 3 ? [] : [`${fg} auf ${bg}: ${ratio.toFixed(2)}`]
      })
      expect(failures).toEqual([])
    }
  )

  it('hell: Gehäuse ist hell (Text dunkel), dunkel: Gehäuse ist dunkel (Text hell)', () => {
    expect(contrastRatio(solid(lightBlock['--ds-eq-console-bg']), '#ffffff')).toBeLessThan(1.2)
    expect(contrastRatio(solid(rootBlock['--ds-eq-console-bg']), '#000000')).toBeLessThan(1.3)
  })
})

describe('Fertige Dateien: grüne Fläche bleibt lesbar', () => {
  /** rgba(r, g, b, a) über einer deckenden #rrggbb-Fläche als #rrggbb. */
  const over = (rgba: string, base: string): string => {
    const [r, g, b, a] = (rgba.match(/[\d.]+/g) ?? []).map(Number)
    if (r === undefined || g === undefined || b === undefined || a === undefined) {
      throw new Error(`Kein rgba-Wert: ${rgba}`)
    }
    const channels = [r, g, b].map((value, index) => {
      const under = parseInt(base.slice(1 + index * 2, 3 + index * 2), 16)
      return Math.round(value * a + under * (1 - a))
    })
    return `#${channels.map((value) => value.toString(16).padStart(2, '0')).join('')}`
  }

  it.each(THEMES)('%s: Text 1–3 auf der grünen Fläche über Fläche 1 mindestens 4.5:1', (theme) => {
    const block = theme === 'dark' ? rootBlock : lightBlock
    const colors = themeColorsV2(theme)
    const doneSoft = block['--ds-done-soft']
    expect(doneSoft).toMatch(/^rgba\(/)
    const background = over(doneSoft ?? '', colors.surface1)
    const failures = TEXT_TOKENS.flatMap((text) => {
      const ratio = contrastRatio(colors[text], background)
      return ratio >= AA ? [] : [`${text}: ${ratio.toFixed(2)}`]
    })
    expect(failures).toEqual([])
  })
})
