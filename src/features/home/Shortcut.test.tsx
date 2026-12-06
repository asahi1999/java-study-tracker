import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { ContentSource } from '@/content/loader';
import { getMeta } from '@/db/v2/meta';

import { renderApp } from '../../../tests/renderApp';

/** 見込みが2月末を超えるように、未公開の章（大きい plannedMinutes）を足し、説明カードをおかわりにする */
function longCourse(c: ContentSource): ContentSource {
  const [ch0, ...rest] = c.course.chapters;
  const steps = ch0.steps.map((s) => (s.id === 'ch00.sample-card' ? { ...s, optional: true } : s));
  return {
    ...c,
    course: {
      ...c.course,
      chapters: [
        { ...ch0, steps },
        ...rest,
        { ...ch0, id: 'ch05', number: 5, title: '準備中', steps: [], plannedMinutes: 50_000 },
      ],
    },
  };
}

describe('近道ルート（F-FC-2）', () => {
  it('見込みが2月末を超えたら切り替えを出し、押すとおかわりを飛ばして次の1ステップを選ぶ', async () => {
    const { user } = await renderApp('/', undefined, longCourse);
    expect(
      await screen.findByRole('heading', { level: 1, name: '見本の説明カード' }),
    ).toBeInTheDocument();
    const pace = screen.getByRole('region', { name: 'ペース' });
    expect(await within(pace).findByText(/^おかわりを後回しにすると/)).toBeInTheDocument();
    await user.click(within(pace).getByRole('button', { name: 'おかわりを後回しにする' }));

    expect(await within(pace).findByText('おかわりを後回しにしています')).toBeInTheDocument();
    expect(within(pace).getByText(/^おかわりを後回しにして /)).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 1, name: '見本の予想' }),
    ).toBeInTheDocument();
    expect(await getMeta('shortcut')).toMatchObject({ enabled: true });
    expect(document.body.textContent).not.toMatch(/遅れ|超え/);

    await user.click(within(pace).getByRole('button', { name: '元に戻す' }));
    await waitFor(async () => expect((await getMeta('shortcut'))?.enabled).toBe(false));
    expect(
      await screen.findByRole('heading', { level: 1, name: '見本の説明カード' }),
    ).toBeInTheDocument();
  });

  it('見込みが2月末までなら切り替えを出さない', async () => {
    await renderApp('/');
    const pace = await screen.findByRole('region', { name: 'ペース' });
    await within(pace).findByText(/^このままなら/);
    expect(
      within(pace).queryByRole('button', { name: 'おかわりを後回しにする' }),
    ).not.toBeInTheDocument();
  });
});
