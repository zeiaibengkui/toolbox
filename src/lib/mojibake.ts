import './ensureBuffer.ts'
import { fixEncoding, type FixEncodingResult } from '@verifyhash/fix-encoding'
import {
  decodeBytes,
  encodeText,
  getEncodingLabel,
  type EncodingId,
} from './encoding.ts'
import { countCommonChineseCharacters } from './chineseFrequency.ts'

export type RepairConfidence =
  | FixEncodingResult['confidence']
  | 'best-effort'
  | 'manual'

export type MojibakeRepairResult = {
  output: string
  changed: boolean
  confidence: RepairConfidence
  unrecoverable: number
  originalLabel: string | null
  interpretedLabel: string | null
}

function countReplacementCharacters(value: string) {
  return [...value].filter((character) => character === '\uFFFD').length
}

function displayLostCharacters(value: string) {
  return value.replaceAll('\uFFFD', '?')
}

const AUTO_INTERPRETED_ENCODINGS: EncodingId[] = [
  'gbk',
  'big5',
  'shift_jis',
  'euc-kr',
  'windows-1252',
  'iso-8859-1',
]

type PairRepairDetails = {
  output: string
  lostCharacters: number
}

function repairLineWithPair(
  line: string,
  originalEncoding: EncodingId,
  interpretedEncoding: EncodingId,
): PairRepairDetails | null {
  const parts = line.split('\uFFFD')
  let output = ''
  let lostCharacters = 0

  for (const [index, part] of parts.entries()) {
    if (part) {
      const encoded = encodeText(part, interpretedEncoding)

      if (!encoded.lossless) {
        return null
      }

      const decoded = decodeBytes(encoded.bytes, originalEncoding).text
      const decodedLosses = countReplacementCharacters(decoded)
      output += decoded
      lostCharacters += decodedLosses

      if (index < parts.length - 1 && decodedLosses === 0) {
        output += '\uFFFD'
        lostCharacters += 1
      }
    } else if (index < parts.length - 1) {
      output += '\uFFFD'
      lostCharacters += 1
    }
  }

  return {
    output: displayLostCharacters(output),
    lostCharacters,
  }
}

function repairTextWithPair(
  input: string,
  originalEncoding: EncodingId,
  interpretedEncoding: EncodingId,
): PairRepairDetails | null {
  const lines = input.split(/(\r?\n)/)
  let output = ''
  let lostCharacters = 0

  for (const line of lines) {
    if (line === '\n' || line === '\r\n') {
      output += line
      continue
    }

    if (!line) {
      continue
    }

    const repaired = repairLineWithPair(
      line,
      originalEncoding,
      interpretedEncoding,
    )

    if (!repaired) {
      output += line
      lostCharacters += countReplacementCharacters(line)
      continue
    }

    output += repaired.output
    lostCharacters += repaired.lostCharacters
  }

  return {
    output,
    lostCharacters,
  }
}

function suspicionScore(value: string): number {
  let score = 0

  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0

    if (
      character === '?' ||
      character === '\uFFFD' ||
      (codePoint >= 0x80 && codePoint <= 0x9f)
    ) {
      score += 5
    } else if (
      (codePoint >= 0xff61 && codePoint <= 0xff9f) ||
      (codePoint >= 0xe000 && codePoint <= 0xf8ff)
    ) {
      score += 3
    } else if (codePoint >= 0x00a0 && codePoint <= 0x00ff) {
      score += 1
    }
  }

  return score
}

function bestEffortScore(value: string): number {
  return (
    suspicionScore(value) * 100 - countCommonChineseCharacters(value) * 5
  )
}

export function repairMojibakeAutomatically(
  input: string,
): MojibakeRepairResult {
  const result = fixEncoding(input)
  const displayedInput = displayLostCharacters(input)

  if (result.changed) {
    return {
      output: displayLostCharacters(result.output),
      changed: result.changed,
      confidence: result.confidence,
      unrecoverable: result.unrecoverable,
      originalLabel: null,
      interpretedLabel: null,
    }
  }

  let best: MojibakeRepairResult | null = null
  let bestScore = bestEffortScore(displayedInput)

  for (const interpretedEncoding of AUTO_INTERPRETED_ENCODINGS) {
    const repaired = repairTextWithPair(input, 'utf8', interpretedEncoding)

    if (!repaired || repaired.output === displayedInput) {
      continue
    }

    const score = bestEffortScore(repaired.output)

    if (score < bestScore || (!best && score === bestScore)) {
      bestScore = score
      best = {
        output: repaired.output,
        changed: true,
        confidence: 'best-effort',
        unrecoverable: repaired.lostCharacters,
        originalLabel: getEncodingLabel('utf8'),
        interpretedLabel: getEncodingLabel(interpretedEncoding),
      }
    }
  }

  if (best) {
    return best
  }

  return {
    output: displayLostCharacters(result.output),
    changed: false,
    confidence: result.confidence,
    unrecoverable: result.unrecoverable,
    originalLabel: null,
    interpretedLabel: null,
  }
}

export function repairMojibakeWithEncodingPair(
  input: string,
  originalEncoding: EncodingId,
  interpretedEncoding: EncodingId,
): MojibakeRepairResult {
  if (originalEncoding === interpretedEncoding) {
    throw new Error('原始编码和解释编码不能相同。')
  }

  const interpretedLabel = getEncodingLabel(interpretedEncoding)
  const repaired = repairTextWithPair(
    input,
    originalEncoding,
    interpretedEncoding,
  )

  if (!repaired) {
    throw new Error(
      `乱码文本包含无法由“${interpretedLabel}”表示的字符，无法按所选编码链修复。`,
    )
  }

  return {
    output: repaired.output,
    changed: repaired.output !== displayLostCharacters(input),
    confidence: 'manual',
    unrecoverable: repaired.lostCharacters,
    originalLabel: getEncodingLabel(originalEncoding),
    interpretedLabel,
  }
}
