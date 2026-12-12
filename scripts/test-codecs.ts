import assert from 'node:assert/strict'
import {
  createBase64DataUrl,
  decodeBase64ToText,
  encodeTextToBase64,
} from '../src/lib/base64.ts'
import { decodeBytes, encodeText } from '../src/lib/encoding.ts'
import {
  evaluateJudgeResult,
  normalizeJudgeOutput,
} from '../src/lib/judge.ts'
import {
  repairMojibakeAutomatically,
  repairMojibakeWithEncodingPair,
} from '../src/lib/mojibake.ts'

let passed = 0

function test(name: string, run: () => void) {
  run()
  passed += 1
  console.log(`PASS ${name}`)
}

test('Base64 text round-trip', () => {
  const source = '春之泉：Base64 测试'
  const encoded = encodeTextToBase64(source)
  assert.equal(decodeBase64ToText(encoded), source)
})

test('Base64 Data URL round-trip', () => {
  const source = '春之泉：Data URL 测试'
  const encoded = createBase64DataUrl(encodeTextToBase64(source))
  assert.match(encoded, /^data:application\/octet-stream;base64,/)
  assert.equal(decodeBase64ToText(encoded), source)
})

const encodingSamples = {
  utf8: '春之泉：中文编码测试',
  gbk: '春之泉的在线工具箱：中文编码检测测试。'.repeat(8),
  gb18030: '春之泉的在线工具箱：GB18030 编码测试。'.repeat(8),
  big5: '春之泉的線上工具箱：中文編碼偵測測試。'.repeat(8),
  shift_jis: '春之泉のオンラインツールボックス：文字コード検出テスト。'.repeat(8),
  'euc-kr': '봄의 샘 온라인 도구 상자: 한국어 인코딩 테스트입니다.'.repeat(8),
  utf16le: '春之泉：UTF-16 LE 测试',
} as const

for (const [encoding, source] of Object.entries(encodingSamples)) {
  test(`${encoding} explicit encode/decode round-trip`, () => {
    const encoded = encodeText(
      source,
      encoding as keyof typeof encodingSamples,
    )
    assert.equal(encoded.lossless, true)
    assert.equal(
      decodeBytes(encoded.bytes, encoding as keyof typeof encodingSamples).text,
      source,
    )
  })
}

for (const encoding of ['gbk', 'big5', 'shift_jis', 'euc-kr'] as const) {
  test(`${encoding} automatic file-encoding detection`, () => {
    const source = encodingSamples[encoding]
    const encoded = encodeText(source, encoding)
    assert.equal(decodeBytes(encoded.bytes, 'auto').text, source)
  })
}

const mojibakeVectors = [
  ['涓枃', '中文'],
  ['绉诲姩', '移动'],
  ['摮豢嵗', '學校'],
  ['皜祈岫', '測試'],
  ['譚ｱ莠ｬ', '東京'],
  ['怨듭썝', '공원'],
  ['The cafÃ©â€™s sign was garbled.', 'The café’s sign was garbled.'],
] as const

for (const [garble, expected] of mojibakeVectors) {
  test(`automatic Mojibake repair: ${expected}`, () => {
    assert.equal(repairMojibakeAutomatically(garble).output, expected)
  })
}

test('automatic manual-style CJK repair', () => {
  assert.equal(
    repairMojibakeAutomatically('User-agent: *\nAllow: /\n绉诲姩').output,
    'User-agent: *\nAllow: /\n移动',
  )
})

test('partial recovery preserves unrecoverable bytes', () => {
  const result = repairMojibakeAutomatically(
    'User-agent: *\nAllow: /\n鑱旈€\uFFFD\n绉诲姩',
  )
  assert.equal(result.output, 'User-agent: *\nAllow: /\n联?\n移动')
  assert.equal(result.unrecoverable, 1)
  assert.equal(result.confidence, 'best-effort')
})

for (const clean of [
  '这是正常中文。',
  '移动',
  '學校',
  '東京',
  '공원',
  'User-agent: *\nAllow: /',
  'The quick brown fox.',
]) {
  test(`clean text remains unchanged: ${JSON.stringify(clean)}`, () => {
    assert.equal(repairMojibakeAutomatically(clean).output, clean)
  })
}

test('manual UTF-8 to Windows-1252 repair', () => {
  assert.equal(
    repairMojibakeWithEncodingPair(
      'The cafÃ©â€™s sign was garbled.',
      'utf8',
      'windows-1252',
    ).output,
    'The café’s sign was garbled.',
  )
})

test('manual UTF-8 to Big5 repair', () => {
  assert.equal(
    repairMojibakeWithEncodingPair('摮豢嵗', 'utf8', 'big5').output,
    '學校',
  )
})

test('identical manual encodings are rejected', () => {
  assert.throws(
    () => repairMojibakeWithEncodingPair('test', 'utf8', 'utf8'),
    /不能相同/,
  )
})

test('OI judge ignores trailing spaces and final newlines', () => {
  assert.equal(
    normalizeJudgeOutput('answer  \r\n42\n\n'),
    normalizeJudgeOutput('answer\n42'),
  )
})

test('OI judge accepts matching output', () => {
  assert.equal(
    evaluateJudgeResult({
      stdout: '42\n',
      expected: '42',
      exitCode: 0,
      errors: [],
    }),
    'accepted',
  )
})

test('OI judge reports wrong answer', () => {
  assert.equal(
    evaluateJudgeResult({
      stdout: '41\n',
      expected: '42',
      exitCode: 0,
      errors: [],
    }),
    'wrong-answer',
  )
})

test('OI judge reports runtime and compile errors', () => {
  assert.equal(
    evaluateJudgeResult({
      stdout: '',
      expected: '42',
      exitCode: 2,
      errors: [],
    }),
    'runtime-error',
  )
  assert.equal(
    evaluateJudgeResult({
      stdout: '',
      expected: '42',
      exitCode: null,
      errors: ['syntax error'],
    }),
    'compile-error',
  )
})

console.log(`\n${passed} tests passed`)
