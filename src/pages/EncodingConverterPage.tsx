import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react'
import Alert from 'react-bootstrap/Alert'
import Badge from 'react-bootstrap/Badge'
import Button from 'react-bootstrap/Button'
import ButtonGroup from 'react-bootstrap/ButtonGroup'
import Card from 'react-bootstrap/Card'
import Form from 'react-bootstrap/Form'
import Spinner from 'react-bootstrap/Spinner'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  decodeBytes,
  encodeText,
  ENCODING_OPTIONS,
  type ByteDecodeResult,
  type EncodingId,
  type RequestedEncoding,
} from '../lib/encoding'

type Mode = 'decode' | 'encode'

function countReplacementCharacters(value: string) {
  return [...value].filter((character) => character === '\uFFFD').length
}

function EncodingConverterPage() {
  usePageMeta(
    '编码转换工具 - UTF-8、GBK、Big5、Shift_JIS',
    '在线字符编码转换工具，支持 UTF-8、GBK、GB2312、GB18030、Big5、Shift_JIS、EUC-KR、UTF-16 和 Windows-1252，可自动检测文件编码。',
  )

  const [mode, setMode] = useState<Mode>('decode')
  const [file, setFile] = useState<File | null>(null)
  const [requestedEncoding, setRequestedEncoding] =
    useState<RequestedEncoding>('auto')
  const [decodedResult, setDecodedResult] =
    useState<ByteDecodeResult | null>(null)
  const [decodeError, setDecodeError] = useState('')
  const [isReading, setIsReading] = useState(false)
  const [text, setText] = useState('')
  const [targetEncoding, setTargetEncoding] = useState<EncodingId>('utf8')
  const [statusMessage, setStatusMessage] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fileRequestRef = useRef(0)

  const encodedResult = useMemo(() => {
    if (!text) {
      return { result: null, error: '' }
    }

    try {
      return {
        result: encodeText(text, targetEncoding),
        error: '',
      }
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : '编码失败。',
      }
    }
  }, [targetEncoding, text])

  async function processFile(nextFile: File, encoding: RequestedEncoding) {
    const requestId = fileRequestRef.current + 1
    fileRequestRef.current = requestId
    setDecodedResult(null)
    setDecodeError('')
    setIsReading(true)

    try {
      const bytes = new Uint8Array(await nextFile.arrayBuffer())
      const result = decodeBytes(bytes, encoding)

      if (requestId === fileRequestRef.current) {
        setDecodedResult(result)
      }
    } catch (error) {
      if (requestId === fileRequestRef.current) {
        setDecodeError(
          error instanceof Error ? error.message : '文件读取或解码失败。',
        )
      }
    } finally {
      if (requestId === fileRequestRef.current) {
        setIsReading(false)
      }
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.currentTarget.files?.[0] ?? null
    setFile(nextFile)
    setStatusMessage('')

    if (nextFile) {
      void processFile(nextFile, requestedEncoding)
    } else {
      fileRequestRef.current += 1
      setDecodedResult(null)
      setDecodeError('')
      setIsReading(false)
    }
  }

  function handleRequestedEncodingChange(nextEncoding: RequestedEncoding) {
    setRequestedEncoding(nextEncoding)
    setStatusMessage('')

    if (file) {
      void processFile(file, nextEncoding)
    }
  }

  function handleClear() {
    fileRequestRef.current += 1
    setFile(null)
    setText('')
    setDecodedResult(null)
    setDecodeError('')
    setIsReading(false)
    setStatusMessage('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function downloadBytes(bytes: Uint8Array, fileName: string) {
    const data = new ArrayBuffer(bytes.byteLength)
    new Uint8Array(data).set(bytes)
    const blob = new Blob([data], { type: 'application/octet-stream' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    link.click()
    URL.revokeObjectURL(url)
  }

  async function handleCopy() {
    if (!decodedResult?.text) {
      return
    }

    try {
      await navigator.clipboard.writeText(decodedResult.text)
      setStatusMessage('已复制解码后的文本。')
    } catch {
      setStatusMessage('复制失败，请手动选择文本。')
    }
  }

  const replacementCount = decodedResult
    ? countReplacementCharacters(decodedResult.text)
    : 0

  return (
    <div>
      <div className="d-flex flex-column flex-md-row gap-2 align-items-md-start justify-content-between mb-4">
        <div>
          <h1 className="h2 fw-semibold mb-2">编码转换</h1>
          <p className="text-body-secondary mb-0">
            检测文件编码并转换为可读文本，或将 UTF-8 文本生成为指定字符编码的文件。
          </p>
        </div>
      </div>

      <Card className="shadow-sm">
        <Card.Body className="p-4">
          <div className="mb-4">
            <Form.Label className="fw-semibold">转换方向</Form.Label>
            <ButtonGroup className="w-100" aria-label="转换方向">
              <Button
                type="button"
                variant={mode === 'decode' ? 'primary' : 'outline-secondary'}
                className="flex-fill"
                aria-pressed={mode === 'decode'}
                onClick={() => {
                  setMode('decode')
                  setStatusMessage('')
                }}
              >
                文件转文本
              </Button>
              <Button
                type="button"
                variant={mode === 'encode' ? 'primary' : 'outline-secondary'}
                className="flex-fill"
                aria-pressed={mode === 'encode'}
                onClick={() => {
                  setMode('encode')
                  setStatusMessage('')
                }}
              >
                文本转文件
              </Button>
            </ButtonGroup>
          </div>

          {mode === 'decode' ? (
            <div>
              <div className="row g-3">
                <div className="col-md-5">
                  <Form.Label htmlFor="encoding-file" className="fw-semibold">
                    选择文件
                  </Form.Label>
                  <Form.Control
                    id="encoding-file"
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileChange}
                  />
                  <Form.Text>
                    {file
                      ? `${file.name}（${file.size.toLocaleString('zh-CN')} 字节）`
                      : '文件只会在当前浏览器中读取。'}
                  </Form.Text>
                </div>
                <div className="col-md-7">
                  <Form.Label
                    htmlFor="source-encoding"
                    className="fw-semibold"
                  >
                    源编码
                  </Form.Label>
                  <Form.Select
                    id="source-encoding"
                    value={requestedEncoding}
                    onChange={(event) =>
                      handleRequestedEncodingChange(
                        event.currentTarget.value as RequestedEncoding,
                      )
                    }
                  >
                    <option value="auto">自动检测</option>
                    {ENCODING_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Text>
                    自动检测依据文件内容的前 64 KB；结果不确定时可手动指定编码。
                  </Form.Text>
                </div>
              </div>

              {isReading ? (
                <div className="d-flex align-items-center gap-2 text-body-secondary mt-4">
                  <Spinner animation="border" size="sm" />
                  <span>正在读取并解码文件</span>
                </div>
              ) : null}

              {decodeError ? (
                <Alert variant="danger" className="mt-4 mb-0" role="alert">
                  {decodeError}
                </Alert>
              ) : null}

              {decodedResult ? (
                <div className="border rounded-3 bg-body-tertiary p-3 mt-4">
                  <div className="d-flex flex-column flex-md-row gap-2 justify-content-between mb-3">
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <Badge bg="primary">
                        {decodedResult.label}
                      </Badge>
                      <span className="small text-body-secondary">
                        {decodedResult.byteLength.toLocaleString('zh-CN')} 字节
                      </span>
                      {decodedResult.confidence !== null ? (
                        <span className="small text-body-secondary">
                          检测置信度 {decodedResult.confidence}%
                        </span>
                      ) : null}
                    </div>
                    <div className="d-flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline-primary"
                        disabled={!decodedResult.text}
                        onClick={() => void handleCopy()}
                      >
                        复制
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline-secondary"
                        disabled={!decodedResult.text}
                        onClick={() => {
                          const blob = new Blob([decodedResult.text], {
                            type: 'text/plain;charset=utf-8',
                          })
                          const url = URL.createObjectURL(blob)
                          const link = document.createElement('a')
                          link.href = url
                          link.download = 'decoded-utf8.txt'
                          link.click()
                          URL.revokeObjectURL(url)
                        }}
                      >
                        下载 UTF-8
                      </Button>
                    </div>
                  </div>

                  {replacementCount > 0 ? (
                    <Alert variant="warning" className="py-2">
                      结果中有 {replacementCount} 个无法解码的字符。请尝试手动选择其他源编码。
                    </Alert>
                  ) : null}

                  <Form.Control
                    as="textarea"
                    rows={12}
                    className="font-monospace"
                    aria-label="解码后的文本"
                    readOnly
                    value={decodedResult.text}
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <div>
              <div className="row g-3">
                <div className="col-md-5">
                  <Form.Label
                    htmlFor="target-encoding"
                    className="fw-semibold"
                  >
                    目标编码
                  </Form.Label>
                  <Form.Select
                    id="target-encoding"
                    value={targetEncoding}
                    onChange={(event) => {
                      setTargetEncoding(event.currentTarget.value as EncodingId)
                      setStatusMessage('')
                    }}
                  >
                    {ENCODING_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Text>
                    目标编码无法表示的字符可能被替换为问号。
                  </Form.Text>
                </div>
                <div className="col-md-7">
                  <Form.Label htmlFor="encoding-text" className="fw-semibold">
                    UTF-8 文本
                  </Form.Label>
                  <Form.Control
                    id="encoding-text"
                    as="textarea"
                    rows={8}
                    className="font-monospace"
                    placeholder="输入需要转换编码的文本…"
                    value={text}
                    onChange={(event) => {
                      setText(event.currentTarget.value)
                      setStatusMessage('')
                    }}
                  />
                </div>
              </div>

              {encodedResult.error ? (
                <Alert variant="danger" className="mt-4 mb-0" role="alert">
                  {encodedResult.error}
                </Alert>
              ) : null}

              {encodedResult.result ? (
                <div className="border rounded-3 bg-body-tertiary p-3 mt-4">
                  <div className="d-flex flex-column flex-md-row gap-3 justify-content-between align-items-md-center">
                    <div>
                      <p className="mb-1">
                        已生成 {encodedResult.result.label} 数据，
                        共 {encodedResult.result.bytes.byteLength.toLocaleString('zh-CN')} 字节。
                      </p>
                      <p className="small text-body-secondary mb-0">
                        {encodedResult.result.lossless
                          ? '所有字符均可由目标编码表示。'
                          : '部分字符无法由目标编码表示，下载内容可能包含替代字符。'}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="primary"
                      disabled={!encodedResult.result.lossless}
                      onClick={() => {
                        downloadBytes(
                          encodedResult.result!.bytes,
                          `encoded-${targetEncoding}.txt`,
                        )
                      }}
                    >
                      <i className="bi bi-download me-1" aria-hidden="true" />
                      下载文件
                    </Button>
                  </div>

                  {!encodedResult.result.lossless ? (
                    <Alert variant="warning" className="mt-3 mb-0">
                      当前文本包含目标编码不支持的字符。请选择 UTF-8 或 GB18030
                      等覆盖范围更大的编码。
                    </Alert>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}

          <div className="d-flex gap-2 mt-4">
            <Button
              type="button"
              size="sm"
              variant="outline-secondary"
              onClick={handleClear}
            >
              清空
            </Button>
          </div>

          <p className="small text-body-secondary mt-2 mb-0" aria-live="polite">
            {statusMessage}
          </p>
        </Card.Body>
      </Card>
    </div>
  )
}

export default EncodingConverterPage
