import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { emptyProgress } from '@/db/v2/progress';
import { createFakeRunner, passedResult } from '@/runtime/java/fakeRunner';
import { useToastStore } from '@/stores/toastStore';

import { renderApp } from '../../../tests/renderApp';

describe('クリアの報酬（設計書 9-2・9-3、05-visual-design.md 7-9）', () => {
  it('初めてのクリアで技カードの銅を手に入れ、レベルが上がったときだけ「Lv 1 → 2」', async () => {
    // 9点持っている（あと1点で Lv 2）
    await v2db.progress.put({
      ...emptyProgress({ id: 'old.step', chapter: 0, type: 'fill' }),
      status: 'cleared',
      clearedAt: '2026-11-01T10:00:00.000Z',
      points: 9,
    });
    const { user } = await renderApp('/step/ch00.sample-fill');
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    const clear = await screen.findByRole('region', { name: 'ステップクリア' });
    expect(await within(clear).findByText('Lv 1 → 2')).toBeInTheDocument();
    expect(within(clear).getByRole('link', { name: 'println（銅）' })).toHaveAttribute(
      'href',
      '/dex',
    );
    expect(await v2db.cards.get('println')).toMatchObject({ rank: 'bronze' });

    // 2回目の実行では、もう出さない
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    await waitFor(async () => expect(await v2db.attempts.count()).toBe(2));
    await waitFor(() =>
      expect(
        within(screen.getByRole('region', { name: 'ステップクリア' })).queryByText('Lv 1 → 2'),
      ).toBeNull(),
    );
  });

  it('作品に飾る問題は、初めてクリアしたときの自分のコードと出力を残す', async () => {
    const runner = createFakeRunner({ respond: (job) => passedResult(job, '#.#\n') });
    const { user } = await renderApp('/step/ch00.sample-draw', runner);
    await screen.findByRole('heading', { level: 1, name: '見本の絵' });
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    await screen.findByRole('region', { name: 'ステップクリア' });
    await waitFor(async () =>
      expect((await v2db.progress.get('ch00.sample-draw'))?.showcase?.output).toBe('#.#\n'),
    );
    expect(
      Object.values((await v2db.progress.get('ch00.sample-draw'))?.showcase?.code ?? {})[0],
    ).toContain('void main');
  });

  it('初めてのエラーは発見カードとトースト、2回目は「発見済み」のチップ', async () => {
    const runner = createFakeRunner({
      respond: () => ({
        kind: 'compile-error',
        diagnostics: [
          {
            file: 'Main.java',
            line: 3,
            column: 5,
            severity: 'error',
            message: 'unclosed string literal',
            origin: 'learner',
          },
        ],
      }),
    });
    const { user } = await renderApp('/step/ch00.sample-fix', runner);
    await screen.findByRole('heading', { level: 1, name: '見本の修理' });
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    const card = await screen.findByRole('region', { name: /エラー図鑑に新しく発見/ });
    expect(within(card).getByText('unclosed string literal')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: '図鑑で見る' })).toHaveAttribute(
      'href',
      '/dex?tab=errors',
    );
    expect(useToastStore.getState().toasts.map((t) => t.title)).toEqual([
      expect.stringMatching(/^エラー図鑑: 『.+』を発見$/),
    ]);

    await user.click(screen.getByRole('button', { name: /^実行/ }));
    expect(await screen.findByText(/^図鑑 No\.\d\d 発見済み$/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /エラー図鑑に新しく発見/ })).toBeNull();
  });

  it('章の最後の必須のステップをクリアすると、章の完成と作品の版を1回だけ出す（最終レビュー 中-5）', async () => {
    const others = [
      'ch00.sample-card',
      'ch00.sample-predict',
      'ch00.sample-choice',
      'ch00.sample-fill',
      'ch00.sample-fix',
      'ch00.sample-quiz',
      'ch00.sample-local',
    ];
    await v2db.progress.bulkPut(
      others.map((id) => ({
        ...emptyProgress({ id, chapter: 0, type: 'fill' }),
        status: 'cleared' as const,
        clearedAt: '2026-11-01T10:00:00.000Z',
      })),
    );
    const runner = createFakeRunner({ respond: (job) => passedResult(job, '#.#\n') });
    const { user } = await renderApp('/step/ch00.sample-draw', runner);
    await screen.findByRole('heading', { level: 1, name: '見本の絵' });
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    const done = await screen.findByRole('region', { name: /ちいさなダンジョン v0\.0/ });
    expect(within(done).getByText(/第0章 見本の章 完成/)).toBeInTheDocument();
    expect(within(done).getByRole('link', { name: '作品を見る' })).toHaveAttribute(
      'href',
      '/works',
    );

    // 2回目のクリアでは出さない
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    await waitFor(async () => expect(await v2db.attempts.count()).toBe(2));
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: /ちいさなダンジョン v0\.0/ })).toBeNull(),
    );
  });
});
