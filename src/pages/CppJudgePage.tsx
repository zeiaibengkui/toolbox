import { useEffect, useRef, useState } from 'react'
import { cpp } from '@codemirror/lang-cpp'
import { oneDark } from '@codemirror/theme-one-dark'
import type {
  ClangCompiler,
  ClangLanguage,
} from '@live-codes/clang-wasm'
import CodeMirror from '@uiw/react-codemirror'
import Alert from 'react-bootstrap/Alert'
import Badge from 'react-bootstrap/Badge'
import Button from 'react-bootstrap/Button'
import Card from 'react-bootstrap/Card'
import Form from 'react-bootstrap/Form'
import ProgressBar from 'react-bootstrap/ProgressBar'
import Ratio from 'react-bootstrap/Ratio'
import Spinner from 'react-bootstrap/Spinner'
import { useDarkTheme } from '../hooks/useDarkTheme'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  evaluateJudgeResult,
  type JudgeStatus,
} from '../lib/judge'

type EditorLanguage = Extract<ClangLanguage, 'c' | 'cpp'>

type DraftMap = Record<EditorLanguage, string>

type JudgeTestCase = {
  id: string
  name: string
  input: string
  expected: string
}

type JudgeResult = {
  status: JudgeStatus
  actual: string
  stderr: string
  errors: string[]
  exitCode: number | null
  compileMs: number
  runMs: number | null
}

type JudgeStorage = {
  problemTitle: string
  tests: JudgeTestCase[]
}

const DRAFT_STORAGE_KEY = 'chunzhiquan-toolbox:cpp-judge:code:v2'
const JUDGE_STORAGE_KEY = 'chunzhiquan-toolbox:cpp-judge:tests:v2'
const EDITOR_EXTENSIONS = [cpp()]

const DEFAULT_CODE: DraftMap = {
  cpp: `#include <array>
#include <iostream>
#include <queue>
#include <string>
#include <vector>

struct Node {
    std::array<int, 26> next;
    int fail = 0;
    int output = 0;

    Node() {
        next.fill(-1);
    }
};

int main() {
    std::ios::sync_with_stdio(false);
    std::cin.tie(nullptr);

    int patternCount;
    std::cin >> patternCount;

    std::vector<Node> trie(1);
    for (int i = 0; i < patternCount; ++i) {
        std::string pattern;
        std::cin >> pattern;
        int state = 0;

        for (char ch : pattern) {
            int index = ch - 'a';
            if (trie[state].next[index] == -1) {
                trie[state].next[index] = static_cast<int>(trie.size());
                trie.emplace_back();
            }
            state = trie[state].next[index];
        }
        trie[state].output++;
    }

    std::queue<int> queue;
    for (int ch = 0; ch < 26; ++ch) {
        int child = trie[0].next[ch];
        if (child == -1) {
            trie[0].next[ch] = 0;
        } else {
            queue.push(child);
        }
    }

    while (!queue.empty()) {
        int state = queue.front();
        queue.pop();
        trie[state].output += trie[trie[state].fail].output;

        for (int ch = 0; ch < 26; ++ch) {
            int child = trie[state].next[ch];
            if (child == -1) {
                trie[state].next[ch] = trie[trie[state].fail].next[ch];
            } else {
                trie[child].fail = trie[trie[state].fail].next[ch];
                queue.push(child);
            }
        }
    }

    std::string text;
    std::cin >> text;
    int state = 0;
    long long matches = 0;

    for (char ch : text) {
        state = trie[state].next[ch - 'a'];
        matches += trie[state].output;
    }

    std::cout << matches << "\\n";
    return 0;
}
`,
  c: `#include <stdio.h>
#include <string.h>

#define MAX_NODES 10005
#define MAX_TEXT 100005

int nextState[MAX_NODES][26];
int fail[MAX_NODES];
int output[MAX_NODES];
int queueNodes[MAX_NODES];
char pattern[105];
char text[MAX_TEXT];

int main(void) {
    int patternCount;
    int nodeCount = 1;
    scanf("%d", &patternCount);

    memset(nextState, -1, sizeof(nextState));
    for (int i = 0; i < patternCount; ++i) {
        scanf("%s", pattern);
        int state = 0;

        for (int j = 0; pattern[j]; ++j) {
            int index = pattern[j] - 'a';
            if (nextState[state][index] == -1) {
                nextState[state][index] = nodeCount++;
            }
            state = nextState[state][index];
        }
        output[state]++;
    }

    int head = 0;
    int tail = 0;
    for (int ch = 0; ch < 26; ++ch) {
        int child = nextState[0][ch];
        if (child == -1) {
            nextState[0][ch] = 0;
        } else {
            queueNodes[tail++] = child;
        }
    }

    while (head < tail) {
        int state = queueNodes[head++];
        output[state] += output[fail[state]];

        for (int ch = 0; ch < 26; ++ch) {
            int child = nextState[state][ch];
            if (child == -1) {
                nextState[state][ch] = nextState[fail[state]][ch];
            } else {
                fail[child] = nextState[fail[state]][ch];
                queueNodes[tail++] = child;
            }
        }
    }

    scanf("%s", text);
    int state = 0;
    long long matches = 0;

    for (int i = 0; text[i]; ++i) {
        state = nextState[state][text[i] - 'a'];
        matches += output[state];
    }

    printf("%lld\\n", matches);
    return 0;
}
`,
}

