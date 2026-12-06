// 作品の部品（ホーム・作品の画面・章の完成の表示で使う）。作品の画面を遅延読み込みにしても、ホームの最初の JS に入るのはここだけ
import { useMemo } from 'react';
import { Link } from 'react-router-dom';

import { TileGrid } from '@/components/tiles/TileGrid';
import type { GeneratedChapter } from '@/content/schema';
import { stepHref } from '@/domain/progress/nextStep';
import { nextChapterGoal } from '@/domain/progress/works';
import { layoutTiles } from '@/domain/tiles/layout';

export const WORK_TITLE = 'ちいさなダンジョン';

/** 出力のタイル絵（タイルにできないときは文字） */
export function WorkPicture({
  output,
  render,
  size,
  label,
  tiles,
}: {
  output: string;
  render: 'text' | 'tiles';
  size: number;
  label: string;
  /** 英大文字 → 魔物のタイル（後続 F-TILE-2） */
  tiles?: Readonly<Record<string, string>>;
}) {
  const layout = useMemo(() => layoutTiles(output, tiles), [output, tiles]);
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
 * 次に完成する版までの残り。残りの最初のステップが「次の1ステップ」と違うとき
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
