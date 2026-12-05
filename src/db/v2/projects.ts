// 手元課題の記録（F-PROJ-3・4、設計書 9-8）。段階は progress の 'p02.walls' の行（kind: project-stage）
import type { ProjectStageSummary, ProjectSummary } from '@/content/schema';
import { weekOfIso } from '@/domain/progress/week';
import { toDateString } from '@/lib/date';

import { v2db } from './database';
import { emptyProgress, recordAttempt } from './progress';
import type { AttemptResult } from './types';

/** 手元課題の画面に出す、かかった時間の上限・下限（分。9-8） */
export const LOCAL_MINUTES_MAX = 600;
export const LOCAL_DEFAULT_CAP = 120;

export function stageRef(project: ProjectSummary, stage: ProjectStageSummary) {
  return { id: stage.stepId, chapter: project.chapter, type: 'project' as const, rev: project.rev };
}

/** 「VS Code で始める」を押した時刻を残す（progress.localStartedAt） */
export async function startLocal(
  project: ProjectSummary,
  stage: ProjectStageSummary,
  now: string,
): Promise<void> {
  await v2db.transaction('rw', v2db.progress, async () => {
    const ref = stageRef(project, stage);
    const current = (await v2db.progress.get(ref.id)) ?? emptyProgress(ref);
    await v2db.progress.put({
      ...current,
      firstOpenedAt: current.firstOpenedAt ?? now,
      lastOpenedAt: now,
      localStartedAt: now,
    });
  });
}

/** 貼るときの、かかった時間の初期値（分）: min(今 − 始めた時刻, 120)。押していなければ段階の目安 */
export function defaultLocalMinutes(
  localStartedAt: string | null,
  stageMinutes: number,
  now: Date,
): number {
  if (!localStartedAt) return stageMinutes;
  const minutes = Math.round((now.getTime() - new Date(localStartedAt).getTime()) / 60_000);
  return Math.min(Math.max(minutes, 1), LOCAL_DEFAULT_CAP);
}

export type ProjectRecordInput = {
  /** 段階1から続けて通った数 */
  passed: number;
  /** 結果の種類（通らなかった段階の記録に使う。全部通ったときは使わない） */
  failResult: AttemptResult;
  errorIds?: string[];
  /** かかった時間（分）。0 なら学習時間を記録しない */
  minutes: number;
};

export type ProjectRecorded = {
  /** この貼り付けで初めてクリアになった段階 */
  newlyCleared: ProjectStageSummary[];
  /** 学習時間を付けた段階（貼る前の最初の未クリアの段階） */
  workedStage: ProjectStageSummary | null;
};

/**
 * 貼った結果を記録する。段階 1〜passed をクリアに（初めてのときだけ点が付く）、
 * 次の段階に失敗の試行を残す。かかった時間は kind: 'local' のセッションと、取り組んだ段階の activeSeconds に足す
 */
export async function recordProjectResult(
  project: ProjectSummary,
  input: ProjectRecordInput,
  now: Date,
): Promise<ProjectRecorded> {
  const nowIso = now.toISOString();
  const before = await v2db.progress.bulkGet(project.stages.map((s) => s.stepId));
  const wasCleared = new Set(
    before.filter((p) => p?.status === 'cleared').map((p) => p?.stepId ?? ''),
  );
  const workedStage = project.stages.find((s) => !wasCleared.has(s.stepId)) ?? null;
  const newlyCleared: ProjectStageSummary[] = [];
  for (const stage of project.stages) {
    if (stage.n <= input.passed) {
      if (wasCleared.has(stage.stepId)) continue;
      const r = await recordAttempt(
        stageRef(project, stage),
        { result: 'pass', passed: 1, total: 1, where: 'local', durationMs: null },
        nowIso,
      );
      if (r.firstClear) newlyCleared.push(stage);
    } else if (stage.n === input.passed + 1) {
      await recordAttempt(
        stageRef(project, stage),
        {
          result: input.failResult,
          passed: 0,
          total: 1,
          where: 'local',
          durationMs: null,
          errorIds: input.errorIds ?? [],
        },
        nowIso,
      );
    }
  }
  const target = workedStage ?? project.stages[project.stages.length - 1];
  if (input.minutes > 0 && target) {
    const seconds = Math.round(input.minutes * 60);
    const startedAt = new Date(now.getTime() - seconds * 1000).toISOString();
    await v2db.transaction('rw', v2db.sessions, v2db.progress, async () => {
      await v2db.sessions.put({
        id: crypto.randomUUID(),
        kind: 'local',
        startedAt,
        endedAt: nowIso,
        activeSeconds: seconds,
        day: toDateString(new Date(startedAt)),
        weekStart: weekOfIso(startedAt),
        stepId: target.stepId,
      });
      const p = await v2db.progress.get(target.stepId);
      if (p)
        await v2db.progress.put({
          ...p,
          activeSeconds: p.activeSeconds + seconds,
          localStartedAt: null,
        });
    });
  }
  return { newlyCleared, workedStage };
}
