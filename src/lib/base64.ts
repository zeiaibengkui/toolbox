const CHUNK_SIZE = 0x8000
const DEFAULT_DATA_URL_MIME_TYPE = 'application/octet-stream'

export function encodeBytesToBase64(bytes: Uint8Array): string {
  let binary = ''

  for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
    binary += String.fromCharCode(
      ...bytes.subarray(offset, Math.min(offset + CHUNK_SIZE, bytes.length)),
    )
  }

  return btoa(binary)
}

export function encodeTextToBase64(value: string): string {
  return encodeBytesToBase64(new TextEncoder().encode(value))
}

export function createBase64DataUrl(
  base64: string,
  mimeType = DEFAULT_DATA_URL_MIME_TYPE,
): string {
  return `data:${mimeType.trim() || DEFAULT_DATA_URL_MIME_TYPE};base64,${base64}`
}

function extractBase64Payload(value: string): string {
  const trimmed = value.trim()

  if (!trimmed.toLowerCase().startsWith('data:')) {
    return value
  }

  const commaIndex = trimmed.indexOf(',')

  if (commaIndex === -1) {
    throw new Error('Data URL 格式无效，缺少逗号分隔符。')
  }

  const metadata = trimmed.slice(5, commaIndex).toLowerCase()

  if (!metadata.split(';').includes('base64')) {
    throw new Error('仅支持 Base64 编码的 Data URL。')
  }

  return trimmed.slice(commaIndex + 1)
}

export function decodeBase64ToText(value: string): string {
  const normalized = extractBase64Payload(value).replace(/\s/g, '')

  if (!normalized) {
    return ''
  }

  try {
    const binary = atob(normalized)
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0),
    )

    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Error('Base64 内容无效，或解码结果不是有效的 UTF-8 文本。')
  }
}
