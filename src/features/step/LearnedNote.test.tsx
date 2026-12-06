import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { v2db } from '@/db/v2/database';
import { oneLine } from '@/db/v2/notes';

import { renderApp } from '../../../tests/renderApp';

describe('分かったこと（F-ASK-4）', () => {
  it('問題の画面で1行残し、図鑑の「分かったこと」で見られる', async () => {
    const first = await renderApp('/step/ch00.sample-fill');
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    const section = screen.getByRole('region', { name: /分かったこと/ });
    await first.user.type(
      within(section).getByRole('textbox', { name: '分かったことを1行で' }),
      'println は1行ずつ出す',
    );
    await first.user.click(within(section).getByRole('button', { name: '残す' }));
    expect(await within(section).findByText('println は1行ずつ出す')).toBeInTheDocument();
    expect(within(section).getByRole('status')).toHaveTextContent('残しました');
    const notes = await v2db.notes.toArray();
    expect(notes).toMatchObject([{ stepId: 'ch00.sample-fill', text: 'println は1行ずつ出す' }]);
    first.unmount();

    await renderApp('/dex?tab=notes');
    const list = await screen.findByRole('list', { name: '分かったことの一覧' });
    expect(within(list).getByText('println は1行ずつ出す')).toBeInTheDocument();
    expect(within(list).getByRole('link', { name: '見本の穴埋め' })).toHaveAttribute(
      'href',
      '/step/ch00.sample-fill',
    );
  });

  it('解き直しの帯に、前に残した分かったことを出す', async () => {
    await v2db.notes.add({
      id: 'n1',
      stepId: 'ch00.sample-fill',
      text: '前のメモ',
      createdAt: '2026-11-01T00:00:00.000Z',
    });
    await renderApp('/step/ch00.sample-fill?review=warmup');
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    expect(await screen.findByText(/前に残した分かったこと/)).toHaveTextContent('前のメモ');
  });

  it('空なら残さない。改行は空白にし、200文字で切る', async () => {
    expect(oneLine('  a\n b  ')).toBe('a b');
    expect(oneLine('x'.repeat(300))).toHaveLength(200);
    const { user } = await renderApp('/step/ch00.sample-predict');
    await screen.findByRole('heading', { level: 1, name: '見本の予想' });
    const section = screen.getByRole('region', { name: /分かったこと/ });
    expect(within(section).getByRole('button', { name: '残す' })).toBeDisabled();
    await user.type(within(section).getByRole('textbox'), '   ');
    expect(within(section).getByRole('button', { name: '残す' })).toBeDisabled();
    await waitFor(async () => expect(await v2db.notes.count()).toBe(0));
  });

  it('図鑑の「分かったこと」は、無いときは書き方だけを出す', async () => {
    await renderApp('/dex?tab=notes');
    expect(await screen.findByText(/問題の画面の「分かったこと」に1行書くと/)).toBeInTheDocument();
  });
});
