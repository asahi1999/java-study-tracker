import { describe, expect, it } from 'vitest';

import { MONSTER_TILES } from '../../content/schema.ts';
import { describeGrid, isWide, layoutTiles, legendOf, MAX_COLS, MAX_ROWS } from './layout.ts';
import {
  CONTRAST_PAIRS,
  contrastRatio,
  MONSTER_TILE_NAMES,
  SPRITES,
  TILE_LABELS,
  tileOf,
} from './tileTable.ts';

function grid(output: string) {
  const r = layoutTiles(output);
  if (r.kind !== 'grid') throw new Error('too-big');
  return r.grid;
}

describe('tileOf（設計書 8-2）', () => {
  it.each([
    [' ', 'void'],
    ['.', 'floor'],
    ['#', 'wall'],
    ['@', 'hero'],
    ['>', 'stairs-down'],
    ['*', 'torch'],
    ['[', 'bar-cap'],
    ['7', 'digit'],
    ['A', 'glyph'],
    ['あ', 'glyph'],
  ])('%j → %s', (ch, tile) => {
    expect(tileOf(ch)).toBe(tile);
  });
});

describe('魔物のタイル（後続 F-TILE-2）', () => {
  it('問題の tiles で割り当てた英大文字だけ魔物にする（小文字・割り当て外・知らない名前は今までどおり）', () => {
    const tiles = { S: 'slime', C: 'chaser', X: 'unknown' };
    expect(tileOf('S', tiles)).toBe('slime');
    expect(tileOf('C', tiles)).toBe('chaser');
    expect(tileOf('B', tiles)).toBe('glyph');
    expect(tileOf('X', tiles)).toBe('glyph');
    expect(tileOf('s', tiles)).toBe('glyph');
    expect(tileOf('S')).toBe('glyph');
  });

  it('スキーマの魔物の名前と、絵・読み上げの名前がそろっている（8×8）', () => {
    expect([...MONSTER_TILE_NAMES]).toEqual([...MONSTER_TILES]);
    for (const name of MONSTER_TILE_NAMES) {
      expect(SPRITES[name], name).toHaveLength(8);
      for (const row of SPRITES[name]) expect(row, name).toHaveLength(8);
      expect(TILE_LABELS[name]).not.toBe('');
    }
  });

  it('格子に描き、読み上げと凡例に名前が出る', () => {
    const r = layoutTiles('#S.#\n#.@B\n', { S: 'slime' });
    if (r.kind !== 'grid') throw new Error('too-big');
    expect(r.grid.cells.find((c) => c.ch === 'S')?.tile).toBe('slime');
    expect(r.grid.cells.find((c) => c.ch === 'B')?.tile).toBe('glyph');
    expect(describeGrid(r.grid)).toBe('タイル 4×2。勇者1、スライム1、文字1、壁3、床2');
    expect(legendOf(r.grid).map((l) => l.tile)).toContain('slime');
  });
});

describe('layoutTiles（設計書 8-1）', () => {
  it('短い行は右を闇で埋め、最後の改行のあとの空行は数えない', () => {
    const g = grid('###\n#\n');
    expect([g.cols, g.rows]).toEqual([3, 2]);
    expect(g.cells.filter((c) => c.y === 1).map((c) => c.tile)).toEqual(['wall', 'void', 'void']);
  });

  it('全角は2マス、タブは空白4つ', () => {
    const g = grid('勇@\n\t#');
    expect(g.cols).toBe(5);
    expect(g.cells.find((c) => c.ch === '勇')).toMatchObject({ x: 0, wide: true });
    expect(g.cells.find((c) => c.ch === '@')).toMatchObject({ x: 2 });
    expect(g.cells.find((c) => c.ch === '#')).toMatchObject({ x: 4, y: 1 });
    expect(isWide('ア')).toBe(true);
    expect(isWide('a')).toBe(false);
  });

  it('80桁×40行を超えたらタイルにしない', () => {
    expect(layoutTiles('#'.repeat(MAX_COLS)).kind).toBe('grid');
    expect(layoutTiles('#'.repeat(MAX_COLS + 1))).toEqual({ kind: 'too-big', cols: 81, rows: 1 });
    expect(layoutTiles('#\n'.repeat(MAX_ROWS + 1)).kind).toBe('too-big');
  });

  it('\\r\\n をそろえる', () => {
    expect(grid('#.\r\n.#\r\n').lines).toEqual(['#.', '.#']);
  });

  it('読み上げは格子の大きさと、目立つものから数える（闇は数えない）', () => {
    expect(describeGrid(grid('#*#\n#@.\n'))).toBe('タイル 3×2。勇者1、松明1、壁3、床1');
    expect(describeGrid(grid('   \n'))).toBe('タイル 3×1。何もない');
  });

  it('凡例は出力に出たタイルだけ（闇・数字・文字は除く）', () => {
    expect(legendOf(grid('#.@ 9x'))).toEqual([
      { ch: '@', tile: 'hero' },
      { ch: '#', tile: 'wall' },
      { ch: '.', tile: 'floor' },
    ]);
  });
});

describe('タイルの色（05-visual-design.md 6-2）', () => {
  it.each(CONTRAST_PAIRS)('$tile は図と地の比が 3:1 以上', ({ ground, figure }) => {
    expect(contrastRatio(ground, figure)).toBeGreaterThanOrEqual(3);
  });

  it('コントラスト比の計算（白と黒は 21:1）', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
  });
});
