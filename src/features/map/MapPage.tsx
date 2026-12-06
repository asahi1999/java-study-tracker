// 地図（#/map。F-MAP-1、設計書 1-3、05-visual-design.md 7-11）。章ごとに1行、ステップのマス（済・今ここ・まだ）。
// 鍵はかけない（どのマスからでもステップに飛べる）。開いてのぞいただけでは「次の1ステップ」は動かない（9-1）
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';

import { useServices } from '@/app/services';
import { v2db } from '@/db/v2/database';
import { type MapCell, type MapRow, mapRows } from '@/domain/progress/mapRows';
import { stepHref } from '@/domain/progress/nextStep';
import { STEP_TYPE_LABELS } from '@/features/step/labels';
import { useShortcut } from '@/hooks/useShortcut';

const STATE_LABEL: Record<MapCell['state'], string> = {
  cleared: '済',
  current: 'いまここ',
  skipped: 'まだ・飛ばした',
  todo: 'まだ',
};

function cellClass(cell: MapCell): string {
  const base =
    'notch-2 flex h-6 w-6 items-center justify-center focus-visible:shadow-focus-in focus-visible:outline-none';
  const border = cell.step.optional ? 'border-2 border-dashed' : 'border-2';
  switch (cell.state) {
    case 'cleared':
      return `${base} ${border} border-moss bg-moss text-well`;
    case 'current':
      return `${base} ${border} border-torch bg-panel`;
    case 'skipped':
      // 飛ばしたマス: 枠を torch の薄い色にして、中に小さな点（色だけに頼らない）
      return `${base} ${border} border-torch/60 bg-panel text-torch-text hover:bg-panel-2`;
    case 'todo':
      return `${base} ${border} border-line-strong bg-panel hover:bg-panel-2`;
  }
}

export function MapPage() {
  const { content } = useServices();
  const progress = useLiveQuery(() => v2db.progress.toArray(), []);
  const shortcut = useShortcut();
  const rows = useMemo(
    () => mapRows(content.course, progress ?? [], shortcut),
    [content.course, progress, shortcut],
  );

  useEffect(() => {
    document.title = '地図 - Java ダンジョン工房';
  }, []);

  return (
    <div className="grid gap-6">
      <h1 className="font-display text-display-m">地図</h1>
      {progress === undefined ? (
        <p role="status" className="text-sm text-ink-dim">
          読み込み中…
        </p>
      ) : (
        <ol className="grid gap-4">
          {rows.map((row) => (
            <li
              key={row.chapterId}
              className="grid gap-2 md:grid-cols-[220px_minmax(0,1fr)] md:items-center"
            >
              <h2 className={`text-sm font-bold ${row.preparing ? 'text-ink-faint' : 'text-ink'}`}>
                第{row.number}章 {row.title}
                {row.preparing ? (
                  <span className="ml-2 text-xs font-normal">準備中</span>
                ) : (
                  <span className="ml-2 font-mono text-xs font-normal text-ink-dim">
                    {row.cleared} / {row.cells.length}
                  </span>
                )}
              </h2>
              {!row.preparing && (
                <ul className="flex flex-wrap gap-1.5" aria-label={`第${row.number}章のステップ`}>
                  {row.cells.map((cell) => {
                    const label = `${cell.step.title}（${STEP_TYPE_LABELS[cell.step.type]}・${STATE_LABEL[cell.state]}${cell.step.optional ? '・おかわり' : ''}）`;
                    return (
                      <li key={cell.step.id}>
                        <Link
                          to={stepHref(cell.step)}
                          className={cellClass(cell)}
                          title={label}
                          aria-label={label}
                          aria-current={cell.state === 'current' ? 'step' : undefined}
                        >
                          {cell.state === 'cleared' && (
                            <span aria-hidden="true" className="text-[10px] font-bold leading-none">
                              ✓
                            </span>
                          )}
                          {cell.state === 'skipped' && (
                            <span aria-hidden="true" className="h-1.5 w-1.5 bg-torch" />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
              {!row.preparing && row.cleared > 0 && row.remaining.length > 0 && (
                <ChapterRemaining row={row} />
              )}
              {row.project && <ProjectCells project={row.project} />}
            </li>
          ))}
        </ol>
      )}
      <p className="text-xs text-ink-faint">
        どのステップ・手元課題からでも始められます。開いただけでは、ホームの「次の1ステップ」は変わりません。
        先の章のステップをクリアすると、次の1ステップはそこから続き、飛ばしたステップは章を出るときにもう一度出てきます。点の付いたマスは飛ばしたステップ、点線のマスはおかわり（飛ばしてよいステップ）です。
      </p>
    </div>
  );
}

/** 章の完成（版が上がる）までの残り。飛ばしたステップがあれば、その最初のものを開ける */
function ChapterRemaining({ row }: { row: MapRow }) {
  const skipped = row.cells.find((c) => c.state === 'skipped');
  const target = skipped?.step ?? row.remaining[0];
  return (
    <p className="flex flex-wrap items-center gap-3 text-xs text-ink-dim md:col-start-2">
      <span>
        {row.version} の完成まで、あと{' '}
        <span className="font-mono font-bold text-ink">{row.remaining.length}</span> ステップ
      </span>
      {skipped && target && (
        <Link to={stepHref(target)} className="text-torch-text underline hover:text-ink">
          飛ばしたステップ「{target.title}」を開く
        </Link>
      )}
    </p>
  );
}

/** 第1章からの手元課題の段階（p01 [1済][2 ][3 ]。設計書 1-3） */
function ProjectCells({ project }: { project: NonNullable<MapRow['project']> }) {
  const { summary, stages } = project;
  return (
    <div className="flex flex-wrap items-center gap-2 md:col-start-2">
      <Link to={`/project/${summary.id}`} className="text-xs text-ink-dim underline hover:text-ink">
        手元課題 {summary.id} {summary.title}
      </Link>
      <ul className="flex gap-1.5" aria-label={`手元課題 ${summary.id} の段階`}>
        {stages.map((s) => {
          // 手元課題は「次の1ステップ」に入らないので、いまここの印は付けない（済・まだ だけ）
          const label = `段階${s.n} ${s.title}（${s.state === 'cleared' ? '済' : 'まだ'}）`;
          return (
            <li key={s.n}>
              <Link
                to={`/project/${summary.id}?stage=${s.n}`}
                title={label}
                aria-label={label}
                className={`notch-2 flex h-6 min-w-8 items-center justify-center border-2 px-1 font-mono text-xs focus-visible:shadow-focus-in focus-visible:outline-none ${
                  s.state === 'cleared'
                    ? 'border-moss bg-moss text-well'
                    : 'border-line-strong bg-panel hover:bg-panel-2'
                }`}
              >
                <span aria-hidden="true">{s.n}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
