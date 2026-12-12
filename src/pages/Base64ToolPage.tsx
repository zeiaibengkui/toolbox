import {
  useDeferredValue,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import ButtonGroup from 'react-bootstrap/ButtonGroup'
import Card from 'react-bootstrap/Card'
import Form from 'react-bootstrap/Form'
import Spinner from 'react-bootstrap/Spinner'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  createBase64DataUrl,
  decodeBase64ToText,
  encodeBytesToBase64,
  encodeTextToBase64,
} from '../lib/base64'

type Operation = 'encode' | 'decode'
type Source = 'text' | 'file'

type ConversionResult = {
  output: string
  error: string
}

const EMPTY_RESULT: ConversionResult = {
  output: '',
  error: '',
}

function convertText(value: string, operation: Operation): ConversionResult {
  if (!value) {
    return EMPTY_RESULT
  }

  try {
    return {
      output:
        operation === 'encode'
          ? encodeTextToBase64(value)
          : decodeBase64ToText(value),
      error: '',
    }
  } catch (error) {
    return {
      output: '',
      error:
        error instanceof Error ? error.message : '转换失败，请检查输入内容。',
    }
  }
}

function Base64ToolPage() {
  usePageMeta(
    'Base64 编码 / 解码工具 - 在线转换文本与文件',
    '免费在线 Base64 编码和解码工具，支持 UTF-8 中文文本、文件内容和 Data URL 格式，所有数据仅在浏览器本地处理。',
  )

  const [operation, setOperation] = useState<Operation>('encode')
  const [source, setSource] = useState<Source>('text')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileResult, setFileResult] = useState('')
  const [fileError, setFileError] = useState('')
  const [isReading, setIsReading] = useState(false)
  const [includeDataUrl, setIncludeDataUrl] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fileRequestRef = useRef(0)
  const deferredText = useDeferredValue(text)

  const textResult = useMemo(
    () => convertText(deferredText, operation),
    [deferredText, operation],
  )

  const base64Output = source === 'file' ? fileResult : textResult.output
  const output =
    operation === 'encode' && includeDataUrl && base64Output
      ? createBase64DataUrl(
          base64Output,
          source === 'file'
            ? file?.type || 'application/octet-stream'
            : 'text/plain;charset=utf-8',
        )
      : base64Output
  const error = source === 'file' ? fileError : textResult.error
  const operationLabel = operation === 'encode' ? '编码' : '解码'
  const outputLabel =
    operation === 'encode'
      ? includeDataUrl
        ? 'Base64 Data URL'
        : 'Base64 结果'
      : 'UTF-8 文本结果'

  async function processFile(nextFile: File, nextOperation: Operation) {
    const requestId = fileRequestRef.current + 1
    fileRequestRef.current = requestId
    setFileResult('')
    setFileError('')
    setCopyStatus('')
    setIsReading(true)

    try {
      const nextOutput =
        nextOperation === 'encode'
          ? encodeBytesToBase64(new Uint8Array(await nextFile.arrayBuffer()))
          : decodeBase64ToText(await nextFile.text())

      if (requestId === fileRequestRef.current) {
        setFileResult(nextOutput)
      }
    } catch (nextError) {
      if (requestId === fileRequestRef.current) {
        setFileResult('')
        setFileError(
          nextError instanceof Error
            ? nextError.message
            : '文件处理失败，请检查文件内容。',
        )
      }
    } finally {
      if (requestId === fileRequestRef.current) {
        setIsReading(false)
      }
    }
  }

  function handleOperationChange(nextOperation: Operation) {
    setOperation(nextOperation)
    setCopyStatus('')

    if (source === 'file' && file) {
      void processFile(file, nextOperation)
    } else {
      setFileError('')
    }
  }

  function handleSourceChange(nextSource: Source) {
    setSource(nextSource)
    setCopyStatus('')

    if (nextSource === 'file' && file) {
      void processFile(file, operation)
    } else {
      fileRequestRef.current += 1
      setIsReading(false)
      setFileError('')
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.currentTarget.files?.[0] ?? null
    setFile(nextFile)
    setCopyStatus('')

    if (nextFile) {
      void processFile(nextFile, operation)
    } else {
      fileRequestRef.current += 1
      setFileResult('')
      setFileError('')
      setIsReading(false)
    }
  }

  function handleClear() {
    fileRequestRef.current += 1
    setText('')
    setFile(null)
    setFileResult('')
    setFileError('')
    setIsReading(false)
    setCopyStatus('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  async function handleCopy() {
    if (!output) {
      return
    }

    try {
      if (!navigator.clipboard) {
        throw new Error('Clipboard unavailable')
      }

      await navigator.clipboard.writeText(output)
      setCopyStatus('已复制到剪贴板。')
    } catch {
      setCopyStatus('复制失败，请手动选择结果内容。')
    }
  }

  function handleDownload() {
    if (!output) {
      return
    }

    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download =
      operation === 'encode' ? 'base64-result.txt' : 'decoded-result.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="d-flex flex-column flex-md-row gap-2 align-items-md-start justify-content-between mb-4">
        <div>
          <h1 className="h2 fw-semibold mb-2">Base64 编码 / 解码</h1>
          <p className="text-body-secondary mb-0">
            输入 UTF-8 文本或选择文件，在浏览器中快速完成 Base64 转换。
          </p>
        </div>
      </div>

      <Card className="shadow-sm mb-4">
        <Card.Body className="p-4">
          <div className="row g-3 mb-4">
            <div className="col-md-6">
              <Form.Label className="fw-semibold">转换方式</Form.Label>
              <ButtonGroup className="w-100" aria-label="转换方式">
                <Button
                  type="button"
                  variant={operation === 'encode' ? 'primary' : 'outline-secondary'}
                  className="flex-fill"
                  aria-pressed={operation === 'encode'}
                  onClick={() => handleOperationChange('encode')}
                >
                  编码
                </Button>
                <Button
                  type="button"
                  variant={operation === 'decode' ? 'primary' : 'outline-secondary'}
                  className="flex-fill"
                  aria-pressed={operation === 'decode'}
                  onClick={() => handleOperationChange('decode')}
                >
                  解码
                </Button>
              </ButtonGroup>
            </div>

            <div className="col-md-6">
              <Form.Label className="fw-semibold">输入来源</Form.Label>
              <ButtonGroup className="w-100" aria-label="输入来源">
                <Button
                  type="button"
                  variant={source === 'text' ? 'primary' : 'outline-secondary'}
                  className="flex-fill"
                  aria-pressed={source === 'text'}
                  onClick={() => handleSourceChange('text')}
                >
                  文本
                </Button>
                <Button
                  type="button"
                  variant={source === 'file' ? 'primary' : 'outline-secondary'}
                  className="flex-fill"
                  aria-pressed={source === 'file'}
                  onClick={() => handleSourceChange('file')}
                >
                  文件
                </Button>
              </ButtonGroup>
            </div>
          </div>

          {source === 'text' ? (
            <div>
              <Form.Label htmlFor="base64-input" className="fw-semibold">
                {operation === 'encode' ? '原始文本' : 'Base64 内容'}
              </Form.Label>
              <Form.Control
                id="base64-input"
                as="textarea"
                rows={9}
                className="font-monospace"
                placeholder={
                  operation === 'encode'
                    ? '输入需要编码的文本…'
                    : '粘贴需要解码的 Base64 内容…'
                }
                value={text}
                onChange={(event) => {
                  setText(event.currentTarget.value)
                  setCopyStatus('')
                }}
              />
              <Form.Text>
                编码支持中文等 UTF-8 字符；解码可接受 Base64 或 Base64 Data URL。
              </Form.Text>
            </div>
          ) : (
            <div>
              <Form.Label htmlFor="base64-file" className="fw-semibold">
                {operation === 'encode' ? '选择要编码的文件' : '选择 Base64 文本文件'}
              </Form.Label>
              <Form.Control
                id="base64-file"
                ref={fileInputRef}
                type="file"
                accept={
                  operation === 'decode'
                    ? '.txt,.b64,text/plain'
                    : undefined
                }
                onChange={handleFileChange}
              />
              <Form.Text>
                {file
                  ? `已选择：${file.name}（${file.size.toLocaleString('zh-CN')} 字节）`
                  : operation === 'encode'
                    ? '可以选择任意文件；文件内容不会上传。'
                    : '请选择包含 Base64 内容的文本文件。'}
              </Form.Text>
            </div>
          )}

          {operation === 'encode' ? (
            <div className="mt-3">
              <Form.Check
                type="switch"
                id="base64-data-url"
                label="添加 Data URL 前缀"
                checked={includeDataUrl}
                onChange={(event) => {
                  setIncludeDataUrl(event.currentTarget.checked)
                  setCopyStatus('')
                }}
              />
              <Form.Text className="d-block">
                文本会添加 <code>data:text/plain;charset=utf-8;base64,</code>
                ；文件会使用自身的 MIME 类型。
              </Form.Text>
            </div>
          ) : null}

          <div className="d-flex gap-2 mt-3">
            <Button
              type="button"
              variant="outline-secondary"
              size="sm"
              onClick={handleClear}
            >
              清空
            </Button>
          </div>
        </Card.Body>
      </Card>

      {error ? (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      ) : null}

      <Card className="bg-body-tertiary border-0">
        <Card.Body className="p-4">
          <div className="d-flex flex-column flex-md-row gap-3 justify-content-between mb-3">
            <div>
              <h2 className="h5 mb-1">{outputLabel}</h2>
              <p className="small text-body-secondary mb-0">
                {isReading
                  ? '正在读取并转换文件…'
                  : output
                    ? `共 ${output.length.toLocaleString('zh-CN')} 个字符`
                    : '转换结果将在这里显示'}
              </p>
            </div>
            <div className="d-flex gap-2">
              <Button
                type="button"
                variant="outline-primary"
                size="sm"
                disabled={!output || isReading || Boolean(error)}
                onClick={() => void handleCopy()}
              >
                复制
              </Button>
              <Button
                type="button"
                variant="outline-secondary"
                size="sm"
                disabled={!output || isReading || Boolean(error)}
                onClick={handleDownload}
              >
                下载
              </Button>
            </div>
          </div>

          {isReading ? (
            <div className="d-flex align-items-center gap-2 text-body-secondary mb-2">
              <Spinner animation="border" size="sm" />
              <span>正在处理文件</span>
            </div>
          ) : null}

          <Form.Control
            as="textarea"
            rows={12}
            className="font-monospace bg-body"
            aria-label={`${operationLabel}结果`}
            placeholder="暂无结果"
            readOnly
            value={output}
          />
          <p className="small text-body-secondary mt-2 mb-0" aria-live="polite">
            {copyStatus}
          </p>
        </Card.Body>
      </Card>
    </div>
  )
}

export default Base64ToolPage
