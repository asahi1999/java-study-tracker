// v2 のエクスポートの形と検査（設計書 3-3「エクスポート・インポート」、F-DATA-2、N-DATA-4）。純粋関数
import { z } from 'zod';

import type {
  Attempt,
  Chest,
  DexEntry,
  Draft,
  Legacy,
  Meta,
  Note,
  Progress,
  RestWeek,
  Review,
  Session,
  TechCard,
} from '../../db/v2/types.ts';
import { formatIssues, japaneseErrorMap } from './issues.ts';

export const BACKUP_APP_ID = 'java-study-tracker';
export const V2_SCHEMA_VERSION = 2;
/** これより大きいファイルは読まない */
export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

export type V2Tables = {
  meta: Meta[];
  progress: Progress[];
  attempts: Attempt[];
  drafts: Draft[];
  sessions: Session[];
  dex: DexEntry[];
  cards: TechCard[];
  reviews: Review[];
  restWeeks: RestWeek[];
  chests: Chest[];
  notes: Note[];
  legacy: Legacy[];
};

export const V2_TABLE_NAMES = [
  'meta',
  'progress',
  'attempts',
  'drafts',
  'sessions',
  'dex',
  'cards',
  'reviews',
  'restWeeks',
  'chests',
  'notes',
  'legacy',
] as const satisfies readonly (keyof V2Tables)[];

type V2TableName = (typeof V2_TABLE_NAMES)[number];

export type V2BackupFile = {
  app: typeof BACKUP_APP_ID;
  schemaVersion: typeof V2_SCHEMA_VERSION;
  exportedAt: string;
  contentVersion: string;
  data: V2Tables;
};

export function createV2Backup(
  data: V2Tables,
  { exportedAt, contentVersion }: { exportedAt: string; contentVersion: string },
): V2BackupFile {
  return { app: BACKUP_APP_ID, schemaVersion: V2_SCHEMA_VERSION, exportedAt, contentVersion, data };
}

// ---- 検査 ----

const s = z.string();
const sn = z.string().nullable();
const n = z.number();
const theme = z.enum(['light', 'dark', 'system']);
const grade = z.enum(['wood', 'silver', 'gold']);

const metaSchema = z.discriminatedUnion('key', [
  z.object({ key: z.literal('app'), createdAt: s, lastActiveAt: s, lastContentVersion: s }),
  z.object({
    key: z.literal('settings'),
    theme,
    tileSize: z.union([z.literal(16), z.literal(24), z.literal(32)]),
    skins: z.record(z.string(), z.string()),
  }),
  z.object({
    key: z.literal('migration'),
    status: z.enum(['done', 'not-found', 'failed']),
    at: s,
    error: sn,
    hasLegacy: z.boolean(),
  }),
  z.object({
    key: z.literal('welcome'),
    pendingChest: z.object({ gapDays: n, grade }).nullable(),
    pendingReview: z.boolean(),
    at: s,
  }),
  z.object({ key: z.literal('onboarding'), installCardDismissedAt: sn, setupDoneAt: sn }),
  z.object({
    key: z.literal('java'),
    support: z.enum(['unknown', 'ok', 'unsupported']),
    checkedAt: s,
    detail: sn,
  }),
  z.object({ key: z.literal('shortcut'), enabled: z.boolean(), at: s }),
  z.object({ key: z.literal('warmup'), day: s, done: n.int().min(0), skipped: z.boolean() }),
  z.object({ key: z.literal('reflection'), doneAt: s, text: sn }),
  z.object({
    key: z.literal('reviewPoints'),
    total: n.int().min(0),
    day: s,
    today: n.int().min(0),
  }),
]);

const progressSchema = z.object({
  stepId: s.min(1),
  chapterId: s,
  kind: z.enum(['card', 'problem', 'project-stage']),
  status: z.enum(['new', 'trying', 'cleared']),
  firstOpenedAt: sn,
  lastOpenedAt: sn,
  clearedAt: sn,
  clearedRev: n.nullable(),
  attemptCount: n.int().min(0),
  maxHint: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  activeSeconds: n.min(0),
  points: n.min(0),
  showcase: z.object({ code: z.record(z.string(), z.string()), output: s }).nullable(),
  localStartedAt: sn,
});

const attemptSchema = z.object({
  id: s.min(1),
  stepId: s.min(1),
  at: s,
  rev: n,
  result: z.enum([
    'pass',
    'fail',
    'compile-error',
    'runtime-error',
    'timeout',
    'output-limit',
    'crash',
    'wrong-answer',
    'internal-error',
  ]),
  passed: n,
  total: n,
  where: z.enum(['browser', 'local', 'none']),
  errorIds: z.array(s),
  durationMs: n.nullable(),
});

const draftSchema = z.object({
  stepId: s.min(1),
  rev: n,
  files: z.record(z.string(), z.string()),
  cursorLine: n.nullable(),
  updatedAt: s,
});

const sessionSchema = z.object({
  id: s.min(1),
  kind: z.enum(['app', 'local']),
  startedAt: s,
  endedAt: s,
  activeSeconds: n,
  day: s,
  weekStart: s,
  stepId: sn,
});

const dexSchema = z.object({
  errorId: s.min(1),
  discoveredAt: s,
  discoveredStepId: s,
  discoveredExcerpt: s,
  capturedAt: sn,
  capturedStepId: sn,
  capturedExcerpt: sn,
});

