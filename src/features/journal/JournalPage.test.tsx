import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { migrateFromV1 } from '@/db/v1/migrate';
import { v2db } from '@/db/v2/database';
import { emptyProgress } from '@/db/v2/progress';
import type { MetaMigration } from '@/db/v2/types';

import invalid from '../../../tests/fixtures/v1/invalid.json';
import seedOnly from '../../../tests/fixtures/v1/seed-only.json';
import withRecords from '../../../tests/fixtures/v1/with-records.json';
import { renderApp } from '../../../tests/renderApp';
import { createV1Database } from '../../../tests/v1Db';

describe('記録（F-LOG）', () => {
  it('この記録: 週ごとの学習時間とクリアの数。休みの週も並べ、0分の週は並べない', async () => {
    const at = (iso: string) => ({
      ...emptyProgress({ id: iso, chapter: 0, type: 'fill' }),
      status: 'cleared' as const,
      clearedAt: iso,
    });
    await v2db.progress.bulkPut([at('2026-12-01T03:00:00.000Z'), at('2026-12-02T03:00:00.000Z')]);
    const session = (id: string, weekStart: string, activeSeconds: number) => ({
      id,
      kind: 'app' as const,
      startedAt: `${weekStart}T03:00:00.000Z`,
      endedAt: `${weekStart}T04:00:00.000Z`,
      activeSeconds,
      day: weekStart,
      weekStart,
      stepId: null,
    });
    await v2db.sessions.bulkPut([session('a', '2026-11-30', 7800), session('b', '2026-11-23', 30)]);
    await v2db.restWeeks.put({ weekStart: '2026-12-07', createdAt: '2026-12-07T00:00:00.000Z' });
    await renderApp('/journal');
    const rows = await screen.findAllByRole('row');
    expect(rows.slice(1).map((r) => r.textContent)).toEqual([
      '12/7〜12/13休み0',
      '11/30〜12/62時間10分2',
    ]);
  });

  it('旧記録: v1 のメモ（Markdown。HTML は出さない）・URL・ログ・旧バッジを読める', async () => {
    await createV1Database(withRecords);
    await migrateFromV1('2026-12-01T10:00:00.000Z');
    const { user } = await renderApp('/journal');
    await user.click(await screen.findByRole('tab', { name: '旧記録（v1）' }));
    expect(await screen.findByText('3時間15分')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ふりかえり' })).toBeInTheDocument();
    expect(screen.getAllByText(/nextInt/).length).toBeGreaterThan(0);
    // HTML は動かさず、書いた文字のまま見せる（学習者の文章は消さない）
    expect(document.querySelector('script')).toBeNull();
    expect(
      screen.getByText(/<script>alert\(1\)<\/script>メモの中の HTML は表示しない/),
    ).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'https://github.com/asahi-example/number-game' });
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText('数当てゲームの判定を書いた')).toBeInTheDocument();
    const badges = screen.getByRole('region', { name: /旧バッジ/ });
    expect(within(badges).getByText('はじめの一歩')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '旧記録（v1）' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('v1 の検査を通らないデータでも、メモとログは読める', async () => {
    await createV1Database(invalid);
    await migrateFromV1('2026-12-01T10:00:00.000Z');
    await renderApp('/journal?tab=legacy');
    expect(await screen.findByText(/v1 の検査を通らない部分がありました/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ふりかえり' })).toBeInTheDocument();
    expect(screen.getByText('数当てゲームの判定を書いた')).toBeInTheDocument();
  });

  it('v1 の記録が無い・読めなかったときの文', async () => {
    await createV1Database(seedOnly);
    await migrateFromV1('2026-12-01T10:00:00.000Z');
    await v2db.legacy.clear();
    const first = await renderApp('/journal?tab=legacy');
    expect(await screen.findByText('v1 の記録はありません。')).toBeInTheDocument();
    first.unmount();

    const failed: MetaMigration = {
      key: 'migration',
      status: 'failed',
      at: 't',
      error: '開けない',
      hasLegacy: false,
    };
    await v2db.meta.put(failed);
    await renderApp('/journal?tab=legacy');
    expect(
      await screen.findByText(/v1 の記録を読み込めませんでした（開けない）/),
    ).toBeInTheDocument();
  });
});
