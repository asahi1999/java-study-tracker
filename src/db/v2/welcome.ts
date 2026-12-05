// おかえりの宝箱（設計書 9-5）と、今週は休む（9-6）の読み書き
import type { Gift } from '@/content/schema';
import { nextGift, welcomeOnBoot } from '@/domain/progress/welcome';

import { v2db } from './database';
import { getMeta } from './meta';
import { DEFAULT_SETTINGS } from './settings';
import type { MetaSettings, MetaWelcome } from './types';

/**
 * 起動時、meta.app.lastActiveAt を今にする前に呼ぶ（先に更新すると gap が 0 になるため）。
 * 7日以上空いていて、宝箱がまだ無ければ置く
 */
export async function bootWelcome(now: Date): Promise<MetaWelcome | null> {
  return v2db.transaction('rw', v2db.meta, async () => {
    const [app, current] = await Promise.all([getMeta('app'), getMeta('welcome')]);
    const next = welcomeOnBoot(current, app?.lastActiveAt, now);
    if (next) await v2db.meta.put(next);
    return next;
  });
}

/**
 * 宝箱を開ける: chests に1行書き、おみやげがあればタイルの見た目を替える（設定で戻せる）。
 * 宝箱が無ければ何もしない。もらったおみやげを返す（全部もらったあとは null）
 */
export async function openChest(gifts: Gift[], now: string): Promise<Gift | null> {
  return v2db.transaction('rw', v2db.meta, v2db.chests, async () => {
    const welcome = await getMeta('welcome');
    if (!welcome?.pendingChest) return null;
    const gift = nextGift(gifts, await v2db.chests.toArray());
    await v2db.chests.add({
      id: crypto.randomUUID(),
      openedAt: now,
      gapDays: welcome.pendingChest.gapDays,
      grade: welcome.pendingChest.grade,
      gift: gift?.id ?? null,
    });
    const opened: MetaWelcome = { ...welcome, pendingChest: null, at: now };
    await v2db.meta.put(opened);
    if (gift) {
      const settings: MetaSettings = { ...DEFAULT_SETTINGS, ...(await getMeta('settings')) };
      const next: MetaSettings = {
        ...settings,
        skins: { ...settings.skins, [gift.tile]: gift.id },
      };
      await v2db.meta.put(next);
    }
    return gift;
  });
}

/** 易しい解き直しを終えた・飛ばした */
export async function finishReview(now: string): Promise<void> {
  await v2db.transaction('rw', v2db.meta, async () => {
    const welcome = await getMeta('welcome');
    if (!welcome?.pendingReview) return;
    const done: MetaWelcome = { ...welcome, pendingReview: false, at: now };
    await v2db.meta.put(done);
  });
}

/** 今週は休む（取り消せる）。効果は完走見込みから外すことだけ */
export async function setRestWeek(weekStart: string, rest: boolean, now: string): Promise<void> {
  if (rest) await v2db.restWeeks.put({ weekStart, createdAt: now });
  else await v2db.restWeeks.delete(weekStart);
}