function createTest(index: number): JudgeTestCase {
  return {
    id: crypto.randomUUID(),
    name: `测试点 ${index}`,
    input: '',
    expected: '',
  }
}

const DEFAULT_JUDGE_DATA: JudgeStorage = {
  problemTitle: 'AC 自动机匹配',
  tests: [
    {
      id: 'sample-1',
      name: '样例 1',
      input: '4\nhe\nshe\nhis\nhers\nushers',
      expected: '3',
    },
    {
      id: 'sample-2',
      name: '样例 2',
      input: '3\na\naa\naaa\naaaaa',
      expected: '12',
    },
    {
      id: 'sample-3',
      name: '样例 3',
      input: '3\nab\nbc\nabc\nabcabc',
      expected: '6',
    },
  ],
}

const LANGUAGE_OPTIONS: Array<{
  value: EditorLanguage
  label: string
  standards: string[]
}> = [
  {
    value: 'cpp',
    label: 'C++',
    standards: ['gnu++23', 'gnu++20', 'gnu++17', 'gnu++14'],
  },
  {
    value: 'c',
    label: 'C',
    standards: ['gnu23', 'gnu17', 'gnu11'],
  },
]

const STATUS_META: Record<
  JudgeStatus,
  { label: string; bg: string; text?: 'dark' }
> = {
  accepted: { label: 'AC', bg: 'success' },
  'wrong-answer': { label: 'WA', bg: 'danger' },
  'runtime-error': { label: 'RE', bg: 'warning', text: 'dark' },
  'compile-error': { label: 'CE', bg: 'danger' },
}

function getTestBlockVariant(result: JudgeResult | undefined) {
  switch (result?.status) {
    case 'accepted':
      return 'outline-success'
    case 'wrong-answer':
    case 'compile-error':
      return 'outline-danger'
    case 'runtime-error':
      return 'outline-warning'
    default:
      return 'outline-secondary'
  }
}

function loadDrafts(): DraftMap {
  try {
    const stored = localStorage.getItem(DRAFT_STORAGE_KEY)

    if (stored) {
      const parsed: unknown = JSON.parse(stored)

      if (
        parsed &&
        typeof parsed === 'object' &&
        'c' in parsed &&
        'cpp' in parsed &&
        typeof parsed.c === 'string' &&
        typeof parsed.cpp === 'string'
      ) {
        return {
          c: parsed.c,
          cpp: parsed.cpp,
        }
      }
    }
  } catch {
    // Fall back to the built-in examples when storage is unavailable.
  }

  return DEFAULT_CODE
}

