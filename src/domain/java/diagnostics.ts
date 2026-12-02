// エラーの整形（設計書 4-7）と、エラー図鑑の判定（4-8）。画面と記録が使う純粋関数
import type { ErrorEntry } from '../../content/schema.ts';
import type { Diagnostic, RunResult, RuntimeErrorInfo } from '../../runtime/java/JavaRunner.ts';

/** 時間切れ・出力の上限の図鑑 ID（4-8 の「固定の ID」） */
export const TIMEOUT_DEX_ID = 'infinite-loop';
export const OUTPUT_LIMIT_DEX_ID = 'too-much-output';

const firstLine = (message: string) => message.split('\n')[0];

/** コンパイルエラーの文言（1行目）に当たる図鑑の項目。英語（teavm-javac・英語の JDK）と日本語の JDK の両方を見る */
export function matchCompileDex(message: string, errors: ErrorEntry[]): ErrorEntry | null {
  const line = firstLine(message);
  for (const e of errors) {
    if (e.kind !== 'compile') continue;
    const patterns = [...(e.match.javacEn ?? []), ...(e.match.javacJa ?? [])];
    if (patterns.some((p) => new RegExp(p).test(line))) return e;
  }
  return null;
}

/** 例外の完全な型名に当たる図鑑の項目 */
export function matchExceptionDex(type: string, errors: ErrorEntry[]): ErrorEntry | null {
  return (
    errors.find((e) => e.kind === 'runtime' && (e.match.exception ?? []).includes(type)) ?? null
  );
}

export type DexHit = { id: string; line: number | null };

/** 実行の結果に当たった図鑑の項目（同じ ID は最初の1つ）。記録（attempts.errorIds・dex）に使う */
export function dexHitsOf(result: RunResult, errors: ErrorEntry[]): DexHit[] {
  const hits: DexHit[] = [];
  const add = (id: string, line: number | null) => {
    if (errors.some((e) => e.id === id) && !hits.some((h) => h.id === id)) hits.push({ id, line });
  };
  const addError = (error: RuntimeErrorInfo | null) => {
    if (!error) return;
    const entry = matchExceptionDex(error.type, errors);
    if (entry) add(entry.id, error.file === 'Main.java' ? error.line : null);
  };
  switch (result.kind) {
    case 'compile-error':
      for (const d of result.diagnostics) {
        if (d.origin !== 'learner' || d.severity !== 'error') continue;
        const entry = matchCompileDex(d.message, errors);
        if (entry) add(entry.id, d.line);
      }
      break;
    case 'judged':
      addError(result.asIs?.error ?? null);
      for (const s of result.stages) for (const c of [...s.cases, ...s.checks]) addError(c.error);
      break;
    case 'crash':
      addError(result.error);
      if (result.error.type === 'java.lang.StackOverflowError') add('stack-overflow', null);
      break;
    case 'timeout':
      add(TIMEOUT_DEX_ID, null);
      break;
    case 'output-limit':
      add(OUTPUT_LIMIT_DEX_ID, null);
      break;
    default:
      break;
  }
  return hits;
}

/** コンパイルエラー1件の説明（4-7 の表） */
export type CompileExplanation =
  | { kind: 'learner'; diagnostic: Diagnostic; dex: ErrorEntry | null }
  | { kind: 'missing-symbol'; diagnostic: Diagnostic; name: string | null; text: string }
  | { kind: 'duplicate-class'; diagnostic: Diagnostic; name: string; text: string }
  | { kind: 'harness'; diagnostic: Diagnostic; text: string };

/** 判定用のファイルのエラーの文言から、見つからない学習者の名前を取る */
export function missingName(message: string): string | null {
  return (
    /symbol:\s+(?:method|variable|class|record|interface|enum)\s+([\w$]+)/.exec(message)?.[1] ??
    /(?:method|constructor)\s+([\w$]+)\s+in\s+(?:class|record)\s+/.exec(message)?.[1] ??
    // 日本語の JDK（手元で実行した JqCheck.java の出力。設計書 5-6）
    /シンボル:\s+(?:メソッド|変数|クラス|レコード|インタフェース|列挙型)\s+([\w$]+)/.exec(
      message,
    )?.[1] ??
    /の(?:メソッド|コンストラクタ)\s+([\w$]+)は指定された型に適用できません/.exec(message)?.[1] ??
    null
  );
}

export function explainDiagnostic(d: Diagnostic, errors: ErrorEntry[]): CompileExplanation {
  const duplicate = /duplicate class:\s*([\w$.]+)/.exec(d.message)?.[1];
  if (duplicate) {
    const name = duplicate.split('.').pop() ?? duplicate;
    const text = name.startsWith('Jq')
      ? `\`${name}\` のように Jq で始まる名前は、判定用に予約しています。別の名前にしてください`
      : `\`${name}\` という名前は、この問題で配っているファイルと同じです。別の名前にしてください`;
    return { kind: 'duplicate-class', diagnostic: d, name, text };
  }
  if (d.origin === 'learner')
    return { kind: 'learner', diagnostic: d, dex: matchCompileDex(d.message, errors) };
  if (
    (d.origin === 'harness' || d.origin === 'tests') &&
    /^(?:cannot find symbol|method .+ cannot be applied|constructor .+ cannot be applied|シンボルを見つけられません|.+の(?:メソッド|コンストラクタ) .+は指定された型に適用できません)/.test(
      firstLine(d.message),
    )
  ) {
    const name = missingName(d.message);
    const text = name
      ? `判定用のコードが、あなたのコードの \`${name}\` を見つけられません。名前や引数を変えていませんか`
      : '判定用のコードが、あなたのコードの名前を見つけられません。名前や引数を変えていませんか';
    return { kind: 'missing-symbol', diagnostic: d, name, text };
  }
  if (d.origin === 'given') {
    return {
      kind: 'harness',
      diagnostic: d,
      text: '配っているファイルでエラー。教材の不具合かもしれません',
    };
  }
  return {
    kind: 'harness',
    diagnostic: d,
    text: '判定用のコードでエラー。教材の不具合かもしれません',
  };
}

/** コンパイルエラーを、表示の順（学習者のファイル → それ以外）に最大 limit 件 */
export function explainCompileError(
  diagnostics: Diagnostic[],
  errors: ErrorEntry[],
  limit = 5,
): CompileExplanation[] {
  const sorted = diagnostics
    .filter((d) => d.severity === 'error')
    .sort((a, b) => Number(b.origin === 'learner') - Number(a.origin === 'learner'));
  return sorted.slice(0, limit).map((d) => explainDiagnostic(d, errors));
}
