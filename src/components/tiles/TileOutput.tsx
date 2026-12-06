// 出力欄（05-visual-design.md 6-1・7-5）。「タイル」表示は、左に出力の文字、右にタイルを同じ行の高さで並べる（行注釈）。
// 絵の問題は目標（影）を 35% で横に並べる。エラーのときも消さない。
// 出力に @@jq の指示（後続 F-TILE-3）があれば、コマに分けてコマ送りし、マスに色を重ねる（「文字」表示は出力そのまま）
import { useEffect, useMemo, useRef, useState } from 'react';

import { splitFrames } from '@/domain/tiles/frames';
import { describeGrid, layoutTiles, legendOf, outputLines } from '@/domain/tiles/layout';
import { TILE_LABELS } from '@/domain/tiles/tileTable';

import { TileGrid } from './TileGrid';

type Props = {
  output: string | null;
  render: 'text' | 'tiles';
  /** 絵の問題の目標（最初の判定のケースの期待する出力） */
  target?: string | null;
  tileSize?: 16 | 24 | 32;
  emptyText?: string;
  /** 出力の下に「手元の VS Code で動かしても…」を出す（出力があり、文字が見えているときだけ） */
  localNote?: boolean;
  /** 英大文字 → 魔物のタイル（問題の前書きの tiles。後続 F-TILE-2） */
  tiles?: Readonly<Record<string, string>>;
};

const NO_TILES: Readonly<Record<string, string>> = {};

const FRAME_BUTTON =
  'h-8 px-3 shadow-edge hover:bg-panel-2 focus-visible:shadow-focus-in focus-visible:outline-none disabled:opacity-40';

/** 要素の幅（ResizeObserver が無い環境では null） */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => setWidth(entries[0]?.contentRect.width ?? null));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

