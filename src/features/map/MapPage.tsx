// 地図（#/map。F-MAP-1、設計書 1-3、05-visual-design.md 7-11）。章ごとに1行、ステップのマス（済・今ここ・まだ）。
// 鍵はかけない（どのマスからでもステップに飛べる）。開いてのぞいただけでは「次の1ステップ」は動かない（9-1）
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';

import { useServices } from '@/app/services';
import { v2db } from '@/db/v2/database';
import { type MapCell, mapRows } from '@/domain/progress/mapRows';
import { STEP_TYPE_LABELS } from '@/features/step/labels';

const STATE_LABEL: Record<MapCell['state'], string> = {
  cleared: '済',
  current: 'いまここ',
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
    case 'todo':
      return `${base} ${border} border-line-strong bg-panel hover:bg-panel-2`;
  }
}

export function MapPage() {
  const { content } = useServices();
  const progress = useLiveQuery(() => v2db.progress.toArray(), []);
  const rows = useMemo(() => mapRows(content.course, progress ?? []), [content.course, progress]);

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
                          to={`/step/${cell.step.id}`}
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
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
      <p className="text-xs text-ink-faint">
        どのステップからでも始められます。開いただけでは、ホームの「次の1ステップ」は変わりません。
      </p>
    </div>
  );
}
