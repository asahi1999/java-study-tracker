// エラー図鑑の発見カード（05-visual-design.md 7-7、mockups/problem-error.html）。結果の列の一番上。
// 初めて出たエラーのときだけカードを出し、2回目以降は小さいチップ「図鑑 No.06 発見済み」
import { Link } from 'react-router-dom';

import type { ErrorEntry } from '@/content/schema';
import { type DexChange, dexNo, englishNameOf } from '@/domain/progress/dex';
import { useToastStore } from '@/stores/toastStore';

/** 発見・捕獲のトースト（設計書 9-4） */
export function dexToasts(changes: DexChange[], errors: ErrorEntry[]): void {
  const byId = new Map(errors.map((e) => [e.id, e]));
  for (const c of changes) {
    const name = byId.get(c.put.errorId)?.name ?? c.put.errorId;
    useToastStore.getState().show({
      title: c.event === 'discovered' ? `エラー図鑑: 『${name}』を発見` : `『${name}』を捕獲`,
      action: { label: '図鑑で見る', to: '/dex?tab=errors' },
    });
  }
}

/** 図鑑の印（8×8 のドット。エラーごとの絵の代わりに、共通のルーン） */
const RUNE = [
  '.######.',
  '#......#',
  '#.####.#',
  '#..##..#',
  '#.####.#',
  '#..##..#',
  '#......#',
  '.######.',
];

export function RuneMark({ size = 64 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      className="shrink-0 text-rune drop-shadow-[0_0_8px_rgb(var(--rune)/0.5)]"
      fill="currentColor"
    >
      {RUNE.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null,
        ),
      )}
    </svg>
  );
}

type Props = { newIds: string[]; knownIds: string[]; errors: ErrorEntry[] };

export function DexDiscoveries({ newIds, knownIds, errors }: Props) {
  const byId = new Map(errors.map((e) => [e.id, e]));
  const fresh = newIds.map((id) => byId.get(id)).filter((e): e is ErrorEntry => !!e);
  const known = knownIds.map((id) => byId.get(id)).filter((e): e is ErrorEntry => !!e);
  if (fresh.length === 0 && known.length === 0) return null;
  return (
    <div className="grid gap-3">
      {fresh.map((e) => (
        <section
          key={e.id}
          aria-label={`エラー図鑑に新しく発見: ${e.name}`}
          className="notch-2 relative flex items-center gap-4 overflow-hidden border-2 border-rune bg-rune/10 p-4"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/3 animate-sweep bg-gradient-to-r from-transparent via-rune/20 to-transparent"
            style={{ left: '120%' }}
          />
          <RuneMark />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs text-rune">エラー図鑑に新しく発見</p>
              <Link to="/dex?tab=errors" className="text-xs text-ink-dim underline hover:text-ink">
                図鑑で見る
              </Link>
            </div>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-display-s">{dexNo(e.no)}</span>
              <span className="font-display text-display-m">{e.name}</span>
            </p>
            <p className="break-words font-mono text-code-sm text-ink-dim">{englishNameOf(e)}</p>
            <p className="mt-1 text-xs">直してテストが通ると「捕獲」になります</p>
          </div>
        </section>
      ))}
      {known.length > 0 && (
        <p className="flex flex-wrap gap-2">
          {known.map((e) => (
            <span
              key={e.id}
              className="notch-2 px-2 py-1 text-xs text-rune shadow-[inset_0_0_0_2px_rgb(var(--rune))]"
            >
              図鑑 {dexNo(e.no)} 発見済み
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
