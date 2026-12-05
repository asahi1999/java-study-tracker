// フェーズ4a「学びを助ける」: 手元で実行（5-6）、質問文（10章）、問題を報告（10-3）、非対応のブラウザ（4-9）、
// 教材の更新の知らせ（F-STEP-13）
import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { v2db } from '@/db/v2/database';
import { createFakeRunner, passedResult } from '@/runtime/java/fakeRunner';
import type { RunJob, RunResult } from '@/runtime/java/JavaRunner';
import { createUnsupportedRunner } from '@/runtime/java/support';

import { renderApp } from '../../../tests/renderApp';

const RS = '\u001e';

/** java JqCheck.java の出力（ハーネスの判定の行の形） */
function localOutput({
  step = 'ch00.sample-fill',
  rev = 2,
  ok = true,
}: { step?: string; rev?: number; ok?: boolean } = {}) {
  const passed = ok ? 1 : 0;
  return [
    `$ java JqCheck.java`,
    '',
    `${RS}@@jq {"t":"hello","v":2,"step":"${step}","rev":${rev},"source":"compact"}`,
    'ようこそ',
    '見本の村',
    '',
    `${RS}@@jq {"t":"case","stage":0,"i":0,"name":"そのまま実行","ok":null,"actual":"ようこそ\\n見本の村\\n","error":null}`,
    // 手元のターミナルからコピーすると U+001E が消えることがある
    `@@jq {"t":"case","stage":1,"i":1,"name":"看板","ok":${ok},${ok ? '' : '"expected":"ようこそ\\nようこそ\\n",'}"actual":"ようこそ\\n見本の村\\n","error":null}`,
    `@@jq {"t":"stage","stage":1,"passed":${passed},"total":1}`,
    `@@jq {"t":"done","step":"${step}","rev":${rev},"passed":${passed},"total":1}`,
    '',
  ].join('\n');
}

function failed(job: RunJob): RunResult {
  const base = passedResult(job, 'x\n');
  if (base.kind !== 'judged') throw new Error();
  const cases = base.stages[0].cases.map((c) => ({
    ...c,
    ok: false,
    expected: 'y\n',
    actual: 'x\n',
  }));
  return { ...base, passed: 0, stages: [{ ...base.stages[0], passed: 0, cases }] };
}

async function openLocal(user: Awaited<ReturnType<typeof renderApp>>['user']) {
  await user.click(screen.getByRole('button', { name: /^手元で実行/ }));
  return screen.getByRole('dialog', { name: '手元で実行' });
}

