// 質問文を作る（設計書 10章、F-ASK）と、問題を報告（10-3、F-STEP-12）。画面に依存しない純粋関数。
// テンプレートはここ1か所だけに持つ（Java 側には持たない）。模範解答・ヒント3・テストの中身は入れない
import type { RunResult } from '../../runtime/java/JavaRunner.ts';

export type AskRequest = 'hint' | 'explain' | 'answer';

export const ASK_REQUESTS: { value: AskRequest; label: string; text: string }[] = [
  {
    value: 'hint',
    label: 'ヒントだけ',
    text: '答えのコードは書かずに、考え方のヒントを1つだけください。まだ習っていない書き方は使わないでください。',
  },
  {
    value: 'explain',
    label: '説明して',
    text: 'なぜこうなるのかを説明してください。直し方は方向だけで、答えのコードは書かないでください。',
  },
  {
    value: 'answer',
    label: '答えも',
    text: '直したコードと、その理由を説明してください。まだ習っていない書き方は使わないでください。',
  },
];

export const ASK_MAX_CHARS = 12_000;
const CASE_LINES = 20;
const OUTPUT_LINES = 40;

export type ResultWhere = 'browser' | 'local';

export const ENVIRONMENT_TEXT: Record<ResultWhere, string> = {
  browser: 'ブラウザ内の Java（teavm-javac。標準ライブラリは Java 21 相当）',
  local: 'JDK 25（Temurin）',
};

export type AskInput = {
  chapter: { number: number; title: string; askStage: string };
  step: { title: string; problem: string | null; source: 'compact' | 'class' | null };
  code: string;
  result: RunResult | null;
  where: ResultWhere;
  request: AskRequest;
  /** 「どこが怪しいと思う？」の1行。空なら見出しごと消す */
  guess: string;
  /** 試したこと（任意の1行）。空なら見出しごと消す */
  tried: string;
};

