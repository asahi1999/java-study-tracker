// 完走見込み（設計書 9-7、F-FC-1）。ホームの「ペース」に出す。赤・警告・「遅れ」の語は使わない
import type { GeneratedChapter } from '../../content/schema.ts';
import { addDaysToDate } from '../../lib/date.ts';
import { weekOf, weekOfIso } from './week.ts';

/** 2月末までに終える目標と、3月の予備（02-requirements.md） */
export const GOAL_DATE = '2027-02-28';
export const SPARE_END = '2027-03-31';

/** クリア済みがこれ未満なら、実際の倍率 k は決め打ちの 1.5 */
const MIN_CLEARED_FOR_K = 10;
const DEFAULT_K = 1.5;
/** 1週の学習時間が分からないときの仮の値（週3時間）と下限 */
const DEFAULT_WEEKLY = 180;
const MIN_WEEKLY = 30;

export type ForecastInput = {
  chapters: GeneratedChapter[];
  progress: { stepId: string; status: string; activeSeconds: number }[];
  /** 手元課題の段階（フェーズ5 で入る。今は空） */
  projectStages: { stepId: string; minutes: number }[];
  sessions: { weekStart: string; activeSeconds: number }[];
  restWeeks: { weekStart: string }[];
  /** meta.app.createdAt */
  createdAt: string | null;
  now: Date;
  /** 近道ルート（後続 F-FC-2）: おかわりを後回しにしている。残りからおかわりを除いて計算する */
  shortcut?: boolean;
};

export type ForecastResult =
  | { kind: 'done' }
  | { kind: 'date'; date: string }
  | { kind: 'deferred-date'; date: string }
  | { kind: 'deferred-month'; month: number }
  | { kind: 'spring' };

export type Forecast = {
  result: ForecastResult;
  /** 1週の学習時間が仮の値（週3時間）か。画面に「仮」と出す */
  provisional: boolean;
  /** 本線の目安のうち、終えた割合（0〜1。ペースの帯に使う） */
  doneRatio: number;
  /** 計算に使った値（テストと説明のため） */
  k: number;
  weekly: number;
};

/**
 * 残りの目安（分）: 公開済みで未クリアのステップの minutes ＋ 手元課題の未クリアの段階 ＋ 未公開の章の plannedMinutes。
 * withOptional が false なら、おかわり（optional）を除く
 */
export function remainingMinutes(
  input: Pick<ForecastInput, 'chapters' | 'progress' | 'projectStages'>,
  withOptional: boolean,
): { remaining: number; total: number } {
  const cleared = new Set(
    input.progress.filter((p) => p.status === 'cleared').map((p) => p.stepId),
  );
  let remaining = 0;
  let total = 0;
  for (const ch of input.chapters) {
    if (ch.steps.length === 0) {
      remaining += ch.plannedMinutes;
      total += ch.plannedMinutes;
      continue;
    }
    for (const s of ch.steps) {
      if (s.optional && !withOptional) continue;
      total += s.minutes;
      if (!cleared.has(s.id)) remaining += s.minutes;
    }
  }
  for (const st of input.projectStages) {
    total += st.minutes;
    if (!cleared.has(st.stepId)) remaining += st.minutes;
  }
  return { remaining, total };
}

/**
 * 実際の倍率 k = クリア済みステップの activeSeconds/60 の合計 ÷ その minutes の合計（0.7〜2.5）。
 * 学習時間を記録する前（フェーズ4b より前）のクリアは activeSeconds が 0 なので数えない。
 * 数えられるものが10ステップ未満なら 1.5
 */
export function actualRatio(
  chapters: GeneratedChapter[],
  progress: ForecastInput['progress'],
): number {
  const minutes = new Map(chapters.flatMap((ch) => ch.steps).map((s) => [s.id, s.minutes]));
  let spent = 0;
  let planned = 0;
  let count = 0;
  for (const p of progress) {
    const m = minutes.get(p.stepId);
    if (p.status !== 'cleared' || m === undefined || p.activeSeconds <= 0) continue;
    spent += p.activeSeconds / 60;
    planned += m;
    count++;
  }
  if (count < MIN_CLEARED_FOR_K || planned === 0) return DEFAULT_K;
  return Math.min(2.5, Math.max(0.7, spent / planned));
}

/**
 * 1週の学習時間 P（分）: 今週を除く直近4週のうち、使い始めた週より後で、休みでなく、学習時間が0分でない週の合計の平均。
 * そういう週が2つ未満なら 180（仮）。下限 30。
 * 「使い始めた週」は meta.app.createdAt の週と、最初の学習時間の記録の週の遅いほう
 * （学習時間の記録はフェーズ4b から。それより前の週を0分と数えないため）。
 * 使い始めた週は途中からなので数えない。0分の週（空けた週）も休みと同じく数えない
 * （1日だけの最初の週や、空けた週で見込みが急に悪くならないように）
 */
