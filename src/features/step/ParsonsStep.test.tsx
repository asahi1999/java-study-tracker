import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { PARSONS_ORDER_FILE } from '@/domain/parsons/parsons';

import { renderApp } from '../../../tests/renderApp';

const LINES = [
  'void main() {',
  'int gold = 2;',
  'System.out.println("金貨");',
  'gold = gold * 3;',
  'System.out.println(gold);',
  '}',
];

describe('並べ替え（F-STEP-5）', () => {
  it('使える行を入れて並べ、組み立てたコードを実行して判定する', async () => {
    const { user, runner } = await renderApp('/step/ch01.sample-parsons');
    await screen.findByRole('heading', { level: 1, name: '見本の並べ替え' });
    expect(screen.getByText('並べ替え')).toBeInTheDocument();
    // ダミーの行も混ざっている
    expect(screen.getByRole('button', { name: '「int gold = 3;」を入れる' })).toBeInTheDocument();

    // 正しい順に入れる
    for (const line of LINES) {
      await user.click(screen.getByRole('button', { name: `「${line}」を入れる` }));
    }
    const answer = screen.getByRole('region', { name: /組み立てたコード/ });
    expect(within(answer).getAllByRole('listitem')).toHaveLength(6);

    // 上下で入れ替えられる
    await user.click(screen.getByRole('button', { name: '2行目「int gold = 2;」を下へ' }));
    expect(within(answer).getAllByRole('listitem')[1]).toHaveTextContent('金貨');
    await user.click(
      screen.getByRole('button', { name: '2行目「System.out.println("金貨");」を下へ' }),
    );

    await user.click(screen.getByRole('button', { name: /^実行/ }));
    expect(await screen.findByRole('heading', { name: 'ステップクリア' })).toBeInTheDocument();
    const code = runner.calls[0].learnerFiles[0].content;
    expect(code.split('\n').map((l) => l.trim())).toEqual([...LINES, '']);
    await waitFor(async () =>
      expect((await v2db.progress.get('ch01.sample-parsons'))?.status).toBe('cleared'),
    );
    expect((await v2db.progress.get('ch01.sample-parsons'))?.points).toBe(2);
  });

  it('並びを書きかけに残し、次に開くと続きから。「全部外す」で空に戻す', async () => {
    const first = await renderApp('/step/ch01.sample-parsons');
    await screen.findByRole('heading', { level: 1, name: '見本の並べ替え' });
    await first.user.click(screen.getByRole('button', { name: '「void main() {」を入れる' }));
    await waitFor(
      async () => {
        const d = await v2db.drafts.get('ch01.sample-parsons');
        expect(d?.files['Main.java']).toBe('void main() {\n');
        expect(d?.files[PARSONS_ORDER_FILE]).toMatch(/^\[\d+\]$/);
      },
      { timeout: 8000 },
    );
    first.unmount();

    const second = await renderApp('/step/ch01.sample-parsons');
    await screen.findByRole('heading', { level: 1, name: '見本の並べ替え' });
    const answer = screen.getByRole('region', { name: /組み立てたコード/ });
    expect(within(answer).getAllByRole('listitem')).toHaveLength(1);
    await second.user.click(screen.getByRole('button', { name: '全部外す' }));
    await second.user.click(screen.getByRole('button', { name: '外す' }));
    expect(within(answer).queryAllByRole('listitem')).toHaveLength(0);
  });
});
