// 書く問題（穴埋め・修理・実装・絵）のステップ画面（05-visual-design.md 5-2・7-4〜7-6）。
// 3列: 問題文 | エディタ | 結果
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useServices } from '@/app/services';
import { useRunnerStatus } from '@/app/useRunnerStatus';
import { type EditorMark, JavaEditor, type JavaEditorHandle } from '@/components/editor/JavaEditor';
import { buttonClass } from '@/components/game/buttonStyles';
import { Markdown } from '@/components/game/Markdown';
import { TileOutput } from '@/components/tiles/TileOutput';
import { buildRunJob, LEARNER_FILE } from '@/content/runJob';
import type { StepContent } from '@/content/schema';
import { recordDex } from '@/db/v2/dex';
import { saveDraft } from '@/db/v2/drafts';
import {
  markTrying,
  recordAttempt,
  type Recorded,
  recordHint,
  saveShowcase,
} from '@/db/v2/progress';
import { recordReviewPass, type ReviewKind } from '@/db/v2/reviews';
import { type ClearRewards, rewardsAfterClear } from '@/db/v2/rewards';
import type { Draft } from '@/db/v2/types';
import type { ResultWhere } from '@/domain/ask/askText';
import { dexHitsOf } from '@/domain/java/diagnostics';
import { findOutputHazards, findProhibited, type ProhibitedHit } from '@/domain/java/prohibited';
import {
  assembleParsons,
  orderFromCode,
  PARSONS_ORDER_FILE,
  readParsonsOrder,
} from '@/domain/parsons/parsons';
import type { DexChange } from '@/domain/progress/dex';
import { courseSteps } from '@/domain/progress/nextStep';
import { useAutoSave } from '@/hooks/useAutoSave';
import { useTileSize } from '@/hooks/useSettings';
import { isCleared, type RunResult } from '@/runtime/java/JavaRunner';

import { AskDialog } from './AskDialog';
import { ClearPanel } from './ClearPanel';
import { DexDiscoveries, dexToasts } from './DexDiscoveries';
import { HelperButtons } from './HelperButtons';
import { HintList } from './HintList';
import { STEP_TYPE_LABELS } from './labels';
import { LearnedNote } from './LearnedNote';
import { type AcceptedReading, LocalRunDialog } from './LocalRunDialog';
import { ParsonsBoard, type ParsonsBoardHandle } from './ParsonsBoard';
import { ReportButton } from './ReportButton';
import {
  AsIsErrorNote,
  ErrorPanel,
  failedCases,
  failedChecks,
  FailureList,
  InputBlock,
} from './ResultParts';
import { ReviewDoneActions } from './ReviewBanner';
import { attemptOf, liveMessage, outputOf, runStatusText, torchesOf } from './runSummary';
import type { SaveState } from './StepTopBar';
import { TorchPanel } from './TorchPanel';
import { useNextAfter } from './useCourseProgress';

type Props = {
  step: StepContent;
  draft: Draft | undefined;
  initialHints: number;
  /** 開いたときに、記録上クリア済みだったか */
  initiallyCleared: boolean;
  onSaveState: (s: SaveState) => void;
  /** おかえりの宝箱の易しい解き直し（設計書 9-5）。書きかけは使わず、ひな形から。保存もしない */
  review?: ReviewKind | null;
};

const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** 書きかけの行が教材の行とずれていなければ、印（書くのはここ・折りたたみ）をそのまま使う */
function markersFor(step: StepContent, code: string) {
  const starter = step.starter;
  if (!starter) return { writeLines: [], folds: [] };
  if (code === starter.code) return { writeLines: starter.writeLines, folds: starter.folds };
  const a = starter.code.split('\n');
  const b = code.split('\n');
  const sameCount = a.length === b.length;
  const folds = starter.folds.filter((f) => {
    for (let n = f.from; n <= f.to; n++) if (a[n - 1] !== b[n - 1]) return false;
    return true;
  });
  return { writeLines: sameCount ? starter.writeLines : [], folds: sameCount ? folds : [] };
}

