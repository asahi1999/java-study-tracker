import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { v2db } from '@/db/v2/database';
import { emptyProgress } from '@/db/v2/progress';
import { useSessionStore } from '@/stores/sessionStore';

import { useStudyClock } from './useStudyClock';

/** waitFor は setInterval で待つ（ここでは偽物）ので、本物の setTimeout で待ちながら確かめる */
async function eventually(check: () => Promise<void>) {
  for (let i = 0; ; i++) {
    try {
      await check();
      return;
    } catch (e) {
      if (i > 200) throw e;
      await new Promise((r) => setTimeout(r, 20));
    }
  }
}

describe('学習時間の自動記録（設計書 9-8）', () => {
  afterEach(() => vi.useRealTimers());

  it('見えていて操作があれば数え、30秒ごとに書く。5分操作が無ければ数えない', async () => {
    // fake-indexeddb は setTimeout などを使うので、偽にするのは setInterval と Date だけ
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(new Date('2026-12-01T12:00:00'));
    await v2db.progress.put(emptyProgress({ id: 'ch00.a', chapter: 0, type: 'fill' }));
    useSessionStore.getState().setOpenStepId('ch00.a');
    const { unmount } = renderHook(() => useStudyClock(true));

    act(() => vi.advanceTimersByTime(30_000));
    await eventually(async () =>
      expect((await v2db.sessions.toArray()).map((s) => s.activeSeconds)).toEqual([30]),
    );
    expect((await v2db.progress.get('ch00.a'))?.activeSeconds).toBe(30);
    const [session] = await v2db.sessions.toArray();
    expect(session).toMatchObject({ kind: 'app', day: '2026-12-01', weekStart: '2026-11-30' });

    // 5分を超えて操作が無い → それ以降は数えない
    act(() => vi.advanceTimersByTime(10 * 60_000));
    unmount();
    await eventually(async () =>
      expect((await v2db.sessions.toArray())[0]?.activeSeconds).toBe(300),
    );
  });

  it('enabled でなければ何もしない', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const { unmount } = renderHook(() => useStudyClock(false));
    act(() => vi.advanceTimersByTime(60_000));
    unmount();
    expect(await v2db.sessions.count()).toBe(0);
  });
});