function loadJudgeData(): JudgeStorage {
  try {
    const stored = localStorage.getItem(JUDGE_STORAGE_KEY)

    if (stored) {
      const parsed: unknown = JSON.parse(stored)

      if (
        parsed &&
        typeof parsed === 'object' &&
        'problemTitle' in parsed &&
        'tests' in parsed &&
        typeof parsed.problemTitle === 'string' &&
        Array.isArray(parsed.tests)
      ) {
        const tests = parsed.tests.filter(
          (test): test is JudgeTestCase =>
            Boolean(test) &&
            typeof test === 'object' &&
            'id' in test &&
            'name' in test &&
            'input' in test &&
            'expected' in test &&
            typeof test.id === 'string' &&
            typeof test.name === 'string' &&
            typeof test.input === 'string' &&
            typeof test.expected === 'string',
        )

        if (tests.length > 0) {
          return {
            problemTitle: parsed.problemTitle,
            tests,
          }
        }
      }
    }
  } catch {
    // Fall back to the built-in judge data when storage is unavailable.
  }

  return DEFAULT_JUDGE_DATA
}

function tokenizeCompileArgs(value: string): string[] {
  const matches = value.match(/"([^"]*)"|'([^']*)'|(\S+)/g) ?? []

  return matches.map((token) => {
    if (
      (token.startsWith('"') && token.endsWith('"')) ||
      (token.startsWith("'") && token.endsWith("'"))
    ) {
      return token.slice(1, -1)
    }

    return token
  })
}

