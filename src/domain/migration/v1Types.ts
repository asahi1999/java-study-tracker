// v1（Java Study Tracker）のデータの型。旧記録の読み込み・表示だけに使う（設計書 2-2・3-3）。
// v1 の src/types/index.ts から移した。v1 の画面とロジックはフェーズ3で消した

/** ロードマップの「月」 */
export type V1Month = { id: string; order: number; title: string; milestone: string };

/** 学習ステップ（①〜⑧） */
export type V1Step = {
  id: string;
  order: number;
  title: string;
  description: string;
  advice: string;
};

export type V1WeekStatus = 'not_started' | 'in_progress' | 'done';

/** ロードマップの1単位（「5〜6週目」のように複数週にまたがることがある） */
export type V1Week = {
  id: string;
  order: number;
  monthId: string;
  stepId: string;
  weekStart: number;
  weekEnd: number;
  title: string;
  plannedHours: number;
  status: V1WeekStatus;
  /** GitHub のリポジトリ URL。未登録は空文字 */
  repoUrl: string;
  startedAt: string | null;
  completedAt: string | null;
  /** Markdown */
  memo: string;
};

/** 週ごとのチェック項目 */
export type V1Skill = {
  id: string;
  weekId: string;
  order: number;
  label: string;
  checked: boolean;
  checkedAt: string | null;
};

export type V1StudyLog = {
  id: string;
  date: string;
  minutes: number;
  weekId: string | null;
  content: string;
  source: 'timer' | 'manual';
  createdAt: string;
};

export type V1EarnedBadge = { id: string; earnedAt: string };

export type V1BreakPeriod = { id: string; label: string; start: string; end: string };

export type V1Settings = {
  id: 'app';
  startDate: string;
  theme: 'light' | 'dark' | 'system';
  weeklyGoalHours: number;
  dailyGoalMinutes: number;
  breakPeriods: V1BreakPeriod[];
  schemaVersion: number;
};

/** v1 のエクスポート（createBackup）の data と同じ形 */
export type V1BackupData = {
  months: V1Month[];
  steps: V1Step[];
  weeks: V1Week[];
  skills: V1Skill[];
  logs: V1StudyLog[];
  badges: V1EarnedBadge[];
  settings: V1Settings;
};

/** v1 の検査（v1Schema.ts）の結果。通らなければ、読めた分をそのまま持つ */
export type V1ReadResult =
  { valid: true; data: V1BackupData } | { valid: false; raw: unknown; errors: string[] };
