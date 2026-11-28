import { describe, expect, it } from 'vitest';

import { excerptLine } from '@/domain/progress/dex';

import { v2db } from './database';
import { recordDex } from './dex';
import { recordAttempt } from './progress';

const A = { id: 'ch00.a', chapter: 0, type: 'fill' as const, rev: 1 };
const B = { id: 'ch00.b', chapter: 0, type: 'fill' as const, rev: 1 };
const broken = 'void main() {\n    System.out.println("x")\n}\n';
const fixed = 'void main() {\n    System.out.println("x");\n}\n';
const fail = (errorIds: string[]) => ({
  result: 'compile-error' as const,
  passed: 0,
  total: 1,
  where: 'browser' as const,
  durationMs: null,
  errorIds,
});
const pass = {
  result: 'pass' as const,
  passed: 1,
  total: 1,
  where: 'browser' as const,
  durationMs: 1,
};

describe('recordDex（設計書 9-4）', () => {
  it('初めて出たエラーを発見、同じステップでクリアしたら捕獲', async () => {
    await recordAttempt(A, fail(['semicolon-expected']), 't1');
    const found = await recordDex(
      A,
      { hits: [{ id: 'semicolon-expected', line: 2 }], code: broken, cleared: false },
      't1',
    );
    expect(found.map((c) => c.event)).toEqual(['discovered']);
    // 2回目は何もしない
    expect(
      await recordDex(
        A,
        { hits: [{ id: 'semicolon-expected', line: 2 }], code: broken, cleared: false },
        't2',
      ),
    ).toEqual([]);

    await recordAttempt(A, pass, 't3');
    const caught = await recordDex(A, { hits: [], code: fixed, cleared: true }, 't3');
    expect(caught.map((c) => c.event)).toEqual(['captured']);
    const entry = await v2db.dex.get('semicolon-expected');
    expect(entry).toMatchObject({
      discoveredStepId: 'ch00.a',
      capturedAt: 't3',
      capturedStepId: 'ch00.a',
    });
    expect(excerptLine(entry?.capturedExcerpt ?? '')).toBe(2);
    expect(entry?.capturedExcerpt).toContain('println("x");');
  });

  it('別のステップでクリアしても、そのステップで出ていなければ捕獲にしない', async () => {
    await recordAttempt(A, fail(['semicolon-expected']), 't1');
    await recordDex(
      A,
      { hits: [{ id: 'semicolon-expected', line: 2 }], code: broken, cleared: false },
      't1',
    );
    await recordAttempt(B, pass, 't2');
    expect(await recordDex(B, { hits: [], code: fixed, cleared: true }, 't2')).toEqual([]);
    // B でも出てからクリアすれば捕獲
    await recordAttempt(B, fail(['semicolon-expected']), 't3');
    await recordAttempt(B, pass, 't4');
    const caught = await recordDex(B, { hits: [], code: fixed, cleared: true }, 't4');
    expect(caught[0]?.put.capturedStepId).toBe('ch00.b');
  });
});
