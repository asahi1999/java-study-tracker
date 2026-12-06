// 振り返り（後続 F-REFLECT-1）。使い始めて14日後に1回だけ出す。責めない・比べない（数字は事実だけ）
import type { MetaReflection } from '../../db/v2/types.ts';
import { diffInDays, toDateString } from '../../lib/date.ts';

export const REFLECT_AFTER_DAYS = 14;

/** 出すか: 使い始めた日（meta.app.createdAt）から14日以上たち、まだ一度も答えて・閉じていない */
export function shouldReflect(
  createdAt: string | undefined,
  reflection: MetaReflection | undefined,
  now: Date,
): boolean {
  if (!createdAt || reflection) return false;
  return diffInDays(toDateString(now), toDateString(new Date(createdAt))) >= REFLECT_AFTER_DAYS;
}

/** 学習時間を記録した日の数（開いただけの日は数えない）と、クリアしたステップの数 */
export function reflectionStats(
  sessions: { day: string }[],
  progress: { status: string }[],
): { days: number; cleared: number } {
  return {
    days: new Set(sessions.map((s) => s.day)).size,
    cleared: progress.filter((p) => p.status === 'cleared').length,
  };
}
