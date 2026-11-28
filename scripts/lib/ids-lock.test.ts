import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { runLock } from '../content-lock.ts';
import { loadContent } from './content.ts';
import { formatLock, parseLock } from './ids-lock.ts';
import { ROOT } from './paths.ts';

const GOOD = path.join(ROOT, 'tests', 'content-fixtures', 'good');

describe('ids.lock（設計書 6-8）', () => {
  let dir: string | null = null;
  const copy = () => {
    dir = mkdtempSync(path.join(os.tmpdir(), 'jq-lock-'));
    cpSync(GOOD, dir, { recursive: true });
    return dir;
  };
  const edit = (rel: string, change: (s: string) => string) => {
    const f = path.join(dir as string, rel);
    writeFileSync(f, change(readFileSync(f, 'utf8')), 'utf8');
  };
  const lockIssues = (root: string) =>
    loadContent(root)
      .issues.filter((i) => i.file === 'ids.lock')
      .map((i) => i.message);

  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = null;
  });

  it('見本の教材は ids.lock と一致する', () => {
    expect(lockIssues(GOOD)).toEqual([]);
  });

  it('本文の直しだけならハッシュは変わらない', () => {
    const root = copy();
    edit('ch00/sample-fill/problem.md', (s) => s.replace('看板を出す。', '看板を出してみる。'));
    expect(lockIssues(root)).toEqual([]);
  });

  it('判定に関わる中身を変えて rev が同じなら落とす。rev を上げたら content:lock で直る', () => {
    const root = copy();
    edit('ch00/sample-fill/Starter.java', (s) => s.replace('____', '___'));
    expect(lockIssues(root)).toEqual([
      expect.stringMatching(
        /step「ch00\.sample-fill」の判定に関わる中身が変わったのに rev が 2 のまま/,
      ),
    ]);
    // rev が同じままでは content:lock も書き直さない
    expect(runLock(root).ok).toBe(false);
    edit('ch00/sample-fill/problem.md', (s) => s.replace('rev: 2', 'rev: 3'));
    expect(lockIssues(root)).toEqual([expect.stringMatching(/rev が上がった/)]);
    expect(runLock(root).ok).toBe(true);
    expect(lockIssues(root)).toEqual([]);
    expect(readFileSync(path.join(root, 'ids.lock'), 'utf8')).toMatch(
      /^step ch00\.sample-fill 3 /m,
    );
  });

  it('公開済みの ID が無くなったら落とす（content:lock では消えない）', () => {
    const root = copy();
    rmSync(path.join(root, 'ch00/sample-quiz'), { recursive: true });
    expect(lockIssues(root)).toEqual([
      expect.stringMatching(/step「ch00\.sample-quiz」が無くなった/),
    ]);
    runLock(root);
    expect(lockIssues(root)).toHaveLength(1);
  });

  it('公開したのに ids.lock に無ければ落とす。reviewed: false は要らない', () => {
    const root = copy();
    edit('ch00/sample-local/problem.md', (s) => s.replace('reviewed: false', 'reviewed: true'));
    expect(lockIssues(root)).toEqual([
      expect.stringMatching(/ch00\.sample-local」は公開済みなのに ids\.lock に無い/),
    ]);
    expect(runLock(root).ok).toBe(true);
  });

  it('ids.lock が無い・形が違う', () => {
    const root = copy();
    rmSync(path.join(root, 'ids.lock'));
    expect(lockIssues(root)).toEqual([expect.stringMatching(/ファイルが無い/)]);
    writeFileSync(path.join(root, 'ids.lock'), 'step ch00.x 1\nfoo bar\n');
    expect(lockIssues(root).slice(0, 2)).toEqual([
      expect.stringMatching(/1行目: 「step <ID> <rev> <ハッシュ12文字>」/),
      expect.stringMatching(/2行目: 知らない種類/),
    ]);
  });

  it('formatLock は種類 → ID の順に並べ、parseLock で読み戻せる', () => {
    const text = formatLock([
      { kind: 'gift', id: 'b', rev: null, hash: null },
      { kind: 'step', id: 'ch00.b', rev: 1, hash: '0123456789ab' },
      { kind: 'step', id: 'ch00.a', rev: 2, hash: 'ba9876543210' },
    ]);
    const lines = text.split('\n').filter((l) => !l.startsWith('#') && l !== '');
    expect(lines).toEqual(['step ch00.a 2 ba9876543210', 'step ch00.b 1 0123456789ab', 'gift b']);
    expect(parseLock(text).entries).toHaveLength(3);
  });
});