async function pasteAndJudge(
  user: Awaited<ReturnType<typeof renderApp>>['user'],
  dialog: HTMLElement,
  text: string,
) {
  await user.click(within(dialog).getByRole('textbox', { name: /ここに貼ります/ }));
  await user.paste(text);
  await user.click(within(dialog).getByRole('button', { name: '貼った出力で判定する' }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('手元で実行（設計書 5-6、F-STEP-10）', () => {
  it('JqCheck.java をコピーでき、貼った出力で判定して where: local で記録する', async () => {
    const { user, runner } = await renderApp('/step/ch00.sample-fill');
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    const dialog = await openLocal(user);
    expect(within(dialog).getByText(/手元では判定するだけです/)).toBeInTheDocument();
    expect(within(dialog).getByText('java JqCheck.java')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: '中身をコピー' }));
    const copied = await navigator.clipboard.readText();
    expect(copied.split('\n')[1]).toBe(
      'class JqCheck { public static void main(String[] a) { JqRun.main(a); } }',
    );
    expect(copied).toContain('System.out.println("____");'); // 今のエディタのコード
    expect(copied).toContain('System.setIn('); // JDK 版の StdinBridge
    expect(within(dialog).getByText(/中身をコピーしました/)).toBeInTheDocument();

    await pasteAndJudge(user, dialog, localOutput());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const tests = screen.getByRole('region', { name: 'テスト' });
    expect(await within(tests).findByText('1 本の松明が全部ともった')).toBeInTheDocument();
    expect(screen.getByText('手元（JDK 25）で動かして貼った結果です')).toBeInTheDocument();
    expect(screen.getByText('手元（JDK）の結果')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'ステップクリア' })).toBeInTheDocument();
    expect(runner.calls).toHaveLength(0); // ブラウザでは動かしていない
    await waitFor(async () =>
      expect(await v2db.progress.get('ch00.sample-fill')).toMatchObject({
        status: 'cleared',
        clearedRev: 2,
      }),
    );
    expect((await v2db.attempts.toArray()).map((a) => `${a.result}/${a.where}`)).toEqual([
      'pass/local',
    ]);
  });

  it('別の問題の出力は記録しない。判定の行が無いときも知らせる', async () => {
    const { user } = await renderApp('/step/ch00.sample-fill');
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    const dialog = await openLocal(user);
    await pasteAndJudge(user, dialog, localOutput({ step: 'ch02.other' }));
    expect(
      within(dialog).getByText(
        '別の問題（ch02.other）の出力のようです。この問題の JqCheck.java で動かしてください。',
      ),
    ).toBeInTheDocument();
    const box = within(dialog).getByRole('textbox', { name: /ここに貼ります/ });
    await user.clear(box);
    await user.paste('Hello\n');
    await user.click(within(dialog).getByRole('button', { name: '貼った出力で判定する' }));
    expect(within(dialog).getByText(/判定の行（@@jq で始まる行）も/)).toBeInTheDocument();
    expect(await v2db.attempts.count()).toBe(0);
  });

  it('古い版の JqCheck.java の結果は記録し、そう知らせる（クリアの rev は貼られた rev）', async () => {
    const { user } = await renderApp('/step/ch00.sample-fill');
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    await pasteAndJudge(user, await openLocal(user), localOutput({ rev: 1 }));
    expect(await screen.findByText('古い版の JqCheck.java の結果です。')).toBeInTheDocument();
    await waitFor(async () =>
      expect((await v2db.progress.get('ch00.sample-fill'))?.clearedRev).toBe(1),
    );
  });

  it('コンパイルエラーの出力: 自分のコードの行（−2）で説明し、図鑑の発見だけ記録する（合否は記録しない）', async () => {
    const { user } = await renderApp('/step/ch00.sample-fix');
    await screen.findByRole('heading', { level: 1, name: '見本の修理' });
    const text = [
      'JqCheck.java:5: エラー: 文字列リテラルが閉じられていません',
      '    System.out.println("見本の村);',
      '                       ^',
      'エラー1個',
      'エラー: コンパイルが失敗しました',
    ].join('\n');
    await pasteAndJudge(user, await openLocal(user), text);
    expect(await screen.findByRole('heading', { name: 'エラーの説明' })).toBeInTheDocument();
    expect(screen.getByText('文字列が閉じていない')).toBeInTheDocument(); // errors.yaml の summary（日本語の文言で判定）
    expect(screen.getByRole('button', { name: '3行目へ移動' })).toBeInTheDocument();
    await waitFor(async () => expect(await v2db.dex.get('unclosed-string')).toBeDefined());
    expect(await v2db.attempts.count()).toBe(0);
  });

  it('非対応のブラウザ: 書く問題の主ボタンは「手元で実行」。貼れば判定される（4-9、N-BR-3）', async () => {
    const { user } = await renderApp('/step/ch00.sample-fill', createUnsupportedRunner() as never);
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    expect(
      screen.getByText(
        'このブラウザでは Java を動かせません。Chrome で開くか、『手元で実行』を使ってください',
      ),
    ).toBeInTheDocument();
    const editor = screen.getByRole('region', { name: 'エディタ' });
    expect(within(editor).queryByRole('button', { name: /^実行/ })).not.toBeInTheDocument();
    // 問題文の列には出さない（主ボタンと重ねない）
    expect(screen.getAllByRole('button', { name: /^手元で実行/ })).toHaveLength(1);
    await pasteAndJudge(user, await openLocal(user), localOutput());
    expect(await screen.findByRole('heading', { name: 'ステップクリア' })).toBeInTheDocument();
  });
});

