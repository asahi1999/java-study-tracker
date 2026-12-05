// 「毎回すぐ開けるように: Chrome でインストールして Dock に置く（1分）」（F-SETUP-1、02-requirements.md 4-1 の 6）。
// 3ステップ終えたら1回だけ出す。閉じたら二度と出さない。Chrome 以外・アプリとして開いているときは出さない
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';

import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { v2db } from '@/db/v2/database';
import type { MetaOnboarding } from '@/db/v2/types';
import { isChrome, isStandalone } from '@/lib/browser';

/** 何ステップ終えたら出すか */
export const INSTALL_CARD_AFTER = 3;

export async function dismissInstallCard(now: string): Promise<void> {
  await v2db.transaction('rw', v2db.meta, async () => {
    const current = (await v2db.meta.get('onboarding')) as MetaOnboarding | undefined;
    const row: MetaOnboarding = {
      key: 'onboarding',
      installCardDismissedAt: now,
      setupDoneAt: current?.setupDoneAt ?? null,
    };
    await v2db.meta.put(row);
  });
}

export function InstallCard() {
  const { now } = useServices();
  const data = useLiveQuery(async () => ({
    cleared: await v2db.progress.where('status').equals('cleared').count(),
    onboarding: (await v2db.meta.get('onboarding')) as MetaOnboarding | undefined,
  }));
  if (!data || !isChrome() || isStandalone()) return null;
  if (data.cleared < INSTALL_CARD_AFTER || data.onboarding?.installCardDismissedAt) return null;
  return (
    <section
      aria-labelledby="install-card-title"
      className="notch-2 flex flex-wrap items-center gap-3 bg-panel px-4 py-3 shadow-[inset_2px_0_0_rgb(var(--torch))]"
    >
      <p id="install-card-title" className="mr-auto text-sm">
        毎回すぐ開けるように: Chrome でインストールして Dock に置く（1分）
      </p>
      <Link to="/setup" className={buttonClass('secondary', 'sm')}>
        手順を見る
      </Link>
      <button
        type="button"
        onClick={() => void dismissInstallCard(now().toISOString())}
        className={buttonClass('ghost', 'sm')}
      >
        閉じる
      </button>
    </section>
  );
}
