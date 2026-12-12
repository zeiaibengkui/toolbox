export type JudgeStatus =
  | 'accepted'
  | 'wrong-answer'
  | 'runtime-error'
  | 'compile-error'

export function normalizeJudgeOutput(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n+$/g, '')
}

export function evaluateJudgeResult({
  stdout,
  expected,
  exitCode,
  errors,
}: {
  stdout: string
  expected: string
  exitCode: number | null
  errors: string[]
}): JudgeStatus {
  if (errors.length > 0) {
    return 'compile-error'
  }

  if (exitCode === null || exitCode !== 0) {
    return 'runtime-error'
  }

  return normalizeJudgeOutput(stdout) === normalizeJudgeOutput(expected)
    ? 'accepted'
    : 'wrong-answer'
}
