import { describe, expect, it } from 'vitest'
import { conversionErrorKey } from '@/utils/conversionErrors'

describe('conversionErrorKey', () => {
  it.each([
    ['server_busy', 'serverBusy'],
    ['Request failed with status code 503', 'serverBusy'],
    ['ffmpeg_timeout', 'timeout'],
    ['timeout of 600000ms exceeded', 'timeout'],
    ['Request failed with status code 413', 'tooLarge'],
    ['Network Error', 'network'],
    ['job_connection_lost', 'network'],
    ['file_not_found', 'expired'],
    ['ffmpeg version 6.1 Copyright … Invalid data found when processing input', 'failed'],
    ['bad_format', 'failed'],
    [null, 'failed'],
  ])('%s → %s', (raw, key) => {
    expect(conversionErrorKey(raw)).toBe(key)
  })
})
