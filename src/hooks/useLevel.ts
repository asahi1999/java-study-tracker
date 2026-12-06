// レベルと「次まで ◯ステップ」（設計書 9-2）。progress と解き直しの点から毎回計算する
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';

import { useServices } from '@/app/services';
import { v2db } from '@/db/v2/database';
import { getMeta } from '@/db/v2/meta';
import { type LevelInfo, levelInfo } from '@/domain/progress/level';
import { courseSteps } from '@/domain/progress/nextStep';

export function useLevel(): LevelInfo | null {
  const { content } = useServices();
  const data = useLiveQuery(
    async () => ({
      progress: await v2db.progress.toArray(),
      reviewPoints: (await getMeta('reviewPoints'))?.total ?? 0,
      shortcut: (await getMeta('shortcut'))?.enabled ?? false,
    }),
    [],
  );
  const steps = useMemo(() => courseSteps(content.course), [content.course]);
  return useMemo(
    () => (data ? levelInfo(steps, data.progress, data.reviewPoints, data.shortcut) : null),
    [steps, data],
  );
}
