// 並べ替え（Parsons、F-STEP-5）の盤。使える行から選んで「組み立てたコード」に入れ、上下で並べ替える。
// ドラッグは使わず、ボタンだけで操作する（キーボードだけで全部できるように。N-A11Y-1）
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';

export type ParsonsBoardHandle = {
  /** 組み立てたコードの n 行目（1始まり）にフォーカスを移す（エラーの「◯行目へ移動」） */
  focusLine(line: number): void;
  focus(): void;
};

type Props = {
  blocks: readonly string[];
  /** 組み立てたコードに入れた行（blocks の番号の並び） */
  order: readonly number[];
  onChange: (order: number[]) => void;
  /** Cmd/Ctrl+Enter（エディタと同じ） */
  onRun: () => void;
};

const itemButton =
  'h-8 min-w-8 px-2 text-xs text-well-dim shadow-[inset_0_0_0_1px_#3d3854] hover:bg-well-2 hover:text-well-ink focus-visible:shadow-focus-in focus-visible:outline-none disabled:opacity-40';

/** 読み上げ用に、行の中身を短くする */
function speak(line: string): string {
  const t = line.trim();
  return t.length > 30 ? `${t.slice(0, 30)}…` : t;
}

export const ParsonsBoard = forwardRef<ParsonsBoardHandle, Props>(function ParsonsBoard(
  { blocks, order, onChange, onRun },
  ref,
) {
  const placedRefs = useRef(new Map<number, HTMLLIElement>());
  const rootRef = useRef<HTMLDivElement>(null);
  const placed = new Set(order);
  const pool = blocks.map((_, i) => i).filter((i) => !placed.has(i));

  useImperativeHandle(ref, () => ({
    focusLine(line) {
      placedRefs.current.get(line - 1)?.focus();
    },
    focus() {
      rootRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    },
  }));

  // 押したボタンは一覧から消えるので、フォーカスを近くのボタンへ移す（body に落とさない。N-A11Y-1）
  const [said, setSaid] = useState('');
  const focusLater = (selector: string) =>
    requestAnimationFrame(() =>
      rootRef.current?.querySelector<HTMLButtonElement>(selector)?.focus(),
    );
  const add = (i: number) => {
    const next = [...order, i];
    onChange(next);
    setSaid(`「${speak(blocks[i])}」を${next.length}行目に入れました`);
    // 使える行の同じ位置（無ければ前の行）の［入れる］。全部入れたら、組み立てたコードの最後の行
    const at = pool.indexOf(i);
    const rest = pool.filter((b) => b !== i);
    focusLater(
      rest.length > 0
        ? `[data-add="${rest[Math.min(at, rest.length - 1)]}"]`
        : `[data-remove="${next.length - 1}"]`,
    );
  };
  const remove = (pos: number) => {
    const next = order.filter((_, k) => k !== pos);
    onChange(next);
    setSaid(`${pos + 1}行目「${speak(blocks[order[pos]])}」を外しました`);
    // 組み立てたコードの同じ位置（無ければ前の行）の［外す］。空になったら、使える行の先頭
    focusLater(
      next.length > 0 ? `[data-remove="${Math.min(pos, next.length - 1)}"]` : '[data-add]',
    );
  };
  const move = (pos: number, delta: -1 | 1) => {
    const next = [...order];
    const to = pos + delta;
    if (to < 0 || to >= next.length) return;
    [next[pos], next[to]] = [next[to], next[pos]];
    onChange(next);
    // 動かした行のボタンにフォーカスを付いていかせる
    requestAnimationFrame(() =>
      placedRefs.current
        .get(to)
        ?.querySelector<HTMLButtonElement>(`[data-move="${delta}"]`)
        ?.focus(),
    );
  };

  return (
    <div
      ref={rootRef}
      className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-5 overflow-auto p-4"
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          onRun();
        }
      }}
    >
      <section aria-labelledby="parsons-answer">
        <h2 id="parsons-answer" className="mb-2 text-xs font-bold text-well-ink">
          組み立てたコード（{order.length} 行）
        </h2>
        {order.length === 0 ? (
          <p className="border-2 border-dashed border-[#3d3854] px-3 py-4 text-xs text-well-dim">
            下の「使える行」から［入れる］で行を足します。足した行は［↑］［↓］で並べ替えます。
          </p>
        ) : (
          <ol className="grid grid-cols-[minmax(0,1fr)] gap-1">
            {order.map((b, pos) => (
              <li
                key={`${b}-${pos}`}
                ref={(el) => {
                  if (el) placedRefs.current.set(pos, el);
                  else placedRefs.current.delete(pos);
                }}
                tabIndex={-1}
                className="flex items-center gap-2 bg-well-2 px-2 py-1 focus-visible:shadow-focus-in focus-visible:outline-none"
              >
                <span
                  aria-hidden="true"
                  className="w-6 shrink-0 text-right font-mono text-xs text-well-faint"
                >
                  {pos + 1}
                </span>
                <pre className="m-0 min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono text-code text-well-ink">
                  {blocks[b]}
                </pre>
                <button
                  type="button"
                  data-move="-1"
                  onClick={() => move(pos, -1)}
                  disabled={pos === 0}
                  aria-label={`${pos + 1}行目「${speak(blocks[b])}」を上へ`}
                  className={itemButton}
                >
                  ↑
                </button>
                <button
                  type="button"
                  data-move="1"
                  onClick={() => move(pos, 1)}
                  disabled={pos === order.length - 1}
                  aria-label={`${pos + 1}行目「${speak(blocks[b])}」を下へ`}
                  className={itemButton}
                >
                  ↓
                </button>
                <button
                  type="button"
                  data-remove={pos}
                  onClick={() => remove(pos)}
                  aria-label={`${pos + 1}行目「${speak(blocks[b])}」を外す`}
                  className={itemButton}
                >
                  外す
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="parsons-pool">
        <h2 id="parsons-pool" className="mb-2 text-xs font-bold text-well-ink">
          使える行（使わない行も混ざっています）
        </h2>
        {pool.length === 0 ? (
          <p className="text-xs text-well-dim">全部の行を入れました。</p>
        ) : (
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
            {pool.map((b) => (
              <li
                key={b}
                className="flex items-center gap-2 px-2 py-1 shadow-[inset_0_0_0_1px_#2f2b40]"
              >
                <pre className="m-0 min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono text-code text-well-dim">
                  {blocks[b]}
                </pre>
                <button
                  type="button"
                  data-add={b}
                  onClick={() => add(b)}
                  aria-label={`「${speak(blocks[b])}」を入れる`}
                  className={itemButton}
                >
                  入れる
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
});
