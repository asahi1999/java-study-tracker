// 結果の列の部品: エラーの説明（設計書 4-7、05-visual-design.md 7-7）、失敗したケースとテストの違い
import type { ErrorEntry, GeneratedCase } from '@/content/schema';
import {
  type CompileExplanation,
  explainCompileError,
  matchExceptionDex,
} from '@/domain/java/diagnostics';
import type {
  CaseResult,
  CheckResult,
  RunResult,
  RuntimeErrorInfo,
} from '@/runtime/java/JavaRunner';

import { DiffView } from './DiffView';
import { simpleTypeName, stopReason } from './runSummary';

type ErrorProps = {
  result: RunResult;
  errors: ErrorEntry[];
  /** 無ければ「◯行目へ移動」を出さない（読むだけのコードなど。コードレビュー 1b L5） */
  onJumpToLine?: (line: number) => void;
  /** 書きかけが古い版の問題のときに「問題が新しくなりました」を足す（4-7 の判定用のファイルの行） */
  staleDraft?: boolean;
  /** 「質問文を作る」（05-visual-design.md 7-7）。無ければ出さない */
  onAsk?: () => void;
};

const jumpClass =
  'notch-4 mt-2 h-8 bg-panel-2 px-3 text-xs font-bold hover:bg-line focus-visible:shadow-focus-in focus-visible:outline-none';
const askClass =
  'mt-2 h-8 px-3 text-xs shadow-edge hover:bg-panel-2 focus-visible:shadow-focus-in focus-visible:outline-none';

function Original({ text }: { text: string }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-xs text-ink-dim">Java が出した元のメッセージ</summary>
      <pre className="on-well mt-1 whitespace-pre-wrap break-words bg-well p-2 font-mono text-code-sm text-well-ink">
        {text}
      </pre>
    </details>
  );
}

function SubHeading({ children }: { children: string }) {
  return <h3 className="mt-3 text-xs font-bold text-ember">{children}</h3>;
}

