import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { css } from '@codemirror/lang-css'
import { html } from '@codemirror/lang-html'
import { javascript } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'
import CodeMirror from '@uiw/react-codemirror'
import Button from 'react-bootstrap/Button'
import ButtonGroup from 'react-bootstrap/ButtonGroup'
import Card from 'react-bootstrap/Card'
import Col from 'react-bootstrap/Col'
import Form from 'react-bootstrap/Form'
import Row from 'react-bootstrap/Row'
import { useDarkTheme } from '../hooks/useDarkTheme'
import { usePageMeta } from '../hooks/usePageMeta'
import defaultPlaygroundHtml from '../assets/default-playground.html?raw'
import {
  buildHtmlPreviewDocument,
  HTML_PREVIEW_MESSAGE_SOURCE,
  type HtmlPreviewSources,
} from '../lib/htmlPreview'

type EditorTab = keyof HtmlPreviewSources

type ConsoleEntry = {
  id: number
  level: string
  message: string
}

const STORAGE_KEY = 'chunzhiquan-toolbox:html-playground:v2'

const EDITOR_EXTENSIONS = {
  html: [html()],
  css: [css()],
  js: [javascript()],
}

const DEFAULT_SOURCES: HtmlPreviewSources = {
  html: defaultPlaygroundHtml,
  css: '',
  js: '',
}

function loadSources(): HtmlPreviewSources {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)

    if (stored) {
      const parsed: unknown = JSON.parse(stored)

      if (
        parsed &&
        typeof parsed === 'object' &&
        'html' in parsed &&
        'css' in parsed &&
        'js' in parsed &&
        typeof parsed.html === 'string' &&
        typeof parsed.css === 'string' &&
        typeof parsed.js === 'string'
      ) {
        return {
          html: parsed.html,
          css: parsed.css,
          js: parsed.js,
        }
      }
    }
  } catch {
    // Fall back to the default example when storage is unavailable.
  }

  return DEFAULT_SOURCES
}

