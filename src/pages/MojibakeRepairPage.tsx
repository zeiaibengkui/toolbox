import { useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Badge from 'react-bootstrap/Badge'
import Button from 'react-bootstrap/Button'
import Card from 'react-bootstrap/Card'
import Form from 'react-bootstrap/Form'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  ENCODING_OPTIONS,
  getEncodingLabel,
  type EncodingId,
} from '../lib/encoding'
import {
  repairMojibakeAutomatically,
  repairMojibakeWithEncodingPair,
  type MojibakeRepairResult,
  type RepairConfidence,
} from '../lib/mojibake'

const CONFIDENCE_LABELS = {
  high: '高置信度',
  medium: '中等置信度',
  low: '未修复',
  'best-effort': '部分恢复',
  manual: '手动编码链',
} as const

function getConfidenceBadge(confidence: RepairConfidence) {
  switch (confidence) {
    case 'high':
      return 'success'
    case 'medium':
      return 'warning'
    case 'best-effort':
      return 'warning'
    case 'manual':
      return 'primary'
    default:
      return 'secondary'
  }
}

type RepairMode = 'auto' | 'manual'

function MojibakeRepairPage() {
  usePageMeta(
    '乱码修复工具 - 自动检测或指定编码链',
    '在线修复 Mojibake 乱码，可自动检测，也可手动指定原始编码和解释编码，支持 UTF-8、GBK、Big5、Shift_JIS、EUC-KR 和 Windows-1252 等编码。',
  )

  const [input, setInput] = useState('')
  const [mode, setMode] = useState<RepairMode>('auto')
  const [originalEncoding, setOriginalEncoding] =
    useState<EncodingId>('utf8')
  const [interpretedEncoding, setInterpretedEncoding] =
    useState<EncodingId>('windows-1252')
  const [result, setResult] = useState<MojibakeRepairResult | null>(null)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  function handleRepair() {
    setStatusMessage('')

    if (!input) {
      setResult(null)
      setError('请先输入需要修复的乱码文本。')
      return
    }

    try {
      setResult(
        mode === 'auto'
          ? repairMojibakeAutomatically(input)
          : repairMojibakeWithEncodingPair(
              input,
              originalEncoding,
              interpretedEncoding,
            ),
      )
      setError('')
    } catch (nextError) {
      setResult(null)
      setError(
        nextError instanceof Error ? nextError.message : '乱码修复失败。',
      )
    }
  }

  async function handleCopy() {
    if (!result?.output) {
      return
    }

    try {
      await navigator.clipboard.writeText(result.output)
      setStatusMessage('已复制修复后的文本。')
    } catch {
      setStatusMessage('复制失败，请手动选择输出内容。')
    }
  }

  function handleDownload() {
    if (!result?.output) {
      return
    }

    const blob = new Blob([result.output], {
      type: 'text/plain;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'repaired-text.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleClear() {
    setInput('')
    setResult(null)
    setError('')
    setStatusMessage('')
  }

  return (
    <div>
      <div className="d-flex flex-column flex-md-row gap-2 align-items-md-start justify-content-between mb-4">
        <div>
          <h1 className="h2 fw-semibold mb-2">乱码修复</h1>
          <p className="text-body-secondary mb-0">
            修复 UTF-8 被错误解读为传统编码后产生的 Mojibake 乱码。
          </p>
        </div>
      </div>

      <Card className="shadow-sm">
        <Card.Body className="p-4">
          <Form.Label htmlFor="mojibake-input" className="fw-semibold">
            乱码文本
          </Form.Label>
          <Form.Control
            id="mojibake-input"
            as="textarea"
            rows={10}
            className="font-monospace"
            placeholder="例如：The cafÃ©â€™s sign was garbled."
            value={input}
            onChange={(event) => {
              setInput(event.currentTarget.value)
              setResult(null)
              setError('')
              setStatusMessage('')
            }}
          />
          <Form.Text>
            支持 UTF-8 被误读为 Windows-1252、GBK、Big5、Shift_JIS 或 EUC-KR
            后的可逆乱码。已经丢失的字节无法恢复。
          </Form.Text>

          <div className="row g-3 mt-1">
            <div className="col-md-4">
              <Form.Label htmlFor="repair-mode" className="fw-semibold">
                修复方式
              </Form.Label>
              <Form.Select
                id="repair-mode"
                value={mode}
                onChange={(event) => {
                  setMode(event.currentTarget.value as RepairMode)
                  setResult(null)
                  setError('')
                  setStatusMessage('')
                }}
              >
                <option value="auto">自动检测</option>
                <option value="manual">手动指定编码链</option>
              </Form.Select>
            </div>
          </div>

          {mode === 'manual' ? (
            <div className="border rounded-3 bg-body-tertiary p-3 mt-3">
              <div className="row g-3">
                <div className="col-md-6">
                  <Form.Label
                    htmlFor="original-encoding"
                    className="fw-semibold"
                  >
                    原始编码
                  </Form.Label>
                  <Form.Select
                    id="original-encoding"
                    value={originalEncoding}
                    onChange={(event) => {
                      setOriginalEncoding(
                        event.currentTarget.value as EncodingId,
                      )
                      setResult(null)
                      setError('')
                    }}
                  >
                    {ENCODING_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Text>文本原本应使用的字符编码。</Form.Text>
                </div>
                <div className="col-md-6">
                  <Form.Label
                    htmlFor="interpreted-encoding"
                    className="fw-semibold"
                  >
                    解释编码
                  </Form.Label>
                  <Form.Select
                    id="interpreted-encoding"
                    value={interpretedEncoding}
                    onChange={(event) => {
                      setInterpretedEncoding(
                        event.currentTarget.value as EncodingId,
                      )
                      setResult(null)
                      setError('')
                    }}
                  >
                    {ENCODING_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Text>错误读取原始字节时使用的编码。</Form.Text>
                </div>
              </div>
              <p className="small text-body-secondary mb-0 mt-3">
                当前编码链：{getEncodingLabel(originalEncoding)}
                <i
                  className="bi bi-arrow-right mx-2"
                  aria-hidden="true"
                />
                {getEncodingLabel(interpretedEncoding)}
                。修复时先按解释编码还原字节，再按原始编码解码。
              </p>
            </div>
          ) : null}

          <div className="d-flex flex-wrap gap-2 mt-3">
            <Button type="button" variant="primary" onClick={handleRepair}>
              <i
                className="bi bi-wrench-adjustable-circle me-1"
                aria-hidden="true"
              />
              修复乱码
            </Button>
            <Button
              type="button"
              variant="outline-secondary"
              onClick={handleClear}
            >
              清空
            </Button>
          </div>

          {error ? (
            <Alert variant="danger" className="mt-4 mb-0" role="alert">
              {error}
            </Alert>
          ) : null}

          {result ? (
            <div className="border rounded-3 bg-body-tertiary p-3 mt-4">
              <div className="d-flex flex-column flex-md-row gap-3 justify-content-between mb-3">
                <div>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                    <h2 className="h5 mb-0">修复结果</h2>
                    <Badge
                      bg={getConfidenceBadge(result.confidence)}
                      text={result.confidence === 'medium' ? 'dark' : undefined}
                    >
                      {CONFIDENCE_LABELS[result.confidence]}
                    </Badge>
                  </div>
                  <p className="small text-body-secondary mb-0">
                    {result.confidence === 'manual'
                      ? result.changed
                        ? `已按“${result.originalLabel} → ${result.interpretedLabel}”编码链完成修复。`
                        : '所选编码链没有改变文本，请检查原始编码和解释编码。'
                      : result.confidence === 'best-effort'
                        ? `已自动尝试“${result.originalLabel} → ${result.interpretedLabel}”编码链，并只恢复可验证部分。`
                      : result.changed
                        ? '检测到可逆乱码并完成修复。'
                        : result.unrecoverable > 0
                          ? '没有检测到可安全逆转的乱码；丢失字符已用“?”显示。'
                          : '没有检测到可安全逆转的乱码，原文保持不变。'}
                  </p>
                </div>
                <div className="d-flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-primary"
                    disabled={!result.output}
                    onClick={() => void handleCopy()}
                  >
                    复制
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-secondary"
                    disabled={!result.output}
                    onClick={handleDownload}
                  >
                    下载
                  </Button>
                </div>
              </div>

              {result.unrecoverable > 0 ? (
                <Alert variant="warning" className="py-2">
                  检测到 {result.unrecoverable} 个无法恢复的字符，已用“?”显示。原始字节已经丢失，工具不会猜测它们的内容。
                </Alert>
              ) : null}

              <Form.Control
                as="textarea"
                rows={10}
                className="font-monospace"
                aria-label="乱码修复结果"
                readOnly
                value={result.output}
              />
            </div>
          ) : null}

          <p className="small text-body-secondary mt-3 mb-0" aria-live="polite">
            {statusMessage}
          </p>
        </Card.Body>
      </Card>
    </div>
  )
}

export default MojibakeRepairPage
