import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import type { MetaMigration } from '@/db/v2/types';

import { renderApp } from '../../../tests/renderApp';

describe('ナビ（05-visual-design.md 7-10）', () => {
  it('上の帯に 地図・作品・図鑑・記録・設定。いまの画面は aria-current', async () => {
    const { user } = await renderApp('/map');
    const nav = await screen.findByRole('navigation', { name: 'メイン' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['地図', '作品', '図鑑', '記録', '設定']);
    expect(within(nav).getByRole('link', { name: '地図' })).toHaveAttribute('aria-current', 'page');
    await user.click(within(nav).getByRole('link', { name: '設定' }));
    expect(await screen.findByRole('heading', { level: 1, name: '設定' })).toBeInTheDocument();
    const bottom = screen.getByRole('navigation', { name: 'メイン（下）' });
    expect(within(bottom).getByRole('link', { name: '設定' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});

describe('レベル表示（05-visual-design.md 7-9）', () => {
  it('上の帯の右に「レベル N。次のレベルまであと ◯ ステップ」', async () => {
    await renderApp('/map');
    // 見本の教材: カード1・予想2・予想2・穴埋め3 で 8点、次の修理3 で 11点（L2 = 10点）→ 5 ステップ
    expect(
      await screen.findByRole('group', { name: 'レベル 1。次のレベルまであと 5 ステップ' }),
    ).toBeInTheDocument();
  });
});

describe('移行に失敗したときの帯（設計書 3-3）', () => {
  it('ホームの一番上に出て、閉じたらその起動の間は出さない', async () => {
    const failed: MetaMigration = {
      key: 'migration',
      status: 'failed',
      at: 't',
      error: 'x',
      hasLegacy: false,
    };
    await v2db.meta.put(failed);
    const { user } = await renderApp('/');
    expect(
      await screen.findByRole('heading', { name: 'v1 の記録を読み込めませんでした' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'v1 のデータを JSON で書き出す' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '詳しく（設定）' })).toHaveAttribute(
      'href',
      '/settings',
    );
    await user.click(screen.getByRole('button', { name: 'この帯を閉じる' }));
    expect(
      screen.queryByRole('heading', { name: 'v1 の記録を読み込めませんでした' }),
    ).not.toBeInTheDocument();
  });
});
