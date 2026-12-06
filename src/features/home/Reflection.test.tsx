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
    expect(within(card).getByText('0 日')).toBeInTheDocument();
    expect(card.textContent).not.toMatch(/遅れ|少な|サボ|目標|連続/);
    await first.user.type(within(card).getByRole('textbox'), '画面が細かかった');
    await first.user.click(within(card).getByRole('button', { name: '残す' }));
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: '2週間のふり返り' })).not.toBeInTheDocument(),
    );
    expect(await getMeta('reflection')).toMatchObject({ text: '画面が細かかった' });
    first.unmount();

    await renderApp('/journal');
    expect(await screen.findByText('画面が細かかった')).toBeInTheDocument();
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