export function TileOutput({
  output,
  render,
  target = null,
  tileSize = 24,
  emptyText,
  localNote = false,
  tiles = NO_TILES,
}: Props) {
  const [view, setView] = useState<'tiles' | 'text'>(render === 'tiles' ? 'tiles' : 'text');
  const { ref, width } = useWidth();
  // コマ送り（@@jq frame）と色（@@jq color）。指示が無ければ、出力がそのまま1枚の絵
  const framed = useMemo(
    () => (output === null || render !== 'tiles' ? null : splitFrames(output)),
    [output, render],
  );
  const frames = framed?.hasDirectives ? framed.frames : null;
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  // 出力が変わったら、最初のコマから（描く途中で前の出力と比べて戻す）
  const [seenOutput, setSeenOutput] = useState(output);
  if (seenOutput !== output) {
    setSeenOutput(output);
    setFrameIndex(0);
    setPlaying(false);
  }
  // 再生は押したときだけ（自動では動かさない。prefers-reduced-motion でも勝手に動かない）。最後のコマで止める
  useEffect(() => {
    if (!playing || !frames) return;
    const timer = window.setInterval(() => {
      setFrameIndex((i) => {
        const next = Math.min(i + 1, frames.length - 1);
        if (next >= frames.length - 1) setPlaying(false);
        return next;
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, [playing, frames]);
  const frame = frames ? frames[Math.min(frameIndex, frames.length - 1)] : null;
  const shown = frame ? frame.text : output;
  const layout = useMemo(() => (shown === null ? null : layoutTiles(shown, tiles)), [shown, tiles]);
  // 目標（影）も指示の行を絵に入れない。指示があれば最後のコマ（できあがり）を描く
  const targetLayout = useMemo(() => {
    if (!target) return null;
    const split = splitFrames(target);
    const last = split.hasDirectives ? split.frames.at(-1) : undefined;
    return layoutTiles(last ? last.text : target, tiles);
  }, [target, tiles]);
  const tooBig = layout?.kind === 'too-big';
  const showTiles = render === 'tiles' && view === 'tiles' && !tooBig;

  const grid = layout?.kind === 'grid' ? layout.grid : null;
  const targetGrid = targetLayout?.kind === 'grid' ? targetLayout.grid : null;
  // 行注釈の文字（等幅 14px ≒ 8.4px/字）＋タイル＋目標がパネルに入らなければ、文字の列を隠す
  const needed =
    (grid ? grid.cols * 8.4 + 16 + grid.cols * tileSize : 0) +
    (targetGrid ? 16 + targetGrid.cols * tileSize : 0);
  const showAnnotation = width === null || needed <= width;

  return (
    <div ref={ref}>
      {render === 'tiles' && (
        <div
          className="mb-3 flex items-center justify-end gap-2"
          role="group"
          aria-label="出力の表示"
        >
          {(['tiles', 'text'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`h-8 px-3 text-xs shadow-edge focus-visible:shadow-focus-in focus-visible:outline-none ${
                view === v ? 'bg-panel-2 font-bold text-ink' : 'text-ink-dim hover:bg-panel-2'
              }`}
            >
              {v === 'tiles' ? 'タイル' : '文字'}
            </button>
          ))}
        </div>
      )}

      <div className="on-well overflow-auto bg-well p-3">
        {showTiles ? (
          <div className="flex flex-wrap items-start gap-4">
            {grid ? (
              <div className="flex items-start gap-4">
                {showAnnotation && (
                  <pre
                    aria-hidden="true"
                    className="m-0 font-mono text-[14px] text-well-faint"
                    style={{ lineHeight: `${tileSize}px` }}
                  >
                    {grid.lines.join('\n')}
                  </pre>
                )}
                <TileGrid
                  grid={grid}
                  size={tileSize}
                  tints={frame?.tints}
                  label={
                    frames
                      ? `コマ ${frameIndex + 1} / ${frames.length}。${describeGrid(grid)}`
                      : undefined
                  }
                />
              </div>
            ) : (
              <p className="text-sm text-well-dim">{emptyText ?? 'まだ実行していません。'}</p>
            )}
            {targetGrid && (
              <figure className="m-0">
                <div className="opacity-[.35]">
                  <TileGrid
                    grid={targetGrid}
                    size={tileSize}
                    label={`目標の絵。${describeGrid(targetGrid)}`}
                  />
                </div>
                <figcaption className="mt-1 text-xs text-well-dim">目標（影）</figcaption>
              </figure>
            )}
          </div>
        ) : output === null ? (
          <p className="text-sm text-well-dim">{emptyText ?? 'まだ実行していません。'}</p>
        ) : (
          <pre className="m-0 whitespace-pre font-mono text-code text-well-ink">
            {output === '' ? '（何も出力されませんでした）' : outputLines(output).join('\n')}
          </pre>
        )}
      </div>

      {frames && showTiles && (
        <div
          role="group"
          aria-label="コマ送り"
          className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-dim"
        >
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setFrameIndex((i) => Math.max(0, i - 1));
            }}
            disabled={frameIndex === 0}
            className={FRAME_BUTTON}
          >
            ◀ 前のコマ
          </button>
          <button
            type="button"
            onClick={() => {
              if (!playing && frameIndex >= frames.length - 1) setFrameIndex(0);
              setPlaying((p) => !p);
            }}
            className={FRAME_BUTTON}
          >
            {playing ? '■ 止める' : '▶ 再生'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setFrameIndex((i) => Math.min(frames.length - 1, i + 1));
            }}
            disabled={frameIndex >= frames.length - 1}
            className={FRAME_BUTTON}
          >
            次のコマ ▶
          </button>
          <span className="font-mono">
            コマ {frameIndex + 1} / {frames.length}
          </span>
        </div>
      )}
      {framed && framed.notes.length > 0 && showTiles && (
        <ul className="mt-2 text-xs text-ink-faint">
          {framed.notes.map((n, i) => (
            <li key={`${i}-${n}`}>{n}</li>
          ))}
        </ul>
      )}
      {tooBig && render === 'tiles' && (
        <p className="mt-2 text-xs text-ink-faint">
          大きすぎてタイルにできません（80桁×40行まで）。
        </p>
      )}
      {showTiles && grid && !showAnnotation && (
        <p className="mt-2 text-xs text-ink-faint">文字は［文字］表示で見られます。</p>
      )}
      {localNote && output !== null && (!showTiles || (grid && showAnnotation)) && (
        <p className="mt-2 text-xs text-ink-faint">
          {showTiles
            ? '手元の VS Code で動かしても、左と同じ文字が出ます。'
            : '手元の VS Code で動かしても、同じ文字が出ます。'}
        </p>
      )}
      {showTiles && grid && (
        <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-dim" aria-label="凡例">
          {legendOf(grid).map(({ ch, tile }) => (
            <li key={tile} className="flex items-center gap-1.5">
              <code className="bg-panel-2 px-1.5 font-mono text-ink">{ch}</code>
              {TILE_LABELS[tile]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
