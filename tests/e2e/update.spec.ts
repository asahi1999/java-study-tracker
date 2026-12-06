// アプリの更新の知らせ（設計書 11-3、F-SET-4。最終レビュー M-5）。
// SW の管理下で sw.js が変わる → 「更新があります」→ 書きかけを入力した直後に「更新する」→ 読み直しても書きかけが残る
import { expect, test } from '@playwright/test';

const FS_MODULE = 'node:fs';
/** e2e のビルド（package.json の e2e:build）の sw.js。playwright.config.ts の webServer が配る */
const SW_PATH = '.cache/e2e-dist/sw.js';

test('5. 新しい版の sw.js が来たら「更新があります」を出し、更新しても書きかけを失わない', async ({
  page,
}) => {
  await page.goto('./#/step/ch00.sample-fill');
  await expect(page.getByRole('heading', { level: 1, name: '見本の穴埋め' })).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null, null, {
    timeout: 30_000,
  });

  // 配っている sw.js の末尾にコメントを足して「新しい版」にする（1バイトでも違えば新しい SW になる）。
  // SW の取得は page.route・context.route では差し替えられないので、vite preview が配るファイルを書き換え、最後に戻す。
  // tests/ はブラウザの型で型チェックするので、Node の fs は型を追わない動的 import で読む（ERRORS.md 2026-11-29）
  const fs = (await import(/* @vite-ignore */ FS_MODULE)) as {
    readFileSync(path: string, encoding: 'utf8'): string;
    writeFileSync(path: string, data: string): void;
  };
  const original = fs.readFileSync(SW_PATH, 'utf8');
  fs.writeFileSync(SW_PATH, `${original}\n// e2e: 新しい版\n`);
  try {
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      await registration?.update();
    });
    const banner = page.getByRole('status').filter({ hasText: '更新があります' });
    await expect(banner).toBeVisible({ timeout: 30_000 });

    // 書きかけを入力し、自動保存を待たずに（1秒以内に）更新する
    const editor = page.locator('.cm-content').first();
    await editor.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await page.keyboard.insertText(
      'void main() {\n    System.out.println("更新の前に書いた");\n}\n',
    );
    await banner.getByRole('button', { name: '更新する' }).click();

    // 新しい SW に切り替わって読み直される。書きかけはそのまま
    await expect(page.getByRole('heading', { level: 1, name: '見本の穴埋め' })).toBeVisible({
      timeout: 30_000,
    });
    await expect(banner).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('.cm-content').first()).toContainText('更新の前に書いた', {
      timeout: 30_000,
    });
  } finally {
    fs.writeFileSync(SW_PATH, original);
  }
});
