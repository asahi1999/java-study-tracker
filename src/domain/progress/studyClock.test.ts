import { describe, expect, it } from 'vitest';

import { IDLE_LIMIT_MS, isCounting, needsNewSession, NEW_SESSION_AFTER_MS } from './studyClock.ts';

describe('学習時間を数える条件（設計書 9-8）', () => {
  it('画面が見えていて、最後の操作から5分以内だけ数える', () => {
    expect(isCounting(true, 0, IDLE_LIMIT_MS)).toBe(true);
    expect(isCounting(true, 0, IDLE_LIMIT_MS + 1)).toBe(false);
    expect(isCounting(false, 0, 1000)).toBe(false);
  });

  it('最後に数えてから30分以上たったら新しいセッション', () => {
    expect(needsNewSession(null, 0)).toBe(true);
    expect(needsNewSession(0, NEW_SESSION_AFTER_MS - 1)).toBe(false);
    expect(needsNewSession(0, NEW_SESSION_AFTER_MS)).toBe(true);
  });
});