export function weeklyMinutes(
  input: Pick<ForecastInput, 'sessions' | 'restWeeks' | 'createdAt' | 'now'>,
): { weekly: number; provisional: boolean } {
  const thisWeek = weekOf(input.now);
  const firstSession = input.sessions.reduce<string | null>(
    (min, s) => (min === null || s.weekStart < min ? s.weekStart : min),
    null,
  );
  if (firstSession === null) return { weekly: DEFAULT_WEEKLY, provisional: true };
  const created = input.createdAt ? weekOfIso(input.createdAt) : firstSession;
  const since = created > firstSession ? created : firstSession;
  const rest = new Set(input.restWeeks.map((r) => r.weekStart));
  const seconds = new Map<string, number>();
  for (const s of input.sessions) {
    seconds.set(s.weekStart, (seconds.get(s.weekStart) ?? 0) + s.activeSeconds);
  }
  const weeks: number[] = [];
  for (let i = 1; i <= 4; i++) {
    const w = addDaysToDate(thisWeek, -7 * i);
    const minutes = (seconds.get(w) ?? 0) / 60;
    if (w <= since || rest.has(w) || minutes <= 0) continue;
    weeks.push(minutes);
  }
  if (weeks.length < 2) return { weekly: DEFAULT_WEEKLY, provisional: true };
  const avg = weeks.reduce((a, b) => a + b, 0) / weeks.length;
  return { weekly: Math.max(MIN_WEEKLY, avg), provisional: false };
}

/** 今週から数えて、休みの週を飛ばしながら weeks 週目の日曜日 */
export function finishDate(now: Date, weeks: number, restWeeks: { weekStart: string }[]): string {
  const rest = new Set(restWeeks.map((r) => r.weekStart));
  let w = weekOf(now);
  let count = 0;
  // 休みの週が続いても必ず終わるように、上限を置く（10年）
  for (let i = 0; i < 520; i++) {
    if (!rest.has(w)) {
      count++;
      if (count >= weeks) break;
    }
    w = addDaysToDate(w, 7);
  }
  return addDaysToDate(w, 6);
}

export function forecast(input: ForecastInput): Forecast {
  const k = actualRatio(input.chapters, input.progress);
  const { weekly, provisional } = weeklyMinutes(input);
  const all = remainingMinutes(input, true);
  const doneRatio = all.total === 0 ? 1 : 1 - all.remaining / all.total;
  const base = { provisional, doneRatio, k, weekly };
  if (all.remaining === 0) return { ...base, result: { kind: 'done' } };

  const dateFor = (remaining: number) =>
    finishDate(input.now, Math.max(1, Math.ceil((remaining * k) / weekly)), input.restWeeks);
  const required = remainingMinutes(input, false);
  const date = dateFor(input.shortcut ? required.remaining : all.remaining);
  if (date <= GOAL_DATE) return { ...base, result: { kind: 'date', date } };

  // 2/28 を超えるときは日付を出さず、おかわりを除いて計算し直す（超えたことは知らせない）
  const deferred = dateFor(required.remaining);
  if (deferred <= GOAL_DATE) {
    return { ...base, result: { kind: 'deferred-date', date: deferred } };
  }
  if (deferred <= SPARE_END) {
    return { ...base, result: { kind: 'deferred-month', month: Number(deferred.slice(5, 7)) } };
  }
  return { ...base, result: { kind: 'spring' } };
}

/** 「◯月◯日」 */
function monthDay(date: string): string {
  return `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日`;
}

/** ホームの「ペース」の文（設計書 9-7）。shortcut は近道ルート（おかわりを後回しにしている。F-FC-2） */
export function forecastText(result: ForecastResult, shortcut = false): string {
  if (shortcut && result.kind !== 'done') {
    const when =
      result.kind === 'date' || result.kind === 'deferred-date'
        ? `${monthDay(result.date)}ごろ（3月は予備）`
        : result.kind === 'deferred-month'
          ? `${result.month}月ごろ`
          : '春ごろ';
    return `おかわりを後回しにして ${when}`;
  }
  switch (result.kind) {
    case 'done':
      return '本線は全部終わりました';
    case 'date':
      return `このままなら ${monthDay(result.date)}ごろ（3月は予備）`;
    case 'deferred-date':
      return `おかわりを後回しにすると ${monthDay(result.date)}ごろ（3月は予備）`;
    case 'deferred-month':
      return `おかわりを後回しにすると ${result.month}月ごろ`;
    case 'spring':
      return 'おかわりを後回しにすると 春ごろ';
  }
}
