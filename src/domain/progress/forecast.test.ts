import { describe, expect, it } from 'vitest';

import { makeChapter, makeStep } from '../../../tests/steps.ts';
import {
  actualRatio,
  finishDate,
  forecast,
  type ForecastInput,
  forecastText,
  remainingMinutes,
  weeklyMinutes,
} from './forecast.ts';

// 今日は 2026-12-02（水）。今週の月曜は 11/30
const NOW = new Date('2026-12-02T12:00:00');
const iso = (date: string) => new Date(`${date}T12:00:00`).toISOString();

/** 残りの目安が minutes 分（必須）＋ optional 分（おかわり）になるコース */
function input(minutes: number, optional = 0, patch: Partial<ForecastInput> = {}): ForecastInput {
  const steps = [makeStep('ch00.a', { minutes })];
  if (optional > 0) steps.push(makeStep('ch00.o', { minutes: optional, optional: true }));
  return {
    chapters: [makeChapter(0, steps)],
    progress: [],
    projectStages: [],
    sessions: [],
    restWeeks: [],
    createdAt: iso('2026-11-01'),
    now: NOW,
    ...patch,
  };
}

describe('残りの目安 R（設計書 9-7）', () => {
  it('未クリアのステップ＋手元課題の段階＋未公開の章の plannedMinutes。おかわりは選べる', () => {
    const chapters = [
      makeChapter(0, [
        makeStep('ch00.a', { minutes: 2 }),
        makeStep('ch00.b', { minutes: 3 }),
        makeStep('ch00.o', { minutes: 1, optional: true }),
      ]),
      makeChapter(1, [], { plannedMinutes: 100 }),
    ];
    const base = {
      chapters,
      progress: [{ stepId: 'ch00.a', status: 'cleared', activeSeconds: 0 }],
      projectStages: [{ stepId: 'p00.setup', minutes: 10 }],
    };
    expect(remainingMinutes(base, true)).toEqual({ remaining: 114, total: 116 });
    expect(remainingMinutes(base, false)).toEqual({ remaining: 113, total: 115 });
  });
});

describe('実際の倍率 k', () => {
  const chapters = [
    makeChapter(
      0,
      Array.from({ length: 12 }, (_, i) => makeStep(`ch00.s${i}`, { minutes: 2 })),
    ),
  ];
  const cleared = (n: number, seconds: number) =>
    Array.from({ length: n }, (_, i) => ({
      stepId: `ch00.s${i}`,
      status: 'cleared',
      activeSeconds: seconds,
    }));

  it('記録のあるクリアが10ステップ未満なら 1.5', () => {
    expect(actualRatio(chapters, cleared(9, 240))).toBe(1.5);
  });
  it('学習時間の記録が無いクリア（フェーズ4b より前）は数えない', () => {
    expect(actualRatio(chapters, cleared(12, 0))).toBe(1.5);
  });
  it('0.7〜2.5 に収める', () => {
    expect(actualRatio(chapters, cleared(10, 240))).toBe(2);
    expect(actualRatio(chapters, cleared(10, 600))).toBe(2.5);
    expect(actualRatio(chapters, cleared(10, 30))).toBe(0.7);
  });
});

describe('1週の学習時間 P', () => {
  const s = (weekStart: string, minutes: number) => ({ weekStart, activeSeconds: minutes * 60 });

  it('学習時間の記録が無ければ 180（仮）', () => {
    expect(
      weeklyMinutes({ sessions: [], restWeeks: [], createdAt: iso('2026-11-01'), now: NOW }),
    ).toEqual({
      weekly: 180,
      provisional: true,
    });
  });

  it('今週を除く直近4週の平均。使い始めた週（途中から）と0分の週は入れない', () => {
    const r = weeklyMinutes({
      sessions: [
        s('2026-11-02', 50),
        s('2026-11-09', 300),
        s('2026-11-23', 100),
        s('2026-11-30', 999),
      ],
      restWeeks: [],
      createdAt: iso('2026-11-02'),
      now: NOW,
    });
    // 11/23 の100分と 11/09 の300分。11/16（0分）と 11/02（使い始めた週）は入れない
    expect(r).toEqual({ weekly: 200, provisional: false });
  });

  it('1日だけの最初の週のあとに空けても、見込みは仮のまま（急に悪くならない）', () => {
    const r = weeklyMinutes({
      sessions: [s('2026-11-16', 29)],
      restWeeks: [],
      createdAt: iso('2026-11-22'),
      now: NOW,
    });
    expect(r).toEqual({ weekly: 180, provisional: true });
  });

  it('使い始める前の週は数えない（createdAt の週と最初の記録の週の遅いほう）', () => {
    const sessions = [s('2026-11-09', 30), s('2026-11-16', 120), s('2026-11-23', 60)];
    expect(
      weeklyMinutes({ sessions, restWeeks: [], createdAt: iso('2026-11-10'), now: NOW }),
    ).toEqual({ weekly: 90, provisional: false });
    // 使い始めが 11/20 なら 11/23 の週だけ → 2週未満で仮
    expect(
      weeklyMinutes({ sessions, restWeeks: [], createdAt: iso('2026-11-20'), now: NOW })
        .provisional,
    ).toBe(true);
    // 記録が 11/23 の週からなら、createdAt が前でもそれより前の週は数えない
    expect(
      weeklyMinutes({
        sessions: [s('2026-11-23', 60)],
        restWeeks: [],
        createdAt: iso('2026-10-01'),
        now: NOW,
      }).provisional,
    ).toBe(true);
  });

  it('休みの週は外す。下限 30 分', () => {
    const sessions = [
      s('2026-11-02', 5),
      s('2026-11-09', 300),
      s('2026-11-16', 10),
      s('2026-11-23', 300),
    ];
    expect(
      weeklyMinutes({
        sessions,
        restWeeks: [{ weekStart: '2026-11-16' }],
        createdAt: null,
        now: NOW,
      }),
    ).toEqual({ weekly: 300, provisional: false });
    expect(
      weeklyMinutes({
        sessions: [s('2026-11-02', 5), s('2026-11-09', 10), s('2026-11-16', 10)],
        restWeeks: [],
        createdAt: null,
        now: NOW,
      }),
    ).toEqual({ weekly: 30, provisional: false });
  });
});

