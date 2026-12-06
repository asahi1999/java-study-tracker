import { describe, expect, it } from 'vitest';

import { parseProtocol } from '../java/protocol.ts';
import { MAX_FRAMES, splitFrames } from './frames.ts';

describe('色とコマ送り（後続 F-TILE-3）', () => {
  it('指示が無ければ、出力そのままの1コマ', () => {
    expect(splitFrames('#.#\n')).toEqual({
      frames: [{ text: '#.#\n', tints: [] }],
      hasDirectives: false,
      notes: [],
    });
  });

  it('@@jq frame でコマに分け、指示の行は絵から取り除く。最後の frame のあとが空ならコマを足さない', () => {
    const r = splitFrames('#@.\n@@jq frame\n#.@\n@@jq frame\n');
    expect(r.hasDirectives).toBe(true);
    expect(r.frames.map((f) => f.text)).toEqual(['#@.\n', '#.@\n']);
    expect(splitFrames('a\n@@jq frame\nb').frames.map((f) => f.text)).toEqual(['a\n', 'b\n']);
  });

  it('@@jq color x y 色 は、そのコマのマスに色を重ねる', () => {
    const r = splitFrames('###\n@@jq color 1 0 red\n@@jq frame\n###\n@@jq color 2 0 blue\n');
    expect(r.frames).toEqual([
      { text: '###\n', tints: [{ x: 1, y: 0, color: 'red' }] },
      { text: '###\n', tints: [{ x: 2, y: 0, color: 'blue' }] },
    ]);
  });

  it('読めない指示・知らない色は絵に入れず、知らせる（5件まで）', () => {
    const r = splitFrames(
      [
        '@@jq color 1 x red',
        '@@jq color 1 1 pink',
        '@@jq jump',
        '#',
        ...Array(5).fill('@@jq ?'),
      ].join('\n'),
    );
    expect(r.frames.map((f) => f.text)).toEqual(['#\n']);
    expect(r.notes).toHaveLength(5);
    expect(r.notes[0]).toMatch(/読めない色の指示: @@jq color 1 x red/);
    expect(r.notes[2]).toBe('知らない指示: @@jq jump');
  });

  it('コマは上限まで。超えたら知らせる', () => {
    const r = splitFrames('a\n@@jq frame\n'.repeat(MAX_FRAMES + 3));
    expect(r.frames).toHaveLength(MAX_FRAMES);
    expect(r.notes.at(-1)).toMatch(/コマが多すぎる/);
  });

  it('手元で貼った出力の判定の行の読み取りは、指示の行で壊れない', () => {
    expect(parseProtocol('@@jq frame\n@@jq color 1 1 red\n').events).toEqual([]);
  });
});
