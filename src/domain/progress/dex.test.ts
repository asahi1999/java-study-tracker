import { describe, expect, it } from 'vitest';

import type { DexEntry } from '../../db/v2/types.ts';
import {
  captures,
  dexNo,
  dexViews,
  discoveries,
  englishNameOf,
  excerptAround,
  excerptLine,
  latestDex,
} from './dex.ts';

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

describe('図鑑の表示（F-DEX-2）', () => {
  it('英語の名前を正規表現・例外の型から作る', () => {
    expect(englishNameOf({ kind: 'compile', match: { javacEn: ["^';' expected$"] } })).toBe(
      "';' expected",
    );
    expect(
      englishNameOf({
        kind: 'compile',
        match: { javacEn: ['variable .+ might not have been initialized'] },
      }),
    ).toBe('variable … might not have been initialized');
    expect(
      englishNameOf({ kind: 'compile', match: { javacEn: ["^'\\)'( or ',')? expected"] } }),
    ).toBe("')' expected");
    expect(
      englishNameOf({
        kind: 'runtime',
        match: {
          exception: ['java.lang.NumberFormatException', 'java.util.InputMismatchException'],
        },
      }),
    ).toBe('NumberFormatException / InputMismatchException');
    expect(englishNameOf({ kind: 'limit', match: {} })).toBe('time limit exceeded');
    expect(dexNo(6)).toBe('No.06');
  });

  it('番号の順に並べ、最近の発見・捕獲は新しい順', () => {
    const entry = (id: string, no: number) => ({
      id,
      no,
      name: id,
      kind: 'compile' as const,
      match: {},
      summary: '',
      causes: [''],
      fix: '',
      chapter: 0,
      fixture: false,
    });
    const errors = [entry('b', 2), entry('a', 1), entry('c', 3)];
    const rec = (errorId: string, discoveredAt: string, capturedAt: string | null = null) => ({
      errorId,
      discoveredAt,
      discoveredStepId: 's',
      discoveredExcerpt: '',
      capturedAt,
      capturedStepId: null,
      capturedExcerpt: null,
    });
    const records = [
      rec('a', '2026-11-01', '2026-11-05'),
      rec('c', '2026-11-03'),
      rec('gone', '2026-11-09'),
    ];
    expect(dexViews(errors, records).map((v) => [v.entry.id, v.record !== null])).toEqual([
      ['a', true],
      ['b', false],
      ['c', true],
    ]);
    expect(latestDex(errors, records).map((v) => v.entry.id)).toEqual(['a', 'c']);
  });
});
