// 設計書 12-2 の 5: 非対応のブラウザ（WebAssembly.validate が false）→「Chrome で開く」の案内が出る。
// 書く問題で「手元で実行」の出力を貼ると判定される（JqCheck.java を JDK で動かすところは
// scripts/lib/jqCheck.teavm.test.ts で確かめる。ここでは貼り付けの判定までを本番のビルドで通す）
import { type Download, expect, type Page, test } from '@playwright/test';

/** 保存されたファイルの中身（Node の型を使わずに読む） */
async function downloadedText(download: Download): Promise<string> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk as Uint8Array);
  const bytes = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.length;
  }
  return new TextDecoder().decode(bytes);
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' || /Content Security Policy/i.test(m.text())) errors.push(m.text());
  });
  return errors;
}

const RS = '\u001e';

/** java JqCheck.java で出る文字（見本の穴埋めを解いたとき。ターミナルからのコピーで U+001E が消えた行も混ぜる） */
const LOCAL_OUTPUT = [
  '$ java JqCheck.java',
  '',
  `${RS}@@jq {"t":"hello","v":2,"step":"ch00.sample-fill","rev":2,"source":"compact"}`,
  'ようこそ',
  '見本の村',
  '',
  `${RS}@@jq {"t":"case","stage":0,"i":0,"name":"\\u305d\\u306e\\u307e\\u307e\\u5b9f\\u884c","ok":null,"actual":"\\u3088\\u3046\\u3053\\u305d\\n\\u898b\\u672c\\u306e\\u6751\\n","error":null}`,
  'ようこそ',
  '見本の村',
  '',
  '@@jq {"t":"case","stage":1,"i":1,"name":"\\u770b\\u677f","ok":true,"actual":"\\u3088\\u3046\\u3053\\u305d\\n\\u898b\\u672c\\u306e\\u6751\\n","error":null}',
  '',
  '@@jq {"t":"stage","stage":1,"passed":1,"total":1}',
  '',
  `${RS}@@jq {"t":"done","step":"ch00.sample-fill","rev":2,"passed":1,"total":1}`,
  '',
].join('\n');

test('5. 非対応のブラウザ → 「Chrome で開く」の案内。書く問題で「手元で実行」の出力を貼ると判定される', async ({
  page,
}) => {
  const errors = watchErrors(page);
  // WasmGC の無いブラウザのふり（設計書 4-9）
  await page.addInitScript(() => {
    WebAssembly.validate = () => false;
  });

  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: '見本の説明カード' })).toBeVisible();
  await expect(page.getByText('Java: このブラウザでは動きません')).toBeVisible();

  // 説明カード: 案内が出て、「動かしてみる」は隠す
  await page.goto('./#/step/ch00.sample-card');
  await expect(page.getByRole('heading', { level: 1, name: '見本の説明カード' })).toBeVisible();
  const banner = page.getByRole('region', { name: 'このブラウザについて' });
  await expect(
    banner.getByText(
      'このブラウザでは Java を動かせません。Chrome で開くか、『手元で実行』を使ってください',
    ),
  ).toBeVisible();
  await expect(banner.getByRole('button', { name: 'URL をコピー' })).toBeVisible();
  await expect(page.getByRole('button', { name: /動かしてみる/ })).toHaveCount(0);

  // 書く問題: 主ボタンが「手元で実行」
  await page.goto('./#/step/ch00.sample-fill');
  await expect(page.getByRole('heading', { level: 1, name: '見本の穴埋め' })).toBeVisible();
  const editor = page.getByRole('region', { name: 'エディタ' });
  await expect(editor.getByRole('button', { name: /^実行/ })).toHaveCount(0);
  await editor.getByRole('button', { name: /^手元で実行/ }).click();

  const dialog = page.getByRole('dialog', { name: '手元で実行' });
  await expect(dialog.getByText('java JqCheck.java')).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'JqCheck.java をダウンロード' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('JqCheck.java');
  const source = await downloadedText(download);
  expect(source.split('\n')[1]).toBe(
    'class JqCheck { public static void main(String[] a) { JqRun.main(a); } }',
  );
  expect(source).toContain('static final String STEP = "ch00.sample-fill";');

  await dialog.getByRole('textbox', { name: /ここに貼ります/ }).fill(LOCAL_OUTPUT);
  await dialog.getByRole('button', { name: '貼った出力で判定する' }).click();

  await expect(dialog).toBeHidden();
  const tests = page.getByRole('region', { name: 'テスト' });
  await expect(tests.getByText('1 本の松明が全部ともった')).toBeVisible();
  await expect(page.getByText('手元（JDK 25）で動かして貼った結果です')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'ステップクリア' })).toBeVisible();

  // 記録が残る（再読み込みしても「クリア済み」）
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: '見本の穴埋め' })).toBeVisible();
  await expect(page.getByText('このステップはクリア済みです（記録は残っています）')).toBeVisible();

  expect(errors).toEqual([]);
});
