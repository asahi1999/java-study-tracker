import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { emptyProgress } from '@/db/v2/progress';
import type { MetaWelcome } from '@/db/v2/types';

import { renderApp } from '../../../tests/renderApp';

async function clear(id: string, type: 'card' | 'predict' | 'fill' | 'draw', at: string) {
  await v2db.progress.put({
    ...emptyProgress({ id, chapter: 0, type }),
    status: 'cleared',
    clearedAt: at,
    lastOpenedAt: at,
    points: type === 'card' ? 1 : type === 'predict' ? 2 : 3,
  });
}

const chest = (grade: 'wood' | 'silver' | 'gold' = 'silver'): MetaWelcome => ({
  key: 'welcome',
  pendingChest: { gapDays: 15, grade },
  pendingReview: true,
  at: '2026-12-01T09:00:00.000Z',
});

describe('ホームの下段（05-visual-design.md 5-1）', () => {
  it('はじめは技カード 0 枚・エラー図鑑は空・ペースは仮の計算。罪悪感を生む語は出さない', async () => {
    await renderApp('/');
    await screen.findByRole('heading', { level: 1, name: '見本の説明カード' });
    const cards = screen.getByRole('region', { name: '技カード' });
    expect(within(cards).getByText('0 / 3 枚。最初の1枚は第0章で。')).toBeInTheDocument();
    const dex = screen.getByRole('region', { name: 'エラー図鑑' });
    expect(within(dex).getByText(/まだエラーに出会っていません/)).toBeInTheDocument();
    const pace = screen.getByRole('region', { name: 'ペース' });
    expect(await within(pace).findByText(/^このままなら .+ごろ（3月は予備）/)).toBeInTheDocument();
    expect(within(pace).getByText('（仮: 1週3時間として計算）')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/遅れ|連続|日空/);
  });

  it('今週は Java を休む → 今週は休みにしています［取り消す］', async () => {
    const { user } = await renderApp('/');
    const pace = await screen.findByRole('region', { name: 'ペース' });
    await user.click(within(pace).getByRole('button', { name: '今週は Java を休む' }));
    expect(await within(pace).findByText('今週は休みにしています')).toBeInTheDocument();
    expect((await v2db.restWeeks.toArray()).map((r) => r.weekStart)).toEqual(['2026-11-30']);
    await user.click(within(pace).getByRole('button', { name: '取り消す' }));
    expect(
      await within(pace).findByRole('button', { name: '今週は Java を休む' }),
    ).toBeInTheDocument();
    expect(await v2db.restWeeks.count()).toBe(0);
  });

  it('技カードとエラー図鑑の最近のものを出す', async () => {
    await v2db.cards.put({
      conceptId: 'println',
      rank: 'bronze',
      bronzeAt: '2026-11-30T10:00:00.000Z',
      silverAt: null,
      goldAt: null,
      lastCorrectAt: '2026-11-30T10:00:00.000Z',
    });
    await v2db.dex.put({
      errorId: 'semicolon-expected',
      discoveredAt: '2026-11-30T10:00:00.000Z',
      discoveredStepId: 'ch00.sample-fill',
      discoveredExcerpt: '> 1 | x',
      capturedAt: '2026-11-30T10:01:00.000Z',
      capturedStepId: 'ch00.sample-fill',
      capturedExcerpt: '> 1 | x;',
    });
    await renderApp('/');
    const cards = await screen.findByRole('region', { name: '技カード' });
    expect(
      await within(cards).findByText('1 / 3 枚。最後に手に入れたのは println'),
    ).toBeInTheDocument();
    const dex = screen.getByRole('region', { name: 'エラー図鑑' });
    expect(
      await within(dex).findByText('1 種を発見、そのうち 1 種を捕獲（直した）'),
    ).toBeInTheDocument();
    expect(within(dex).getByText('捕獲')).toBeInTheDocument();
  });

  it('作品のカード: まだ飾っていなければ、最初に飾る問題を案内する', async () => {
    await renderApp('/');
    const work = await screen.findByRole('region', { name: /ちいさなダンジョン/ });
    expect(
      within(work).getByText('最初の絵は「見本の絵」をクリアすると飾られます。'),
    ).toBeInTheDocument();
    expect(within(work).getByText('v0.0（作りかけ）')).toBeInTheDocument();
  });
});

