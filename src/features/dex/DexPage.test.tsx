import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';

import { renderApp } from '../../../tests/renderApp';

describe('図鑑（F-CARD-1・F-DEX-2）', () => {
  it('技カード: 持っているものは名前と銅、まだのものは「?」と章だけ', async () => {
    await v2db.cards.put({
      conceptId: 'print',
      rank: 'bronze',
      bronzeAt: '2026-11-30T10:00:00.000Z',
      silverAt: null,
      goldAt: null,
      lastCorrectAt: '2026-11-30T10:00:00.000Z',
    });
    await renderApp('/dex');
    expect(await screen.findByRole('tab', { name: '技カード (1/3)' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const list = await screen.findByRole('list', { name: '技カードの一覧' });
    expect(within(list).getByText('print')).toBeInTheDocument();
    expect(within(list).getByText('改行せずに出す')).toBeInTheDocument();
    expect(within(list).getAllByLabelText(/まだ持っていない技カード/)).toHaveLength(2);
  });

  it('エラー図鑑: 番号の順。発見・捕獲のチップと、出会ったコード・直したコード', async () => {
    await v2db.dex.put({
      errorId: 'unclosed-string',
      discoveredAt: '2026-11-30T10:00:00.000Z',
      discoveredStepId: 'ch00.sample-fix',
      discoveredExcerpt: '> 3 |     System.out.println("x);',
      capturedAt: '2026-11-30T10:05:00.000Z',
      capturedStepId: 'ch00.sample-fix',
      capturedExcerpt: '> 3 |     System.out.println("x");',
    });
    const { user } = await renderApp('/dex?tab=errors');
    const list = await screen.findByRole('list', { name: 'エラー図鑑の一覧' });
    expect(screen.getByRole('tab', { name: 'エラー図鑑 (1/4)' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(list).getByText('unclosed string literal')).toBeInTheDocument();
    expect(within(list).getByText('捕獲')).toBeInTheDocument();
    expect(within(list).getByText(/発見 11\/30「見本の修理」/)).toBeInTheDocument();
    await user.click(within(list).getByText('直したコード'));
    expect(within(list).getByText(/println\("x"\);/)).toBeVisible();
    // 未発見は「？」と出会いやすい章
    expect(within(list).getAllByText('？').length).toBe(3);
  });
});
