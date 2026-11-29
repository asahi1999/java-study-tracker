// 移行に失敗したときの帯（設計書 1-3・3-3、F-DATA-4）。ホームの一番上。閉じたら、その起動の間は出さない
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';

import { buttonClass } from '@/components/game/buttonStyles';
import { v2db } from '@/db/v2/database';
import type { MetaMigration } from '@/db/v2/types';
import { useV1Export } from '@/features/settings/useV1Export';
import { useSessionStore } from '@/stores/sessionStore';

export function MigrationBanner() {
  const migration = useLiveQuery(() => v2db.meta.get('migration')) as MetaMigration | undefined;
  const closed = useSessionStore((s) => s.migrationBannerClosed);
  const close = useSessionStore((s) => s.closeMigrationBanner);
  if (migration?.status !== 'failed' || closed) return null;
  return <Banner onClose={close} />;
}

function Banner({ onClose }: { onClose: () => void }) {
  const v1 = useV1Export();
  return (
    <section
      aria-labelledby="migration-banner-title"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-panel px-4 py-3 shadow-[inset_2px_0_0_rgb(var(--ember))]"
    >
      <h2 id="migration-banner-title" className="text-sm font-bold">
        v1 の記録を読み込めませんでした
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void v1.run()}
          disabled={v1.busy || v1.available === false}
          className={buttonClass('ghost', 'sm')}
        >
          v1 のデータを JSON で書き出す
        </button>
        <Link to="/settings" className={buttonClass('link')}>
          詳しく（設定）
        </Link>
      </div>
      <p role="status" className={`text-xs ${v1.error ? 'text-ember' : 'text-ink-dim'}`}>
        {v1.message ?? (v1.available === false ? 'このブラウザに v1 のデータはありません' : '')}
      </p>
      <button
        type="button"
        onClick={onClose}
        className={buttonClass('link', 'sm', 'ml-auto')}
        aria-label="この帯を閉じる"
      >
        閉じる
      </button>
    </section>
  );
}
