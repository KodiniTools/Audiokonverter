import type { AudioFile } from '@/types'

/**
 * Lädt das Ergebnis einer Konvertierung (Blob-URL oder Server-Download).
 * Wirft bei einer Fehlerantwort, statt z. B. die 404-Seite einer abgelaufenen
 * Serverdatei als Audiodatei weiterzugeben. Die Meldung enthält `file_not_found`
 * (404) bzw. den HTTP-Status, damit conversionErrorKey() sie zuordnen kann.
 */
export async function fetchConvertedBlob(fileData: AudioFile): Promise<Blob> {
  if (!fileData.convertedUrl) throw new Error(`${fileData.name}: file_not_found`)
  const response = await fetch(fileData.convertedUrl)
  if (!response.ok) {
    const reason =
      response.status === 404
        ? 'file_not_found'
        : `Request failed with status code ${response.status}`
    throw new Error(`${fileData.name}: ${reason}`)
  }
  return response.blob()
}
