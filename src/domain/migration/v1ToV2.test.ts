import { describe, expect, it } from 'vitest';

import seedOnly from '../../../tests/fixtures/v1/seed-only.json';
import withRecords from '../../../tests/fixtures/v1/with-records.json';
import { hasLegacyRecords, readLegacyData, themeOf, v1ToV2 } from './v1ToV2.ts';
import type { V1BackupData } from './v1Types.ts';

const seed = seedOnly.data;

describe('「旧記録あり」の条件（設計書 3-3）', () => {
  it('seed だけでは「なし」', () => {
    expect(hasLegacyRecords(seed)).toBe(false);
  });

  it('ログ・メモ・URL・チェック・バッジのどれか1つで「あり」', () => {
    const week = seed.weeks[0];
    const skill = seed.skills[0];
    expect(hasLegacyRecords({ ...seed, logs: [{ id: 'l', minutes: 1 }] })).toBe(true);
    expect(hasLegacyRecords({ ...seed, weeks: [{ ...week, memo: 'メモ' }] })).toBe(true);
    expect(hasLegacyRecords({ ...seed, weeks: [{ ...week, memo: '   ' }] })).toBe(false);
    expect(
      hasLegacyRecords({ ...seed, weeks: [{ ...week, repoUrl: 'https://github.com/a/b' }] }),
    ).toBe(true);
    expect(hasLegacyRecords({ ...seed, skills: [{ ...skill, checked: true }] })).toBe(true);
    expect(hasLegacyRecords({ ...seed, badges: [{ id: 'first-log' }] })).toBe(true);
  });
});

describe('readLegacyData（読める分だけ読む）', () => {
  it('記録のある週だけ並べ、見出しは「◯週目 題名」', () => {
    const view = readLegacyData(withRecords.data);
    expect(view.weeks.map((w) => w.status)).toEqual(['done', 'in_progress']);
    expect(view.weeks[0].label).toBe('1週目');
    expect(view.weeks[0].monthTitle).toBe('1ヶ月目');
    expect(view.weeks[0].skills.every((s) => s.checked)).toBe(true);
    expect(view.emptyWeekCount).toBe(withRecords.data.weeks.length - 2);
    expect(view.logs[0].date).toBe('2026-11-10');
    expect(view.logs.find((l) => l.id === 'log-1')?.weekLabel).toMatch(/^1週目 /);
    expect(view.totalMinutes).toBe(195);
  });

  it('壊れた形でも落ちず、文字列の項目は読む', () => {
    const view = readLegacyData({
      weeks: [{ id: 'w', memo: '残したメモ', weekStart: 'x' }, 3, null],
      logs: [{ content: 'ログ', minutes: '60' }],
      skills: 'x',
      badges: [{ id: 'unknown-badge', earnedAt: 'x' }],
    });
    expect(view.weeks).toHaveLength(1);
    expect(view.weeks[0]).toMatchObject({ memo: '残したメモ', label: '週' });
    expect(view.logs[0]).toMatchObject({ content: 'ログ', minutes: null });
    expect(view.totalMinutes).toBe(0);
    expect(view.badges[0].name).toBe('unknown-badge');
    expect(readLegacyData(null)).toMatchObject({ logs: [], weeks: [], badges: [] });
  });
});

describe('v1ToV2', () => {
  it('検査を通ったものは data、テーマは設定から', () => {
    const r = v1ToV2(
      { valid: true, data: withRecords.data as V1BackupData },
      '2026-12-01T00:00:00.000Z',
      'json',
    );
    expect(r).toMatchObject({ theme: 'dark', hasLegacy: true });
    expect(r.legacy).toMatchObject({ key: 'v1', source: 'json', valid: true, raw: null });
    expect(themeOf({ settings: { theme: 'blue' } })).toBeNull();
  });

  it('通らなかったものは raw', () => {
    const r = v1ToV2({ valid: false, raw: { logs: [] }, errors: ['x'] }, 't', 'indexeddb');
    expect(r.legacy).toMatchObject({ valid: false, data: null, raw: { logs: [] } });
    expect(r.hasLegacy).toBe(false);
  });
});
