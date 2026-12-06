import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { emptyProgress } from '@/db/v2/progress';

import { renderApp } from '../../../tests/renderApp';

describe('地図（F-MAP-1）', () => {
  it('章ごとにステップのマス（済・いまここ・まだ）を出し、どのマスからでも開ける', async () => {
    await v2db.progress.put({
      stepId: 'ch00.sample-card',
      chapterId: 'ch00',
      kind: 'card',
      status: 'cleared',
      firstOpenedAt: '2026-12-01T09:00:00.000Z',
      lastOpenedAt: '2026-12-01T09:00:00.000Z',
      clearedAt: '2026-12-01T09:00:00.000Z',
      clearedRev: 1,
      attemptCount: 0,
      maxHint: 0,
      activeSeconds: 0,
      points: 1,
      showcase: null,
      localStartedAt: null,
    });
    const { user } = await renderApp('/map');
    expect(await screen.findByRole('heading', { level: 1, name: '地図' })).toBeInTheDocument();
    const ch0 = await screen.findByRole('list', { name: '第0章のステップ' });
    await waitFor(() =>
      expect(
        within(ch0).getByRole('link', { name: /見本の説明カード（説明・済）/ }),
      ).toBeInTheDocument(),
    );
    const current = within(ch0)
      .getAllByRole('link')
      .find((a) => a.getAttribute('aria-current') === 'step');
    expect(current?.getAttribute('aria-label')).toMatch(/いまここ/);
    const nav = screen.getByRole('navigation', { name: 'メイン' });
    expect(within(nav).getByRole('link', { name: '地図' })).toHaveAttribute('aria-current', 'page');

    await user.click(within(ch0).getByRole('link', { name: /見本の穴埋め/ }));
    expect(
      await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' }),
    ).toBeInTheDocument();
  });

  it('飛ばしたマスに印を付け、章の完成までの残りと、飛ばしたステップへの入口を出す（高-1）', async () => {
    const row = (stepId: string, status: 'cleared' | 'trying', at: string) => ({
      ...emptyProgress({ id: stepId, chapter: 0, type: 'predict' }),
      status,
      lastOpenedAt: at,
      clearedAt: status === 'cleared' ? at : null,
    });
    await v2db.progress.bulkPut([
      row('ch00.sample-card', 'cleared', '2026-12-01T09:00:00.000Z'),
      row('ch00.sample-predict', 'trying', '2026-12-01T09:01:00.000Z'),
      row('ch00.sample-choice', 'cleared', '2026-12-01T09:02:00.000Z'),
    ]);
    await renderApp('/map');
    const ch0 = await screen.findByRole('list', { name: '第0章のステップ' });
    await waitFor(() =>
      expect(
        within(ch0).getByRole('link', { name: /見本の予想（予想・まだ・飛ばした）/ }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText(/v0\.0 の完成まで、あと/)).toHaveTextContent(
      'v0.0 の完成まで、あと 6 ステップ',
    );
    expect(
      screen.getByRole('link', { name: '飛ばしたステップ「見本の予想」を開く' }),
    ).toHaveAttribute('href', '/step/ch00.sample-predict');
  });
});
