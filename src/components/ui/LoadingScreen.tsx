import { PixelTorchLogo } from '@/components/game/PixelTorchLogo';

/** 起動時の準備（DB を開く・v1 からの移行）が終わるまで表示する画面 */
export function LoadingScreen() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center bg-bg text-ink">
      <div className="flex flex-col items-center gap-4">
        <PixelTorchLogo size={32} />
        <p className="text-sm text-ink-dim">読み込み中…</p>
      </div>
    </div>
  );
}
