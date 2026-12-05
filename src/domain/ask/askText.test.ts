import { describe, expect, it } from 'vitest';

import type { RunResult } from '../../runtime/java/JavaRunner.ts';
import {
  ASK_MAX_CHARS,
  type AskInput,
  buildAskText,
  buildReport,
  encodedPrefix,
  fence,
  ISSUE_NEW_URL,
  REPORT_BODY_LIMIT,
  reportUrl,
  resultText,
} from './askText.ts';

const failed: RunResult = {
  kind: 'judged',
  stages: [
    {
      stage: 1,
      passed: 0,
      total: 2,
      cases: [
        {
          stage: 1,
          index: 1,
          name: '高さ4',
          ok: false,
          expected: '####\n',
          actual: '###\n',
          error: null,
        },
        {
          stage: 1,
          index: 2,
          name: '高さ0',
          ok: false,
          expected: '',
          actual: '',
          error: {
            type: 'java.lang.ArithmeticException',
            line: 7,
            file: 'Main.java',
            message: null,
          },
        },
      ],
      checks: [
        { stage: 1, name: 'twice(3) は 6', ok: false, expected: '6', actual: '5', error: null },
        { stage: 1, name: '通ったテスト', ok: true, expected: null, actual: null, error: null },
      ],
    },
  ],
  passed: 0,
  total: 3,
  asIs: null,
  displayOutput: '###\n',
  stderr: '',
  ms: 1,
};

function input(overrides: Partial<AskInput> = {}): AskInput {
  return {
    chapter: { number: 2, title: 'くり返し', askStage: '変数・if・for まで。配列はまだ' },
    step: { title: '松明を並べる', problem: '上の壁に松明を並べる。', source: 'compact' },
    code: 'void main() {\n    System.out.println("###");\n}\n',
    result: failed,
    where: 'browser',
    request: 'hint',
    guess: '',
    tried: '',
    ...overrides,
  };
}

describe('buildAskText（設計書 10章）', () => {
  it('テンプレートどおり。学習段階・コンパクトソースの注意・要望・問題・コード・結果・環境', () => {
    const text = buildAskText(input());
    expect(text).toBe(
      [
        'Java を学んでいる初学者です。学習アプリの第2章「くり返し」の問題「松明を並べる」を解いています。',
        '今の学習段階: 変数・if・for まで。配列はまだ',
        '`void main()` の形（コンパクトソース）で書いています。`public class Main` の形にしないでください。',
        '答えのコードは書かずに、考え方のヒントを1つだけください。まだ習っていない書き方は使わないでください。',
        '',
        '## 問題',
        '',
        '松明を並べる',
        '',
        '上の壁に松明を並べる。',
        '',
        '## 自分のコード',
        '',
        '```java',
        'void main() {',
        '    System.out.println("###");',
        '}',
        '```',
        '',
        '## 結果',
        '',
        '```',
        'テスト 3 件のうち 0 件が通った',
        '',
        '失敗したケース「高さ4」',
        '期待:',
        '####',
        '実際:',
        '###',
        '',
        '失敗したケース「高さ0」',
        '例外 java.lang.ArithmeticException（7行目）',
        '期待:',
        '',
        '実際:',
        '',
        '',
        '失敗したテスト「twice(3) は 6」',
        '期待: 6',
        '実際: 5',
        '',
        '出力（最後の40行まで）:',
        '###',
        '```',
        '',
        '## 環境',
        '',
        'ブラウザ内の Java（teavm-javac。標準ライブラリは Java 21 相当）',
        '',
      ].join('\n'),
    );
  });

  it('予想・試したことは書いたときだけ。要望は作るたびに選ぶ。class の問題には注意を入れない', () => {
    const text = buildAskText(
      input({
        request: 'answer',
        guess: 'for の条件',
        tried: '< を <= にした',
        where: 'local',
        step: { title: 't', problem: null, source: 'class' },
      }),
    );
    expect(text).toContain('## 自分の予想\n\nfor の条件');
    expect(text).toContain('## 試したこと\n\n< を <= にした');
    expect(text).toContain('直したコードと、その理由を説明してください。');
    expect(text).toContain('JDK 25（Temurin）');
    expect(text).not.toContain('コンパクトソース');
    const plain = buildAskText(input({ request: 'explain' }));
    expect(plain).not.toContain('## 自分の予想');
    expect(plain).not.toContain('## 試したこと');
    expect(plain).toContain('なぜこうなるのかを説明してください。');
  });

  it('12,000文字を超えたら、結果を後ろから削る（コードは削らない）', () => {
    const longCode = `void main() {\n${'    System.out.println("x");\n'.repeat(200)}}\n`;
    const big: RunResult = {
      ...failed,
      displayOutput: `${'#'.repeat(500)}\n`.repeat(40),
    } as RunResult;
    const text = buildAskText(input({ code: longCode, result: big }));
    expect(text.length).toBeLessThanOrEqual(ASK_MAX_CHARS);
    expect(text).toContain(longCode.trimEnd());
    expect(text).toContain('…（長いので後ろを省略）');
    expect(text).toContain('## 環境');
  });

  it('コードに ``` があっても囲みが崩れない', () => {
    expect(fence('a ``` b', 'java')).toBe('````java\na ``` b\n````');
  });
});

