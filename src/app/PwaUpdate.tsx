// アプリの更新（設計書 11-3、F-SET-4）。新しい版があれば「更新があります［更新する］」を出す。
// 勝手に再読み込みしない。押したら、書きかけの保存待ちを保存してから新しい SW に切り替える
import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

import { buttonClass } from '@/components/game/buttonStyles';

import { cleanupOldTeavmCaches, FLUSH_DRAFTS_EVENT } from './pwa';

/** 保存待ちの書きかけを書き終えるまで待つ時間 */
const FLUSH_WAIT_MS = 400;

export function PwaUpdate() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    void cleanupOldTeavmCaches();
  }, []);

  if (!needRefresh) return null;
  const update = async () => {
    setUpdating(true);
    window.dispatchEvent(new Event(FLUSH_DRAFTS_EVENT));
    await new Promise((r) => window.setTimeout(r, FLUSH_WAIT_MS));
    await updateServiceWorker(true);
  };
  return (
    <div
      role="status"
      className="notch-2 fixed left-1/2 top-2 z-50 flex -translate-x-1/2 items-center gap-3 border-2 border-torch/40 bg-panel px-4 py-2 text-sm shadow-xl"
    >
      <span>更新があります</span>
      <button
        type="button"
        onClick={() => void update()}
        disabled={updating}
        className={buttonClass('secondary', 'sm')}
      >
        {updating ? '更新しています…' : '更新する'}
      </button>
    </div>
  );
}
