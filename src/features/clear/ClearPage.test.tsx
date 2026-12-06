import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { clearCode } from '@/domain/project/clearCode';

import { withProject } from '../../../tests/projectFixture';
import { renderApp } from '../../../tests/renderApp';

describe('クリアの受け取り（#/clear/<コード>。F-PROJ-6）', () => {
  it('手元課題の画面に移り、クリアコードを入れておく。［記録する］で記録する', async () => {
    const code = clearCode('p01', 1, 2, 1);
    const { user } = await renderApp(`/clear/${code}`, undefined, withProject());
    expect(
      await screen.findByRole('heading', { level: 1, name: '手元課題 p01 見本の課題' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /結果を貼る/ })).toHaveValue(code);
    expect(screen.getByText(/Check\.java の URL から開きました/)).toBeInTheDocument();
    // 開いただけでは記録しない（かかった時間を確かめてから）
    expect(await v2db.progress.get('p01.one')).toBeUndefined();
    await user.click(screen.getByRole('button', { name: '記録する' }));
    await waitFor(async () => expect((await v2db.progress.get('p01.one'))?.status).toBe('cleared'));
  });

  it('URL のエスケープ（%2F）も読む', async () => {
    const code = clearCode('p01', 2, 2, 1);
    await renderApp(`/clear/${encodeURIComponent(code)}`, undefined, withProject());
    expect(await screen.findByRole('textbox', { name: /結果を貼る/ })).toHaveValue(code);
  });

  it.each([
    ['/clear/hello', /クリアコード（JQ1- で始まる文字）が見つかりません/],
    [`/clear/${clearCode('p07', 1, 2, 1)}`, /手元課題 p07 は、この版のアプリにはありません/],
    ['/clear/JQ1-p01-1/2-ZZZZ', /確認用の文字が合いません/],
    [`/clear/${clearCode('p01', 0, 2, 1)}`, /通った段階がまだありません/],
  ])('読めないとき（%s）は理由と入口を出し、記録しない', async (path, message) => {
    await renderApp(path, undefined, withProject());
    expect(
      await screen.findByRole('heading', { name: 'クリアコードを読めませんでした' }),
    ).toBeInTheDocument();
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(await v2db.progress.count()).toBe(0);
  });
});
