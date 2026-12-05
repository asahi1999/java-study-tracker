// 設計書 12-2 の 4。初回の訪問 → 先読みが終わる → オフライン → 再読み込み → 実行できる（2回目の訪問を挟まない）。
// PWA（vite-plugin-pwa、clientsClaim）で、アプリ本体は事前キャッシュ、teavm-javac は先読みの取得でキャッシュに入る
import { expect, test } from '@playwright/test';

test('4. 初回の訪問 → 先読み → オフラインで再読み込みしても、画面が出て Java を実行できる', async ({
  page,
  context,
}) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: '見本の説明カード' })).toBeVisible();

  // Service Worker の管理下になり、先読み（Java の準備）が終わる
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null, null, {
    timeout: 30_000,
  });
  await expect(page.getByText('Java: 準備完了')).toBeVisible({ timeout: 60_000 });
  // 実行時のキャッシュに teavm-javac が入っている（設定の「オフライン用に保存済み」と同じ判定）
  await page.goto('./#/settings');
  await expect(page.getByText(/オフライン用に保存済みです/)).toBeVisible({ timeout: 30_000 });

  await context.setOffline(true);
  await page.goto('./#/');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: '見本の説明カード' })).toBeVisible();

  // 書く問題を地図から開いて実行する
  await page.goto('./#/step/ch00.sample-fill');
  await expect(page.getByRole('heading', { level: 1, name: '見本の穴埋め' })).toBeVisible();
  const editor = page.locator('.cm-content').first();
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(
    'void main() {\n    System.out.println("ようこそ");\n    System.out.println("見本の村");\n}\n',
  );
  await page.getByRole('button', { name: /^実行/ }).click();
  await expect(
    page.getByRole('region', { name: 'テスト' }).getByText('1 本の松明が全部ともった'),
  ).toBeVisible({ timeout: 60_000 });

  await context.setOffline(false);
});
