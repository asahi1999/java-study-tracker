import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TileOutput } from './TileOutput';

const OUTPUT = '#@.\n@@jq color 0 0 red\n@@jq frame\n#.@\n@@jq frame\n#..\n';

describe('出力のコマ送りと色（後続 F-TILE-3）', () => {
  it('最初のコマを出し、前・次・再生で動かす。「文字」表示は出力そのまま', async () => {
    const user = userEvent.setup();
    const { container } = render(<TileOutput output={OUTPUT} render="tiles" />);
    const controls = screen.getByRole('group', { name: 'コマ送り' });
    expect(within(controls).getByText('コマ 1 / 3')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /^コマ 1 \/ 3。タイル 3×1。勇者1/ }),
    ).toBeInTheDocument();
    // 色の指示は、マスに重ねる矩形
    expect(container.querySelectorAll('rect[fill="#f08f70"]')).toHaveLength(1);
    expect(within(controls).getByRole('button', { name: '◀ 前のコマ' })).toBeDisabled();

    await user.click(within(controls).getByRole('button', { name: '次のコマ ▶' }));
    expect(within(controls).getByText('コマ 2 / 3')).toBeInTheDocument();
    expect(container.querySelectorAll('rect[fill="#f08f70"]')).toHaveLength(0);
    await user.click(within(controls).getByRole('button', { name: '次のコマ ▶' }));
    expect(within(controls).getByRole('button', { name: '次のコマ ▶' })).toBeDisabled();
    // 最後のコマで再生を押すと、最初から
    await user.click(within(controls).getByRole('button', { name: '▶ 再生' }));
    expect(within(controls).getByText('コマ 1 / 3')).toBeInTheDocument();
    expect(within(controls).getByRole('button', { name: '■ 止める' })).toBeInTheDocument();
    expect(await within(controls).findByText('コマ 3 / 3')).toBeInTheDocument();
    expect(within(controls).getByRole('button', { name: '▶ 再生' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '文字' }));
    expect(screen.queryByRole('group', { name: 'コマ送り' })).not.toBeInTheDocument();
    expect(container.querySelector('pre')?.textContent).toContain('@@jq frame');
  });

  it('指示が無ければ、コマ送りは出さない', () => {
    render(<TileOutput output={'#@.\n'} render="tiles" />);
    expect(screen.queryByRole('group', { name: 'コマ送り' })).not.toBeInTheDocument();
  });

  it('目標（影）は指示の行を絵に入れず、最後のコマを描く（最終レビュー L8）', () => {
    render(<TileOutput output={'#..\n'} target={'#@.\n@@jq frame\n#..\n'} render="tiles" />);
    expect(screen.getByRole('img', { name: /^目標の絵。タイル 3×1/ })).toBeInTheDocument();
  });

  it('同じ知らせが2つあっても、React の key が重ならない（最終レビュー L8）', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<TileOutput output={'#\n@@jq jump\n@@jq jump\n'} render="tiles" />);
    expect(screen.getAllByText('知らない指示: @@jq jump')).toHaveLength(2);
    expect(error.mock.calls.flat().join(' ')).not.toMatch(/same key/);
    error.mockRestore();
  });
});
