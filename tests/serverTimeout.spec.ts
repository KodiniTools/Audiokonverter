import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { conversionTimeoutMs } = require('../backend/timeouts.js') as {
  conversionTimeoutMs: (duration: number | null, baseMs: number, maxMs: number) => number
}

const BASE = 120_000
const MAX = 30 * 60_000

describe('Server-Zeitlimit nach Dauer (B5)', () => {
  it.each<[number | null, number]>([
    [null, BASE],
    [0, BASE],
    [Number.NaN, BASE],
    [60, BASE + 60_000],
    [600, BASE + 600_000],
    [5 * 3600, MAX],
  ])('Dauer %s s → %i ms', (duration, expected) => {
    expect(conversionTimeoutMs(duration, BASE, MAX)).toBe(expected)
  })

  it('eine 1-Stunden-Aufnahme bekommt deutlich mehr als die alten 120 s', () => {
    expect(conversionTimeoutMs(3600, BASE, MAX)).toBe(MAX)
  })

  it('die Obergrenze liegt nie unter der Grundzeit', () => {
    expect(conversionTimeoutMs(10, BASE, 1000)).toBe(BASE)
  })
})