function CppJudgePage() {
  usePageMeta(
    'C/C++在线编译器 & IDE - OI 多测试自动评测',
    '支持多个测试点的 OI 风格 C/C++ 在线编译器和 IDE，使用 CodeMirror 与 Clang WebAssembly，自动判断 AC、WA、RE 和 CE。',
  )

  const isDark = useDarkTheme()
  const [initialJudgeData] = useState(loadJudgeData)
  const [language, setLanguage] = useState<EditorLanguage>('cpp')
  const [standard, setStandard] = useState('gnu++23')
  const [drafts, setDrafts] = useState<DraftMap>(loadDrafts)
  const [problemTitle, setProblemTitle] = useState(
    initialJudgeData.problemTitle,
  )
  const [tests, setTests] = useState(initialJudgeData.tests)
  const [compileArgs, setCompileArgs] = useState('-Wall')
  const [results, setResults] = useState<Record<string, JudgeResult>>({})
  const [selectedTestId, setSelectedTestId] = useState(
    initialJudgeData.tests[0]?.id ?? '',
  )
  const [error, setError] = useState('')
  const [isRunning, setIsRunning] = useState(false)
  const [runningTestId, setRunningTestId] = useState<string | null>(null)
  const [isLoadingCompiler, setIsLoadingCompiler] = useState(false)
  const [compilerProgress, setCompilerProgress] = useState(0)
  const compilerCacheRef = useRef<Partial<Record<EditorLanguage, ClangCompiler>>>(
    {},
  )
  const runRequestRef = useRef(0)

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(drafts))
    } catch {
      // The editor remains usable when browser storage is unavailable.
    }
  }, [drafts])

  useEffect(() => {
    try {
      localStorage.setItem(
        JUDGE_STORAGE_KEY,
        JSON.stringify({ problemTitle, tests }),
      )
    } catch {
      // The judge remains usable when browser storage is unavailable.
    }
  }, [problemTitle, tests])

  useEffect(
    () => () => {
      runRequestRef.current += 1

      for (const compiler of Object.values(compilerCacheRef.current)) {
        compiler?.dispose()
      }
    },
    [],
  )

  const selectedLanguage =
    LANGUAGE_OPTIONS.find((option) => option.value === language) ??
    LANGUAGE_OPTIONS[0]
  const code = drafts[language]
  const completedResults = tests
    .map((test) => results[test.id])
    .filter((result): result is JudgeResult => Boolean(result))
  const acceptedCount = completedResults.filter(
    (result) => result.status === 'accepted',
  ).length
  const allAccepted =
    tests.length > 0 &&
    completedResults.length === tests.length &&
    acceptedCount === tests.length
  const selectedTest =
    tests.find((test) => test.id === selectedTestId) ?? tests[0]
  const selectedResult = selectedTest ? results[selectedTest.id] : undefined

  async function getCompiler(): Promise<ClangCompiler> {
    const cached = compilerCacheRef.current[language]

    if (cached) {
      return cached
    }

    setIsLoadingCompiler(true)
    setCompilerProgress(0)

    try {
      const { createCompiler } = await import('@live-codes/clang-wasm')
      const compiler = await createCompiler(language, {
        baseUrl: new URL(
          `${import.meta.env.BASE_URL}clang/`,
          window.location.origin,
        ),
        onProgress: setCompilerProgress,
      })

      compilerCacheRef.current[language] = compiler
      return compiler
    } finally {
      setIsLoadingCompiler(false)
    }
  }

  async function handleRunAll() {
    if (isRunning) {
      return
    }

    const requestId = runRequestRef.current + 1
    runRequestRef.current = requestId
    setResults({})
    setError('')
    setIsRunning(true)

    try {
      const compiler = await getCompiler()

      for (const test of tests) {
        if (requestId !== runRequestRef.current) {
          break
        }

        setRunningTestId(test.id)
        const runResult = await compiler.run(code, test.input, {
          std: standard,
          compileArgs: tokenizeCompileArgs(compileArgs),
        })
        const status = evaluateJudgeResult({
          stdout: runResult.stdout,
          expected: test.expected,
          exitCode: runResult.exitCode,
          errors: runResult.errors,
        })
        const nextResult: JudgeResult = {
          status,
          actual: runResult.stdout,
          stderr: runResult.stderr,
          errors: runResult.errors,
          exitCode: runResult.exitCode,
          compileMs: runResult.compileMs,
          runMs: runResult.runMs,
        }

        if (requestId === runRequestRef.current) {
          setResults((current) => ({
            ...current,
            [test.id]: nextResult,
          }))
        }

        if (status === 'compile-error') {
          break
        }
      }
    } catch (nextError) {
      if (requestId === runRequestRef.current) {
        setError(
          nextError instanceof Error
            ? nextError.message
            : '评测失败，请稍后重试。',
        )
      }
    } finally {
      if (requestId === runRequestRef.current) {
        setIsRunning(false)
        setRunningTestId(null)
      }
    }
  }

  function handleLanguageChange(nextLanguage: EditorLanguage) {
    const option = LANGUAGE_OPTIONS.find(
      (candidate) => candidate.value === nextLanguage,
    )

    setLanguage(nextLanguage)
    setStandard(option?.standards[0] ?? 'gnu17')
    setResults({})
    setError('')
  }

  function updateTest(
    id: string,
    patch: Partial<Pick<JudgeTestCase, 'name' | 'input' | 'expected'>>,
  ) {
    setTests((current) =>
      current.map((test) => (test.id === id ? { ...test, ...patch } : test)),
    )
    setResults((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  function addTest() {
    const test = createTest(tests.length + 1)
    setTests((current) => [...current, test])
    setSelectedTestId(test.id)
    setResults({})
  }

  function duplicateTest(test: JudgeTestCase) {
    const duplicate = {
      ...test,
      id: crypto.randomUUID(),
      name: `${test.name} 副本`,
    }

    setTests((current) => [...current, duplicate])
    setSelectedTestId(duplicate.id)
    setResults({})
  }

  function removeTest(id: string) {
    if (tests.length === 1) {
      return
    }

    const index = tests.findIndex((test) => test.id === id)
    const nextTests = tests.filter((test) => test.id !== id)

    setTests(nextTests)
    if (selectedTestId === id) {
      setSelectedTestId(nextTests[Math.max(0, index - 1)]?.id ?? '')
    }
    setResults((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  function resetExample() {
    setDrafts((current) => ({
      ...current,
      [language]: DEFAULT_CODE[language],
    }))
    setResults({})
    setError('')
  }

  function resetJudgeData() {
    const nextTests = DEFAULT_JUDGE_DATA.tests.map((test) => ({
      ...test,
      id: crypto.randomUUID(),
    }))

    setProblemTitle(DEFAULT_JUDGE_DATA.problemTitle)
    setTests(nextTests)
    setSelectedTestId(nextTests[0]?.id ?? '')
    setResults({})
    setError('')
  }

  return (
    <div>
      <div className="d-flex flex-column flex-md-row gap-2 align-items-md-start justify-content-between mb-4">
        <div>
          <h1 className="h2 fw-semibold mb-2">C/C++在线编译器 & IDE</h1>
          <p className="text-body-secondary mb-0">
            OI 风格多测试点评测，使用 CodeMirror 与 Clang WASM
            自动判断 AC、WA、RE 和 CE。
          </p>
        </div>
      </div>

      <Card className="shadow-sm mb-4">
        <Card.Body className="p-3">
          <div className="row g-3 mb-3">
            <div className="col-xl-6">
              <Form.Label htmlFor="judge-problem-title" className="fw-semibold">
                题目名称
              </Form.Label>
              <Form.Control
                id="judge-problem-title"
                value={problemTitle}
                onChange={(event) => setProblemTitle(event.currentTarget.value)}
              />
            </div>
            <div className="col-sm-6 col-xl-2">
              <Form.Label htmlFor="judge-language" className="fw-semibold">
                语言
              </Form.Label>
              <Form.Select
                id="judge-language"
                value={language}
                onChange={(event) =>
                  handleLanguageChange(
                    event.currentTarget.value as EditorLanguage,
                  )
                }
              >
                {LANGUAGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Form.Select>
            </div>
            <div className="col-sm-6 col-xl-2">
              <Form.Label htmlFor="judge-standard" className="fw-semibold">
                标准
              </Form.Label>
              <Form.Select
                id="judge-standard"
                value={standard}
                onChange={(event) => setStandard(event.currentTarget.value)}
              >
                {selectedLanguage.standards.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Form.Select>
            </div>
            <div className="col-xl-2">
              <Form.Label htmlFor="judge-flags" className="fw-semibold">
                编译参数
              </Form.Label>
              <Form.Control
                id="judge-flags"
                className="font-monospace"
                value={compileArgs}
                placeholder="-Wall -O2"
                onChange={(event) => setCompileArgs(event.currentTarget.value)}
              />
            </div>
          </div>

          <div className="border rounded-3 overflow-hidden">
            <CodeMirror
              value={code}
              height="min(52vh, 520px)"
              minHeight="340px"
              theme={isDark ? oneDark : 'light'}
              extensions={EDITOR_EXTENSIONS}
              onChange={(value) => {
                setDrafts((current) => ({
                  ...current,
                  [language]: value,
                }))
              }}
            />
          </div>

          <div className="d-flex flex-wrap gap-2 align-items-center mt-3">
            <Button
              type="button"
              variant="primary"
              disabled={isRunning}
              onClick={() => void handleRunAll()}
            >
              {isRunning ? (
                <Spinner animation="border" size="sm" className="me-2" />
              ) : (
                <i className="bi bi-play-fill me-1" aria-hidden="true" />
              )}
              {isLoadingCompiler ? '正在加载工具链' : '评测全部测试'}
            </Button>
            <Button type="button" variant="outline-primary" onClick={addTest}>
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              新增测试
            </Button>
            <Button
              type="button"
              variant="outline-secondary"
              onClick={resetExample}
            >
              <i
                className="bi bi-arrow-counterclockwise me-1"
                aria-hidden="true"
              />
              恢复代码
            </Button>
            <Button
              type="button"
              variant="outline-secondary"
              onClick={resetJudgeData}
            >
              恢复测试
            </Button>
          </div>

          {isLoadingCompiler ? (
            <div className="mt-3">
              <ProgressBar
                now={Math.round(compilerProgress * 100)}
                label={`${Math.round(compilerProgress * 100)}%`}
              />
            </div>
          ) : null}
        </Card.Body>
      </Card>

      {completedResults.length > 0 || isRunning ? (
        <Card className="shadow-sm mb-4">
          <Card.Body className="p-3">
            <div className="d-flex flex-column flex-md-row gap-2 align-items-md-center justify-content-between mb-3">
              <h2 className="h5 mb-0">评测结果</h2>
              <div className="d-flex flex-wrap gap-2">
                <Badge bg="success">AC {acceptedCount}</Badge>
                <Badge bg="secondary">
                  已完成 {completedResults.length}/{tests.length}
                </Badge>
              </div>
            </div>
            <ProgressBar
              now={
                tests.length
                  ? (completedResults.length / tests.length) * 100
                  : 0
              }
            />
            {allAccepted ? (
              <Alert variant="success" className="mt-3 mb-0">
                All Accepted：全部测试点通过。
              </Alert>
            ) : null}
          </Card.Body>
        </Card>
      ) : null}

      {error ? (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      ) : null}

      <div className="d-flex align-items-center justify-content-between mb-2">
        <div>
          <h2 className="h5 mb-1">测试点</h2>
          <p className="small text-body-secondary mb-0">
            点击方块，在下方查看和编辑测试详情。
          </p>
        </div>
        <Badge bg="secondary">{tests.length} 个</Badge>
      </div>

      <div className="row g-2 mb-4">
        {tests.map((test, index) => {
          const result = results[test.id]
          const isCurrent = runningTestId === test.id
          const isSelected = selectedTest?.id === test.id

          return (
            <div key={test.id} className="col-4 col-sm-2 col-xl-1">
              <Ratio aspectRatio="1x1">
                <Button
                  type="button"
                  variant={getTestBlockVariant(result)}
                  active={isSelected}
                  className="w-100 h-100 d-flex flex-column align-items-center justify-content-center p-1"
                  aria-pressed={isSelected}
                  aria-label={`测试点 ${index + 1}：${test.name}`}
                  onClick={() => setSelectedTestId(test.id)}
                >
                  <span className="small opacity-75">#{index + 1}</span>
                  <span className="small fw-semibold text-truncate w-100">
                    {test.name}
                  </span>
                  <span className="mt-1">
                    {isCurrent ? (
                      <Spinner animation="border" size="sm" />
                    ) : result ? (
                      <Badge
                        bg={STATUS_META[result.status].bg}
                        text={STATUS_META[result.status].text}
                      >
                        {STATUS_META[result.status].label}
                      </Badge>
                    ) : (
                      <span className="small opacity-75">未评测</span>
                    )}
                  </span>
                </Button>
              </Ratio>
            </div>
          )
        })}
        <div className="col-4 col-sm-2 col-xl-1">
          <Ratio aspectRatio="1x1">
            <Button
              type="button"
              variant="outline-secondary"
              className="w-100 h-100 d-flex flex-column align-items-center justify-content-center p-1"
              onClick={addTest}
            >
              <i className="bi bi-plus-lg fs-4" aria-hidden="true" />
              <span className="small">新增测试</span>
            </Button>
          </Ratio>
        </div>
      </div>

      {selectedTest ? (
        <Card className="shadow-sm mb-4">
          <Card.Header className="bg-body-tertiary">
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <Badge bg="secondary">
                {tests.findIndex((test) => test.id === selectedTest.id) + 1}
              </Badge>
              <Form.Control
                size="sm"
                className="border-0 bg-transparent fw-semibold flex-grow-1"
                aria-label="当前测试点名称"
                value={selectedTest.name}
                onChange={(event) =>
                  updateTest(selectedTest.id, {
                    name: event.currentTarget.value,
                  })
                }
              />
              {runningTestId === selectedTest.id ? (
                <Badge bg="primary">
                  <Spinner animation="border" size="sm" className="me-1" />
                  Running
                </Badge>
              ) : selectedResult ? (
                <Badge
                  bg={STATUS_META[selectedResult.status].bg}
                  text={STATUS_META[selectedResult.status].text}
                >
                  {STATUS_META[selectedResult.status].label}
                </Badge>
              ) : (
                <Badge bg="secondary">未评测</Badge>
              )}
            </div>
          </Card.Header>
          <Card.Body className="p-3">
            <div className="mb-3">
              <h2 className="h5 mb-0">测试点详情</h2>
            </div>
            <div className="row g-3">
              <div className="col-lg-6">
                <Form.Label
                  htmlFor={`judge-input-${selectedTest.id}`}
                  className="fw-semibold"
                >
                  标准输入
                </Form.Label>
                <Form.Control
                  id={`judge-input-${selectedTest.id}`}
                  as="textarea"
                  rows={7}
                  className="font-monospace"
                  value={selectedTest.input}
                  onChange={(event) =>
                    updateTest(selectedTest.id, {
                      input: event.currentTarget.value,
                    })
                  }
                />
              </div>
              <div className="col-lg-6">
                <Form.Label
                  htmlFor={`judge-expected-${selectedTest.id}`}
                  className="fw-semibold"
                >
                  预期输出
                </Form.Label>
                <Form.Control
                  id={`judge-expected-${selectedTest.id}`}
                  as="textarea"
                  rows={7}
                  className="font-monospace"
                  value={selectedTest.expected}
                  onChange={(event) =>
                    updateTest(selectedTest.id, {
                      expected: event.currentTarget.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3">
              <Button
                type="button"
                size="sm"
                variant="outline-secondary"
                onClick={() => duplicateTest(selectedTest)}
              >
                复制测试点
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline-danger"
                disabled={tests.length === 1}
                onClick={() => removeTest(selectedTest.id)}
              >
                删除测试点
              </Button>
            </div>

            {selectedResult ? (
              <div className="mt-3">
                {selectedResult.status === 'accepted' ? (
                  <Alert variant="success" className="py-2">
                    AC：输出与预期结果一致。
                  </Alert>
                ) : null}
                {selectedResult.status === 'wrong-answer' ? (
                  <Alert variant="danger" className="py-2">
                    WA：输出与预期结果不一致。
                  </Alert>
                ) : null}
                {selectedResult.status === 'runtime-error' ? (
                  <Alert variant="warning" className="py-2">
                    RE：程序退出码为 {selectedResult.exitCode ?? '未知'}。
                  </Alert>
                ) : null}
                {selectedResult.status === 'compile-error' ? (
                  <Alert variant="danger" className="py-2">
                    CE：编译失败。
                  </Alert>
                ) : null}

                {selectedResult.errors.length > 0 ? (
                  <pre className="bg-body-tertiary border rounded-3 p-3">
                    {selectedResult.errors.join('\n')}
                  </pre>
                ) : (
                  <div className="row g-3">
                    <div className="col-lg-6">
                      <p className="small fw-semibold text-body-secondary mb-1">
                        程序输出
                      </p>
                      <pre className="bg-body-tertiary border rounded-3 p-3 mb-0">
                        {selectedResult.actual || '（空）'}
                      </pre>
                    </div>
                    <div className="col-lg-6">
                      <p className="small fw-semibold text-body-secondary mb-1">
                        预期输出
                      </p>
                      <pre className="bg-body-tertiary border rounded-3 p-3 mb-0">
                        {selectedTest.expected || '（空）'}
                      </pre>
                    </div>
                  </div>
                )}

                {selectedResult.stderr ? (
                  <pre className="bg-body-tertiary border rounded-3 p-3 mt-3 mb-0">
                    {selectedResult.stderr}
                  </pre>
                ) : null}

                <p className="small text-body-secondary mt-2 mb-0">
                  编译 {Math.round(selectedResult.compileMs)} ms
                  {selectedResult.runMs !== null
                    ? ` · 运行 ${Math.round(selectedResult.runMs)} ms`
                    : ''}
                </p>
              </div>
            ) : (
              <Alert variant="secondary" className="mt-3 mb-0">
                评测后，这里会显示该测试点的 AC、WA、RE 或 CE 详情。
              </Alert>
            )}
          </Card.Body>
        </Card>
      ) : null}

      <p className="small text-body-secondary mb-0">
        比较输出时忽略行尾空格和文件末尾空行。当前工具链为 Clang 22 WASM，C++
        异常、多线程、网络和本地文件系统不可用。
      </p>
    </div>
  )
}

export default CppJudgePage
