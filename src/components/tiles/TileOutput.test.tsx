import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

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
    expect(
      await within(controls).findByText('コマ 3 / 3', {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(within(controls).getByRole('button', { name: '▶ 再生' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '文字' }));
    expect(screen.queryByRole('group', { name: 'コマ送り' })).not.toBeInTheDocument();
    expect(container.querySelector('pre')?.textContent).toContain('@@jq frame');
  });

  it('指示が無ければ、コマ送りは出さない', () => {
    render(<TileOutput output={'#@.\n'} render="tiles" />);
    expect(screen.queryByRole('group', { name: 'コマ送り' })).not.toBeInTheDocument();
  });
});
