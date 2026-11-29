// 起動時の準備（v2）。DB を開いて meta.app を書き、対応ブラウザを判定して meta.java に残す（設計書 3-2・4-9）。
// 続けて v1 からの移行（3-3）。移行に失敗してもアプリは動かす（ホームの帯と設定で知らせる）
import { useEffect, useState } from 'react';

import { requestPersistentStorage } from '@/db/persistence';
import { migrateFromV1 } from '@/db/v1/migrate';
import { v2db } from '@/db/v2/database';
import { saveJavaSupport, touchApp } from '@/db/v2/meta';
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
      const now = services.now().toISOString();
      await touchApp(now, services.content.course.version);
      await saveJavaSupport(
        wasmGcSupported ? 'ok' : 'unsupported',
        now,
        wasmGcSupported ? null : 'WebAssembly GC（WasmGC）が使えない',
      );
      // 結果は画面に影響しないので待たない（N-DATA-2）
      void requestPersistentStorage();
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
