import { describe, expect, it } from 'vitest';

import { makeStep } from '../../../tests/steps';
import { v2db } from './database';
import { touchApp } from './meta';
import { emptyProgress } from './progress';
import { syncBronzeCards } from './rewards';
import { saveStudyTime } from './studyTime';
import type { MetaWelcome } from './types';
import { bootWelcome, finishReview, openChest, setRestWeek } from './welcome';

const gifts = [
  { id: 'floor-moss', name: '苔の石畳', tile: 'floor' as const, sprite: 'floor-moss' },
  { id: 'wall-brick', name: '赤れんがの壁', tile: 'wall' as const, sprite: 'wall-brick' },
];
const local = (date: string) => new Date(`${date}T12:00:00`);

describe('起動時の順番（設計書 9-5）', () => {
  it('lastActiveAt を今にする前に gap を見る（先に更新すると宝箱が出ない）', async () => {
    await touchApp(local('2026-11-20').toISOString(), 'v');
    await bootWelcome(local('2026-12-01'));
    await touchApp(local('2026-12-01').toISOString(), 'v');
    expect(await v2db.meta.get('welcome')).toMatchObject({
      pendingChest: { gapDays: 11, grade: 'wood' },
      pendingReview: true,
    });
    // 次の起動（翌日）でも、開けるまで残る
    await bootWelcome(local('2026-12-02'));
    expect(await v2db.meta.get('welcome')).toMatchObject({ pendingChest: { gapDays: 11 } });
  });

  it('初めての起動・6日では置かない', async () => {
    await bootWelcome(local('2026-12-01'));
    expect(await v2db.meta.get('welcome')).toBeUndefined();
    await touchApp(local('2026-11-25').toISOString(), 'v');
    await bootWelcome(local('2026-12-01'));
    expect(await v2db.meta.get('welcome')).toBeUndefined();
  });

  it('開けると chests に1行、おみやげは順に1つずつ。全部もらったら gift は null', async () => {
    for (const [i, expected] of ['floor-moss', 'wall-brick', null].entries()) {
      const welcome: MetaWelcome = {
        key: 'welcome',
        pendingChest: { gapDays: 7 + i, grade: 'wood' },
        pendingReview: true,
        at: 't',
      };
      await v2db.meta.put(welcome);
      expect((await openChest(gifts, `2026-12-0${i + 1}T00:00:00.000Z`))?.id ?? null).toBe(
        expected,
      );
    }
    expect((await v2db.chests.orderBy('openedAt').toArray()).map((c) => c.gift)).toEqual([
      'floor-moss',
      'wall-brick',
      null,
    ]);
    expect(await v2db.meta.get('settings')).toMatchObject({
      skins: { floor: 'floor-moss', wall: 'wall-brick' },
    });
    // 宝箱が無ければ何もしない
    expect(await openChest(gifts, 't')).toBeNull();
    expect(await v2db.chests.count()).toBe(3);
    await finishReview('t');
    expect(await v2db.meta.get('welcome')).toMatchObject({ pendingReview: false });
  });
});

describe('技カードを過去のクリアから埋める・休み・学習時間', () => {
  it('起動時に、過去のクリアから銅を埋める。2回目は何も足さない', async () => {
    await v2db.progress.put({
      ...emptyProgress({ id: 'ch00.a', chapter: 0, type: 'fill' }),
      status: 'cleared',
      clearedAt: '2026-11-27T10:00:00.000Z',
    });
    const steps = [makeStep('ch00.a', { concepts: ['println', 'print'] })];
    expect((await syncBronzeCards(steps)).map((c) => c.conceptId)).toEqual(['print', 'println']);
    expect(await syncBronzeCards(steps)).toEqual([]);
    expect(await v2db.cards.count()).toBe(2);
  });

  it('今週は休む・取り消す', async () => {
    await setRestWeek('2026-11-30', true, 't');
    expect(await v2db.restWeeks.get('2026-11-30')).toBeDefined();
    await setRestWeek('2026-11-30', false, 't');
    expect(await v2db.restWeeks.count()).toBe(0);
  });

  it('学習時間はセッションを上書きし、開いていたステップの activeSeconds に足す', async () => {
    await v2db.progress.put(emptyProgress({ id: 'ch00.a', chapter: 0, type: 'fill' }));
    const session = {
      id: 's1',
      kind: 'app' as const,
      startedAt: 'a',
      endedAt: 'b',
      activeSeconds: 30,
      day: '2026-12-01',
      weekStart: '2026-11-30',
      stepId: null,
    };
    await saveStudyTime(
      session,
      new Map([
        ['ch00.a', 30],
        ['gone', 5],
      ]),
    );
    await saveStudyTime({ ...session, activeSeconds: 45 }, new Map([['ch00.a', 15]]));
    expect((await v2db.sessions.toArray()).map((s) => s.activeSeconds)).toEqual([45]);
    expect((await v2db.progress.get('ch00.a'))?.activeSeconds).toBe(45);
    expect(await v2db.progress.get('gone')).toBeUndefined();
  });
});
