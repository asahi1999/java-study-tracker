// v1 のデータ → v2 の旧記録（設計書 3-3 の変換表）。純粋関数。
// 旧記録はそのまま持ち、画面は readLegacy で「読める分だけ」読む。v1 の検査を通らなかったデータ（raw）でも、
// 学習者が書いた文章（ログの内容・週のメモ・リポジトリ URL）は必ず読めるようにする
import type { Legacy, Theme } from '../../db/v2/types.ts';
import { V1_BADGE_NAMES } from './v1Badges.ts';
import type { V1ReadResult } from './v1Types.ts';

export type LegacyLog = {
  id: string;
  date: string;
  /** 数として読めなければ null */
  minutes: number | null;
  content: string;
  weekLabel: string | null;
};

export type LegacySkill = { label: string; checked: boolean; checkedAt: string | null };

export type LegacyWeek = {
  id: string;
  /** 「1週目」「5〜6週目」 */
  label: string;
  title: string;
  monthTitle: string | null;
  stepTitle: string | null;
  status: 'not_started' | 'in_progress' | 'done' | null;
  startedAt: string | null;
  completedAt: string | null;
  memo: string;
  repoUrl: string;
  skills: LegacySkill[];
};

export type LegacyBadge = { id: string; name: string; earnedAt: string };

/** 旧記録の画面に出すもの */
export type LegacyView = {
  logs: LegacyLog[];
  totalMinutes: number;
  /** 学習者が何か残した週（メモ・URL・チェック・状態・ログのどれかがある）。ロードマップの順 */
  weeks: LegacyWeek[];
  /** 何も残していない週の数（表示は省く） */
  emptyWeekCount: number;
  badges: LegacyBadge[];
};

type Row = Record<string, unknown>;