/** 結果があっても出力が無いときの、出力欄の文 */
function emptyOutputText(result: RunResult | null, canRunInBrowser: boolean): string {
  if (!result)
    return canRunInBrowser
      ? 'まだ実行していません。▶ 実行 で動かすと、ここに出力が出ます。'
      : // 手元で実行の案内は結果の列の上に出しているので、ここでは繰り返さない
        'まだ結果がありません。';
  if (result.kind === 'compile-error') return 'コンパイルで止まったので、出力はありません。';
  if (result.kind === 'precheck') return '実行の前に止めたので、出力はありません。';
  return '実行できなかったので、出力はありません。';
}

export function WriteStep({
  step,
  draft: savedDraft,
  initialHints,
  initiallyCleared,
  onSaveState,
  review = null,
}: Props) {
  const draft = review ? undefined : savedDraft;
  const { runner, now, content } = useServices();
  const tileSize = useTileSize();
  const errors = content.course.errors;
  const chapter = content.course.chapters.find((c) => c.number === step.chapter);
  const runnerState = useRunnerStatus(runner);
  const next = useNextAfter(step.id);
  const editorRef = useRef<JavaEditorHandle>(null);
  // 並べ替え（F-STEP-5）はエディタの代わりに行を並べる盤。組み立てたコードを書く問題と同じく判定する
  const isParsons = step.type === 'parsons';
  const blocks = useMemo(() => step.parsons?.blocks ?? [], [step]);
  const boardRef = useRef<ParsonsBoardHandle>(null);
  // 教材の rev が変わった書きかけは、行の番号が別の行を指すので、組み立てたコードの文字から探し直す
  const [order, setOrder] = useState<number[]>(() =>
    draft && draft.rev !== step.rev
      ? orderFromCode(draft.files[LEARNER_FILE], blocks)
      : readParsonsOrder(draft?.files[PARSONS_ORDER_FILE], blocks.length),
  );
  const orderRef = useRef(order);
  const starterCode = step.starter?.code ?? '';
  const initialCode = isParsons
    ? assembleParsons(blocks, order)
    : (draft?.files[LEARNER_FILE] ?? starterCode);
  const markers = useMemo(() => markersFor(step, initialCode), [step, initialCode]);
  const cases = useMemo(() => step.judge?.cases ?? [], [step]);

  const codeRef = useRef(initialCode);
  const draftRevRef = useRef(draft?.rev ?? step.rev);
  const triedRef = useRef(false);
  // 「最初のコードに戻す」で中身を置き換えている間（それを「コードを変えた」と数えない）
  const resettingRef = useRef(false);
  const mountedRef = useRef(true);
  // この画面で一度でも失敗かエラーになったか（解き直しの箱を進めるかに使う。F-REV-1）
  const missedRef = useRef(false);
  // 解き直しの記録を、この画面で済ませたか
  const reviewedRef = useRef(false);
  // このステップで最後に出たエラーの行（図鑑の捕獲の抜粋に使う。設計書 9-4）
  const lastErrorLines = useRef(new Map<string, number | null>());
  const [revNotice, setRevNotice] = useState(draft !== undefined && draft.rev !== step.rev);
  // 書きかけが古い版の問題のままか（判定用のコードが名前を見つけられないときの説明に足す。4-7）
  const [staleDraft, setStaleDraft] = useState(draft !== undefined && draft.rev !== step.rev);
  const [confirmReset, setConfirmReset] = useState(false);
  const [hints, setHints] = useState(initialHints);
  const [result, setResult] = useState<RunResult | null>(null);
  const [elapsed, setElapsed] = useState<number | undefined>(undefined);
  const [running, setRunning] = useState(false);
  // 記録上クリア済みか（最後の実行の合否とは別）
  const [everCleared, setEverCleared] = useState(initiallyCleared);
  const [announce, setAnnounce] = useState('');
  // ブラウザと本物で結果が変わりうる書き方（F-RUN-7。判定は変えない）
  const [notices, setNotices] = useState<ProhibitedHit[]>([]);
  // 最後の結果がどこで動いたものか（手元で実行して貼った出力なら local。設計書 5-6）
  const [where, setWhere] = useState<ResultWhere>('browser');
  // 手元の結果についての1行（古い版の JqCheck.java の結果など）
  const [localNote, setLocalNote] = useState<string | null>(null);
  // 開いたときのエディタの中身（null なら閉じている）
  const [askCode, setAskCode] = useState<string | null>(null);
  const [localCode, setLocalCode] = useState<string | null>(null);
  // この画面で失敗かエラーになった回数（2回で「質問文を作る」を光らせる。設計書 1-3）
  const [failCount, setFailCount] = useState(0);
  const cursorRef = useRef<number | null>(draft?.cursorLine ?? null);
  // この実行で初めて見つけたエラー（発見カード）と、見つけ済みのエラー（チップ）。設計書 9-4、7-7
  const [dexNew, setDexNew] = useState<string[]>([]);
  const [dexKnown, setDexKnown] = useState<string[]>([]);
  // 初めてクリアしたときのレベルの増分と技カード
  const [rewards, setRewards] = useState<ClearRewards | null>(null);
  // ブラウザで動かせるか。非対応のブラウザと runtime: local の問題は「手元で実行」が主ボタン（4-9）
  const canRunInBrowser = runnerState.status !== 'unsupported' && step.runtime === 'browser';

  const {
    status: saveStatus,
    schedule,
    flush,
  } = useAutoSave<Draft>(async (d) => {
    // 解き直しでは書きかけを上書きしない
    if (!review) await saveDraft(d);
  });
  useEffect(() => {
    onSaveState(saveStatus === 'idle' ? (draft ? 'saved' : 'idle') : saveStatus);
  }, [saveStatus, draft, onSaveState]);

  // 画面を離れたら、実行中のものを止める。止めた実行は記録しない
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runner.cancel();
    };
  }, [runner]);

  /** 書きかけに残すファイル（並べ替えは、行の並びも残す） */
  const draftFiles = useCallback(
    (code: string): Record<string, string> =>
      isParsons
        ? { [LEARNER_FILE]: code, [PARSONS_ORDER_FILE]: JSON.stringify(orderRef.current) }
        : { [LEARNER_FILE]: code },
    [isParsons],
  );

  const onChange = useCallback(
    (code: string, cursorLine: number) => {
      codeRef.current = code;
      cursorRef.current = cursorLine;
      schedule({
        stepId: step.id,
        rev: draftRevRef.current,
        files: draftFiles(code),
        cursorLine,
        updatedAt: now().toISOString(),
      });
      if (!triedRef.current && !resettingRef.current) {
        triedRef.current = true;
        void markTrying(step);
      }
    },
    [schedule, step, now, draftFiles],
  );

  const onOrderChange = useCallback(
    (next: number[]) => {
      orderRef.current = next;
      setOrder(next);
      onChange(assembleParsons(blocks, next), next.length);
    },
    [blocks, onChange],
  );

  // 記録したあと: 図鑑の発見・捕獲を知らせ、クリアなら作品・技カード・レベルと解き直しの終わりを書く
  const afterRecorded = useCallback(
    async (
      r: RunResult,
      code: string,
      at: string,
      progress: Recorded | null,
      hits: { id: string }[],
      changes: DexChange[],
    ) => {
      const discovered = changes.filter((c) => c.event === 'discovered').map((c) => c.put.errorId);
      dexToasts(changes, errors);
      if (mountedRef.current) {
        setDexNew(discovered);
        setDexKnown(hits.map((h) => h.id).filter((id) => !discovered.includes(id)));
      }
      if (!isCleared(r)) {
        missedRef.current = true;
        return;
      }
      if (mountedRef.current) setEverCleared(true);
      if (step.showcase) {
        await saveShowcase(step.id, { [LEARNER_FILE]: code }, outputOf(r) ?? '');
      }
      // 解き直しの記録（箱・点・その日の数）は1回の画面で1回だけ。正解のあとにもう一度実行しても進めない
      const reviewKind = reviewedRef.current ? null : review;
      if (reviewKind) reviewedRef.current = true;
      const reviewed = reviewKind
        ? await recordReviewPass(step.id, reviewKind, !missedRef.current, new Date(at))
        : null;
      const firstClear = progress?.firstClear ?? false;
      const got = await rewardsAfterClear(
        courseSteps(content.course),
        content.course.concepts,
        step.id,
        firstClear,
        content.course,
        { now: new Date(at), reviewPoint: reviewed?.point ?? false },
      );
      if (mountedRef.current) setRewards(got);
    },
    [errors, step, review, content.course],
  );

  const run = useCallback(async () => {
    flush();
    setRunning(true);
    setDexNew([]);
    setDexKnown([]);
    setAnnounce('実行中');
    const started = performance.now();
    const code = codeRef.current;
    const r = await runner.run(buildRunJob(step, code));
    // 次の実行に引き継いだか、画面を離れて止めた
    if (r.kind === 'cancelled' || !mountedRef.current) return;
    setRunning(false);
    setResult(r);
    setWhere('browser');
    setLocalNote(null);
    setElapsed(performance.now() - started);
    setAnnounce(liveMessage(r, torchesOf(r, cases)));
    // コードから見つけにくいもの（println(配列) など）は、出力から見る
    const outputs =
      r.kind === 'judged'
        ? [r.asIs?.actual ?? '', ...r.stages.flatMap((s) => s.cases.map((c) => c.actual))]
        : [];
    setNotices(
      step.runtime === 'browser' ? [...findProhibited(code), ...findOutputHazards(outputs)] : [],
    );
    const attempt = attemptOf(r, cases.length);
    if (!attempt) return;
    if (!isCleared(r)) setFailCount((n) => n + 1);
    triedRef.current = true;
    // エラー図鑑の判定（設計書 4-8）。試行に ID を残し、発見・捕獲を記録する（図鑑の画面はフェーズ4b）
    const hits = dexHitsOf(r, errors);
    for (const h of hits) lastErrorLines.current.set(h.id, h.line);
    const at = now().toISOString();
    const progress = await recordAttempt(
      step,
      {
        ...attempt,
        where: 'browser',
        durationMs: r.kind === 'judged' ? Math.round(r.ms) : null,
        errorIds: hits.map((h) => h.id),
      },
      at,
    );
    const changes = await recordDex(
      step,
      { hits, code, cleared: isCleared(r), lastLines: lastErrorLines.current },
      at,
    );
    await afterRecorded(r, code, at, progress, hits, changes);
  }, [flush, runner, step, cases, now, errors, afterRecorded]);

  // 手元で実行して貼った出力（設計書 5-4・5-6）。結果は where: 'local' で記録する。
  // コンパイルエラーには問題 ID が入らないので、表示と図鑑の発見だけにし、合否（attempts）は記録しない
  const openAsk = () => setAskCode(codeRef.current);
  const openLocal = () => {
    flush();
    setLocalCode(codeRef.current);
  };

  const acceptLocal = async (reading: AcceptedReading) => {
    setLocalCode(null);
    flush();
    const r = reading.result;
    const code = codeRef.current;
    setResult(r);
    setWhere('local');
    setElapsed(undefined);
    setNotices([]);
    setLocalNote(
      reading.kind === 'result' && reading.check === 'old-rev'
        ? '古い版の JqCheck.java の結果です。'
        : reading.kind === 'result' && reading.staleCode
          ? // 今のコードと違うコードで作った JqCheck.java（行がずれることがある）
            'エディタのコードを変える前の JqCheck.java の結果かもしれません（行がずれることがあります）。'
          : null,
    );
    setAnnounce(`手元の結果: ${liveMessage(r, torchesOf(r, cases))}`);
    if (!isCleared(r)) setFailCount((n) => n + 1);
    triedRef.current = true;
    const hits = dexHitsOf(r, errors);
    for (const h of hits) lastErrorLines.current.set(h.id, h.line);
    const at = now().toISOString();
    let progress: Recorded | null = null;
    if (reading.kind === 'result') {
      const attempt = attemptOf(r, cases.length);
      if (attempt) {
        // クリアの記録の rev は、貼られた出力の rev（設計書 5-4）
        progress = await recordAttempt(
          { ...step, rev: reading.rev },
          { ...attempt, where: 'local', durationMs: null, errorIds: hits.map((h) => h.id) },
          at,
        );
      }
    }
    const changes = await recordDex(
      step,
      {
        hits,
        code,
        cleared: reading.kind === 'result' && isCleared(r),
        lastLines: lastErrorLines.current,
      },
      at,
    );
    await afterRecorded(r, code, at, progress, hits, changes);
  };

  // 「問題が新しくなりました」を閉じたら、今の rev で書きかけを保存し直す（次に開いたときは出さない）
  const closeRevNotice = () => {
    setRevNotice(false);
    draftRevRef.current = step.rev;
    void saveDraft({
      stepId: step.id,
      rev: step.rev,
      files: draftFiles(codeRef.current),
      cursorLine: cursorRef.current,
      updatedAt: now().toISOString(),
    });
  };

  const reset = () => {
    draftRevRef.current = step.rev;
    setStaleDraft(false);
    // 印は教材の印に付け直す（書きかけに合わせて減らした印ではなく）
    resettingRef.current = true;
    if (isParsons) onOrderChange([]);
    else
      editorRef.current?.setValue(starterCode, {
        writeLines: step.starter?.writeLines ?? [],
        folds: step.starter?.folds ?? [],
      });
    resettingRef.current = false;
    // 前のコードの結果は残さない
    setResult(null);
    setWhere('browser');
    setLocalNote(null);
    setElapsed(undefined);
    setNotices([]);
    setAnnounce('最初のコードに戻しました');
    setConfirmReset(false);
    setRevNotice(false);
    if (isParsons) boardRef.current?.focus();
    else editorRef.current?.focus();
  };

  const openHint = (level: 1 | 2 | 3) => {
    setHints((h) => Math.max(h, level));
    void recordHint(step, level);
  };

  const marks: EditorMark[] = useMemo(() => {
    if (result?.kind === 'compile-error') {
      return result.diagnostics
        .filter((d) => d.origin === 'learner')
        .map((d) => ({ line: d.line, column: d.column, message: d.message }));
    }
    if (result?.kind === 'precheck')
      return [{ line: result.line, column: 1, message: '実行の前に止めました' }];
    return [];
  }, [result]);

  const compileError = result?.kind === 'compile-error' || result?.kind === 'precheck';
  const torches = torchesOf(result, cases);
  const status =
    where === 'local' && result?.kind !== 'compile-error'
      ? result
        ? {
            text: '手元（JDK）の結果',
            tone: isCleared(result) ? ('moss' as const) : ('dim' as const),
          }
        : null
      : runStatusText(result, elapsed);
  const target =
    step.type === 'draw' && step.render === 'tiles' ? (cases[0]?.expected ?? null) : null;
  const failures = failedCases(result);
  const downloading = runnerState.status === 'downloading';
  // クリアの表示は、最後の実行が合格のときだけ
  const passedNow = result !== null && isCleared(result);
  const hasFolds = (step.starter?.folds.length ?? 0) > 0;
  const glowAsk = failCount >= 2 && !passedNow;
  // そのまま実行（main）が例外で止まったか（テスト関数の問題では失敗の一覧に出ない）
  const asIsError = result?.kind === 'judged' ? (result.asIs?.error ?? null) : null;

  const errorPanel =
    result && result.kind !== 'judged' ? (
      <ErrorPanel
        result={result}
        errors={errors}
        staleDraft={staleDraft}
        onJumpToLine={(line) =>
          isParsons ? boardRef.current?.focusLine(line) : editorRef.current?.focusLine(line)
        }
        onAsk={openAsk}
      />
    ) : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:overflow-hidden xl:grid-cols-[280px_minmax(0,1fr)_380px] min-[1440px]:grid-cols-[360px_minmax(0,1fr)_440px]">
      {/* 左: 問題文 */}
      <section
        aria-labelledby="step-title"
        className="flex flex-col overflow-auto bg-panel px-6 py-6 lg:border-r-2 lg:border-line"
      >
        <p className="eyebrow text-torch-text">{STEP_TYPE_LABELS[step.type]}</p>
        <h1 id="step-title" tabIndex={-1} className="mt-3 font-display text-display-m outline-none">
          {step.title}
        </h1>
        {step.body.problem && <Markdown text={step.body.problem} className="mt-4" />}
        <HintList hints={step.body.hints} opened={hints} onOpen={openHint} />
        <HelperButtons
          onAsk={openAsk}
          onLocal={canRunInBrowser ? openLocal : undefined}
          glowAsk={glowAsk}
        />
        <LearnedNote stepId={step.id} />
        <div className="flex-1" />
        <ReportButton step={step} getCode={() => codeRef.current} result={result} />
      </section>

      <div className="flex min-h-0 flex-col lg:overflow-auto xl:contents">
        {/* 中: エディタ */}
        <section
          aria-label="エディタ"
          className="on-well flex min-h-[360px] flex-col bg-well lg:h-[55vh] lg:shrink-0 xl:h-auto xl:min-h-0 xl:border-r-2 xl:border-line"
        >
          <div className="flex h-10 shrink-0 items-stretch border-b-2 border-[#2f2b40] bg-well-2">
            <span className="flex items-center bg-well px-4 font-mono text-[13px] text-well-ink shadow-[inset_0_2px_0_rgb(var(--torch))]">
              {LEARNER_FILE}
            </span>
            <span className="flex-1" />
            {hasFolds && (
              <button
                type="button"
                onClick={() => editorRef.current?.unfoldAll()}
                className="px-3 text-xs text-well-dim underline-offset-2 hover:text-well-ink hover:underline focus-visible:shadow-focus-in focus-visible:outline-none"
              >
                畳んだ部分を全部開く
              </button>
            )}
            {confirmReset ? (
              <span className="flex items-center gap-2 px-3 text-xs text-well-dim">
                {isParsons ? '入れた行を全部外しますか？' : '最初のコードに戻しますか？'}
                <button
                  type="button"
                  onClick={reset}
                  className="px-2 py-1 font-bold text-torch-hi underline focus-visible:shadow-focus-in focus-visible:outline-none"
                >
                  {isParsons ? '外す' : '戻す'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2 py-1 text-well-dim underline focus-visible:shadow-focus-in focus-visible:outline-none"
                >
                  やめる
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-4 text-xs text-well-dim underline-offset-2 hover:text-well-ink hover:underline focus-visible:shadow-focus-in focus-visible:outline-none"
              >
                {isParsons ? '全部外す' : '最初のコードに戻す'}
              </button>
            )}
          </div>
          {revNotice && (
            <p
              role="status"
              className="flex items-center gap-3 bg-torch/15 px-4 py-2 text-xs text-well-ink"
            >
              問題が新しくなりました。書きかけは残しています
              <button type="button" onClick={closeRevNotice} className="underline">
                閉じる
              </button>
            </p>
          )}
          {isParsons ? (
            <ParsonsBoard
              ref={boardRef}
              blocks={blocks}
              order={order}
              onChange={onOrderChange}
              onRun={canRunInBrowser ? () => void run() : openLocal}
            />
          ) : (
            <div className="min-h-0 flex-1 overflow-hidden">
              <JavaEditor
                ref={editorRef}
                initialValue={initialCode}
                writeLines={markers.writeLines}
                folds={markers.folds}
                marks={marks}
                ariaLabel={`${LEARNER_FILE} のコード`}
                onChange={onChange}
                onRun={canRunInBrowser ? () => void run() : openLocal}
              />
            </div>
          )}
          <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-t-2 border-[#2f2b40] bg-well-2 px-4 py-3">
            {canRunInBrowser ? (
              <button
                type="button"
                onClick={() => void run()}
                className={buttonClass('primary', 'md')}
              >
                <span aria-hidden="true">▶</span> 実行
                <kbd className="kbd !bg-torch-ink/15">{isMac ? '⌘' : 'Ctrl'} Enter</kbd>
              </button>
            ) : (
              <button type="button" onClick={openLocal} className={buttonClass('primary', 'md')}>
                手元で実行
                <kbd className="kbd !bg-torch-ink/15">{isMac ? '⌘' : 'Ctrl'} Enter</kbd>
              </button>
            )}
            {!isParsons && (
              <span className="text-xs text-well-faint">
                Esc → Tab でエディタから出る
                {hasFolds && `・畳んだ部分は ${isMac ? '⌘⌥]' : 'Ctrl+Shift+]'} で開く`}
              </span>
            )}
            <span className="ml-auto font-mono text-xs">
              {running ? (
                <span className="text-well-dim">
                  {downloading
                    ? `Java を準備中 ${Math.round(runnerState.progress * 100)}%`
                    : '実行中…'}
                </span>
              ) : (
                status && (
                  <span
                    className={
                      status.tone === 'moss'
                        ? 'text-[#86c79f]'
                        : status.tone === 'ember'
                          ? 'text-[#f08f70]'
                          : 'text-well-dim'
                    }
                  >
                    {status.text}
                  </span>
                )
              )}
            </span>
          </div>
        </section>

        {/* 右: 結果 */}
        <section
          aria-label="結果"
          className="grid content-start gap-6 overflow-auto bg-panel px-6 py-6"
        >
          <p aria-live="polite" className="sr-only">
            {announce}
          </p>
          {where === 'local' && result && (
            <p className="flex flex-wrap items-center gap-2 text-xs text-ink-dim">
              <span aria-hidden="true" className="inline-block h-2 w-2 bg-moss" />
              手元（JDK 25）で動かして貼った結果です
              {localNote && <span className="text-ink">{localNote}</span>}
            </p>
          )}
          {!canRunInBrowser && !result && (
            <p className="text-sm text-ink-dim">
              {step.runtime === 'local'
                ? 'この問題は手元で動かします（ブラウザと本物で結果が変わる書き方を使うため）。'
                : 'このブラウザでは Java を動かせません。'}
              「手元で実行」で JqCheck.java を動かし、出力を貼ると判定します。
            </p>
          )}
          {everCleared && !passedNow && (
            <p className="flex items-center gap-2 text-xs text-ink-dim">
              <span aria-hidden="true" className="inline-block h-2 w-2 bg-moss" />
              このステップはクリア済みです（記録は残っています）
            </p>
          )}
          <DexDiscoveries newIds={dexNew} knownIds={dexKnown} errors={errors} />
          {compileError && errorPanel}
          <TorchPanel items={torches} compileError={compileError} />
          {!compileError && errorPanel}
          {/* 並びは設計書 1-3 のとおり: テスト → 出力 → 期待と実際の差分 */}
          <section aria-labelledby="output-heading">
            <h2 id="output-heading" className="mb-2 font-display text-display-s">
              出力
            </h2>
            <InputBlock stdin={step.stdin} label="入力（そのまま実行）" className="mb-3" />
            <TileOutput
              tileSize={tileSize}
              output={outputOf(result)}
              render={step.render}
              tiles={step.tiles}
              target={target}
              emptyText={emptyOutputText(result, canRunInBrowser)}
              // 時間切れ・出力の上限で止めたときは、手元では同じにならない（手元では止まらない）
              localNote={
                notices.length === 0 &&
                where === 'browser' &&
                asIsError === null &&
                result?.kind !== 'timeout' &&
                result?.kind !== 'output-limit'
              }
            />
            {asIsError && <AsIsErrorNote error={asIsError} errors={errors} />}
            {notices.length > 0 && (
              <p role="note" className="mt-2 text-xs text-ink-dim">
                この書き方はブラウザと本物で結果が変わることがあります（
                {notices.map((n) => n.label).join('、')}）。おかしいと思ったら手元で
              </p>
            )}
          </section>
          <FailureList
            cases={failures}
            checks={failedChecks(result)}
            source={cases}
            errors={errors}
          />
          {/* 光らせたときは、結果の列にも出す（問題文の列はスクロールしないと見えないことがある） */}
          {glowAsk && (
            <button
              type="button"
              onClick={openAsk}
              className={`${buttonClass('secondary', 'md')} justify-self-start`}
            >
              行き詰まったら質問文を作る
            </button>
          )}
          {passedNow && (
            <ClearPanel
              message={review ? 'ウォームアップの1問が終わりました。' : 'テストが全部通りました。'}
              commentary={step.body.commentary}
              next={next}
              rewards={rewards}
              actions={review ? <ReviewDoneActions /> : undefined}
            />
          )}
        </section>
      </div>
      <AskDialog
        open={askCode !== null}
        onClose={() => setAskCode(null)}
        base={{
          chapter: {
            number: step.chapter,
            title: chapter?.title ?? '',
            askStage: chapter?.askStage ?? '',
          },
          step: { title: step.title, problem: step.body.problem, source: step.source },
          code: askCode ?? '',
          result,
          where,
        }}
      />
      <LocalRunDialog
        open={localCode !== null}
        onClose={() => setLocalCode(null)}
        step={step}
        code={localCode ?? ''}
        onAccept={(r) => void acceptLocal(r)}
      />
    </div>
  );
}
