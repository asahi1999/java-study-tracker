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
    // 学習時間の記録まで終わってから次のテストへ
    expect(await screen.findByText(/をクリアしました/)).toBeInTheDocument();
  });

  it('記録したら貼る欄と URL の state からクリアコードを消し、二重に記録しない（最終レビュー M2）', async () => {
    const code = clearCode('p01', 1, 2, 1);
    const { user, unmount } = await renderApp(`/clear/${code}`, undefined, withProject());
    const box = await screen.findByRole('textbox', { name: /結果を貼る/ });
    expect(box).toHaveValue(code);
    await user.click(screen.getByRole('button', { name: '記録する' }));
    expect(await screen.findByText(/をクリアしました/)).toBeInTheDocument();
    expect(box).toHaveValue('');
    // 「URL から開きました」は location.state から出しているので、消えれば state も消えている
    // （ルーターの移動は描画を後回しにすることがあるので待つ）
    await waitFor(() =>
      expect(screen.queryByText(/Check\.java の URL から開きました/)).not.toBeInTheDocument(),
    );
    expect(await v2db.sessions.count()).toBe(1);

    // もう一度押しても記録しない（欄が空）
    await user.click(screen.getByRole('button', { name: '記録する' }));
    expect(await v2db.sessions.count()).toBe(1);
    unmount();

    // 開き直したとき（state の無い同じ URL）も欄は空
    await renderApp('/project/p01?stage=1', undefined, withProject());
    expect(await screen.findByRole('textbox', { name: /結果を貼る/ })).toHaveValue('');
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
