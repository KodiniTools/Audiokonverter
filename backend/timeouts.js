// @ts-check
/**
 * Zeitlimit einer Server-Konvertierung: Grundzeit plus 1 s je Sekunde Audio,
 * höchstens `maxMs`. Ist die Dauer unbekannt, gilt die Grundzeit.
 *
 * @param {number | null | undefined} durationSeconds Dauer der Eingabe (ffprobe)
 * @param {number} baseMs Grundzeit (FFMPEG_TIMEOUT_MS)
 * @param {number} maxMs Obergrenze (FFMPEG_TIMEOUT_MAX_MS)
 * @returns {number}
 */
function conversionTimeoutMs(durationSeconds, baseMs, maxMs) {
  const cap = Math.max(baseMs, maxMs)
  if (!durationSeconds || !Number.isFinite(durationSeconds) || durationSeconds < 0) return baseMs
  return Math.min(cap, baseMs + Math.ceil(durationSeconds * 1000))
}

module.exports = { conversionTimeoutMs }
