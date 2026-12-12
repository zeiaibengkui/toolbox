import { Buffer } from 'buffer'
import chardet from 'chardet'
import iconv from 'iconv-lite'

export const ENCODING_OPTIONS = [
  { value: 'utf8', label: 'UTF-8' },
  { value: 'gbk', label: 'GBK / GB2312' },
  { value: 'gb18030', label: 'GB18030' },
  { value: 'big5', label: 'Big5' },
  { value: 'shift_jis', label: 'Shift_JIS' },
  { value: 'euc-kr', label: 'EUC-KR' },
  { value: 'utf16le', label: 'UTF-16 LE' },
  { value: 'utf16be', label: 'UTF-16 BE' },
  { value: 'windows-1252', label: 'Windows-1252' },
  { value: 'iso-8859-1', label: 'ISO-8859-1' },
] as const

export type EncodingId = (typeof ENCODING_OPTIONS)[number]['value']
export type RequestedEncoding = 'auto' | EncodingId

export type ByteDecodeResult = {
  text: string
  byteLength: number
  encoding: EncodingId
  label: string
  confidence: number | null
}

export type TextEncodeResult = {
  bytes: Uint8Array
  encoding: EncodingId
  label: string
  lossless: boolean
}

const DETECTED_ENCODINGS: Record<string, EncodingId> = {
  ascii: 'utf8',
  utf8: 'utf8',
  'utf-8': 'utf8',
  'utf-16le': 'utf16le',
  'utf-16be': 'utf16be',
  gbk: 'gbk',
  gb2312: 'gbk',
  gb18030: 'gb18030',
  big5: 'big5',
  shift_jis: 'shift_jis',
  'shift-jis': 'shift_jis',
  'euc-kr': 'euc-kr',
  'windows-1252': 'windows-1252',
  'iso-8859-1': 'iso-8859-1',
}

const DETECTION_SAMPLE_SIZE = 64 * 1024
const MIN_AUTO_DETECTION_CONFIDENCE = 20

function getOption(encoding: EncodingId) {
  return ENCODING_OPTIONS.find((option) => option.value === encoding)
}

export function getEncodingLabel(encoding: EncodingId): string {
  return getOption(encoding)?.label ?? encoding
}

function detectEncoding(bytes: Uint8Array): {
  encoding: EncodingId
  confidence: number
} {
  const sample = bytes.subarray(0, Math.min(bytes.length, DETECTION_SAMPLE_SIZE))
  const candidates = chardet.analyse(sample)
  let bestMatch: { encoding: EncodingId; confidence: number } | null = null

  for (const candidate of candidates) {
    const name = candidate.name.toLowerCase()
    const encoding = DETECTED_ENCODINGS[name]

    if (
      encoding &&
      (!bestMatch || candidate.confidence > bestMatch.confidence)
    ) {
      bestMatch = {
        encoding,
        confidence: Math.round(candidate.confidence),
      }
    }
  }

  if (
    !bestMatch ||
    bestMatch.confidence < MIN_AUTO_DETECTION_CONFIDENCE
  ) {
    throw new Error('自动检测置信度不足，请在“源编码”中手动选择。')
  }

  return bestMatch
}

export function decodeBytes(
  bytes: Uint8Array,
  requestedEncoding: RequestedEncoding,
): ByteDecodeResult {
  const detected =
    requestedEncoding === 'auto'
      ? detectEncoding(bytes)
      : { encoding: requestedEncoding, confidence: null }

  return {
    text: iconv.decode(Buffer.from(bytes), detected.encoding),
    byteLength: bytes.byteLength,
    encoding: detected.encoding,
    label: getEncodingLabel(detected.encoding),
    confidence: detected.confidence,
  }
}

export function encodeText(
  value: string,
  encoding: EncodingId,
): TextEncodeResult {
  const buffer = iconv.encode(value, encoding)

  return {
    bytes: new Uint8Array(buffer),
    encoding,
    label: getEncodingLabel(encoding),
    lossless: iconv.decode(buffer, encoding) === value,
  }
}
