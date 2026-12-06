import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { getMeta } from '@/db/v2/meta';
import { emptyProgress } from '@/db/v2/progress';
import { createFakeRunner, passedResult } from '@/runtime/java/fakeRunner';
import type { RunJob, RunResult } from '@/runtime/java/JavaRunner';

import { renderApp } from '../../../tests/renderApp';

async function seed() {
  const at = '2026-11-20T10:00:00.000Z';
  await v2db.progress.put({
    ...emptyProgress({ id: 'ch00.sample-fill', chapter: 0, type: 'fill' }),
    status: 'cleared',
    clearedAt: at,
    lastOpenedAt: at,
    points: 3,
  });
  await v2db.reviews.put({ stepId: 'ch00.sample-fill', box: 1, due: '2026-11-21', lastAt: at });
  await v2db.cards.put({
    conceptId: 'println',
    rank: 'bronze',
    bronzeAt: at,
    silverAt: null,
    goldAt: null,
    lastCorrectAt: at,
  });
}

function failed(job: RunJob): RunResult {
  const base = passedResult(job, 'x\n');
  if (base.kind !== 'judged') throw new Error();
  const cases = base.stages[0].cases.map((c) => ({ ...c, ok: false, expected: 'y\n' }));
  return { ...base, passed: 0, stages: [{ ...base.stages[0], passed: 0, cases }] };
}

describe('ウォームアップの解き直し（F-REV-1）と技カードの銀（F-CARD-2）', () => {
  it('期日が来た問題をホームの帯に出し、1回目で正解すると箱が進み、1点と銀のカード', async () => {
    await seed();
    const { user, runner } = await renderApp('/');
    const band = await screen.findByRole('region', { name: 'ウォームアップ' });
    expect(within(band).getByText(/穴埋め「見本の穴埋め」/)).toBeInTheDocument();
    // たまっている数・空いた日数は出さない
    expect(band.textContent).not.toMatch(/たまって|日空|\d+問あります|残り/);
    await user.click(within(band).getByRole('link', { name: '解き直す' }));

    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    expect(screen.getByRole('button', { name: '今日は飛ばす' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    expect(await screen.findByText('ウォームアップの1問が終わりました。')).toBeInTheDocument();
    expect(await screen.findByText(/に上がりました/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'println（銀）' })).toBeInTheDocument();
    expect(screen.getByText('解き直しの正解で 1 点（1日2点まで）')).toBeInTheDocument();
    expect(runner.calls[0].learnerFiles[0].content).toContain('"____"'); // ひな形から

    await waitFor(async () =>
      expect(await v2db.reviews.get('ch00.sample-fill')).toMatchObject({
        box: 2,
        due: '2026-12-04',
      }),
    );
    expect(await getMeta('reviewPoints')).toMatchObject({ total: 1, today: 1 });
    expect(await getMeta('warmup')).toMatchObject({ day: '2026-12-01', done: 1 });
    expect(await v2db.cards.get('println')).toMatchObject({ rank: 'silver' });
  });

  it('正解のあとにもう一度実行しても、箱・点・その日の数は1回分だけ進む（最終レビュー M1）', async () => {
    await seed();
    const { user, runner } = await renderApp('/step/ch00.sample-fill?review=warmup');
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    await screen.findByText('ウォームアップの1問が終わりました。');
    expect(await screen.findByText('解き直しの正解で 1 点（1日2点まで）')).toBeInTheDocument();
    expect(await v2db.reviews.get('ch00.sample-fill')).toMatchObject({ box: 2 });
    // 正解のあとも［実行］は押せる。もう一度押す（2回目の正解では点の行が出ない＝記録が済んだ）
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    await waitFor(() =>
      expect(screen.queryByText('解き直しの正解で 1 点（1日2点まで）')).not.toBeInTheDocument(),
    );
    expect(runner.calls).toHaveLength(2);
    expect(await v2db.reviews.get('ch00.sample-fill')).toMatchObject({
      box: 2,
      due: '2026-12-04',
    });
    expect(await getMeta('reviewPoints')).toMatchObject({ total: 1, today: 1 });
    expect(await getMeta('warmup')).toMatchObject({ day: '2026-12-01', done: 1 });
  });

  it('途中で間違えてから正解すると箱1に戻る', async () => {
    await seed();
    let n = 0;
    const runner = createFakeRunner({
      respond: (job) => (n++ === 0 ? failed(job) : passedResult(job, 'ようこそ\n見本の村\n')),
    });
    const { user } = await renderApp('/step/ch00.sample-fill?review=warmup', runner);
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    await screen.findByText('0 / 1 本ともった');
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    await screen.findByText('ウォームアップの1問が終わりました。');
    await waitFor(async () =>
      expect(await v2db.reviews.get('ch00.sample-fill')).toMatchObject({
        box: 1,
        due: '2026-12-02',
      }),
    );
  });

  it('「今日は飛ばす」で帯が消え、その日はもう出さない', async () => {
    await seed();
    const { user } = await renderApp('/');
    const band = await screen.findByRole('region', { name: 'ウォームアップ' });
    await user.click(within(band).getByRole('button', { name: '今日は飛ばす' }));
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'ウォームアップ' })).not.toBeInTheDocument(),
    );
    expect(await getMeta('warmup')).toMatchObject({ skipped: true });
  });

  it('過去のクリアを箱1で入れる（クリアした翌日から出す）', async () => {
    await v2db.progress.put({
      ...emptyProgress({ id: 'ch00.sample-fix', chapter: 0, type: 'fix' }),
      status: 'cleared',
      clearedAt: '2026-11-30T10:00:00.000Z',
      points: 3,
    });
    await renderApp('/');
    expect(await screen.findByRole('region', { name: 'ウォームアップ' })).toBeInTheDocument();
    expect(await v2db.reviews.get('ch00.sample-fix')).toMatchObject({ box: 1, due: '2026-12-01' });
  });
});
