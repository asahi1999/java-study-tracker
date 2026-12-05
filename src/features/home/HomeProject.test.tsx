import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { emptyProgress } from '@/db/v2/progress';

import { SAMPLE_PROJECT, withProject } from '../../../tests/projectFixture';
import { renderApp } from '../../../tests/renderApp';

const CH00 = [
  'sample-card',
  'sample-choice',
  'sample-draw',
  'sample-fill',
  'sample-fix',
  'sample-local',
  'sample-predict',
  'sample-quiz',
];

async function clearChapter0() {
  for (const [i, slug] of CH00.entries()) {
    const at = `2026-12-01T09:0${i}:00.000Z`;
    await v2db.progress.put({
      ...emptyProgress({ id: `ch00.${slug}`, chapter: 0, type: 'fill' }),
      status: 'cleared',
      clearedAt: at,
      lastOpenedAt: at,
      points: 1,
    });
  }
}

describe('ホームと手元課題', () => {
  it('第0章の小問を終えると、次の1ステップは手元の準備（p00 相当）で、手元課題の画面へ行く', async () => {
    await clearChapter0();
    const { user } = await renderApp('/', undefined, withProject());
    const heading = await screen.findByRole('heading', {
      level: 1,
      name: '見本の課題 見本の段階1',
    });
    const card = heading.closest('section') as HTMLElement;
    expect(within(card).getByText('約15分')).toBeInTheDocument();
    await user.click(within(card).getByRole('link', { name: /つづける/ }));
    expect(
      await screen.findByRole('heading', { level: 1, name: '手元課題 p01 見本の課題' }),
    ).toBeInTheDocument();
  });

  it('持ち時間「30分以上」で、前の章か今の章の手元課題の段階を出す', async () => {
    await clearChapter0();
    const { user } = await renderApp(
      '/',
      undefined,
      withProject({ ...SAMPLE_PROJECT, chapter: 1 }),
    );
    await user.click(await screen.findByRole('button', { name: '30分以上' }));
    expect(
      await screen.findByText(/手元課題 p01 見本の課題 段階1「見本の段階1」（約15分）/),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '手元課題を開く' })).toHaveAttribute(
      'href',
      '/project/p01?stage=1',
    );
  });

  it('3ステップ終えたら、インストールのカードを1回だけ出す（閉じたら出さない）', async () => {
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/158.0 Safari/537.36',
      configurable: true,
    });
    await clearChapter0();
    const { user } = await renderApp('/');
    const text = await screen.findByText(/Chrome でインストールして Dock に置く（1分）/);
    const card = text.closest('section') as HTMLElement;
    expect(within(card).getByRole('link', { name: '手順を見る' })).toHaveAttribute(
      'href',
      '/setup',
    );
    await user.click(within(card).getByRole('button', { name: '閉じる' }));
    await waitFor(() =>
      expect(screen.queryByText(/Chrome でインストールして Dock に置く/)).not.toBeInTheDocument(),
    );
    const meta = await v2db.meta.get('onboarding');
    expect(meta).toMatchObject({ installCardDismissedAt: expect.any(String) });
  });
});