describe('おかえりの宝箱（設計書 9-5、F-BACK）', () => {
  it('7日以上空いたら起動時に宝箱を置く（帯は次の1ステップの上。次のステップは隠さない）', async () => {
    await clear('ch00.sample-predict', 'predict', '2026-11-10T10:00:00.000Z');
    await v2db.meta.put(chest());
    const { user } = await renderApp('/');
    await user.click(await screen.findByRole('button', { name: '開ける' }));
    const dialog = await screen.findByRole('dialog', { name: 'おかえりなさい' });
    expect(within(dialog).getByText('宝箱をひとつ、置いておきました。')).toBeInTheDocument();
    expect(within(dialog).getByRole('img', { name: '銀の宝箱' })).toBeInTheDocument();
    expect(within(dialog).getByText('見本の予想')).toBeInTheDocument();
    expect(within(dialog).getByText('おみやげ：苔の石畳')).toBeInTheDocument();
    // 空いた日数は出さない
    expect(dialog.textContent).not.toMatch(/15/);
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: /1問だけやる/ })).toHaveFocus(),
    );
    // あとで開ける → 宝箱は残る
    await user.click(
      within(dialog).getByRole('button', { name: '今はやめておく（宝箱は残ります）' }),
    );
    expect(await screen.findByRole('button', { name: '開ける' })).toBeInTheDocument();
    expect((await v2db.meta.get('welcome')) as MetaWelcome).toMatchObject({
      pendingChest: { grade: 'silver' },
    });
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('1問だけやる → 宝箱を開け（おみやげの見た目に替わる）、易しい解き直しへ。飛ばすと解き直しも終わる', async () => {
    await clear('ch00.sample-predict', 'predict', '2026-11-10T10:00:00.000Z');
    await v2db.meta.put(chest('gold'));
    const { user } = await renderApp('/');
    await user.click(await screen.findByRole('button', { name: '開ける' }));
    const dialog = await screen.findByRole('dialog', { name: 'おかえりなさい' });
    await user.click(within(dialog).getByRole('button', { name: /1問だけやる/ }));
    expect(
      await screen.findByRole('heading', { level: 1, name: '見本の予想' }),
    ).toBeInTheDocument();
    expect(screen.getByText('ウォームアップ')).toBeInTheDocument();
    const chests = await v2db.chests.toArray();
    expect(chests).toMatchObject([{ grade: 'gold', gapDays: 15, gift: 'floor-moss' }]);
    expect(await v2db.meta.get('settings')).toMatchObject({ skins: { floor: 'floor-moss' } });
    expect(await v2db.meta.get('welcome')).toMatchObject({
      pendingChest: null,
      pendingReview: true,
    });

    await user.click(screen.getByRole('button', { name: '飛ばす' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: '見本の選択肢' }),
    ).toBeInTheDocument();
    expect(await v2db.meta.get('welcome')).toMatchObject({ pendingReview: false });
    expect(screen.queryByText(/おかえり/)).not.toBeInTheDocument();
    // 点は増えない（解き直しは記録だけ）
    expect((await v2db.progress.get('ch00.sample-predict'))?.points).toBe(2);
  });

  it('解き直しで正解すると、解き直しは終わり、ホームへ戻るボタンを出す', async () => {
    await clear('ch00.sample-predict', 'predict', '2026-11-10T10:00:00.000Z');
    const reviewOnly: MetaWelcome = { ...chest(), pendingChest: null };
    await v2db.meta.put(reviewOnly);
    const { user } = await renderApp('/');
    await user.click(await screen.findByRole('link', { name: 'やってみる' }));
    await screen.findByRole('heading', { level: 1, name: '見本の予想' });
    await user.type(screen.getByRole('textbox', { name: '出力を予想して入力' }), 'A\nB');
    await user.click(screen.getByRole('button', { name: '答える' }));
    expect(
      await screen.findByRole('link', { name: 'ホームへ（次の1ステップ）' }),
    ).toBeInTheDocument();
    await waitFor(async () =>
      expect(await v2db.meta.get('welcome')).toMatchObject({ pendingReview: false }),
    );
    expect((await v2db.progress.get('ch00.sample-predict'))?.points).toBe(2);
    expect(await v2db.attempts.count()).toBe(1);
  });
});
