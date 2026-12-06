// 起動時の準備（v2）。DB を開いて meta.app を書き、対応ブラウザを判定して meta.java に残す（設計書 3-2・4-9）。
// おかえりの宝箱（9-5）と技カードの銅（9-3）を決め、続けて v1 からの移行（3-3）。移行に失敗してもアプリは動かす（ホームの帯と設定で知らせる）
import { useEffect, useState } from 'react';

import { requestPersistentStorage } from '@/db/persistence';
import { v2db } from '@/db/v2/database';
import { getMeta, saveJavaSupport, touchApp } from '@/db/v2/meta';
import { syncBronzeCards } from '@/db/v2/rewards';
import { bootWelcome } from '@/db/v2/welcome';
import { courseSteps } from '@/domain/progress/nextStep';
import { formatMinutes } from '@/lib/format';
import { useToastStore } from '@/stores/toastStore';

import type { AppServices } from './services';

export type BootState =
  { status: 'loading' } | { status: 'ready' } | { status: 'error'; message: string };

export function useBoot(services: AppServices, wasmGcSupported: boolean): BootState {
  const [state, setState] = useState<BootState>({ status: 'loading' });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await v2db.open();
      const nowDate = services.now();
      const now = nowDate.toISOString();
      // 宝箱は lastActiveAt を今にする前に決める（設計書 9-5）
      await bootWelcome(nowDate);
      await touchApp(now, services.content.course.version);
      await saveJavaSupport(
        wasmGcSupported ? 'ok' : 'unsupported',
        now,
        wasmGcSupported ? null : 'WebAssembly GC（WasmGC）が使えない',
      );
      // 結果は画面に影響しないので待たない（N-DATA-2）
      void requestPersistentStorage();
      // 技カード（銅）は過去のクリアからも埋める（設計書 13章 フェーズ4b）
      await syncBronzeCards(courseSteps(services.content.course));
      // 移行が済んでいれば、移行の処理（Zod の検査を含む）は読み込まない（最終レビュー M-1）
      const migration = await getMeta('migration');
      if (migration?.status === 'done' || migration?.status === 'not-found') return;
      const { migrateFromV1 } = await import('@/db/v1/migrate');
      const outcome = await migrateFromV1(now);
      if (outcome.kind === 'migrated' && outcome.hasLegacy) {
        useToastStore.getState().show({
          title: `v1 の学習記録 ${formatMinutes(outcome.totalMinutes)}を『旧記録』に引き継ぎました`,
          action: { label: '旧記録を見る', to: '/journal?tab=legacy' },
        });
      }
    })().then(
      () => !cancelled && setState({ status: 'ready' }),
      (e: unknown) =>
        !cancelled &&
        setState({
          status: 'error',
          message: `データベースを開けませんでした: ${String((e as Error)?.message ?? e)}`,
        }),
    );
    return () => {
      cancelled = true;
    };
  }, [services, wasmGcSupported]);
  return state;
}
