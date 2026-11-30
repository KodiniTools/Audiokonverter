/**
 * Übersetzt technische Fehler einer Konvertierung (Server-Codes, axios-Meldungen,
 * ffmpeg-Ausgabe) in einen Schlüssel für eine verständliche Meldung. Die
 * technischen Details bleiben in `AudioFile.error` und in der Konsole.
 */
export type ConversionErrorKey =
  | 'serverBusy'
  | 'timeout'
  | 'network'
  | 'tooLarge'
  | 'expired'
  | 'failed'

export function conversionErrorKey(raw: string | null | undefined): ConversionErrorKey {
  const text = String(raw ?? '')
  if (/server_busy|status code 503/i.test(text)) return 'serverBusy'
  if (/ffmpeg_timeout|status code 504|wasm_exec_timeout|timeout of \d+ms exceeded/i.test(text)) {
    return 'timeout'
  }
  if (/status code 413|file too large|LIMIT_FILE_SIZE/i.test(text)) return 'tooLarge'
  if (/network error|job_connection_lost|job_orphaned|failed to fetch|ERR_NETWORK/i.test(text)) {
    return 'network'
  }
  if (/file_not_found|status code 404/i.test(text)) return 'expired'
  return 'failed'
}