describe('質問文を作る（設計書 10章、F-ASK）', () => {
  it('要望を選び、問題・コード・結果・学習段階を入れた文をコピーして Claude を開く', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const runner = createFakeRunner({ respond: failed });
    const { user } = await renderApp('/step/ch00.sample-fill', runner);
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    await screen.findByRole('heading', { name: '期待と実際の違い' });

    await user.click(screen.getByRole('button', { name: /^質問文を作る/ }));
    const dialog = screen.getByRole('dialog', { name: '質問文を作る' });
    expect(within(dialog).getByRole('radio', { name: 'ヒントだけ' })).toBeChecked();
    await user.type(
      within(dialog).getByRole('textbox', { name: 'どこが怪しいと思う？（任意）' }),
      '2行目',
    );
    await user.click(within(dialog).getByRole('radio', { name: '説明して' }));
    const text = (within(dialog).getByRole('textbox', { name: '質問文' }) as HTMLTextAreaElement)
      .value;
    expect(text).toContain('学習アプリの第0章「見本の章」の問題「見本の穴埋め」');
    expect(text).toContain('今の学習段階: 見本');
    expect(text).toContain('`void main()` の形（コンパクトソース）');
    expect(text).toContain('なぜこうなるのかを説明してください。');
    expect(text).toContain('System.out.println("____");');
    expect(text).toContain('失敗したケース「看板」');
    expect(text).toContain('## 自分の予想\n\n2行目');
    expect(text).not.toContain('## 試したこと');
    expect(text).not.toContain('2行目も出す。'); // ヒント3 は入れない

    await user.click(within(dialog).getByRole('button', { name: 'コピーして Claude を開く' }));
    expect(await navigator.clipboard.readText()).toBe(text);
    expect(open).toHaveBeenCalledWith('https://claude.ai/new', '_blank', 'noopener');
    expect(within(dialog).getByText(/コピーしました。開いた Claude/)).toBeInTheDocument();
  });

  it('コピーできないときは Claude を開かず、文章を選んだ状態にする', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const { user } = await renderApp('/step/ch00.sample-fill');
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await user.click(screen.getByRole('button', { name: /^質問文を作る/ }));
    const dialog = screen.getByRole('dialog', { name: '質問文を作る' });
    await user.click(within(dialog).getByRole('button', { name: 'コピーして Claude を開く' }));
    expect(await within(dialog).findByText(/コピーできませんでした/)).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox', { name: '質問文' })).toHaveFocus();
    expect(open).not.toHaveBeenCalled();
  });

  it('同じステップで2回失敗したら、質問文の枠を光らせる（いつでも押せる）', async () => {
    const runner = createFakeRunner({ respond: failed });
    const { user } = await renderApp('/step/ch00.sample-fill', runner);
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    const ask = screen.getByRole('button', { name: /^質問文を作る/ });
    expect(ask).not.toHaveAttribute('aria-describedby');
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    await screen.findByRole('heading', { name: '期待と実際の違い' });
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    await waitFor(() => expect(ask).toHaveAttribute('aria-describedby', 'ask-glow-note'));
    expect(screen.getByText(/行き詰まったら、質問文を作って/)).toBeInTheDocument();
    // 結果の列にも出す（コードレビュー 2〜4a U-1）
    await user.click(screen.getByRole('button', { name: '行き詰まったら質問文を作る' }));
    expect(screen.getByRole('dialog', { name: '質問文を作る' })).toBeInTheDocument();
  });

  it('エラーの説明の「質問文を作る」からも開ける', async () => {
    const runner = createFakeRunner({
      respond: () => ({
        kind: 'compile-error',
        diagnostics: [
          {
            file: 'Main.java',
            line: 3,
            column: 5,
            severity: 'error',
            message: 'unclosed string literal',
            origin: 'learner',
          },
        ],
      }),
    });
    const { user } = await renderApp('/step/ch00.sample-fix', runner);
    await screen.findByRole('heading', { level: 1, name: '見本の修理' });
    await user.click(screen.getByRole('button', { name: /^実行/ }));
    const panel = (await screen.findByRole('heading', { name: 'エラーの説明' })).closest('section');
    await user.click(
      within(panel as HTMLElement).getByRole('button', { name: 'このエラーで質問文を作る' }),
    );
    const text = (screen.getByRole('textbox', { name: '質問文' }) as HTMLTextAreaElement).value;
    expect(text).toContain('3行目 5文字目: unclosed string literal');
  });
});

