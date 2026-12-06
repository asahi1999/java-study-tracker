import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { getMeta } from '@/db/v2/meta';
import { emptyProgress } from '@/db/v2/progress';
import type { MetaApp } from '@/db/v2/types';
import { reflectionStats, shouldReflect } from '@/domain/progress/reflection';

import { renderApp } from '../../../tests/renderApp';

const app = (createdAt: string): MetaApp => ({
  key: 'app',
  createdAt,
  lastActiveAt: createdAt,
  lastContentVersion: 'x',
});

describe('振り返り（F-REFLECT-1）', () => {
  it('使い始めて14日目から（13日目は出さない）。一度答えたら出さない', () => {
    const now = new Date('2026-12-15T09:00:00');
    expect(shouldReflect('2026-12-01T23:00:00', undefined, now)).toBe(true);
    expect(shouldReflect('2026-12-02T00:00:00', undefined, now)).toBe(false);
    expect(shouldReflect(undefined, undefined, now)).toBe(false);
    const done = { key: 'reflection' as const, doneAt: '', text: null };
    expect(shouldReflect('2026-11-01T00:00:00', done, now)).toBe(false);
    expect(
      reflectionStats(
        [{ day: '2026-12-01' }, { day: '2026-12-01' }, { day: '2026-12-03' }],
        [{ status: 'cleared' }, { status: 'trying' }, { status: 'cleared' }],
      ),
    ).toEqual({ days: 2, cleared: 2 });
  });

  it('ホームに1回だけ出し、1行を残すと「記録」で見られる。責める語は出さない', async () => {
    await v2db.meta.put(app('2026-11-15T10:00:00.000Z'));
    await v2db.progress.put({
      ...emptyProgress({ id: 'ch00.sample-card', chapter: 0, type: 'card' }),
      status: 'cleared',
      clearedAt: '2026-11-16T10:00:00.000Z',
      points: 1,
    });
    const first = await renderApp('/');
    const card = await screen.findByRole('region', { name: '2週間のふり返り' });
    // 数えるのは学習時間を記録した日（開いただけの日は数えない。見出しもそう書く。最終レビュー L3）
    expect(within(card).getByText('学習時間を記録した日').nextSibling).toHaveTextContent('0 日');
    expect(card.textContent).not.toMatch(/遅れ|少な|サボ|目標|連続/);
    const box = within(card).getByRole('textbox');
    await first.user.type(box, '画面が細かかった');
    expect(box).toHaveValue('画面が細かかった');
    await first.user.click(within(card).getByRole('button', { name: '残す' }));
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: '2週間のふり返り' })).not.toBeInTheDocument(),
    );
    expect(await getMeta('reflection')).toMatchObject({ text: '画面が細かかった' });
    first.unmount();

    await renderApp('/journal');
    expect(await screen.findByText('画面が細かかった')).toBeInTheDocument();
  });

  it('次の1ステップが遅れて出ても、入力中の1行からフォーカスを奪わない（並列のテストで落ちた原因）', async () => {
    await v2db.meta.put(app('2026-11-15T10:00:00.000Z'));
    // 章の中身の読み込みを止めておき、振り返りに入力し始めてから読み込ませる（負荷が高いときの順番）
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const { user } = await renderApp('/', undefined, (c) => ({
      ...c,
      loadChapter: async (id) => {
        await gate;
        return c.loadChapter(id);
      },
    }));
    const card = await screen.findByRole('region', { name: '2週間のふり返り' });
    const box = within(card).getByRole('textbox');
    await user.type(box, '画面が');
    release();
    expect(await screen.findByRole('link', { name: /つづける/ })).toBeInTheDocument();
    expect(box).toHaveFocus();
    await user.keyboard('細かかった');
    expect(box).toHaveValue('画面が細かかった');
  });

  it('閉じても二度と出さない（何も残さない）', async () => {
    await v2db.meta.put(app('2026-11-01T10:00:00.000Z'));
    const { user } = await renderApp('/');
    const card = await screen.findByRole('region', { name: '2週間のふり返り' });
    await user.click(within(card).getByRole('button', { name: '閉じる（もう出しません）' }));
    await waitFor(async () => expect(await getMeta('reflection')).toMatchObject({ text: null }));
    expect(screen.queryByRole('region', { name: '2週間のふり返り' })).not.toBeInTheDocument();
  });

  it('使い始めて14日より前は出さない', async () => {
    await v2db.meta.put(app('2026-11-20T10:00:00.000Z'));
    await renderApp('/');
    await screen.findByRole('region', { name: 'ペース' });
    expect(screen.queryByRole('region', { name: '2週間のふり返り' })).not.toBeInTheDocument();
  });
});
