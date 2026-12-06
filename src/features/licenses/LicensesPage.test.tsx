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
          new Response(
            url.endsWith('licenses.md')
              ? 'react の著作権表示の見本'
              : url.includes('jq-shim')
                ? url.endsWith('SOURCE.md')
                  ? '# 直したことの見本'
                  : '# jq-shim の告知の見本'
                : url.endsWith('SOURCE.md')
                  ? '# 取得元の見本'
                  : '# 告知の見本',
            { status: 200 },
          ),
      ),
    );
    const { user } = await renderApp('/licenses');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'ライセンス' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Apache License 2.0')).toHaveLength(2);
    // このアプリ自身は MIT License（同梱の teavm-javac などとは別）
    expect(screen.getByRole('heading', { name: 'このアプリ' })).toBeInTheDocument();
    expect(
      screen.getByText(/MIT License\s*です（Copyright \(c\) 2026 asahi1999）/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', {
        name: 'https://github.com/asahi1999/java-study-tracker/blob/main/LICENSE',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^jq-shim（/)).toBeInTheDocument();
    expect(
      screen.getByText('GNU General Public License v2 with the Classpath Exception'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'https://github.com/openjdk/jdk25u' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: '告知の見本' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: '取得元の見本' })).toBeInTheDocument();
    // jq-shim は直したもの
    expect(await screen.findByRole('heading', { name: '直したことの見本' })).toBeInTheDocument();
    expect(screen.getByText(/teavm-javac\s*の配布物は直していません/)).toBeInTheDocument();
    // アプリに入れているライブラリのライセンスは、開いたときに licenses.md を読む
    await user.click(screen.getByText('全文を開く（長い）'));
    expect(await screen.findByText('react の著作権表示の見本')).toBeInTheDocument();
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