describe('問題を報告（設計書 10-3、F-STEP-12）', () => {
  it('Issue 作成画面を、題名と本文（ID・rev・教材の版・コード）を入れた URL で開く', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const { user } = await renderApp('/step/ch00.sample-fill');
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    await user.click(screen.getByRole('button', { name: '問題を報告（GitHub）' }));
    expect(open).toHaveBeenCalledTimes(1);
    const url = new URL(String(open.mock.calls[0][0]));
    expect(`${url.origin}${url.pathname}`).toBe(
      'https://github.com/asahi1999/java-study-tracker/issues/new',
    );
    expect(url.searchParams.get('title')).toBe('教材: ch00.sample-fill「見本の穴埋め」');
    const body = url.searchParams.get('body') ?? '';
    expect(body).toContain('- ID: ch00.sample-fill\n- rev: 2');
    expect(body).toContain('- 教材の版: 2026.01.01-1');
    expect(body).toContain('System.out.println("____");');
  });

  it('予想・説明カードにもある（コードは入れない）', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const { user } = await renderApp('/step/ch00.sample-predict');
    await screen.findByRole('heading', { level: 1, name: '見本の予想' });
    await user.click(screen.getByRole('button', { name: '問題を報告（GitHub）' }));
    const body = new URL(String(open.mock.calls[0][0])).searchParams.get('body') ?? '';
    expect(body).toContain('- ID: ch00.sample-predict');
    expect(body).not.toContain('## 自分のコード');
  });
});

describe('教材の更新の知らせ（F-STEP-13・コードレビュー 1b L11）', () => {
  it('「閉じる」を押したら今の rev で保存し直し、次に開いたときは出さない。書きかけは残す', async () => {
    await v2db.drafts.put({
      stepId: 'ch00.sample-fill',
      rev: 1,
      files: { 'Main.java': '古いコード' },
      cursorLine: 1,
      updatedAt: '2026-11-30T10:00:00.000Z',
    });
    const first = await renderApp('/step/ch00.sample-fill');
    const notice = await screen.findByText('問題が新しくなりました。書きかけは残しています');
    await first.user.click(within(notice).getByRole('button', { name: '閉じる' }));
    expect(screen.queryByText('問題が新しくなりました。書きかけは残しています')).toBeNull();
    await waitFor(async () =>
      expect(await v2db.drafts.get('ch00.sample-fill')).toMatchObject({
        rev: 2,
        files: { 'Main.java': '古いコード' },
      }),
    );
    first.unmount();

    await renderApp('/step/ch00.sample-fill');
    await screen.findByRole('heading', { level: 1, name: '見本の穴埋め' });
    expect(screen.queryByText('問題が新しくなりました。書きかけは残しています')).toBeNull();
  });

  it('今の教材に無い ID の記録と書きかけがあっても、画面は壊れない', async () => {
    await v2db.drafts.put({
      stepId: 'ch00.removed',
      rev: 9,
      files: { 'Main.java': 'x' },
      cursorLine: 1,
      updatedAt: '2026-11-30T10:00:00.000Z',
    });
    await renderApp('/step/ch00.removed');
    expect(await screen.findByText('このステップは見つかりません')).toBeInTheDocument();
  });
});