/** 学習者のファイルのコンパイルエラー: 何が起きた → よくある原因 → 行へ移動 → 元のメッセージ */
function LearnerError({
  item,
  first,
  onJumpToLine,
  onAsk,
}: {
  item: Extract<CompileExplanation, { kind: 'learner' }>;
  first: boolean;
  onJumpToLine?: (line: number) => void;
  onAsk?: () => void;
}) {
  const d = item.diagnostic;
  const where = `${d.line}行目${d.column > 0 ? ` ${d.column}文字目` : ''}`;
  const original = `${where}: ${d.message}`;
  if (!first) {
    return (
      <li className="opacity-80">
        <p className="text-sm">
          <span className="font-bold text-ember">{d.line}行目</span>{' '}
          {item.dex ? item.dex.summary : d.message.split('\n')[0]}
        </p>
        <Original text={original} />
      </li>
    );
  }
  return (
    <li>
      <SubHeading>何が起きた</SubHeading>
      <p className="mt-1 text-sm">
        <span className="font-bold text-ember">{d.line}行目</span>{' '}
        {item.dex ? item.dex.summary : '下の元のメッセージを見てください'}
      </p>
      {item.dex ? (
        <>
          <SubHeading>よくある原因</SubHeading>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {item.dex.causes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p className="mt-2 text-sm">直し方: {item.dex.fix}</p>
        </>
      ) : (
        <p className="mt-1 text-xs text-ink-dim">質問文を作ると、チャットで日本語にできます。</p>
      )}
      <div className="flex flex-wrap gap-2">
        {onJumpToLine && (
          <button type="button" onClick={() => onJumpToLine(d.line)} className={jumpClass}>
            {d.line}行目へ移動
          </button>
        )}
        {onAsk && (
          <button type="button" onClick={onAsk} className={askClass}>
            このエラーで質問文を作る
          </button>
        )}
      </div>
      <Original text={original} />
    </li>
  );
}

export function ErrorPanel({
  result,
  errors,
  onJumpToLine,
  staleDraft = false,
  onAsk,
}: ErrorProps) {
  if (result.kind === 'compile-error') {
    const items = explainCompileError(result.diagnostics, errors);
    const firstLearner = items.findIndex((x) => x.kind === 'learner');
    const errorCount = result.diagnostics.filter((d) => d.severity === 'error').length;
    return (
      <section aria-labelledby="error-heading">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="error-heading" className="font-display text-display-s">
            エラーの説明
          </h2>
          <p className="text-xs text-ink-dim">コンパイルの段階で止まりました</p>
        </div>
        <ul className="mt-1 grid gap-3">
          {items.map((item, i) =>
            item.kind === 'learner' ? (
              <LearnerError
                key={i}
                item={item}
                first={i === firstLearner}
                onJumpToLine={onJumpToLine}
                onAsk={onAsk}
              />
            ) : (
              <li key={i}>
                <p className="mt-3 text-sm">{item.text}</p>
                {item.kind === 'missing-symbol' && staleDraft && (
                  <p className="mt-1 text-xs text-ink-dim">
                    問題が新しくなりました。「最初のコードに戻す」で今の問題のひな形を見られます。
                  </p>
                )}
                <Original
                  text={`${item.diagnostic.file}:${item.diagnostic.line}: ${item.diagnostic.message}`}
                />
              </li>
            ),
          )}
        </ul>
        {errorCount > items.length && (
          <p className="mt-2 text-xs text-ink-faint">ほかに {errorCount - items.length} 件</p>
        )}
      </section>
    );
  }
  const reason = stopReason(result);
  if (!reason) return null;
  // 例外のときも、学習者のファイルの行が分かれば移動できる（L6）
  const line =
    result.kind === 'precheck' ? result.line : result.kind === 'crash' ? result.error.line : null;
  const dex = result.kind === 'crash' ? matchExceptionDex(result.error.type, errors) : null;
  return (
    <section aria-labelledby="error-heading">
      <h2 id="error-heading" className="font-display text-display-s">
        止まった理由
      </h2>
      <p className="mt-2 text-sm">{reason}</p>
      {dex && <p className="mt-1 text-sm text-ink-dim">{dex.summary}</p>}
      {line !== null && onJumpToLine && (
        <button type="button" onClick={() => onJumpToLine(line)} className={jumpClass}>
          {line}行目へ移動
        </button>
      )}
    </section>
  );
}

/** 判定のケースのうち、失敗したもの */
export function failedCases(result: RunResult | null): CaseResult[] {
  if (!result || result.kind !== 'judged') return [];
  return result.stages.flatMap((s) => (s.stage >= 1 ? s.cases.filter((c) => c.ok === false) : []));
}

/** 判定のテスト関数（mode: tests・both）のうち、失敗したもの */
export function failedChecks(result: RunResult | null): CheckResult[] {
  if (!result || result.kind !== 'judged') return [];
  return result.stages.flatMap((s) => s.checks.filter((c) => !c.ok));
}

/** 例外の1行（「ArithmeticException 4行目（整数を 0 で割った）で止まりました」） */
function ErrorLine({ error, errors }: { error: RuntimeErrorInfo; errors: ErrorEntry[] }) {
  const dex = matchExceptionDex(error.type, errors);
  return (
    <p className="text-sm">
      {simpleTypeName(error.type)}
      {error.line ? ` ${error.line}行目` : ''}
      {dex ? `（${dex.summary}）` : ''} で止まりました
    </p>
  );
}

/**
 * そのまま実行（main）が例外で止まったときの1行（出力欄の下。テスト関数の問題では失敗の一覧に出ないため。
 * コードレビュー 2〜4a M-7）
 */
export function AsIsErrorNote({
  error,
  errors,
}: {
  error: RuntimeErrorInfo;
  errors: ErrorEntry[];
}) {
  const dex = matchExceptionDex(error.type, errors);
  return (
    <p role="note" className="mt-2 text-sm text-ember">
      main が{error.line ? ` ${error.line}行目で` : ''}止まりました（
      {simpleTypeName(error.type)}
      {dex ? `: ${dex.summary}` : ''}）。手元で動かすと、この例外のメッセージが出ます。
    </p>
  );
}

/**
 * プログラムに渡す入力（Scanner で読む stdin）。空なら出さない。
 * 入力は問題が決める（学習者は入力しない。設計書 5-3）ので、何が渡るかを見せる
 */
export function InputBlock({
  stdin,
  label = '入力',
  className = 'mb-2',
}: {
  stdin: string;
  label?: string;
  className?: string;
}) {
  if (stdin === '') return null;
  return (
    <div className={className}>
      <p className="text-xs text-ink-dim">{label}</p>
      <pre className="on-well mt-1 whitespace-pre-wrap break-words bg-well p-2 font-mono text-code-sm text-well-ink">
        {stdin}
      </pre>
    </div>
  );
}

type FailureProps = {
  cases: CaseResult[];
  checks?: CheckResult[];
  /** 教材のケース（入力を出すのに使う。ケースの index は1始まりの通し番号） */
  source?: GeneratedCase[];
  errors?: ErrorEntry[];
};

export function FailureList({ cases, checks = [], source = [], errors = [] }: FailureProps) {
  if (cases.length === 0 && checks.length === 0) return null;
  return (
    <section aria-labelledby="fail-heading">
      <h2 id="fail-heading" className="font-display text-display-s">
        期待と実際の違い
      </h2>
      <ul className="mt-3 grid gap-4">
        {cases.slice(0, 3).map((c) => (
          <li key={`case-${c.index}`}>
            <p className="mb-1 text-sm font-bold">{c.name}</p>
            <InputBlock stdin={source[c.index - 1]?.stdin ?? ''} />
            {c.error ? (
              <ErrorLine error={c.error} errors={errors} />
            ) : (
              c.expected !== null && <DiffView expected={c.expected} actual={c.actual} />
            )}
          </li>
        ))}
        {checks.slice(0, Math.max(0, 3 - Math.min(cases.length, 3))).map((c, i) => (
          <li key={`check-${i}`}>
            <p className="mb-1 text-sm font-bold">{c.name}</p>
            {c.error ? (
              <ErrorLine error={c.error} errors={errors} />
            ) : (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-code-sm">
                <dt className="text-ink-dim">期待</dt>
                <dd className="whitespace-pre-wrap break-words">{c.expected ?? '—'}</dd>
                <dt className="text-ink-dim">実際</dt>
                <dd className="whitespace-pre-wrap break-words">{c.actual ?? '—'}</dd>
              </dl>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
