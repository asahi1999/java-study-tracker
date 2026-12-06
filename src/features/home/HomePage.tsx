// ホーム（05-visual-design.md 5-1。F-HOME-1〜6、F-BACK、F-REST、F-FC-1、F-DATA-4）。
// 上段: 次の1ステップ | 作品。下段: 技カード | エラー図鑑 | ペース
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { waitForServiceWorkerControl } from '@/app/pwa';
import { useServices } from '@/app/services';
import { useRunnerStatus } from '@/app/useRunnerStatus';
import { buttonClass } from '@/components/game/buttonStyles';
import { loadStep } from '@/content/loader';
import type { StepContent } from '@/content/schema';
import { v2db } from '@/db/v2/database';
import { chooseNextStep, courseSteps, placeOf } from '@/domain/progress/nextStep';
import { projectForFinishedChapter, suggestProjectStage } from '@/domain/progress/projects';
import { reviewStep } from '@/domain/progress/welcome';
import { chapterRemaining } from '@/domain/progress/works';
import { useShortcut } from '@/hooks/useShortcut';
import { schedulePrefetch } from '@/runtime/java/prefetch';

import { HomeCards, HomeDex, HomePace, HomeWorkCard } from './HomePanels';
import { InstallCard } from './InstallCard';
import { JavaStatusChip } from './JavaStatusChip';
import { MigrationBanner } from './MigrationBanner';
import { NextStepCard } from './NextStepCard';
import { ProjectNextCard } from './ProjectNextCard';
import { ReflectionCard } from './ReflectionCard';
import { WarmupBanner } from './WarmupBanner';
import { WelcomeBanner } from './Welcome';

export function HomePage() {
  const { content, runner } = useServices();
  const runnerState = useRunnerStatus(runner);
  const progress = useLiveQuery(() => v2db.progress.toArray(), []);
  const shortcut = useShortcut();
  const steps = useMemo(() => courseSteps(content.course), [content.course]);
  const next = useMemo(
    () => (progress ? chooseNextStep(steps, progress, shortcut) : null),
    [steps, progress, shortcut],
  );
  const nextProject = next?.kind === 'step' && next.step.type === 'project' ? next.step : null;
  const nextId = next?.kind === 'step' && !nextProject ? next.step.id : null;
  const draft = useLiveQuery(() => (nextId ? v2db.drafts.get(nextId) : undefined), [nextId]);
  const [step, setStep] = useState<StepContent | null>(null);

  useEffect(() => {
    document.title = 'Java ダンジョン工房';
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!nextId) return;
    void loadStep(content, nextId).then((s) => !cancelled && setStep(s));
    return () => {
      cancelled = true;
    };
  }, [content, nextId]);

  // ホームの表示が終わってから、手が空いたときに Java の準備を始める（設計書 4-10）
  useEffect(() => schedulePrefetch(runner, window, waitForServiceWorkerControl), [runner]);

  const progressMap = useMemo(
    () => new Map((progress ?? []).map((p) => [p.stepId, p])),
    [progress],
  );
  const place = nextId ? placeOf(content.course, nextId) : null;
  const suggestion = useMemo(
    () =>
      next?.kind === 'step'
        ? suggestProjectStage(content.course, progress ?? [], next.step.chapter)
        : null,
    [content.course, next, progress],
  );
  const finishedProject = useMemo(
    () => (progress ? projectForFinishedChapter(content.course, progress) : null),
    [content.course, progress],
  );
  const again = useMemo(
    () => (next?.kind === 'done' ? reviewStep(steps, progress ?? []) : null),
    [next, steps, progress],
  );

  return (
    <div className="grid gap-6">
      <MigrationBanner />
      <div className="grid gap-6 lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[460px_minmax(0,1fr)]">
        <div className="grid content-start gap-3">
          <WelcomeBanner />
          <WarmupBanner />
          <InstallCard />
          {next === null ? (
            <p role="status" className="text-sm text-ink-dim">
              読み込み中…
            </p>
          ) : next.kind === 'empty' ? (
            <section className="notch-2 border-2 border-line bg-panel p-8">
              <h1 className="font-display text-display-m">教材がまだありません</h1>
              <p className="mt-2 text-sm text-ink-dim">
                公開済みのステップができたら、ここに次の1ステップが出ます。
              </p>
            </section>
          ) : next.kind === 'done' ? (
            <section className="notch-2 border-2 border-torch/40 bg-panel p-8">
              <p className="eyebrow text-torch-text">次の1ステップ</p>
              <h1 className="mt-3 font-display text-display-l">次の章は準備中です</h1>
              <p className="mt-2 text-sm text-ink-dim">公開中のステップは全部クリアしました。</p>
              {again && (
                <Link
                  to={`/step/${again.id}?review=1`}
                  className={buttonClass('primary', 'lg', 'mt-6')}
                >
                  <span aria-hidden="true">▶</span> 解き直しを1問
                </Link>
              )}
            </section>
          ) : nextProject ? (
            <ProjectNextCard
              step={nextProject}
              chapter={content.course.chapters.find((c) => c.number === nextProject.chapter)}
            />
          ) : step && place && step.id === nextId ? (
            <NextStepCard
              step={step}
              place={place}
              draft={draft}
              progress={progressMap}
              project={suggestion}
              leftover={
                next.reason === 'leftover'
                  ? { remaining: chapterRemaining(place.chapter, progress ?? []).length }
                  : null
              }
            />
          ) : (
            <p role="status" className="text-sm text-ink-dim">
              読み込み中…
            </p>
          )}
          {finishedProject && !nextProject && (
            <FinishedChapterProject
              projectId={finishedProject.project.id}
              title={finishedProject.project.title}
              chapter={finishedProject.project.chapter}
              stage={finishedProject.stage}
            />
          )}
        </div>
        <HomeWorkCard />
      </div>
      <ReflectionCard />
      <div className="grid gap-6 lg:grid-cols-[repeat(3,minmax(0,1fr))]">
        <HomeCards />
        <HomeDex />
        <HomePace />
      </div>
      <div className="flex justify-end">
        <JavaStatusChip status={runnerState.status} progress={runnerState.progress} />
      </div>
    </div>
  );
}

/**
 * 小問を終えた章の手元課題（設計書 9-1「章の小問を全部終えると、ホームの手元課題の枠を目立たせる」）。
 * 手元課題は次の1ステップには入れないので、持ち時間を押さなくても気づけるように出す。急かさない文にする
 */
function FinishedChapterProject({
  projectId,
  title,
  chapter,
  stage,
}: {
  projectId: string;
  title: string;
  chapter: number;
  stage: { n: number; title: string; minutes: number };
}) {
  return (
    <section
      aria-labelledby="home-finished-project"
      className="notch-2 border-2 border-dashed border-torch/50 bg-panel p-5"
    >
      <h2 id="home-finished-project" className="text-sm font-bold">
        第{chapter}章の手元課題 {projectId}「{title}」
      </h2>
      <p className="mt-1 text-xs text-ink-dim">
        第{chapter}章の小問を終えました。VS Code で書く課題です。段階{stage.n}「{stage.title}」は約
        {stage.minutes}分。時間のある日にどうぞ。
      </p>
      <Link
        to={`/project/${projectId}?stage=${stage.n}`}
        className={buttonClass('secondary', 'sm', 'mt-3')}
      >
        手元課題を開く
      </Link>
    </section>
  );
}
