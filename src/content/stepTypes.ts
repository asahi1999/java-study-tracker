// ステップの種類（設計書 6-2）。Zod を使わないので、画面からはこちらを読む（schema.ts も同じものを export する）
export const STEP_TYPES = [
  'card',
  'predict',
  'quiz',
  'fill',
  'fix',
  'implement',
  'draw',
  'parsons',
] as const;
export type StepType = (typeof STEP_TYPES)[number];

/** エディタで書いて実行する種類（judge が必須） */
export const WRITE_TYPES = [
  'fill',
  'fix',
  'implement',
  'draw',
] as const satisfies readonly StepType[];
/** source（compact | class）が必須の種類。card は Example.java があるときだけ必須（content-build が見る） */
export const SOURCE_REQUIRED_TYPES = [
  'predict',
  'fill',
  'fix',
  'implement',
  'draw',
  'parsons',
] as const satisfies readonly StepType[];

export const isWriteType = (t: StepType): boolean => (WRITE_TYPES as readonly string[]).includes(t);

/** 組み立てたコードを実行して判定する種類（書く問題と並べ替え。judge が必須） */
export const isJudgedType = (t: StepType): boolean => isWriteType(t) || t === 'parsons';
