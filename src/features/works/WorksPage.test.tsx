import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { emptyProgress } from '@/db/v2/progress';

import { renderApp } from '../../../tests/renderApp';

describe('作品（F-WORK-1）', () => {
  it('飾った自分の出力をタイルで出し、押すとそのときのコードと出力', async () => {
    await v2db.progress.put({
      ...emptyProgress({ id: 'ch00.sample-draw', chapter: 0, type: 'draw' }),
      status: 'cleared',
      clearedAt: '2026-11-30T10:00:00.000Z',
      showcase: { code: { 'Main.java': 'void main() { IO.println("#.#"); }' }, output: '#.#\n' },
    });
    const { user } = await renderApp('/works');
    expect(await screen.findByRole('heading', { level: 1, name: /作品 ちいさなダンジョン/ }));
    const pic = screen.getByRole('img', { name: '見本の絵 の自分の出力' });
    expect(pic.tagName.toLowerCase()).toBe('svg');
    await user.click(screen.getByRole('button', { name: /見本の絵/ }));
    const detail = screen.getByRole('region', { name: '見本の絵 のそのときのコード' });
    expect(within(detail).getByText(/IO.println/)).toBeInTheDocument();
  });

  it('記録を始める前にクリアしたものは、もう一度通すと飾られると案内する', async () => {
    await v2db.progress.put({
      ...emptyProgress({ id: 'ch00.sample-draw', chapter: 0, type: 'draw' }),
      status: 'cleared',
      clearedAt: '2026-11-30T10:00:00.000Z',
    });
    await renderApp('/works');
    expect(
      await screen.findByText(
        '記録を始める前にクリアしました。もう一度テストを通すと、ここに飾られます。',
      ),
    ).toBeInTheDocument();
  });
});
