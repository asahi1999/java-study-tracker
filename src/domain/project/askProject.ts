// 手元課題の質問文（設計書 6-7「手元課題の画面の『質問文を作る』で、貼った出力から作る」、10章）。
// 形は小問の質問文（src/domain/ask/askText.ts）にそろえる。コードは手元にあるので、利用者が貼る
import {
  ASK_MAX_CHARS,
  ASK_REQUESTS,
  type AskRequest,
  ENVIRONMENT_TEXT,
  fence,
} from '../ask/askText.ts';

export type ProjectAskInput = {
  chapter: { number: number; title: string; askStage: string };
  project: { id: string; title: string; source: 'compact' | 'class' | 'spring' };
  stage: { n: number; title: string; file: string; body: string };
  /** 貼った Check.java の出力（空なら「結果」の見出しごと消す） */
  output: string;
  /** VS Code から貼った自分のコード（空なら見出しごと消す） */
  code: string;
  request: AskRequest;
  guess: string;
};

export function buildProjectAskText(input: ProjectAskInput): string {
  const request = ASK_REQUESTS.find((r) => r.value === input.request) ?? ASK_REQUESTS[0];
  const head = [
    `Java を学んでいる初学者です。学習アプリの第${input.chapter.number}章「${input.chapter.title}」の手元課題 ${input.project.id}「${input.project.title}」の段階${input.stage.n}「${input.stage.title}」を、VS Code で解いています。`,
    `今の学習段階: ${input.chapter.askStage}`,
  ];
  if (input.project.source === 'compact') {
    head.push(
      '`void main()` の形（コンパクトソース）で書いています。`public class Main` の形にしないでください。',
    );
  }
  head.push(request.text);
  const parts = [head.join('\n'), `## 問題\n\n${input.stage.body.trim()}`];
  if (input.code.trim())
    parts.push(`## 自分のコード（${input.stage.file}）\n\n${fence(input.code.trimEnd(), 'java')}`);
  const output = input.output.trim();
  if (input.guess.trim()) parts.push(`## 自分の予想\n\n${input.guess.trim()}`);
  parts.push(`## 環境\n\n${ENVIRONMENT_TEXT.local}。判定は作業フォルダの Check.java`);
  if (!output) return `${parts.join('\n\n')}\n`;
  const withResult = (r: string) => {
    const copy = [...parts];
    copy.splice(input.code.trim() ? 3 : 2, 0, `## 結果（java Check.java の出力）\n\n${fence(r)}`);
    return `${copy.join('\n\n')}\n`;
  };
  const full = withResult(output);
  if (full.length <= ASK_MAX_CHARS) return full;
  const budget = Math.max(0, ASK_MAX_CHARS - withResult('').length - 20);
  return withResult(`${output.slice(0, budget)}\n…（長いので後ろを省略）`);
}
