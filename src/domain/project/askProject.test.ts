import { describe, expect, it } from 'vitest';

import { ASK_MAX_CHARS } from '../ask/askText';
import { buildProjectAskText, type ProjectAskInput } from './askProject';

const base: ProjectAskInput = {
  chapter: { number: 2, title: '条件とくりかえし', askStage: 'if・for まで' },
  project: { id: 'p02', title: '部屋ジェネレーター', source: 'compact' },
  stage: { n: 2, title: '壁で囲む', file: 'Walls.java', body: '壁で囲みます。' },
  output: '[2/3] 壁で囲む ... FAIL',
  code: 'void main() {}',
  request: 'hint',
  guess: '',
};

describe('buildProjectAskText', () => {
  it('課題・段階・学習段階・コード・結果・環境が入る', () => {
    const text = buildProjectAskText(base);
    expect(text).toContain('手元課題 p02「部屋ジェネレーター」の段階2「壁で囲む」');
    expect(text).toContain('今の学習段階: if・for まで');
    expect(text).toContain('コンパクトソース');
    expect(text).toContain('## 自分のコード（Walls.java）');
    expect(text.indexOf('## 自分のコード')).toBeLessThan(text.indexOf('## 結果'));
    expect(text).toContain('JDK 25');
    expect(text).not.toContain('## 自分の予想');
  });

  it('コードと出力が空なら見出しごと消す', () => {
    const text = buildProjectAskText({ ...base, code: ' ', output: '' });
    expect(text).not.toContain('## 自分のコード');
    expect(text).not.toContain('## 結果');
  });

  it('長い出力は後ろを省略して上限に収める', () => {
    const text = buildProjectAskText({ ...base, output: 'x'.repeat(50_000) });
    expect(text.length).toBeLessThanOrEqual(ASK_MAX_CHARS);
    expect(text).toContain('長いので後ろを省略');
  });
});
