// 学習時間を数える条件（設計書 9-8、F-LOG-1）。画面が見えていて、最後の操作から5分以内の間だけ数える
/** 最後の操作（キー入力・ポインター・エディタの変更）からこの時間を過ぎたら数えない */
export const IDLE_LIMIT_MS = 5 * 60_000;
/** 最後に数えてからこの時間を過ぎたら、次は新しいセッション（画面が隠れて30分以上など） */
export const NEW_SESSION_AFTER_MS = 30 * 60_000;
/** この秒数ごとに sessions を書く（画面が隠れたときも書く） */
export const FLUSH_EVERY_SECONDS = 30;

export function isCounting(visible: boolean, lastInputMs: number, nowMs: number): boolean {
  return visible && nowMs - lastInputMs <= IDLE_LIMIT_MS;
}

export function needsNewSession(lastCountedMs: number | null, nowMs: number): boolean {
  return lastCountedMs === null || nowMs - lastCountedMs >= NEW_SESSION_AFTER_MS;
}
