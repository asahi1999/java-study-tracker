import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

import { cspPlugin } from './scripts/lib/csp.ts';
import { TEAVM_CACHE_NAME } from './src/runtime/java/assets.ts';

// 設定画面に出すアプリのバージョン。package.json の version を正本にする
const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string };

const BASE = '/java-study-tracker/';

export default defineConfig({
  // GitHub Pages では https://<ユーザー名>.github.io/java-study-tracker/ で配信されるため
  base: BASE,
  plugins: [
    react(),
    cspPlugin(),
    // PWA（設計書 11章）。アプリ本体と教材は事前キャッシュ、teavm-javac とフォントは初回の取得でキャッシュ
    VitePWA({
      registerType: 'prompt', // 書いている途中に勝手に再読み込みしない（F-SET-4）
      injectRegister: false, // 登録は useRegisterSW（src/app/PwaUpdate.tsx）で、表示のあとに
      manifest: {
        name: 'Java ダンジョン工房',
        short_name: 'ダンジョン工房',
        description: 'ブラウザで Java を書いて動かし、出力の文字でダンジョンを描いて学ぶアプリ',
        lang: 'ja',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        // index.html の theme-color（ダークの上の帯 --topbar）と、起動の画面の地（--bg）にそろえる（最終レビュー L-5）
        background_color: '#1a1824',
        theme_color: '#14121b',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        cacheId: 'java-study-tracker', // 同じオリジンのほかのサイトと分ける
        clientsClaim: true, // 初回の訪問から SW の管理下にする（無いと初回の先読みがキャッシュに入らない。04-spikes.md 3章）
        // フォント（woff2）は事前キャッシュしない（05-visual-design.md 4-3）
        // md は licenses.md（ライセンスの画面。オフラインでも見られるように）
        globPatterns: ['**/*.{js,css,html,svg,png,json,md}'],
        globIgnores: ['java/**', 'java-quest/**'],
        navigateFallback: 'index.html',
        // 告知の Markdown・teavm-javac・作業フォルダへ直接移動したときに、アプリの index.html を返さない（最終レビュー L-3）
        navigateFallbackDenylist: [/\/java\//, /\/java-quest\//, /\.md$/],
        cleanupOutdatedCaches: true,
        // urlPattern は SW に文字として書き出されるので、外の変数を使わない正規表現で書く
        runtimeCaching: [
          {
            // manifest.json は版のフォルダの外にあり、中身が変わるのでネットを先に見る
            urlPattern: /\/java-study-tracker\/java\/manifest\.json(\?.*)?$/,
            handler: 'NetworkFirst',
            options: { cacheName: 'java-study-tracker-java-manifest' },
          },
          {
            urlPattern: /\/java-study-tracker\/java\//,
            handler: 'CacheFirst', // フォルダ名に版があるので、中身は変わらない
            // JS の応答に Vary が付くと、Worker の importScripts の取得と照合できないことがある（e2e で確認）
            options: { cacheName: TEAVM_CACHE_NAME, matchOptions: { ignoreVary: true } },
          },
          {
            urlPattern: /\.woff2?(\?.*)?$/,
            handler: 'CacheFirst', // ファイル名にハッシュが付く
            options: { cacheName: 'java-study-tracker-fonts' },
          },
          {
            urlPattern: /\/java-study-tracker\/java-quest\//,
            handler: 'NetworkFirst',
            options: { cacheName: 'java-study-tracker-workspace' },
          },
        ],
      },
    }),
  ],
  // 開発サーバーは決まったポートで動かす（設計書 2-2）。ポートが変わると IndexedDB の保存先が変わり、
  // 学んだ記録が見えなくなるので、使われていたら別のポートに移らずに止める
  server: { port: 5179, strictPort: true },
  build: {
    // ホーム以外の画面は遅延読み込み（src/app/routes.tsx）。最初に読む JS は gzip で約235KB（N-PERF-2 の 250KB 以下）。
    // 最初のチャンクは React・Dexie・Markdown をまとめているので圧縮前で 500KB を少し超える。警告の線をそこに合わせる
    chunkSizeWarningLimit: 700,
    // 本番の JS に入れた npm のパッケージのライセンスを licenses.md に書き出し、ライセンスの画面で出す（最終レビュー M-4）
    license: { fileName: 'licenses.md' },
    // 小さいフォントを data: URI にしない（CSP の font-src 'self' で止められるため。設計書 11-4）
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
  },
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // 教材の JSON の置き場所（src/content/loader.ts）。e2e のビルドだけ JQ_GENERATED_DIR で差し替える
      '@content-generated': process.env.JQ_GENERATED_DIR
        ? path.resolve(process.env.JQ_GENERATED_DIR)
        : fileURLToPath(new URL('./src/content/generated', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    // 本物の teavm-javac と JDK を使うテストは npm run test:teavm（vitest.teavm.config.ts）で動かす
    exclude: ['**/node_modules/**', '**/dist/**', '**/*.teavm.test.ts', 'tests/e2e/**'],
    // 1件のテストの上限時間。初期値の5秒では、ほかの処理でパソコンが忙しいときに、
    // IndexedDB を使う画面のテストが時間切れで失敗することがあった（負荷を3倍にすると1件で最大14秒）。
    // 画面の更新を待つ上限（tests/setup.ts の asyncUtilTimeout）より十分長くし、
    // 待っている途中でテストごと打ち切られないようにする
    testTimeout: 30_000,
    hookTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/main.tsx'],
      reporter: ['text', 'html'],
    },
  },
});