function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rows(container: unknown, key: string): Row[] {
  if (!isRow(container)) return [];
  const list = container[key];
  return Array.isArray(list) ? list.filter(isRow) : [];
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function strOrNull(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function order(row: Row): number {
  return num(row.order) ?? Number.MAX_SAFE_INTEGER;
}

function weekLabel(row: Row): string {
  const start = num(row.weekStart);
  const end = num(row.weekEnd);
  if (start === null) return '週';
  return end !== null && end !== start ? `${start}〜${end}週目` : `${start}週目`;
}

const STATUSES = ['not_started', 'in_progress', 'done'] as const;

/** v1 のデータ（検査を通ったもの・通らなかったものどちらでも）から、画面に出す形を作る */
export function readLegacyData(source: unknown): LegacyView {
  const months = new Map(rows(source, 'months').map((m) => [str(m.id), str(m.title)]));
  const steps = new Map(rows(source, 'steps').map((s) => [str(s.id), str(s.title)]));
  const skillsByWeek = new Map<string, Row[]>();
  for (const s of rows(source, 'skills')) {
    const list = skillsByWeek.get(str(s.weekId)) ?? [];
    list.push(s);
    skillsByWeek.set(str(s.weekId), list);
  }
  const weekRows = [...rows(source, 'weeks')].sort((a, b) => order(a) - order(b));
  const labels = new Map(
    weekRows.map((w) => [str(w.id), `${weekLabel(w)} ${str(w.title)}`.trim()]),
  );

  const logs: LegacyLog[] = rows(source, 'logs')
    .map((l, i) => ({
      id: str(l.id) || `log-${i}`,
      date: str(l.date),
      minutes: num(l.minutes),
      content: str(l.content),
      weekLabel: labels.get(str(l.weekId)) ?? null,
    }))
    // 新しい日付が上。同じ日は元の並び
    .sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
  const loggedWeeks = new Set(rows(source, 'logs').map((l) => str(l.weekId)));

  const weeks: LegacyWeek[] = [];
  let emptyWeekCount = 0;
  for (const w of weekRows) {
    const id = str(w.id);
    const skills = [...(skillsByWeek.get(id) ?? [])]
      .sort((a, b) => order(a) - order(b))
      .map((s) => ({
        label: str(s.label),
        checked: s.checked === true,
        checkedAt: strOrNull(s.checkedAt),
      }));
    const status = STATUSES.find((st) => st === w.status) ?? null;
    const week: LegacyWeek = {
      id,
      label: weekLabel(w),
      title: str(w.title),
      monthTitle: months.get(str(w.monthId)) || null,
      stepTitle: steps.get(str(w.stepId)) || null,
      status,
      startedAt: strOrNull(w.startedAt),
      completedAt: strOrNull(w.completedAt),
      memo: str(w.memo),
      repoUrl: str(w.repoUrl).trim(),
      skills,
    };
    const touched =
      week.memo.trim() !== '' ||
      week.repoUrl !== '' ||
      skills.some((s) => s.checked) ||
      (status !== null && status !== 'not_started') ||
      loggedWeeks.has(id);
    if (touched) weeks.push(week);
    else emptyWeekCount++;
  }

  const badges: LegacyBadge[] = rows(source, 'badges')
    .map((b) => ({
      id: str(b.id),
      name: V1_BADGE_NAMES[str(b.id)] ?? str(b.id),
      earnedAt: str(b.earnedAt),
    }))
    .filter((b) => b.id !== '')
    // もらった順
    .sort((a, b) => (a.earnedAt === b.earnedAt ? 0 : a.earnedAt < b.earnedAt ? -1 : 1));

  return {
    logs,
    totalMinutes: logs.reduce(
      (sum, l) => sum + (l.minutes !== null && l.minutes > 0 ? l.minutes : 0),
      0,
    ),
    weeks,
    emptyWeekCount,
    badges,
  };
}

/** 旧記録の行から、画面に出す形を作る */
export function readLegacy(legacy: Legacy): LegacyView {
  return readLegacyData(legacy.valid ? legacy.data : legacy.raw);
}

/**
 * 「旧記録あり」の条件（設計書 3-3）: ログが1件以上、週のメモ・URL のどれかが空でない、
 * チェックした項目がある、バッジが1件以上。初回起動で入るロードマップ（seed）だけでは「あり」にしない
 */
export function hasLegacyRecords(source: unknown): boolean {
  return (
    rows(source, 'logs').length > 0 ||
    rows(source, 'weeks').some((w) => str(w.memo).trim() !== '' || str(w.repoUrl).trim() !== '') ||
    rows(source, 'skills').some((s) => s.checked === true) ||
    rows(source, 'badges').length > 0
  );
}

export function summarizeLegacy(source: unknown): Legacy['summary'] {
  const view = readLegacyData(source);
  return {
    logCount: view.logs.length,
    totalMinutes: view.totalMinutes,
    memoCount: rows(source, 'weeks').filter((w) => str(w.memo).trim() !== '').length,
    badgeCount: view.badges.length,
  };
}

const THEMES: readonly Theme[] = ['light', 'dark', 'system'];

/** v1 の設定のテーマ（読めなければ null） */
export function themeOf(source: unknown): Theme | null {
  if (!isRow(source) || !isRow(source.settings)) return null;
  const theme = source.settings.theme;
  return THEMES.find((t) => t === theme) ?? null;
}

export type V1ToV2Result = { legacy: Legacy; theme: Theme | null; hasLegacy: boolean };

/** v1 のデータ → 旧記録とテーマ（設計書 3-3 の手順 5） */
export function v1ToV2(read: V1ReadResult, now: string, source: Legacy['source']): V1ToV2Result {
  const body = read.valid ? read.data : read.raw;
  return {
    legacy: {
      key: 'v1',
      source,
      importedAt: now,
      valid: read.valid,
      data: read.valid ? read.data : null,
      raw: read.valid ? null : read.raw,
      summary: summarizeLegacy(body),
    },
    theme: themeOf(body),
    hasLegacy: hasLegacyRecords(body),
  };
}
