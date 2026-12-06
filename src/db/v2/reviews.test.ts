import { describe, expect, it } from 'vitest';

import { createV2Backup, parseBackupText, V2_TABLE_NAMES } from '@/domain/backup/v2Backup';

import { v2db } from './database';
import { getMeta } from './meta';
import { recordReviewPass } from './reviews';
import type { MetaWelcome } from './types';

const NOW = new Date('2026-12-10T10:00:00');

describe('recordReviewPass（F-REV-1）', () => {
  it('宝箱の解き直しは「解き直しがまだ」を消す。点は1日2点まで', async () => {
    const welcome: MetaWelcome = {
      key: 'welcome',
      pendingChest: null,
      pendingReview: true,
      at: '2026-12-01T00:00:00.000Z',
    };
    await v2db.meta.put(welcome);
    expect(await recordReviewPass('ch00.a', 'chest', true, NOW)).toEqual({ point: true });
    expect((await getMeta('welcome'))?.pendingReview).toBe(false);
    expect(await getMeta('warmup')).toBeUndefined();
    expect(await recordReviewPass('ch00.b', 'warmup', true, NOW)).toEqual({ point: true });
    expect(await recordReviewPass('ch00.c', 'warmup', false, NOW)).toEqual({ point: false });
    expect(await getMeta('reviewPoints')).toMatchObject({ total: 2, today: 2 });
    expect(await getMeta('warmup')).toMatchObject({ done: 2 });
    expect(await v2db.reviews.get('ch00.c')).toMatchObject({ box: 1, due: '2026-12-11' });
  });
});

describe('エクスポートの検査', () => {
  it('warmup・reviewPoints の meta を通す（読み込みで落とさない）', () => {
    const data = Object.fromEntries(V2_TABLE_NAMES.map((t) => [t, []])) as unknown as Parameters<
      typeof createV2Backup
    >[0];
    data.meta = [
      { key: 'warmup', day: '2026-12-10', done: 1, skipped: false },
      { key: 'reviewPoints', total: 3, day: '2026-12-10', today: 1 },
    ];
    const file = createV2Backup(data, { exportedAt: NOW.toISOString(), contentVersion: 'x' });
    const r = parseBackupText(JSON.stringify(file));
    expect(r.ok && r.schemaVersion === 2 && r.file.data.meta).toEqual(data.meta);
  });
});