function HtmlPlaygroundPage() {
  usePageMeta(
    'HTML 在线编辑预览 - CodePen 风格 Playground',
    '在线编辑 HTML、CSS 和 JavaScript，并通过沙箱 iframe 实时预览页面效果，支持控制台、自动刷新和下载。',
  )

  const isDark = useDarkTheme()
  const [sources, setSources] = useState<HtmlPreviewSources>(loadSources)
  const [activeTab, setActiveTab] = useState<EditorTab>('html')
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [manualDocument, setManualDocument] = useState(() =>
    buildHtmlPreviewDocument(loadSources()),
  )
  const [previewRevision, setPreviewRevision] = useState(0)
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([])
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const consoleIdRef = useRef(0)

  const deferredHtml = useDeferredValue(sources.html)
  const deferredCss = useDeferredValue(sources.css)
  const deferredJs = useDeferredValue(sources.js)
  const liveDocument = useMemo(
    () =>
      buildHtmlPreviewDocument({
        html: deferredHtml,
        css: deferredCss,
        js: deferredJs,
      }),
    [deferredCss, deferredHtml, deferredJs],
  )
  const previewDocument = autoRefresh ? liveDocument : manualDocument

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sources))
    } catch {
      // The playground remains usable when browser storage is unavailable.
    }
  }, [sources])

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.source !== iframeRef.current?.contentWindow) {
        return
      }

      const data: unknown = event.data

      if (
        !data ||
        typeof data !== 'object' ||
        !('source' in data) ||
        data.source !== HTML_PREVIEW_MESSAGE_SOURCE ||
        !('level' in data) ||
        !('message' in data) ||
        typeof data.level !== 'string' ||
        typeof data.message !== 'string'
      ) {
        return
      }

      const level = data.level
      const message = data.message
      consoleIdRef.current += 1
      setConsoleEntries((current) =>
        [
          ...current,
          {
            id: consoleIdRef.current,
            level,
            message,
          },
        ].slice(-100),
      )
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  function refreshPreview() {
    setManualDocument(buildHtmlPreviewDocument(sources))
    setPreviewRevision((current) => current + 1)
  }

  function resetExample() {
    setSources(DEFAULT_SOURCES)
    setManualDocument(buildHtmlPreviewDocument(DEFAULT_SOURCES))
    setPreviewRevision((current) => current + 1)
    setConsoleEntries([])
  }

  function downloadHtml() {
    const blob = new Blob([buildHtmlPreviewDocument(sources)], {
      type: 'text/html;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'html-playground.html'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="h2 fw-semibold mb-2">HTML 在线编辑预览</h1>
        <p className="text-body-secondary mb-0">
          类似 CodePen 的 HTML、CSS 和 JavaScript 编辑器，使用沙箱 iframe
          实时预览页面。
        </p>
      </div>

      <Row className="g-4">
        <Col xl={6}>
          <Card className="shadow-sm">
            <Card.Header className="bg-body-tertiary">
              <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between">
                <ButtonGroup size="sm" aria-label="编辑器语言">
                  {(['html', 'css', 'js'] as const).map((tab) => (
                    <Button
                      key={tab}
                      type="button"
                      variant={activeTab === tab ? 'primary' : 'outline-secondary'}
                      aria-pressed={activeTab === tab}
                      onClick={() => setActiveTab(tab)}
                    >
                      {tab.toUpperCase()}
                    </Button>
                  ))}
                </ButtonGroup>
                <div className="d-flex flex-wrap gap-2 align-items-center">
                  <Form.Check
                    type="switch"
                    id="html-auto-refresh"
                    label="自动更新"
                    checked={autoRefresh}
                    onChange={(event) =>
                      setAutoRefresh(event.currentTarget.checked)
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-secondary"
                    onClick={resetExample}
                  >
                    恢复示例
                  </Button>
                </div>
              </div>
            </Card.Header>
            <Card.Body className="p-0">
              <CodeMirror
                value={sources[activeTab]}
                height="min(68vh, 680px)"
                minHeight="420px"
                theme={isDark ? oneDark : 'light'}
                extensions={EDITOR_EXTENSIONS[activeTab]}
                onChange={(value) =>
                  setSources((current) => ({
                    ...current,
                    [activeTab]: value,
                  }))
                }
              />
            </Card.Body>
          </Card>
        </Col>

        <Col xl={6}>
          <Card className="shadow-sm">
            <Card.Header className="bg-body-tertiary">
              <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between">
                <h2 className="h5 mb-0">实时预览</h2>
                <div className="d-flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-primary"
                    onClick={refreshPreview}
                  >
                    <i
                      className="bi bi-arrow-clockwise me-1"
                      aria-hidden="true"
                    />
                    刷新
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline-secondary"
                    onClick={downloadHtml}
                  >
                    <i className="bi bi-download me-1" aria-hidden="true" />
                    下载
                  </Button>
                </div>
              </div>
            </Card.Header>
            <Card.Body className="p-0">
              <iframe
                key={previewRevision}
                ref={iframeRef}
                title="HTML 实时预览"
                srcDoc={previewDocument}
                sandbox="allow-scripts allow-forms allow-modals"
                className="w-100 border-0 bg-white"
                height={560}
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Card className="shadow-sm mt-4">
        <Card.Header className="bg-body-tertiary">
          <div className="d-flex align-items-center justify-content-between">
            <h2 className="h5 mb-0">控制台</h2>
            <Button
              type="button"
              size="sm"
              variant="outline-secondary"
              onClick={() => setConsoleEntries([])}
            >
              清空
            </Button>
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          <pre
            className="bg-body-tertiary p-3 mb-0"
            aria-label="HTML 预览控制台"
          >
            {consoleEntries.length > 0
              ? consoleEntries
                  .map(
                    (entry) =>
                      `[${entry.level}] ${entry.message}`,
                  )
                  .join('\n')
              : '页面中的 console.log、警告和错误会显示在这里。'}
          </pre>
        </Card.Body>
      </Card>
    </div>
  )
}

export default HtmlPlaygroundPage
