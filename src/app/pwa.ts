// PWA の小さな道具（設計書 11-2・11-3）。キャッシュの名前は src/runtime/java/assets.ts
import { OFFLINE_ASSET_PATHS, TEAVM_CACHE_NAME, TEAVM_CACHE_PREFIX } from '@/runtime/java/assets';

/** 書きかけの保存待ちを、待たずに保存させる合図（useAutoSave が聞く）。更新で再読み込みする前に出す */
export const FLUSH_DRAFTS_EVENT = 'jq:flush-drafts';

/** 版が古い teavm-javac のキャッシュを消す（cleanupOutdatedCaches は事前キャッシュしか消さない） */
export async function cleanupOldTeavmCaches(): Promise<string[]> {
  if (typeof caches === 'undefined') return [];
  const old = (await caches.keys()).filter(
    (k) => k.startsWith(TEAVM_CACHE_PREFIX) && k !== TEAVM_CACHE_NAME,
  );
  await Promise.all(old.map((k) => caches.delete(k)));
  return old;
}

/** オフライン用に保存済みか（Java の実行に要るファイルが全部キャッシュにあるか）。調べられなければ null */
export async function isOfflineReady(
  baseUrl: string = import.meta.env.BASE_URL,
): Promise<boolean | null> {
  if (typeof caches === 'undefined' || !(await caches.has(TEAVM_CACHE_NAME))) {
    return typeof caches === 'undefined' ? null : false;
  }
  const cache = await caches.open(TEAVM_CACHE_NAME);
  const hits = await Promise.all(
    OFFLINE_ASSET_PATHS.map((p) =>
      cache.match(new URL(baseUrl + p, location.href).href, { ignoreVary: true }),
    ),
  );
  return hits.every((h) => h !== undefined);
}

/** teavm-javac のキャッシュを消す（設定の「保存し直す」。消したあとに再読み込みすると取り直す） */
export async function clearTeavmCache(): Promise<void> {
  if (typeof caches === 'undefined') return;
  await caches.delete(TEAVM_CACHE_NAME);
}

/**
 * ページが Service Worker の管理下になるまで待つ（先読みの取得をキャッシュに入れるため。設計書 4-10）。
 * 本番のビルドだけ。来なければ timeoutMs で先へ進む
 */
export async function waitForServiceWorkerControl(timeoutMs = 8000): Promise<void> {
  const sw = typeof navigator === 'undefined' ? undefined : navigator.serviceWorker;
  if (!import.meta.env.PROD || !sw || sw.controller) return;
  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, timeoutMs);
    sw.addEventListener(
      'controllerchange',
      () => {
        window.clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}
