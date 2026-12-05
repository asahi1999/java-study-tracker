import { describe, expect, it } from 'vitest';

import { journalWeeks, secondsByWeek, weekOf } from './week.ts';

describe('週ごとの学習時間（設計書 9-8）', () => {
  it('週は月曜はじまり（日曜は前の週）', () => {
    expect(weekOf(new Date('2026-11-30T12:00:00'))).toBe('2026-11-30');
    expect(weekOf(new Date('2026-12-06T23:00:00'))).toBe('2026-11-30');
    expect(weekOf(new Date('2026-12-07T00:30:00'))).toBe('2026-12-07');
  });

  it('週ごとに足す', () => {
    const m = secondsByWeek([
      { weekStart: '2026-11-30', activeSeconds: 60 },
      { weekStart: '2026-11-30', activeSeconds: 30 },
      { weekStart: '2026-12-07', activeSeconds: 10 },
    ]);
    expect(m.get('2026-11-30')).toBe(90);
    expect(m.get('2026-12-07')).toBe(10);
  });

  it('並べるのは1分以上の週・休みの週・クリアがある週だけ。新しい週が上', () => {
    const weeks = journalWeeks(
      [
        { weekStart: '2026-11-23', activeSeconds: 59 }, // 0 分 → 並べない
        { weekStart: '2026-11-30', activeSeconds: 7800 },
      ],
      [{ weekStart: '2026-12-07' }],
      [
        { status: 'cleared', clearedAt: new Date('2026-12-01T12:00:00').toISOString() },
        { status: 'cleared', clearedAt: new Date('2026-11-16T12:00:00').toISOString() },
        { status: 'trying', clearedAt: null },
      ],
    );
    expect(weeks).toEqual([
      { weekStart: '2026-12-07', weekEnd: '2026-12-13', minutes: 0, cleared: 0, rest: true },
      { weekStart: '2026-11-30', weekEnd: '2026-12-06', minutes: 130, cleared: 1, rest: false },
      { weekStart: '2026-11-16', weekEnd: '2026-11-22', minutes: 0, cleared: 1, rest: false },
    ]);
  });
});
