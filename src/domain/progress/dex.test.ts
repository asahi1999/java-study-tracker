import { describe, expect, it } from 'vitest';

import type { DexEntry } from '../../db/v2/types.ts';
import { captures, discoveries, excerptAround, excerptLine } from './dex.ts';

const code = Array.from({ length: 10 }, (_, i) => `line${i + 1}`).join('\n');

describe('excerptAround', () => {
  it('エラーの行の前後3行。エラーの行に >', () => {
    const e = excerptAround(code, 5);
    expect(e.split('\n')).toEqual([
      '  2 | line2',
      '  3 | line3',
      '  4 | line4',
      '> 5 | line5',
      '  6 | line6',
      '  7 | line7',
      '  8 | line8',
    ]);
    expect(excerptLine(e)).toBe(5);
  });

  it('行が分からなければ最初の7行。2KB まで', () => {
    expect(excerptAround(code, null).split('\n')).toHaveLength(7);
    expect(excerptLine(excerptAround(code, null))).toBeNull();
    expect(excerptAround('x'.repeat(5000), 1).length).toBeLessThanOrEqual(2048);
  });
});

describe('discoveries・captures（設計書 9-4）', () => {
  const entry = (patch: Partial<DexEntry>): DexEntry => ({
    errorId: 'semicolon-expected',
    discoveredAt: 't0',
    discoveredStepId: 'ch00.a',
    discoveredExcerpt: excerptAround(code, 4),
    capturedAt: null,
    capturedStepId: null,
    capturedExcerpt: null,
    ...patch,
  });

  it('まだ図鑑に無いものだけを発見にする', () => {
    const got = discoveries(
      [entry({})],
      [
        { id: 'semicolon-expected', line: 2 },
        { id: 'arithmetic', line: 7 },
      ],
      'ch00.b',
      code,
      't1',
    );
    expect(got.map((c) => [c.event, c.put.errorId, c.put.discoveredStepId])).toEqual([
      ['discovered', 'arithmetic', 'ch00.b'],
    ]);
    expect(excerptLine(got[0].put.discoveredExcerpt)).toBe(7);
  });

  it('クリアしたステップで出たことのある、まだ捕獲していないものを捕獲にする（発見した行の抜粋）', () => {
    const fixed = code.replace('line4', 'fixed4');
    const got = captures(
      [entry({}), entry({ errorId: 'arithmetic' })],
      new Set(['semicolon-expected']),
      'ch00.a',
      fixed,
      't2',
    );
    expect(got).toHaveLength(1);
    expect(got[0].put).toMatchObject({ capturedAt: 't2', capturedStepId: 'ch00.a' });
    expect(excerptLine(got[0].put.capturedExcerpt ?? '')).toBe(4);
    expect(got[0].put.capturedExcerpt).toContain('fixed4');
  });

  it('捕獲済みは変えない', () => {
    expect(
      captures(
        [entry({ capturedAt: 't1' })],
        new Set(['semicolon-expected']),
        'ch00.a',
        code,
        't2',
      ),
    ).toEqual([]);
  });
});
