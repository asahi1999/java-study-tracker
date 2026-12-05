// 学習時間の記録（設計書 9-8）。セッションを書き、開いていたステップの progress.activeSeconds に足す
import { v2db } from './database';
import type { Session } from './types';

/** session は今までの合計で上書きする。stepSeconds は前回書いたあとに増えた分（ステップごと） */
export async function saveStudyTime(
  session: Session,
  stepSeconds: Map<string, number>,
): Promise<void> {
  await v2db.transaction('rw', v2db.sessions, v2db.progress, async () => {
    await v2db.sessions.put(session);
    for (const [stepId, seconds] of stepSeconds) {
      const p = await v2db.progress.get(stepId);
      if (p) await v2db.progress.put({ ...p, activeSeconds: p.activeSeconds + seconds });
    }
  });
}

/** 手元課題などで、かかった時間をまとめて記録する（kind: 'local'。F-PROJ-4。画面はフェーズ5） */
export async function addLocalSession(session: Session): Promise<void> {
  await v2db.sessions.put(session);
}