describe('resultText', () => {
  it('コンパイルエラーは原文と行（学習者のファイルを先に、5件まで）', () => {
    const r: RunResult = {
      kind: 'compile-error',
      diagnostics: [
        {
          file: 'JqProblemTests.java',
          line: 3,
          column: 1,
          severity: 'error',
          message: 'cannot find symbol',
          origin: 'tests',
        },
        {
          file: 'Main.java',
          line: 2,
          column: 5,
          severity: 'error',
          message: "';' expected",
          origin: 'learner',
        },
      ],
    };
    expect(resultText(r)).toBe(
      "コンパイルエラー\n2行目 5文字目: ';' expected\n判定用のコード（JqProblemTests.java）: cannot find symbol",
    );
  });

  it('期待と実際は20行まで、出力は最後の40行', () => {
    const many = Array.from({ length: 30 }, (_, i) => `${i}`).join('\n');
    const r: RunResult = {
      ...failed,
      stages: [
        {
          ...failed.stages[0],
          cases: [{ ...failed.stages[0].cases[0], expected: many, actual: many }],
          checks: [],
        },
      ],
      displayOutput: Array.from({ length: 50 }, (_, i) => `o${i}`).join('\n'),
    } as RunResult;
    const text = resultText(r);
    expect(text).toContain('19\n…（あと 10 行）');
    expect(text).toContain('…（前の 10 行は省略）\no10');
    expect(text).not.toContain('o9\n');
  });

  it('時間切れ・まだ実行していない', () => {
    expect(
      resultText({ kind: 'timeout', partialOutput: 'a\n', doneStages: [], timeoutMs: 3000 }),
    ).toBe('3秒たっても終わらなかった\n\n途中までの出力（最後の40行まで）:\na');
    expect(resultText(null)).toBe('まだ実行していません。');
  });
});

describe('問題を報告（10-3）', () => {
  const report = buildReport({
    stepId: 'ch02.torch-row',
    rev: 3,
    title: '松明を並べる',
    contentVersion: '2026.12.01-1',
    browser: 'Mozilla/5.0 Chrome/158',
    code: 'void main() {}\n',
    result: null,
  });

  it('本文に ID・rev・教材の版・ブラウザ・自分のコード', () => {
    expect(report.title).toBe('教材: ch02.torch-row「松明を並べる」');
    expect(report.body).toContain('- ID: ch02.torch-row\n- rev: 3');
    expect(report.body).toContain('- 教材の版: 2026.12.01-1\n- ブラウザ: Mozilla/5.0 Chrome/158');
    expect(report.body).toContain('```java\nvoid main() {}\n```');
    expect(report.body).not.toContain('## 結果');
  });

  it('Issue 作成画面の URL に題名と本文を入れる。長すぎたら先頭だけ', () => {
    const { url, truncated } = reportUrl(report);
    expect(truncated).toBe(false);
    const u = new URL(url);
    expect(`${u.origin}${u.pathname}`).toBe(ISSUE_NEW_URL);
    expect(u.searchParams.get('title')).toBe(report.title);
    expect(u.searchParams.get('body')).toBe(report.body);

    const long = { ...report, body: 'x'.repeat(REPORT_BODY_LIMIT + 10) };
    const cut = reportUrl(long);
    expect(cut.truncated).toBe(true);
    const body = new URL(cut.url).searchParams.get('body') ?? '';
    expect(body.startsWith('x'.repeat(REPORT_BODY_LIMIT))).toBe(true);
    expect(body).toContain('クリップボードに入れています');
  });

  it('上限はエンコードしたあとの長さ。日本語は短く切る（コードレビュー 2〜4a M-4）', () => {
    const cut = reportUrl({ ...report, body: 'あ'.repeat(5000) });
    expect(cut.truncated).toBe(true);
    const body = new URL(cut.url).searchParams.get('body') ?? '';
    expect(body.startsWith('あ'.repeat(Math.floor(REPORT_BODY_LIMIT / 9)))).toBe(true);
    expect(cut.url.length).toBeLessThan(REPORT_BODY_LIMIT + 1000);
  });

  it('サロゲートペア（絵文字）の途中で切らない（URIError にならない）', () => {
    const r = { ...report, body: 'x'.repeat(5801) + '😀'.repeat(200) };
    expect(() => reportUrl(r)).not.toThrow();
    expect(encodedPrefix('a😀', 5)).toBe('a');
    expect(encodedPrefix('a😀', 13)).toBe('a😀');
  });
});
