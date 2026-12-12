declare module '@live-codes/clang-wasm' {
  export type ClangLanguage = 'c' | 'cpp' | 'objc' | 'objcpp'

  export type CompilerOptions = {
    baseUrl?: string | URL
    std?: string | null
    compileArgs?: string[]
    args?: string[]
    fileName?: string
    onProgress?: (value: number) => void
    maxAssetBytes?: number
  }

  export type RunOptions = {
    std?: string | null
    compileArgs?: string[]
    args?: string[]
    fileName?: string
  }

  export type ClangRunResult = {
    stdout: string
    stderr: string
    output: string
    errors: string[]
    exitCode: number | null
    compileMs: number
    runMs: number | null
  }

  export type ClangCompiler = {
    readonly std: string | null
    readonly standards: string[]
    run: (
      code: string,
      input?: string | Uint8Array,
      options?: RunOptions,
    ) => Promise<ClangRunResult>
    dispose: () => void
  }

  export const LANGUAGE_IDS: readonly ClangLanguage[]
  export function standardsFor(language: string): string[]
  export function createCompiler(
    language: string,
    options?: CompilerOptions,
  ): Promise<ClangCompiler>
}
