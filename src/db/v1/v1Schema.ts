// v1 のデータの検査（Zod）。v1 の src/lib/backup.ts と src/lib/validation.ts（repoUrl）から移した（設計書 2-2）。
// 旧記録の読み込みだけに使う。通らなくても、読めた分は raw として残す（3-3）
import { z } from 'zod';

import { formatIssues, japaneseErrorMap } from '@/domain/backup/issues';
import type { V1BackupData, V1ReadResult } from '@/domain/migration/v1Types';
import { isDateString } from '@/lib/date';

/** v1 のエクスポートの印（v2 も同じ） */
export const V1_APP_ID = 'java-study-tracker';

const REPO_URL_PREFIX = 'https://github.com/';

const repoUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === '' ||
      (value.startsWith(REPO_URL_PREFIX) &&
        value.length > REPO_URL_PREFIX.length &&
        !/\s/.test(value)),
    { error: `${REPO_URL_PREFIX} で始まるURLにしてください` },
  );

const idSchema = z.string().min(1, { error: '空にはできません' });
const dateSchema = z
  .string()
  .refine(isDateString, { error: 'YYYY-MM-DD の形の日付にしてください' });
const dateTimeSchema = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), { error: '日時の形が正しくありません' });
const orderSchema = z.number().int();

const monthSchema = z.object({
  id: idSchema,
  order: orderSchema,
  title: z.string(),
  milestone: z.string(),
});

const stepSchema = z.object({
  id: idSchema,
  order: orderSchema,
  title: z.string(),
  description: z.string(),
  advice: z.string(),
});

const weekSchema = z
  .object({
    id: idSchema,
    order: orderSchema,
    monthId: idSchema,
    stepId: idSchema,
    weekStart: z.number().int().min(1, { error: '1以上にしてください' }),
    weekEnd: z.number().int().min(1, { error: '1以上にしてください' }),
    title: z.string(),
    plannedHours: z.number().min(0, { error: '0以上にしてください' }),
    status: z.enum(['not_started', 'in_progress', 'done']),
    repoUrl: repoUrlSchema,
    startedAt: dateSchema.nullable(),
    completedAt: dateSchema.nullable(),
    memo: z.string(),
  })
  .refine((week) => week.weekEnd >= week.weekStart, {
    path: ['weekEnd'],
    error: 'weekStart 以上にしてください',
  });

const skillSchema = z.object({
  id: idSchema,
  weekId: idSchema,
  order: orderSchema,
  label: z.string(),
  checked: z.boolean(),
  checkedAt: dateSchema.nullable(),
});

const logSchema = z.object({
  id: idSchema,
  date: dateSchema,
  minutes: z
    .number()
    .int()
    .min(1, { error: '1〜1440にしてください' })
    .max(1440, { error: '1〜1440にしてください' }),
  weekId: idSchema.nullable(),
  content: z.string(),
  source: z.enum(['timer', 'manual']),
  createdAt: dateTimeSchema,
});

const badgeSchema = z.object({ id: idSchema, earnedAt: dateTimeSchema });

const breakPeriodSchema = z
  .object({ id: idSchema, label: z.string(), start: dateSchema, end: dateSchema })
  .refine((period) => period.end >= period.start, {
    path: ['end'],
    error: 'start と同じか後ろの日付にしてください',
  });

const settingsSchema = z.object({
  id: z.literal('app'),
  startDate: dateSchema,
  theme: z.enum(['light', 'dark', 'system']),
  weeklyGoalHours: z.number().gt(0, { error: '0より大きくしてください' }),
  dailyGoalMinutes: z
    .number()
    .int()
    .min(1, { error: '1〜1440にしてください' })
    .max(1440, { error: '1〜1440にしてください' }),
  breakPeriods: z.array(breakPeriodSchema),
  schemaVersion: z.number().int(),
});

const TABLES_WITH_ID = ['months', 'steps', 'weeks', 'skills', 'logs', 'badges'] as const;

export const v1DataSchema = z
  .object({
    months: z.array(monthSchema),
    steps: z.array(stepSchema),
    weeks: z.array(weekSchema),
    skills: z.array(skillSchema),
    logs: z.array(logSchema),
    badges: z.array(badgeSchema),
    settings: settingsSchema,
  })
  // 1件ずつは正しくても、表どうしのつながりが切れていると v1 の画面は壊れた。同じ決まりで確かめる
  .superRefine((data, context) => {
    const issue = (path: (string | number)[], message: string) =>
      context.addIssue({ code: 'custom', path, message });

    for (const table of TABLES_WITH_ID) {
      const seen = new Set<string>();
      data[table].forEach((row, index) => {
        if (seen.has(row.id)) issue([table, index, 'id'], `ID「${row.id}」が重複しています`);
        seen.add(row.id);
      });
    }

    const monthIds = new Set(data.months.map((month) => month.id));
    const stepIds = new Set(data.steps.map((step) => step.id));
    const weekIds = new Set(data.weeks.map((week) => week.id));

    data.weeks.forEach((week, index) => {
      if (!monthIds.has(week.monthId)) {
        issue(['weeks', index, 'monthId'], `月「${week.monthId}」がありません`);
      }
      if (!stepIds.has(week.stepId)) {
        issue(['weeks', index, 'stepId'], `ステップ「${week.stepId}」がありません`);
      }
    });
    data.skills.forEach((skill, index) => {
      if (!weekIds.has(skill.weekId)) {
        issue(['skills', index, 'weekId'], `週「${skill.weekId}」がありません`);
      }
    });
    data.logs.forEach((log, index) => {
      if (log.weekId !== null && !weekIds.has(log.weekId)) {
        issue(['logs', index, 'weekId'], `週「${log.weekId}」がありません`);
      }
    });
  });

/** v1 の data（エクスポートの data、または DB から読んだ表）を検査する */
export function parseV1Data(data: unknown): V1ReadResult {
  const result = v1DataSchema.safeParse(data, { error: japaneseErrorMap });
  if (result.success) return { valid: true, data: result.data as V1BackupData };
  return { valid: false, raw: data, errors: formatIssues(result.error, ['data']) };
}