const cardSchema = z.object({
  conceptId: s.min(1),
  rank: z.enum(['bronze', 'silver', 'gold']),
  bronzeAt: s,
  silverAt: sn,
  goldAt: sn,
  lastCorrectAt: s,
});

const reviewSchema = z.object({
  stepId: s.min(1),
  box: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  due: s,
  lastAt: s,
});

const legacySchema = z.object({
  key: z.literal('v1'),
  source: z.enum(['indexeddb', 'json']),
  importedAt: s,
  valid: z.boolean(),
  data: z.unknown().nullable(),
  raw: z.unknown().nullable(),
  summary: z.object({ logCount: n, totalMinutes: n, memoCount: n, badgeCount: n }),
});

const v2DataSchema = z.object({
  meta: z.array(metaSchema),
  progress: z.array(progressSchema),
  attempts: z.array(attemptSchema),
  drafts: z.array(draftSchema),
  sessions: z.array(sessionSchema),
  dex: z.array(dexSchema),
  cards: z.array(cardSchema),
  reviews: z.array(reviewSchema),
  restWeeks: z.array(z.object({ weekStart: s.min(1), createdAt: s })),
  chests: z.array(z.object({ id: s.min(1), openedAt: s, gapDays: n, grade, gift: sn })),
  notes: z.array(z.object({ id: s.min(1), stepId: sn, text: s, createdAt: s })),
  legacy: z.array(legacySchema).max(1),
});

/** 表ごとの主キー（src/db/v2/database.ts の & の項目） */
const PRIMARY_KEYS = {
  meta: 'key',
  progress: 'stepId',
  attempts: 'id',
  drafts: 'stepId',
  sessions: 'id',
  dex: 'errorId',
  cards: 'conceptId',
  reviews: 'stepId',
  restWeeks: 'weekStart',
  chests: 'id',
  notes: 'id',
  legacy: 'key',
} as const satisfies Record<V2TableName, string>;

/**
 * 主キーが重なっていないか（重なると書き込みで失敗し、何度試しても直らない）。
 * 書く前に、どの表のどの行かを知らせる
 */
const v2DataUniqueSchema = v2DataSchema.superRefine((data, ctx) => {
  for (const [table, key] of Object.entries(PRIMARY_KEYS) as [V2TableName, string][]) {
    const seen = new Set<unknown>();
    (data[table] as Record<string, unknown>[]).forEach((row, i) => {
      const value = row[key];
      if (seen.has(value)) {
        ctx.addIssue({
          code: 'custom',
          path: [table, i, key],
          message: `同じ値（${String(value)}）が2つあります`,
        });
      }
      seen.add(value);
    });
  }
});

const v2FileSchema = z.object({
  app: z.literal(BACKUP_APP_ID),
  schemaVersion: z.literal(V2_SCHEMA_VERSION),
  exportedAt: s,
  contentVersion: s,
  data: v2DataUniqueSchema,
});

export type ParsedBackup =
  | { ok: true; schemaVersion: 2; file: V2BackupFile }
  | { ok: true; schemaVersion: 1; json: Record<string, unknown> }
  | { ok: false; errors: string[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 読み込むファイルの中身を確かめる。v1 形式は形だけ見て、中身の検査は呼ぶ側（v1 の Zod）に任せる */
export function parseBackupText(text: string): ParsedBackup {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return {
      ok: false,
      errors: ['JSON として読み込めませんでした。ファイルが壊れていないか確かめてください。'],
    };
  }
  if (!isRecord(json) || json.app !== BACKUP_APP_ID) {
    return {
      ok: false,
      errors: ['このアプリ（java-study-tracker）でエクスポートしたファイルではありません。'],
    };
  }
  if (json.schemaVersion === 1) {
    if (!('data' in json)) return { ok: false, errors: ['data：項目がありません'] };
    // null・配列は読まない（読むと確認の画面が 0件のまま、今の旧記録を空で上書きする）
    if (!isRecord(json.data))
      return { ok: false, errors: ['data：v1 のデータ（オブジェクト）ではありません'] };
    return { ok: true, schemaVersion: 1, json };
  }
  if (json.schemaVersion !== V2_SCHEMA_VERSION) {
    if (typeof json.schemaVersion === 'number' && json.schemaVersion > V2_SCHEMA_VERSION) {
      return {
        ok: false,
        errors: [
          '新しい版のアプリでエクスポートしたファイルです。ページを再読み込みしてから、もう一度読み込んでください。',
        ],
      };
    }
    return {
      ok: false,
      errors: [`読み込めない版のファイルです（schemaVersion: ${String(json.schemaVersion)}）。`],
    };
  }
  const result = v2FileSchema.safeParse(json, { error: japaneseErrorMap });
  if (!result.success) return { ok: false, errors: formatIssues(result.error) };
  return { ok: true, schemaVersion: 2, file: result.data as V2BackupFile };
}

export type V2Summary = {
  exportedAt: string;
  contentVersion: string;
  cleared: number;
  attempts: number;
  drafts: number;
  dex: number;
  hasLegacy: boolean;
};

export function summarizeV2(file: V2BackupFile): V2Summary {
  return {
    exportedAt: file.exportedAt,
    contentVersion: file.contentVersion,
    cleared: file.data.progress.filter((p) => p.status === 'cleared').length,
    attempts: file.data.attempts.length,
    drafts: file.data.drafts.length,
    dex: file.data.dex.length,
    hasLegacy: file.data.legacy.length > 0,
  };
}
