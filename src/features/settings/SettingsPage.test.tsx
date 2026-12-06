import { screen, waitFor, within } from '@testing-library/react';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { migrateFromV1 } from '@/db/v1/migrate';
import { V1_DB_NAME, v2db } from '@/db/v2/database';
import { getMeta } from '@/db/v2/meta';
import { emptyProgress } from '@/db/v2/progress';
import type { MetaMigration } from '@/db/v2/types';
import { downloadText } from '@/lib/download';
import { useToastStore } from '@/stores/toastStore';

import withRecords from '../../../tests/fixtures/v1/with-records.json';
import { NOW, renderApp } from '../../../tests/renderApp';
import { createV1Database } from '../../../tests/v1Db';

vi.mock('@/lib/download', () => ({ downloadText: vi.fn() }));

const downloaded = () => vi.mocked(downloadText).mock.calls;

beforeEach(() => {
  vi.mocked(downloadText).mockClear();
});

function jsonFile(value: unknown, name = 'backup.json') {
  return new File([JSON.stringify(value)], name, { type: 'application/json' });
}

describe('設定（F-SET・F-DATA）', () => {
  it('テーマとタイルの大きさを meta.settings に保存する', async () => {
    const { user } = await renderApp('/settings');
    await user.click(await screen.findByRole('radio', { name: 'ダーク' }));
    await waitFor(async () => expect((await getMeta('settings'))?.theme).toBe('dark'));
    await user.click(screen.getByRole('radio', { name: '32px' }));
    await waitFor(async () => expect((await getMeta('settings'))?.tileSize).toBe(32));
    expect(screen.getByRole('radio', { name: '32px' })).toBeChecked();
  });

  it('エクスポートで v2 の JSON を保存し、インポートは件数を見せて確かめてから置き換える', async () => {
    await v2db.progress.put({
      ...emptyProgress({ id: 'ch00.a', chapter: 0, type: 'fill' }),
      status: 'cleared',
      clearedAt: '2026-12-01T00:00:00.000Z',
    });
    const { user } = await renderApp('/settings');
    await user.click(await screen.findByRole('button', { name: /^エクスポート/ }));
    await waitFor(() => expect(downloaded()).toHaveLength(1));
    const [text, fileName] = downloaded()[0];
    expect(fileName).toMatch(/^java-study-tracker-v2-/);
    expect(screen.getByText(`${fileName} の保存を始めました`)).toBeInTheDocument();

    await v2db.progress.clear();
    await user.upload(screen.getByLabelText(/インポート/), jsonFile(JSON.parse(text)));
    const dialog = await screen.findByRole('dialog', { name: 'この内容で読み込みますか？' });
    expect(within(dialog).getByText('クリアしたステップ').nextSibling).toHaveTextContent('1件');
    await user.click(within(dialog).getByRole('button', { name: 'すべて置き換える' }));
    await waitFor(async () => expect((await v2db.progress.get('ch00.a'))?.status).toBe('cleared'));
    await waitFor(() =>
      expect(useToastStore.getState().toasts.map((t) => t.title)).toContain(
        'データを読み込みました',
      ),
    );
  });

  it('v1 形式のファイルは「旧記録を置き換える」。壊れたファイルは理由を出して何も変えない', async () => {
    const { user } = await renderApp('/settings');
    const input = await screen.findByLabelText(/インポート/);
    await user.upload(input, new File(['{'], 'broken.json', { type: 'application/json' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('JSON として読み込めませんでした');

    await user.upload(input, jsonFile(withRecords, 'v1.json'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/3件（合計 3時間15分）/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: '旧記録を置き換える' }));
    await waitFor(async () =>
      expect(await v2db.legacy.get('v1')).toMatchObject({ source: 'json' }),
    );
  });

  it('v1 の DB が無ければ、書き出し・読み直しは押せず理由を出す', async () => {
    const { user } = await renderApp('/settings');
    const exportButton = await screen.findByRole('button', {
      name: 'v1 のデータを JSON で書き出す',
    });
    await waitFor(() => expect(exportButton).toBeDisabled());
    expect(screen.getByRole('button', { name: 'v1 のデータから読み直す' })).toBeDisabled();
    expect(screen.getByText('このブラウザに v1 のデータはありません')).toBeInTheDocument();
    void user;
  });

  it('v1 の DB があれば、JSON で書き出せ、確かめてから読み直せる。移行の状態を出す', async () => {
    await createV1Database(withRecords);
    const failed: MetaMigration = {
      key: 'migration',
      status: 'failed',
      at: '2026-12-01T00:00:00.000Z',
      error: '開けない',
      hasLegacy: false,
    };
    await v2db.meta.put(failed);
    const { user } = await renderApp('/settings');
    expect(await screen.findByText(/読み込めませんでした（開けない）/)).toBeInTheDocument();
    const exportButton = screen.getByRole('button', { name: 'v1 のデータを JSON で書き出す' });
    await waitFor(() => expect(exportButton).toBeEnabled());
    await user.click(exportButton);
    await waitFor(() => expect(downloaded()).toHaveLength(1));
    expect(JSON.parse(downloaded()[0][0])).toMatchObject({ schemaVersion: 1 });
    expect(downloaded()[0][1]).toMatch(/^java-study-tracker-v1-/);

    await user.click(screen.getByRole('button', { name: 'v1 のデータから読み直す' }));
    const confirm = screen.getByRole('button', { name: '読み直す' });
    expect(confirm).toHaveFocus();
    await user.click(confirm);
    expect(
      await screen.findByText('読み直しました（学習ログの合計 3時間15分）'),
    ).toBeInTheDocument();
    expect(await getMeta('migration')).toMatchObject({ status: 'done', hasLegacy: true });
  });

  it('旧データ（v1 の DB）の削除（F-DATA-3）: 移行が済むまで押せない。確かめてから消し、旧記録は残す', async () => {
    await createV1Database(withRecords);
    const failed: MetaMigration = {
      key: 'migration',
      status: 'failed',
      at: '2026-12-01T00:00:00.000Z',
      error: '開けない',
      hasLegacy: false,
    };
    await v2db.meta.put(failed);
    const { user } = await renderApp('/settings');
    const del = await screen.findByRole('button', { name: 'v1 のデータを削除する' });
    expect(del).toBeDisabled();
    expect(await screen.findByText(/旧記録への移行が済んでから削除できます/)).toBeInTheDocument();

    // 読み直して移行が済むと押せる
    await user.click(screen.getByRole('button', { name: 'v1 のデータから読み直す' }));
    await user.click(screen.getByRole('button', { name: '読み直す' }));
    await waitFor(() => expect(del).toBeEnabled());
    await user.click(del);
    expect(screen.getByText(/削除すると元に戻せず/)).toBeInTheDocument();
    const yes = screen.getByRole('button', { name: '削除する' });
    expect(yes).toHaveFocus();
    // やめる → 何も消さない
    await user.click(screen.getByRole('button', { name: 'やめる' }));
    expect(await Dexie.exists(V1_DB_NAME)).toBe(true);

    await user.click(screen.getByRole('button', { name: 'v1 のデータを削除する' }));
    await user.click(screen.getByRole('button', { name: '削除する' }));
    expect(
      await screen.findByText('v1 のデータを削除しました。旧記録はそのまま残っています'),
    ).toBeInTheDocument();
    expect(await Dexie.exists(V1_DB_NAME)).toBe(false);
    expect(await v2db.legacy.get('v1')).toMatchObject({ source: 'indexeddb' });
    expect(screen.queryByRole('button', { name: 'v1 のデータを削除する' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'v1 のデータから読み直す' })).toBeDisabled();
  });

  describe('旧データの削除は、このブラウザの v1 が旧記録に入っていると確かめられたときだけ（最終レビュー H1）', () => {
    /** v1 の DB に学習ログを1行足す（移行のあとで v1 を使った） */
    async function addV1Log() {
      const db = new Dexie(V1_DB_NAME);
      await db.open();
      await db.table('logs').add({
        id: 'log-late',
        date: '2026-11-30',
        minutes: 30,
        weekId: 'week-01',
        content: '移行のあとに足した記録',
        source: 'manual',
        createdAt: '2026-11-30T21:00:00.000Z',
      });
      db.close();
    }

    it('起動時の移行のあとは押せ、確認の文に消えるものを書く', async () => {
      await createV1Database(withRecords);
      await migrateFromV1(NOW.toISOString());
      const { user } = await renderApp('/settings');
      const del = await screen.findByRole('button', { name: 'v1 のデータを削除する' });
      await waitFor(() => expect(del).toBeEnabled());
      await user.click(del);
      expect(screen.getByText('学習ログ 3件（合計 3時間15分）')).toBeInTheDocument();
      expect(screen.getByText('週のメモ 2件・バッジ 2個')).toBeInTheDocument();
      expect(
        screen.getByText(/同じ中身が v2 の旧記録に入っていることを確かめた/),
      ).toBeInTheDocument();
    });

    it('移行のあとで v1 の JSON を読み込むと押せない（このブラウザの v1 が旧記録に無い）', async () => {
      await createV1Database(withRecords);
      await migrateFromV1(NOW.toISOString());
      const other = structuredClone(withRecords);
      other.data.logs = other.data.logs.slice(0, 1);
      const { user } = await renderApp('/settings');
      const del = await screen.findByRole('button', { name: 'v1 のデータを削除する' });
      await waitFor(() => expect(del).toBeEnabled());

      await user.upload(screen.getByLabelText(/インポート/), jsonFile(other, 'other-v1.json'));
      const dialog = await screen.findByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: '旧記録を置き換える' }));
      await waitFor(async () =>
        expect(await v2db.legacy.get('v1')).toMatchObject({ source: 'json' }),
      );
      expect(await getMeta('migration')).toMatchObject({ status: 'done' });
      await waitFor(() => expect(del).toBeDisabled());
      expect(screen.getByText(/ファイルから読み込んだもので/)).toBeInTheDocument();

      // 読み直すと、このブラウザの v1 が旧記録に入るので押せる
      await user.click(screen.getByRole('button', { name: 'v1 のデータから読み直す' }));
      await user.click(screen.getByRole('button', { name: '読み直す' }));
      await waitFor(() => expect(del).toBeEnabled());
    });

    it('v2 のバックアップで別のブラウザの旧記録が入ったときは押せない', async () => {
      await createV1Database(withRecords);
      await migrateFromV1(NOW.toISOString());
      // 別のブラウザで移した旧記録（source は indexeddb）が、v2 の読み込みで入った
      const other = structuredClone(withRecords);
      other.data.logs = other.data.logs.slice(0, 1);
      const legacy = (await v2db.legacy.get('v1'))!;
      await v2db.legacy.put({
        ...legacy,
        importedAt: '2026-11-25T00:00:00.000Z',
        data: { ...(legacy.data as object), logs: other.data.logs },
      });
      await renderApp('/settings');
      const del = await screen.findByRole('button', { name: 'v1 のデータを削除する' });
      await waitFor(() => expect(screen.getByText(/中身が違います/)).toBeInTheDocument());
      expect(del).toBeDisabled();
    });

    it('移行のあとで v1 に記録が増えたときは押せない', async () => {
      await createV1Database(withRecords);
      await migrateFromV1(NOW.toISOString());
      await addV1Log();
      // 自動の移行は済んでいるので読み直さない
      expect(await migrateFromV1(NOW.toISOString())).toEqual({ kind: 'skipped' });
      await renderApp('/settings');
      const del = await screen.findByRole('button', { name: 'v1 のデータを削除する' });
      await waitFor(() => expect(screen.getByText(/中身が違います/)).toBeInTheDocument());
      expect(del).toBeDisabled();
    });

    it('確認の文を出したあとで v1 が変わったら、［削除する］でも消さない', async () => {
      await createV1Database(withRecords);
      await migrateFromV1(NOW.toISOString());
      const { user } = await renderApp('/settings');
      const del = await screen.findByRole('button', { name: 'v1 のデータを削除する' });
      await waitFor(() => expect(del).toBeEnabled());
      await user.click(del);
      await addV1Log();
      await user.click(screen.getByRole('button', { name: '削除する' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('削除しませんでした');
      expect(await Dexie.exists(V1_DB_NAME)).toBe(true);
      expect(screen.getByRole('button', { name: 'v1 のデータを削除する' })).toBeDisabled();
    });
  });

  it('Java 実行環境の状態と、準備のボタン', async () => {
    const { user, runner } = await renderApp('/settings');
    expect(await screen.findByText('Java: 準備完了')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '今すぐ準備する' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '使えるかもう一度確かめる' }));
    expect(await screen.findByText(/このブラウザ(で|では) Java を動かせ/)).toBeInTheDocument();
    expect(runner.prepareCount).toBe(0);
  });
});
