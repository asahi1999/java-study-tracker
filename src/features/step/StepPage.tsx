// ステップ画面（#/step/:stepId）。教材と書きかけを読んでから、種類ごとの画面を出す
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';

import { useServices } from '@/app/services';
import { useRunnerStatus } from '@/app/useRunnerStatus';
import { buttonClass } from '@/components/game/buttonStyles';
import { loadStep } from '@/content/loader';
import type { StepContent } from '@/content/schema';
import { isJudgedType } from '@/content/stepTypes';
import { getDraft } from '@/db/v2/drafts';
import { markOpened } from '@/db/v2/progress';
import type { ReviewKind } from '@/db/v2/reviews';
import type { Draft, Progress } from '@/db/v2/types';
import { placeOf, projectIdOf } from '@/domain/progress/nextStep';
import { useSessionStore } from '@/stores/sessionStore';

import { CardStep } from './CardStep';
import { PredictStep } from './PredictStep';
import { ReviewBanner } from './ReviewBanner';
import { type SaveState, StepTopBar } from './StepTopBar';
import { UnsupportedBanner } from './UnsupportedBanner';
import { WriteStep } from './WriteStep';

type Loaded =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'ready'; step: StepContent; draft: Draft | undefined; progress: Progress };

function StepView({ stepId, review }: { stepId: string; review: ReviewKind | null }) {
  const { content, runner, now } = useServices();
  const { status: runnerStatus } = useRunnerStatus(runner);
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [save, setSave] = useState<SaveState | null>(null);
  const onSaveState = useCallback((s: SaveState) => setSave(s), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const step = await loadStep(content, stepId);
      if (!step) return { status: 'missing' } as const;
      const [draft, progress] = await Promise.all([
        getDraft(stepId),
        markOpened(step, now().toISOString()),
      ]);
      return { status: 'ready', step, draft, progress } as const;
    })().then(
      (l) => !cancelled && setLoaded(l),
      () => !cancelled && setLoaded({ status: 'missing' }),
    );
    return () => {
      cancelled = true;
    };
  }, [content, stepId, now]);

  // 学習時間をこのステップの progress.activeSeconds にも足す（設計書 9-8）
  useEffect(() => {
    useSessionStore.getState().setOpenStepId(stepId);
    return () => useSessionStore.getState().setOpenStepId(null);
  }, [stepId]);

  useEffect(() => {
    if (loaded.status !== 'ready') return;
    document.title = `${loaded.step.title} - Java ダンジョン工房`;
    // 開いたら題名にフォーカスを移す（キーボードで続けて読めるように）
    document.getElementById('step-title')?.focus();
  }, [loaded]);

  if (loaded.status === 'loading') {
    return (
      <p role="status" className="p-8 text-sm text-ink-dim">
        読み込み中…
      </p>
    );
  }
  if (loaded.status === 'missing') {
    return (
      <div className="p-8">
        <h1 className="font-display text-display-m">このステップは見つかりません</h1>
        <p className="mt-2 text-sm text-ink-dim">
          教材が変わったか、URL が間違っている可能性があります。
        </p>
        <Link to="/" className={buttonClass('secondary', 'md', 'mt-6')}>
          ホームへ戻る
        </Link>
      </div>
    );
  }

  const { step, draft, progress } = loaded;
  const place = placeOf(content.course, step.id);
  const canRun = runnerStatus !== 'unsupported' && step.runtime === 'browser';
  return (
    <div className="flex min-h-screen flex-col lg:h-screen">
      <StepTopBar
        step={step}
        place={place}
        save={isJudgedType(step.type) && !review ? save : null}
      />
      {review && <ReviewBanner kind={review} stepId={step.id} />}
      {runnerStatus === 'unsupported' && step.type !== 'quiz' && <UnsupportedBanner />}
      {isJudgedType(step.type) ? (
        <WriteStep
          step={step}
          draft={draft}
          initialHints={progress.maxHint}
          initiallyCleared={progress.status === 'cleared'}
          onSaveState={onSaveState}
          review={review}
        />
      ) : step.type === 'card' ? (
        <CardStep step={step} canRun={canRun} />
      ) : step.type === 'predict' || step.type === 'quiz' ? (
        <PredictStep step={step} canRun={canRun} initialHints={progress.maxHint} review={review} />
      ) : (
        <p className="p-8 text-sm">この種類のステップ（{step.type}）はまだ開けません。</p>
      )}
    </div>
  );
}

export function StepPage() {
  const { stepId = '' } = useParams();
  // ?review=1 は、おかえりの宝箱の易しい解き直し（設計書 9-5）。?review=warmup はウォームアップの解き直し（F-REV-1）
  const [params] = useSearchParams();
  const param = params.get('review');
  const review: ReviewKind | null = param === '1' ? 'chest' : param === 'warmup' ? 'warmup' : null;
  // 手元課題の段階（p00.setup など）は手元課題の画面で開く
  const project = projectIdOf(stepId);
  if (project) return <Navigate to={`/project/${project}`} replace />;
  // 別のステップに移ったら、エディタや結果を作り直す
  return <StepView key={`${stepId}-${review}`} stepId={stepId} review={review} />;
}
