// 作品（#/works。設計書 1-3、F-WORK-1、05-visual-design.md 7-11）。章ごとに、作品に飾る問題の自分の出力のタイル絵。
// 絵を押すと、そのときの自分のコード（読むだけ）と出力。タイルはおみやげの見た目で描く（F-WORK-2）
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useServices } from '@/app/services';
import { TileGrid } from '@/components/tiles/TileGrid';
import type { GeneratedChapter } from '@/content/schema';
import { v2db } from '@/db/v2/database';
import { chooseNextStep, courseSteps, stepHref } from '@/domain/progress/nextStep';
import {
  currentVersion,
  nextChapterGoal,
  workChapters,
  type WorkItem,
} from '@/domain/progress/works';
import { layoutTiles } from '@/domain/tiles/layout';
import { toDateString } from '@/lib/date';
import { formatShortDate } from '@/lib/format';

export const WORK_TITLE = 'ちいさなダンジョン';

/** 出力のタイル絵（タイルにできないときは文字） */
export function WorkPicture({
  output,
  render,
  size,
  label,
}: {
  output: string;
  render: 'text' | 'tiles';
  size: number;
  label: string;
}) {
  const layout = useMemo(() => layoutTiles(output), [output]);
  if (render === 'tiles' && layout.kind === 'grid') {
    return <TileGrid grid={layout.grid} size={size} label={label} />;
  }
  return (
    <pre
      aria-label={label}
      className="on-well m-0 max-h-60 overflow-auto bg-well p-2 font-mono text-code-sm text-well-ink"
    >
      {output}
    </pre>
  );
}

/**
 * 次に完成する版までの残り（最終レビュー 高-1）。残りの最初のステップが「次の1ステップ」と違うとき
 * （飛ばしたものなど）は、そのステップへの入口も出す
 */
export function ChapterGoal({
  chapters,
  progress,
  nextId,
}: {
  chapters: GeneratedChapter[];
  progress: { stepId: string; status: string }[];
  nextId: string | null;
}) {
  const goal = nextChapterGoal(chapters, progress);
  if (!goal) return null;
  const first = goal.remaining[0];
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-dim">
      <span>
        {goal.chapter.dungeon.version} の完成まで、あと{' '}
        <span className="font-mono font-bold text-ink">{goal.remaining.length}</span> ステップ
      </span>
      {first && first.id !== nextId && (
        <Link to={stepHref(first)} className="text-torch-text underline hover:text-ink">
          まだの「{first.title}」を開く
        </Link>
      )}
    </p>
  );
}

function WorkCard({
  item,
  open,
  onToggle,
}: {
  item: WorkItem;
  open: boolean;
  onToggle: () => void;
}) {
  const { step, showcase, cleared } = item;
  if (!showcase) {
    return (
      <li className="grid min-h-[120px] w-[220px] content-center gap-2 border-2 border-dashed border-line p-4 text-sm text-ink-dim">
        <span className="font-bold text-ink">{step.title}</span>
        {cleared ? (
          <span className="text-xs">
            記録を始める前にクリアしました。もう一度テストを通すと、ここに飾られます。
          </span>
        ) : (
          <span className="text-xs">クリアすると、ここに自分の出力が飾られます。</span>
        )}
        <Link to={`/step/${step.id}`} className="text-xs underline hover:text-ink">
          ステップを開く
        </Link>
      </li>
    );
  }
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="grid gap-2 border-2 border-line bg-panel p-3 text-left hover:border-line-strong focus-visible:shadow-focus-in focus-visible:outline-none"
      >
        <WorkPicture
          output={showcase.output}
          render={step.render}
          size={16}
          label={`${step.title} の自分の出力`}
        />
        <span className="text-sm font-bold">{step.title}</span>
        <span className="text-xs text-ink-dim">
          {item.clearedAt &&
            `${formatShortDate(toDateString(new Date(item.clearedAt)))} にクリア ・ `}
          {open ? 'コードを閉じる' : 'コードを見る'}
        </span>
      </button>
    </li>
  );
}

function WorkDetail({ item }: { item: WorkItem }) {
  if (!item.showcase) return null;
  return (
    <section
      aria-label={`${item.step.title} のそのときのコード`}
      className="grid gap-3 border-2 border-line bg-panel p-4 lg:grid-cols-2"
    >
      {Object.entries(item.showcase.code).map(([file, code]) => (
        <div key={file}>
          <p className="mb-1 font-mono text-xs text-ink-dim">{file}（読むだけ）</p>
          <pre className="on-well m-0 max-h-96 overflow-auto bg-well p-3 font-mono text-code text-well-ink">
            {code}
          </pre>
        </div>
      ))}
      <div>
        <p className="mb-1 text-xs text-ink-dim">出力</p>
        <pre className="on-well m-0 max-h-96 overflow-auto bg-well p-3 font-mono text-code text-well-ink">
          {item.showcase.output}
        </pre>
      </div>
    </section>
  );
}

export function WorksPage() {
  const { content } = useServices();
  const progress = useLiveQuery(() => v2db.progress.toArray(), []);
  const [open, setOpen] = useState<string | null>(null);
  const works = useMemo(
    () => workChapters(content.course.chapters, progress ?? []),
    [content.course.chapters, progress],
  );
  const version = useMemo(
    () => currentVersion(content.course.chapters, progress ?? []),
    [content.course.chapters, progress],
  );
  const nextId = useMemo(() => {
    if (!progress) return null;
    const next = chooseNextStep(courseSteps(content.course), progress);
    return next.kind === 'step' ? next.step.id : null;
  }, [content.course, progress]);
  useEffect(() => {
    document.title = '作品 - Java ダンジョン工房';
  }, []);

  if (!progress) return <p className="text-sm text-ink-dim">読み込み中…</p>;
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="flex flex-wrap items-baseline gap-3 font-display text-display-m">
          作品 {WORK_TITLE}
          <span className="font-mono text-base text-torch-text">
            {version ?? 'v0.0（作りかけ）'}
          </span>
        </h1>
        <p className="mt-1 text-sm text-ink-dim">
          章ごとに、自分のコードが出した文字をそのままタイルにしたものです。絵を押すと、そのときのコードを見られます。
        </p>
        <div className="mt-2">
          <ChapterGoal chapters={content.course.chapters} progress={progress} nextId={nextId} />
        </div>
      </div>
      {works.length === 0 ? (
        <p className="text-sm">作品に飾る問題は、まだありません。</p>
      ) : (
        works.map(({ chapter, items }) => {
          const opened = items.find((i) => i.step.id === open);
          return (
            <section
              key={chapter.id}
              aria-labelledby={`works-${chapter.id}`}
              className="grid gap-3"
            >
              <h2 id={`works-${chapter.id}`} className="flex items-baseline gap-3">
                <span className="font-display text-display-s">
                  第{chapter.number}章 {chapter.title}
                </span>
                <span className="font-mono text-xs text-ink-faint">{chapter.dungeon.version}</span>
                <span className="text-xs text-ink-dim">{chapter.dungeon.adds}</span>
              </h2>
              <ul className="flex flex-wrap items-start gap-3">
                {items.map((item) => (
                  <WorkCard
                    key={item.step.id}
                    item={item}
                    open={open === item.step.id}
                    onToggle={() => setOpen(open === item.step.id ? null : item.step.id)}
                  />
                ))}
              </ul>
              {opened && <WorkDetail item={opened} />}
            </section>
          );
        })
      )}
    </div>
  );
}
