// 週ごとの学習時間（設計書 9-8、F-LOG-1）と「今週は休む」（9-6、F-REST-1）。週は月曜はじまり
import { addDaysToDate, startOfWeekMonday, toDateString } from '../../lib/date.ts';

type SessionLike = { weekStart: string; activeSeconds: number };
type ClearedLike = { status: string; clearedAt: string | null };

/** ISO の日時が入る週の月曜日（端末の時刻） */
export function weekOfIso(iso: string): string {
  return startOfWeekMonday(toDateString(new Date(iso)));
}

/** 今日（Date）が入る週の月曜日 */
export function weekOf(now: Date): string {
  return startOfWeekMonday(toDateString(now));
}

/** 週ごとの学習時間（秒） */
export function secondsByWeek(sessions: SessionLike[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of sessions) out.set(s.weekStart, (out.get(s.weekStart) ?? 0) + s.activeSeconds);
  return out;
}

export type JournalWeek = {
  weekStart: string;
  weekEnd: string;
  minutes: number;
  cleared: number;
  rest: boolean;
};

/**
 * 記録の画面の週（新しい週が上）。学習時間が1分以上の週と、休みにした週を並べる（0分の週は並べない）。
 * 学習時間の記録を始める前（フェーズ4b より前）のクリアがある週も並べる（その週の時間は 0 分と出す）
 */
export function journalWeeks(
  sessions: SessionLike[],
  restWeeks: { weekStart: string }[],
  progress: ClearedLike[],
): JournalWeek[] {
  const seconds = secondsByWeek(sessions);
  const cleared = new Map<string, number>();
  for (const p of progress) {
    if (p.status !== 'cleared' || !p.clearedAt) continue;
    const w = weekOfIso(p.clearedAt);
    cleared.set(w, (cleared.get(w) ?? 0) + 1);
  }
  const rest = new Set(restWeeks.map((r) => r.weekStart));
  const weeks = new Set([...seconds.keys(), ...cleared.keys(), ...rest]);
  return [...weeks]
    .map((weekStart) => ({
      weekStart,
      weekEnd: addDaysToDate(weekStart, 6),
      minutes: Math.floor((seconds.get(weekStart) ?? 0) / 60),
      cleared: cleared.get(weekStart) ?? 0,
      rest: rest.has(weekStart),
    }))
    .filter((w) => w.minutes >= 1 || w.rest || w.cleared > 0)
    .sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1));
}
