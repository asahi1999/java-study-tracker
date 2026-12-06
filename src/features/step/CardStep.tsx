// 説明カード（F-STEP-1）: 説明と、その場で動かせる例のコード（編集できる、保存しない）。「わかった」でクリア
import { useEffect, useRef, useState } from 'react';

import { useServices } from '@/app/services';
import { JavaEditor, type JavaEditorHandle } from '@/components/editor/JavaEditor';
import { buttonClass } from '@/components/game/buttonStyles';
import { Markdown } from '@/components/game/Markdown';
import { TileOutput } from '@/components/tiles/TileOutput';
import { buildPlainRunJob } from '@/content/runJob';
import type { StepContent } from '@/content/schema';
import { markCleared } from '@/db/v2/progress';
import { type ClearRewards, rewardsAfterClear } from '@/db/v2/rewards';
import { courseSteps } from '@/domain/progress/nextStep';
import { useTileSize } from '@/hooks/useSettings';
import type { RunResult } from '@/runtime/java/JavaRunner';

import { ClearPanel } from './ClearPanel';
import { STEP_TYPE_LABELS } from './labels';
import { ReportButton } from './ReportButton';
import { AsIsErrorNote, ErrorPanel, InputBlock } from './ResultParts';
import { outputOf, runStatusText } from './runSummary';
import { useNextAfter } from './useCourseProgress';

type Props = { step: StepContent; canRun: boolean };

export function CardStep({ step, canRun }: Props) {
  const { runner, now, content } = useServices();
  const tileSize = useTileSize();
  const next = useNextAfter(step.id);
  const editorRef = useRef<JavaEditorHandle>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [rewards, setRewards] = useState<ClearRewards | null>(null);
  // 読み上げの文。領域は常に置いておき、中身だけ変える
  const [announce, setAnnounce] = useState('');
  const mountedRef = useRef(true);

  // 画面を離れたら、実行中のものを止める
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runner.cancel();
    };
  }, [runner]);

  const run = async () => {
    setRunning(true);
    setAnnounce('実行中');
    const r = await runner.run(
      buildPlainRunJob(step, editorRef.current?.getValue() ?? step.example ?? ''),
    );
    if (r.kind === 'cancelled' || !mountedRef.current) return;
    setRunning(false);
    setResult(r);
    setAnnounce(
      r.kind === 'judged'
        ? r.asIs?.error
          ? `main が止まりました（${r.asIs.error.type.split('.').pop()}）`
          : outputOf(r) === ''
            ? '何も出力されませんでした'
            : '出力が出ました'
        : (runStatusText(r)?.text ?? ''),
    );
  };

  const understood = async () => {
    const at = now().toISOString();
    const progress = await markCleared(step, at);
    const got = await rewardsAfterClear(
      courseSteps(content.course),
      content.course.concepts,
      step.id,
      progress.firstClear,
      content.course,
    );
    if (!mountedRef.current) return;
    setRewards(got);
    setDone(true);
    setAnnounce('説明カードを読みました');
  };

  return (
    <div className="grid flex-1 gap-0 lg:grid-cols-2 lg:overflow-hidden">
      <section
        aria-labelledby="step-title"
        className="overflow-auto bg-panel px-6 py-8 lg:border-r-2 lg:border-line lg:px-10"
      >
        <p className="eyebrow text-torch-text">{STEP_TYPE_LABELS[step.type]}</p>
        <h1 id="step-title" tabIndex={-1} className="mt-3 font-display text-display-m outline-none">
          {step.title}
        </h1>
        {step.body.explain && <Markdown text={step.body.explain} className="mt-4" />}
        <ReportButton step={step} />
      </section>
      <section
        aria-label="例のコード"
        className="grid content-start gap-4 overflow-auto px-6 py-8 lg:px-10"
      >
        <p aria-live="polite" className="sr-only">
          {announce}
        </p>
        {step.example !== null && (
          <>
            <div>
              <p className="mb-2 text-xs text-ink-dim">
                例のコード（書きかえて動かせます。保存はしません）
              </p>
              <div className="on-well min-h-[160px] border-2 border-line bg-well">
                <JavaEditor
                  ref={editorRef}
                  initialValue={step.example}
                  ariaLabel="例のコード"
                  onRun={canRun ? () => void run() : undefined}
                />
              </div>
            </div>
            <InputBlock stdin={step.stdin} className="" />
            {canRun && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void run()}
                  className={buttonClass('secondary', 'md')}
                >
                  <span aria-hidden="true">▶</span> 動かしてみる
                </button>
                {running && <span className="text-xs text-ink-dim">実行中…</span>}
              </div>
            )}
            {result && (
              <div className="grid gap-3">
                {result.kind !== 'judged' && (
                  <ErrorPanel
                    result={result}
                    errors={content.course.errors}
                    onJumpToLine={(l) => editorRef.current?.focusLine(l)}
                  />
                )}
                {outputOf(result) !== null && (
                  <div>
                    <h2 className="mb-2 font-display text-display-s">出力</h2>
                    <TileOutput
                      tileSize={tileSize}
                      output={outputOf(result)}
                      render={step.render}
                      tiles={step.tiles}
                    />
                    {/* 例が例外で止まったら、行と型を出す（「InputMismatchException で止まる」を試す説明カードのため） */}
                    {result.kind === 'judged' && result.asIs?.error && (
                      <AsIsErrorNote error={result.asIs.error} errors={content.course.errors} />
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
        {done ? (
          <ClearPanel
            title="わかった"
            message="説明カードを読みました。"
            commentary={null}
            next={next}
            rewards={rewards}
          />
        ) : (
          <div>
            <button
              type="button"
              onClick={() => void understood()}
              className={buttonClass('primary', 'lg')}
            >
              わかった
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
