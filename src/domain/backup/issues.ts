// Zod の誤りを、日本語の「data.weeks[3].title：…」の一覧にする（v1 の lib/backup.ts から移した）
import type { z } from 'zod';

const TYPE_LABELS: Record<string, string> = {
  string: '文字列',
  number: '数値',
  int: '整数',
  boolean: 'true か false',
  array: '配列',
  object: 'オブジェクト',
};

/** 型の違いなど、個別にメッセージを書いていない誤りを日本語にする */
export const japaneseErrorMap: z.core.$ZodErrorMap = (issue) => {
  if (issue.code === 'invalid_type') {
    if (issue.input === undefined) return '項目がありません';
    return `${TYPE_LABELS[issue.expected] ?? issue.expected}にしてください`;
  }
  if (issue.code === 'invalid_value') {
    return `${issue.values.map((value) => JSON.stringify(value)).join('・')} のどれかにしてください`;
  }
  return undefined;
};

/** 誤りの場所を「data.weeks[3].title」のような、JSON の中を指す形にする */
export function formatPath(path: readonly PropertyKey[]): string {
  return path.reduce<string>((text, key) => {
    if (typeof key === 'number') return `${text}[${key}]`;
    return text ? `${text}.${String(key)}` : String(key);
  }, '');
}

export function formatIssues(error: z.ZodError, prefix: readonly PropertyKey[] = []): string[] {
  return error.issues.map((issue) => {
    const path = formatPath([...prefix, ...issue.path]);
    return path ? `${path}：${issue.message}` : issue.message;
  });
}