describe('見込みの日', () => {
  it('今週から数えて W 週目の日曜。休みの週は飛ばす', () => {
    expect(finishDate(NOW, 1, [])).toBe('2026-12-06');
    expect(finishDate(NOW, 2, [])).toBe('2026-12-13');
    expect(finishDate(NOW, 2, [{ weekStart: '2026-12-07' }])).toBe('2026-12-20');
    expect(finishDate(NOW, 1, [{ weekStart: '2026-11-30' }])).toBe('2026-12-13');
  });

  // k = 1.5、P = 180（仮）なので W = ceil(R × 1.5 ÷ 180)
  it('2/28 ちょうどなら日付を出す', () => {
    const f = forecast(input(1560));
    expect(f.result).toEqual({ kind: 'date', date: '2027-02-28' });
    expect(f.provisional).toBe(true);
    expect(forecastText(f.result)).toBe('このままなら 2月28日ごろ（3月は予備）');
  });

  it('2/28 を超えたら日付を出さず、おかわりを除いて計算し直す', () => {
    const f = forecast(input(1500, 61));
    expect(f.result).toEqual({ kind: 'deferred-date', date: '2027-02-28' });
    expect(forecastText(f.result)).toBe('おかわりを後回しにすると 2月28日ごろ（3月は予備）');
  });

  it('おかわりを除いても 2/28 を超えるなら月だけ。3/31 を超えたら「春ごろ」', () => {
    expect(forecast(input(1561)).result).toEqual({ kind: 'deferred-month', month: 3 });
    expect(forecastText({ kind: 'deferred-month', month: 3 })).toBe(
      'おかわりを後回しにすると 3月ごろ',
    );
    // W = 17 → 3/28（3月）、W = 18 → 4/4（春）
    expect(forecast(input(2040)).result).toEqual({ kind: 'deferred-month', month: 3 });
    expect(forecast(input(2041)).result).toEqual({ kind: 'spring' });
    expect(forecastText({ kind: 'spring' })).toBe('おかわりを後回しにすると 春ごろ');
  });

  it('近道ルート（F-FC-2）: おかわりを除いて計算し、「おかわりを後回しにして」と出す', () => {
    const on = forecast({ ...input(1500, 61), shortcut: true });
    expect(on.result).toEqual({ kind: 'date', date: '2027-02-28' });
    expect(forecastText(on.result, true)).toBe('おかわりを後回しにして 2月28日ごろ（3月は予備）');
    expect(forecastText({ kind: 'deferred-month', month: 3 }, true)).toBe(
      'おかわりを後回しにして 3月ごろ',
    );
    expect(forecastText({ kind: 'spring' }, true)).toBe('おかわりを後回しにして 春ごろ');
    expect(forecastText({ kind: 'done' }, true)).toBe('本線は全部終わりました');
  });

  it('休みの週を入れると、日付が静かに動く', () => {
    expect(forecast(input(360)).result).toEqual({ kind: 'date', date: '2026-12-20' });
    expect(forecast(input(360, 0, { restWeeks: [{ weekStart: '2026-11-30' }] })).result).toEqual({
      kind: 'date',
      date: '2026-12-27',
    });
  });

  it('全部終えたら done。終えた割合は帯に使う', () => {
    const f = forecast(
      input(10, 0, { progress: [{ stepId: 'ch00.a', status: 'cleared', activeSeconds: 0 }] }),
    );
    expect(f.result).toEqual({ kind: 'done' });
    expect(f.doneRatio).toBe(1);
  });
});
