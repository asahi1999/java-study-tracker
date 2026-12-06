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

  it('［入れる］［外す］のあとも、フォーカスを盤の中のボタンに残す（最終レビュー M3）', async () => {
    const { user } = await renderApp('/step/ch01.sample-parsons');
    await screen.findByRole('heading', { level: 1, name: '見本の並べ替え' });
    const pool = screen.getByRole('region', { name: /使える行/ });
    const poolButtons = () => within(pool).getAllByRole('button', { name: /を入れる$/ });
    const first = poolButtons()[0];
    const second = poolButtons()[1];
    first.focus();
    await user.keyboard('{Enter}');
    // 使える行の同じ位置（もとの2つ目）の［入れる］へ
    await waitFor(() => expect(second).toHaveFocus());
    expect(screen.getByText(/を1行目に入れました$/)).toBeInTheDocument();

    // 使える行の最後を入れると、前の行へ
    const buttons = poolButtons();
    buttons[buttons.length - 1].focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(buttons[buttons.length - 2]).toHaveFocus());

    // 組み立てたコードの1行目を外すと、同じ位置（もとの2行目）の［外す］へ
    const answer = screen.getByRole('region', { name: /組み立てたコード/ });
    within(answer)
      .getByRole('button', { name: /^1行目「.*」を外す$/ })
      .focus();
    await user.keyboard('{Enter}');
    await waitFor(() =>
      expect(within(answer).getByRole('button', { name: /^1行目「.*」を外す$/ })).toHaveFocus(),
    );
    expect(screen.getByText(/^1行目「.*」を外しました$/)).toBeInTheDocument();

    // 最後の1行を外して空になったら、使える行の先頭の［入れる］へ
    await user.keyboard('{Enter}');
    await waitFor(() => expect(poolButtons()[0]).toHaveFocus());
    expect(document.activeElement).not.toBe(document.body);
  });

  it('並びを書きかけに残し、次に開くと続きから。「全部外す」で空に戻す', async () => {
    const first = await renderApp('/step/ch01.sample-parsons');
    await screen.findByRole('heading', { level: 1, name: '見本の並べ替え' });
    await first.user.click(screen.getByRole('button', { name: '「void main() {」を入れる' }));
    await waitFor(async () => {
      const d = await v2db.drafts.get('ch01.sample-parsons');
      expect(d?.files['Main.java']).toBe('void main() {\n');
      expect(d?.files[PARSONS_ORDER_FILE]).toMatch(/^\[\d+\]$/);
    });
    first.unmount();

    const second = await renderApp('/step/ch01.sample-parsons');
    await screen.findByRole('heading', { level: 1, name: '見本の並べ替え' });
    const answer = screen.getByRole('region', { name: /組み立てたコード/ });
    expect(within(answer).getAllByRole('listitem')).toHaveLength(1);
    await second.user.click(screen.getByRole('button', { name: '全部外す' }));
    await second.user.click(screen.getByRole('button', { name: '外す' }));
    expect(within(answer).queryAllByRole('listitem')).toHaveLength(0);
  });

  it('教材の rev が変わった書きかけは、行の文字から探し直す（番号の並びは使わない。最終レビュー L1）', async () => {
    await v2db.drafts.put({
      stepId: 'ch01.sample-parsons',
      rev: 0,
      // 古い rev の番号の並び（今の行では別の行を指す）と、組み立てたコード
      files: { 'Main.java': 'void main() {\n}\n', [PARSONS_ORDER_FILE]: '[0,1,2]' },
      cursorLine: null,
      updatedAt: '2026-11-30T10:00:00.000Z',
    });
    await renderApp('/step/ch01.sample-parsons');
    await screen.findByRole('heading', { level: 1, name: '見本の並べ替え' });
    expect(screen.getByText(/問題が新しくなりました/)).toBeInTheDocument();
    const answer = screen.getByRole('region', { name: /組み立てたコード/ });
    const items = within(answer).getAllByRole('listitem');
    expect(items.map((li) => li.querySelector('pre')?.textContent)).toEqual(['void main() {', '}']);
  });
});
