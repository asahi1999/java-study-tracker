// 先読み（設計書 4-10）。ホームの表示が終わってから、手が空いたときに Java の準備を始める
import type { JavaRunner } from './JavaRunner.ts';

type IdleWindow = {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/**
 * 準備を予約する。戻り値で取り消せる。非対応と分かっていれば何もしない。
 * beforePrepare は取得の前に待つもの（Service Worker の管理下になるまで。取得をキャッシュに入れるため。設計書 4-10）
 */
export function schedulePrefetch(
  runner: JavaRunner,
  win: Window & IdleWindow = window,
  beforePrepare?: () => Promise<void>,
): () => void {
  if (runner.status === 'unsupported') return () => {};
  const start = beforePrepare
    ? () => void beforePrepare().then(() => runner.prepare())
    : () => void runner.prepare();
  if (win.requestIdleCallback) {
    const id = win.requestIdleCallback(start, { timeout: 5000 });
    return () => win.cancelIdleCallback?.(id);
  }
  const id = win.setTimeout(start, 1500);
  return () => win.clearTimeout(id);
}
