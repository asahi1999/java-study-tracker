import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderApp } from '../../../tests/renderApp';

describe('ライセンス（F-SET-3）', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('同梱しているものとライセンス・ソースへのリンク、告知の本文', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async (url: string) =>
          new Response(url.endsWith('SOURCE.md') ? '# 取得元の見本' : '# 告知の見本', {
            status: 200,
          }),
      ),
    );
    await renderApp('/licenses');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'ライセンス' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Apache License 2.0')).toHaveLength(2);
    expect(
      screen.getByText('GNU General Public License v2 with the Classpath Exception'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'https://github.com/openjdk/jdk25u' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: '告知の見本' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: '取得元の見本' })).toBeInTheDocument();
  });

  it('読めないときはリンクを出す', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 })),
    );
    await renderApp('/licenses');
    expect(await screen.findByRole('link', { name: 'THIRD_PARTY_NOTICES.md' })).toBeInTheDocument();
  });
});