/** 中身に含まれるより長い ``` で囲む（中身に ``` があっても崩れないように） */
export function fence(body: string, lang = ''): string {
  const longest = Math.max(2, ...[...body.matchAll(/`+/g)].map((m) => m[0].length));
  const mark = '`'.repeat(Math.max(3, longest + 1));
  return `${mark}${lang}\n${body.replace(/\n$/, '')}\n${mark}`;
}

/** 先頭から n 行まで（超えたら「…（あと k 行）」） */
export function headLines(text: string, n: number): string {
  const lines = text.replace(/\n$/, '').split('\n');
  if (lines.length <= n) return lines.join('\n');
  return `${lines.slice(0, n).join('\n')}\n…（あと ${lines.length - n} 行）`;
}

/** 最後の n 行（超えたら「…（前の k 行は省略）」） */
export function tailLines(text: string, n: number): string {
  const lines = text.replace(/\n$/, '').split('\n');
  if (lines.length <= n) return lines.join('\n');
  return `…（前の ${lines.length - n} 行は省略）\n${lines.slice(-n).join('\n')}`;
}

const simpleType = (t: string) => t.split('.').pop() ?? t;

function errorText(e: { type: string; line: number | null } | null): string {
  if (!e) return '';
  return `例外 ${e.type}${e.line ? `（${e.line}行目）` : ''}`;
}

function outputBlock(label: string, output: string): string {
  if (output === '') return `${label}: （何も出なかった）`;
  return `${label}（最後の${OUTPUT_LINES}行まで）:\n${tailLines(output, OUTPUT_LINES)}`;
}

/** 「結果」の欄（コンパイルエラーの原文と行、例外の型と行、失敗したケースの期待と実際、出力の最後の40行） */
export function resultText(result: RunResult | null): string {
  if (!result) return 'まだ実行していません。';
  switch (result.kind) {
    case 'compile-error': {
      const errors = result.diagnostics.filter((d) => d.severity === 'error');
      const sorted = [...errors].sort(
        (a, b) => Number(b.origin === 'learner') - Number(a.origin === 'learner'),
      );
      const lines = sorted
        .slice(0, 5)
        .map((d) =>
          d.origin === 'learner'
            ? `${d.line}行目${d.column > 0 ? ` ${d.column}文字目` : ''}: ${d.message}`
            : `判定用のコード（${d.file}）: ${d.message}`,
        );
      if (errors.length > 5) lines.push(`ほかに ${errors.length - 5} 件`);
      return `コンパイルエラー\n${lines.join('\n')}`;
    }
    case 'precheck':
      return `実行の前に止まった（${result.line}行目）: ${result.message}`;
    case 'judged': {
      const parts: string[] = [];
      parts.push(
        result.total >= 1 && result.passed === result.total
          ? `テストは全部通った（${result.passed} / ${result.total}）`
          : `テスト ${result.total} 件のうち ${result.passed} 件が通った`,
      );
      if (result.asIs?.error) parts.push(`そのまま実行: ${errorText(result.asIs.error)}`);
      for (const s of result.stages) {
        for (const c of s.cases) {
          if (c.ok !== false) continue;
          const lines = [`失敗したケース「${c.name}」`];
          if (c.error) lines.push(errorText(c.error));
          if (c.expected !== null)
            lines.push(
              `期待:\n${headLines(c.expected, CASE_LINES)}`,
              `実際:\n${headLines(c.actual, CASE_LINES)}`,
            );
          parts.push(lines.join('\n'));
        }
        for (const c of s.checks) {
          if (c.ok) continue;
          const lines = [`失敗したテスト「${c.name}」`];
          if (c.error) lines.push(errorText(c.error));
          if (c.expected !== null) lines.push(`期待: ${headLines(c.expected, CASE_LINES)}`);
          if (c.actual !== null) lines.push(`実際: ${headLines(c.actual, CASE_LINES)}`);
          parts.push(lines.join('\n'));
        }
      }
      parts.push(outputBlock('出力', result.displayOutput));
      return parts.join('\n\n');
    }
    case 'timeout':
      return `${Math.round(result.timeoutMs / 1000)}秒たっても終わらなかった\n\n${outputBlock('途中までの出力', result.partialOutput)}`;
    case 'output-limit':
      return `出力が多すぎて止まった\n\n${outputBlock('途中までの出力', result.partialOutput)}`;
    case 'crash':
      return `実行中に止まった: ${simpleType(result.error.type)}${result.error.line ? `（${result.error.line}行目）` : ''}\n\n${outputBlock('途中までの出力', result.partialOutput)}`;
    case 'exited-early':
      return `途中で終了した（System.exit(${result.code})）\n\n${outputBlock('途中までの出力', result.partialOutput)}`;
    case 'internal-error':
      return `Java の実行環境でエラー: ${result.message}`;
    case 'unsupported':
      return 'このブラウザでは Java を動かせなかった。';
    case 'cancelled':
      return 'まだ実行していません。';
  }
}

/** 長すぎるときは、結果（出力・期待・実際）を後ろから削る。コードは削らない */
function fitResult(result: string, budget: number): string {
  if (result.length <= budget) return result;
  const note = '\n…（長いので後ろを省略）';
  if (budget <= note.length) return '（長いので省略）';
  return result.slice(0, budget - note.length) + note;
}

export function buildAskText(input: AskInput): string {
  const request = ASK_REQUESTS.find((r) => r.value === input.request) ?? ASK_REQUESTS[0];
  const head = [
    `Java を学んでいる初学者です。学習アプリの第${input.chapter.number}章「${input.chapter.title}」の問題「${input.step.title}」を解いています。`,
    `今の学習段階: ${input.chapter.askStage}`,
  ];
  if (input.step.source === 'compact') {
    head.push(
      '`void main()` の形（コンパクトソース）で書いています。`public class Main` の形にしないでください。',
    );
  }
  head.push(request.text);

  const problem = [input.step.title, input.step.problem?.trim() ?? ''].filter(Boolean).join('\n\n');
  const before = [
    head.join('\n'),
    `## 問題\n\n${problem}`,
    `## 自分のコード\n\n${fence(input.code, 'java')}`,
  ];
  const after: string[] = [];
  if (input.guess.trim()) after.push(`## 自分の予想\n\n${input.guess.trim()}`);
  if (input.tried.trim()) after.push(`## 試したこと\n\n${input.tried.trim()}`);
  after.push(`## 環境\n\n${ENVIRONMENT_TEXT[input.where]}`);

  const result = resultText(input.result);
  const assemble = (r: string) =>
    [...before, `## 結果\n\n${fence(r)}`, ...after].join('\n\n') + '\n';
  const full = assemble(result);
  if (full.length <= ASK_MAX_CHARS) return full;
  const fixed = assemble('').length;
  return assemble(fitResult(result, ASK_MAX_CHARS - fixed));
}

// ---------------------------------------------------------------------------
// 問題を報告（10-3）

export const ISSUE_NEW_URL = 'https://github.com/asahi1999/java-study-tracker/issues/new';
/**
 * URL に入れる本文の上限。エンコードしたあとの長さ（%E3%81%82 で9文字）で数える（日本語で URL が9倍になるため。
 * コードレビュー 2〜4a M-4）。長い URL は開けないことがあるため。正確な上限は確かめていない
 */
export const REPORT_BODY_LIMIT = 6_000;

/** エンコードしたあとの長さが limit 以下になる先頭（コードポイントの途中では切らない） */
export function encodedPrefix(text: string, limit: number): string {
  let used = 0;
  let end = 0;
  for (const ch of text) {
    const len = encodeURIComponent(ch).length;
    if (used + len > limit) break;
    used += len;
    end += ch.length;
  }
  return text.slice(0, end);
}

export type ReportInput = {
  stepId: string;
  rev: number;
  title: string;
  contentVersion: string;
  browser: string;
  code: string | null;
  result: RunResult | null;
};

export function buildReport(input: ReportInput): { title: string; body: string } {
  const lines = [
    '## どこがおかしいか',
    '',
    '（ここに書いてください）',
    '',
    '## 問題',
    '',
    `- ID: ${input.stepId}`,
    `- rev: ${input.rev}`,
    `- 題: ${input.title}`,
    `- 教材の版: ${input.contentVersion}`,
    `- ブラウザ: ${input.browser}`,
  ];
  if (input.code !== null) lines.push('', '## 自分のコード', '', fence(input.code, 'java'));
  if (input.result !== null) lines.push('', '## 結果', '', fence(resultText(input.result)));
  return { title: `教材: ${input.stepId}「${input.title}」`, body: `${lines.join('\n')}\n` };
}

/**
 * Issue 作成画面の URL。本文が長すぎるときは先頭だけを入れる（truncated: true。全文は呼ぶ側がクリップボードに入れる）
 */
export function reportUrl(report: { title: string; body: string }): {
  url: string;
  truncated: boolean;
} {
  const head = encodedPrefix(report.body, REPORT_BODY_LIMIT);
  const truncated = head.length < report.body.length;
  // コピーできたかは、URL を作ったあとで分かるので、言い切らない（L-8）
  const body = truncated
    ? `${head}\n\n…（長いので、ここまで。全文はアプリがクリップボードに入れています。入っていれば、上の続きに貼ってください）\n`
    : report.body;
  const url = `${ISSUE_NEW_URL}?title=${encodeURIComponent(report.title)}&body=${encodeURIComponent(body)}`;
  return { url, truncated };
}
