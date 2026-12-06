// ウォームアップの解き直し（ライトナー方式、F-REV-1）。ホームの「次の1ステップ」の上の帯。
// 1日に最大2問。飛ばせる。たまっている数・空いた日数は出さない（急かさない）
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';

import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { v2db } from '@/db/v2/database';
import { getMeta } from '@/db/v2/meta';
import { dueWarmups, skipWarmup, syncReviews } from '@/db/v2/reviews';
import { courseSteps } from '@/domain/progress/nextStep';
import { reviewStep } from '@/domain/progress/welcome';
import { STEP_TYPE_LABELS } from '@/features/step/labels';
import { toDateString } from '@/lib/date';

export function WarmupBanner() {
  const { content, now } = useServices();
  const steps = useMemo(() => courseSteps(content.course), [content.course]);
  const today = toDateString(now());
  // 過去のクリアも、解き直しの箱に入れておく
  useEffect(() => {
    void syncReviews(steps);
  }, [steps]);
  const data = useLiveQuery(async () => {
    const [welcome, progress] = await Promise.all([getMeta('welcome'), v2db.progress.toArray()]);
    // おかえりの宝箱・その解き直しが残っているあいだは、そちらを先に出す（帯は1つだけ）
    const chestFirst =
      welcome?.pendingChest || (welcome?.pendingReview && reviewStep(steps, progress));
    return { chestFirst: Boolean(chestFirst), due: await dueWarmups(steps, now()) };
    // 日が変わったら見直す
  }, [steps, today]);
  if (!data || data.chestFirst || data.due.length === 0) return null;
  const step = data.due[0];
  return (
    <section
      aria-label="ウォームアップ"
      className="flex flex-wrap items-center justify-between gap-3 bg-panel px-4 py-3 text-sm shadow-[inset_2px_0_0_rgb(var(--torch))]"
    >
      <span>
        <span className="font-bold text-torch-text">ウォームアップ</span> 前にクリアした問題を1問（
        {STEP_TYPE_LABELS[step.type]}「{step.title}」）。飛ばしてもかまいません。
      </span>
      <span className="flex flex-wrap gap-2">
        <Link to={`/step/${step.id}?review=warmup`} className={buttonClass('secondary', 'sm')}>
          解き直す
        </Link>
        <button
          type="button"
          onClick={() => void skipWarmup(now())}
          className={buttonClass('ghost', 'sm')}
        >
          今日は飛ばす
        </button>
      </span>
    </section>
  );
}
