import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { withProject } from '../../../tests/projectFixture';
import { renderApp } from '../../../tests/renderApp';

describe('準備の手順（F-SETUP-1）', () => {
  it('インストール・Dock・手元の準備の3つと、手元の準備の課題へのリンク', async () => {
    await renderApp('/setup', undefined, withProject());
    expect(
      await screen.findByRole('heading', { level: 1, name: '準備の手順' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Chrome でアプリとしてインストール/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '2. Dock に置く' })).toBeInTheDocument();
    expect(screen.getByText(/「オプション」→「Dock に追加」/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /手元の準備/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '手元の準備（p01）を開く' })).toHaveAttribute(
      'href',
      '/project/p01',
    );
  });

  it('（任意）ログインしたときに開く（F-SETUP-2）: Chrome と macOS の手順と、確かめていないこと', async () => {
    await renderApp('/setup', undefined, withProject());
    const section = await screen.findByRole('region', {
      name: '（任意）Mac にログインしたときに開く',
    });
    expect(within(section).getByText('chrome://apps')).toBeInTheDocument();
    expect(within(section).getByText(/「Launch at startup」を選びます/)).toBeInTheDocument();
    expect(within(section).getByText(/「ログイン項目と機能拡張」を押します/)).toBeInTheDocument();
    expect(
      within(section).getByText(/このアプリで動きを確かめたものではありません/),
    ).toBeInTheDocument();
  });
});
