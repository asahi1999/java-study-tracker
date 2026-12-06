import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { clearCode } from '@/domain/project/clearCode';

import { SAMPLE_PROJECT, withProject } from '../../../tests/projectFixture';
import { NOW, renderApp } from '../../../tests/renderApp';

describe('手元課題の画面（F-PROJ）', () => {
  it('段階の本文・目標の出力・zip・進め方を出す', async () => {
    await renderApp('/project/p01', undefined, withProject());
    expect(
      await screen.findByRole('heading', { level: 1, name: '手元課題 p01 見本の課題' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '段階1 見本の段階1' })).toBeInTheDocument();
    expect(screen.getByText('見本の段階1の本文。')).toBeInTheDocument();
    expect(screen.getByText('目標の出力')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '全章の zip' }).getAttribute('href')).toMatch(
      /java-quest\/java-quest\.zip$/,
    );
    expect(screen.getByRole('link', { name: '第0章だけの zip' }).getAttribute('href')).toMatch(
      /java-quest\/java-quest-ch00\.zip$/,
    );
    const nav = screen.getByRole('navigation', { name: '段階' });
    expect(
      await within(nav).findByRole('button', { name: /見本の段階1 いまここ/ }),
    ).toHaveAttribute('aria-current', 'step');
  });

  it('VS Code で始める → 時刻を残す。クリアコードを貼ると段階をクリアし、学習時間を記録する', async () => {
    const { user } = await renderApp('/project/p01', undefined, withProject());
    await user.click(await screen.findByRole('button', { name: 'VS Code で始める' }));
    await waitFor(async () =>
      expect((await v2db.progress.get('p01.one'))?.localStartedAt).toBe(NOW.toISOString()),
    );
    await user.type(
      screen.getByRole('textbox', { name: /結果を貼る/ }),
      `クリアコード: ${clearCode('p01', 1, 2, 1)}`,
    );
    await user.click(screen.getByRole('button', { name: '記録する' }));
    expect(
      await screen.findByText(/段階1「見本の段階1」 をクリアしました（レベルの点 \+10）/),
    ).toBeInTheDocument();
    const p = await v2db.progress.get('p01.one');
    expect(p).toMatchObject({ status: 'cleared', points: 10, kind: 'project-stage' });
    const two = await v2db.attempts.where('stepId').equals('p01.two').toArray();
    expect(two).toHaveLength(1);
    expect(two[0]).toMatchObject({ result: 'fail', where: 'local' });
    const sessions = await v2db.sessions.toArray();
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ kind: 'local', stepId: 'p01.one', activeSeconds: 60 });
  });

  it('別の課題・打ち間違いのクリアコードは記録しない', async () => {
    const { user } = await renderApp('/project/p01', undefined, withProject());
    const box = await screen.findByRole('textbox', { name: /結果を貼る/ });
    await user.type(box, clearCode('p02', 1, 3, 1));
    await user.click(screen.getByRole('button', { name: '記録する' }));
    expect(await screen.findByText(/別の課題（p02）の結果のようです/)).toBeInTheDocument();
    await user.clear(box);
    await user.type(box, 'JQ1-p01-1/2-ZZZZ');
    await user.click(screen.getByRole('button', { name: '記録する' }));
    expect(await screen.findByText(/クリアコードが合いません/)).toBeInTheDocument();
    expect(await v2db.progress.get('p01.one')).toBeUndefined();
  });

  it('コンパイルエラーの出力は行と文言を出し、図鑑の発見に使う', async () => {
    const { user } = await renderApp('/project/p01', undefined, withProject());
    const box = await screen.findByRole('textbox', { name: /結果を貼る/ });
    await user.click(box);
    await user.paste(
      "JQ-CHECK 2 p01 rev1 content x\nJQ-COMPILE One.java:3: ';' expected\nクリアコード: なし\n",
    );
    await user.click(screen.getByRole('button', { name: '記録する' }));
    expect(await screen.findByText("One.java 3行目: ';' expected")).toBeInTheDocument();
    const attempts = await v2db.attempts.where('stepId').equals('p01.one').toArray();
    expect(attempts[0]).toMatchObject({ result: 'compile-error' });
  });

  it('段階を選べる（?stage=2）。全部クリアするとまとめを出す', async () => {
    for (const s of SAMPLE_PROJECT.stages) {
      await v2db.progress.put({
        stepId: s.stepId,
        chapterId: 'ch00',
        kind: 'project-stage',
        status: 'cleared',
        firstOpenedAt: null,
        lastOpenedAt: null,
        clearedAt: NOW.toISOString(),
        clearedRev: 1,
        attemptCount: 1,
        maxHint: 0,
        activeSeconds: 0,
        points: 10,
        showcase: null,
        localStartedAt: null,
      });
    }
    await renderApp('/project/p01?stage=2', undefined, withProject());
    expect(await screen.findByRole('heading', { name: '段階2 見本の段階2' })).toBeInTheDocument();
    expect(await screen.findByText('全部の段階をクリアしました')).toBeInTheDocument();
    expect(screen.getByText('見本のまとめ。')).toBeInTheDocument();
  });

  it('無い課題', async () => {
    await renderApp('/project/p99', undefined, withProject());
    expect(
      await screen.findByRole('heading', { name: '手元課題が見つかりません' }),
    ).toBeInTheDocument();
  });

  it('ステップの URL で手元課題の段階を開くと、手元課題の画面に移る', async () => {
    await renderApp('/step/p01.one', undefined, withProject());
    expect(
      await screen.findByRole('heading', { level: 1, name: '手元課題 p01 見本の課題' }),
    ).toBeInTheDocument();
  });
});
