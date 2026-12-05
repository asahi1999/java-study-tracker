// レベルと「次まで ◯ステップ」（設計書 9-2）。progress から毎回計算する
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';

import { useServices } from '@/app/services';
import { v2db } from '@/db/v2/database';
import { type LevelInfo, levelInfo } from '@/domain/progress/level';
import { courseSteps } from '@/domain/progress/nextStep';

export function useLevel(): LevelInfo | null {
  const { content } = useServices();
  const progress = useLiveQuery(() => v2db.progress.toArray(), []);
  const steps = useMemo(() => courseSteps(content.course), [content.course]);
  return useMemo(() => (progress ? levelInfo(steps, progress) : null), [steps, progress]);
}
