// 学習時間の自動記録（設計書 9-8、F-LOG-1）。画面が見えていて、最後の操作から5分以内の間だけ1秒ずつ数える。
// 30秒ごとと、画面が隠れたときに sessions を書き、開いているステップの progress.activeSeconds にも足す
import { useEffect } from 'react';

import { saveStudyTime } from '@/db/v2/studyTime';
import type { Session } from '@/db/v2/types';
import { FLUSH_EVERY_SECONDS, isCounting, needsNewSession } from '@/domain/progress/studyClock';
import { weekOfIso } from '@/domain/progress/week';
import { toDateString } from '@/lib/date';
import { useSessionStore } from '@/stores/sessionStore';

export function useStudyClock(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    let session: Session | null = null;
    let lastInput = Date.now();
    let lastCounted: number | null = null;
    let unsaved = 0;
    let stepSeconds = new Map<string, number>();
    let writing = Promise.resolve();

    const flush = () => {
      if (!session || unsaved === 0) return;
      const snapshot = { ...session };
      const steps = stepSeconds;
      stepSeconds = new Map();
      unsaved = 0;
      // 書き込みは順番に（同じセッションの古い合計で上書きしないように）
      writing = writing.then(() => saveStudyTime(snapshot, steps)).catch(() => {});
    };

    const tick = () => {
      const now = Date.now();
      if (!isCounting(document.visibilityState === 'visible', lastInput, now)) return;
      if (needsNewSession(lastCounted, now)) {
        flush();
        const startedAt = new Date(now).toISOString();
        session = {
          id: crypto.randomUUID(),
          kind: 'app',
          startedAt,
          endedAt: startedAt,
          activeSeconds: 0,
          day: toDateString(new Date(now)),
          weekStart: weekOfIso(startedAt),
          stepId: null,
        };
      }
      if (!session) return;
      lastCounted = now;
      session.activeSeconds += 1;
      session.endedAt = new Date(now).toISOString();
      const stepId = useSessionStore.getState().openStepId;
      if (stepId) stepSeconds.set(stepId, (stepSeconds.get(stepId) ?? 0) + 1);
      unsaved += 1;
      if (unsaved >= FLUSH_EVERY_SECONDS) flush();
    };

    const onInput = () => {
      lastInput = Date.now();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
      else lastInput = Date.now();
    };

    const timer = window.setInterval(tick, 1000);
    window.addEventListener('keydown', onInput, true);
    window.addEventListener('pointerdown', onInput, true);
    window.addEventListener('input', onInput, true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onInput, true);
      window.removeEventListener('pointerdown', onInput, true);
      window.removeEventListener('input', onInput, true);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [enabled]);
}
