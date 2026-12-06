// 記録（#/journal。設計書 1-3、F-LOG-1・2）。タブ: この記録／旧記録（v1）。グラフは出さない
import { useLiveQuery } from 'dexie-react-hooks';
import { type KeyboardEvent, useEffect, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { buttonClass } from '@/components/game/buttonStyles';
import { Markdown } from '@/components/game/Markdown';
import { v2db } from '@/db/v2/database';
import { getMeta } from '@/db/v2/meta';
import type { Legacy, MetaMigration } from '@/db/v2/types';
import { type LegacyView, type LegacyWeek, readLegacy } from '@/domain/migration/v1ToV2';
import { journalWeeks } from '@/domain/progress/week';
import {
  formatDateRange,
  formatDateTime,
  formatFullDate,
  formatMinutes,
  formatShortDate,
} from '@/lib/format';

type Tab = 'this' | 'legacy';
const TABS: readonly { id: Tab; label: string }[] = [
  { id: 'this', label: 'この記録' },
  { id: 'legacy', label: '旧記録（v1）' },
];

function ThisRecord() {
  const data = useLiveQuery(
    async () => ({
      progress: await v2db.progress.toArray(),
      sessions: await v2db.sessions.toArray(),
      restWeeks: await v2db.restWeeks.toArray(),
      reflection: await getMeta('reflection'),
    }),
    [],
  );
  const weeks = useMemo(
    () => (data ? journalWeeks(data.sessions, data.restWeeks, data.progress) : []),
    [data],
  );
  if (!data) return <p className="text-sm text-ink-dim">読み込み中…</p>;
  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-dim">
        週（月曜から）ごとの学習時間と、クリアしたステップの数です。時間は、画面が見えていて操作がある間だけ数えています。
      </p>
      {weeks.length === 0 ? (
        <p className="text-sm">まだ記録はありません。最初の1ステップはホームから。</p>
      ) : (
        <table className="w-full max-w-md text-sm">
          <thead>
            <tr className="text-left text-xs text-ink-dim">
              <th scope="col" className="py-1 font-normal">
                週
              </th>
              <th scope="col" className="py-1 text-right font-normal">
                学習時間
              </th>
              <th scope="col" className="py-1 text-right font-normal">
                クリア
              </th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.weekStart} className="border-t-2 border-line">
                <td className="py-2">{formatDateRange({ start: w.weekStart, end: w.weekEnd })}</td>
                <td className="py-2 text-right font-mono">
                  {w.rest && w.minutes === 0 ? (
                    <span className="font-sans text-ink-dim">休み</span>
                  ) : (
                    <>
                      {formatMinutes(w.minutes)}
                      {w.rest && <span className="ml-2 font-sans text-xs text-ink-dim">休み</span>}
                    </>
                  )}
                </td>
                <td className="py-2 text-right font-mono">{w.cleared}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {data.reflection?.text && (
        <section aria-labelledby="journal-reflection" className="grid gap-1">
          <h2 id="journal-reflection" className="font-display text-display-s">
            2週間のふり返り
          </h2>
          <p className="text-sm">{data.reflection.text}</p>
          <p className="text-xs text-ink-dim">
            {formatDateTime(data.reflection.doneAt)} に残しました
          </p>
        </section>
      )}
    </div>
  );
}

const STATUS_TEXT = { not_started: '未着手', in_progress: '進行中', done: '完成' } as const;

function safeRepoUrl(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

function WeekCard({ week }: { week: LegacyWeek }) {
  const href = week.repoUrl ? safeRepoUrl(week.repoUrl) : null;
  const checked = week.skills.filter((s) => s.checked).length;
  return (
    <article
      aria-labelledby={`legacy-week-${week.id}`}
      className="notch-2 border-2 border-line bg-panel p-5"
    >
      <p className="text-xs text-ink-dim">
        {[week.monthTitle, week.stepTitle].filter(Boolean).join(' ／ ')}
      </p>
      <h3 id={`legacy-week-${week.id}`} className="mt-1 text-base font-bold">
        {week.label} {week.title}
      </h3>
      <p className="mt-1 text-xs text-ink-dim">
        {week.status ? STATUS_TEXT[week.status] : '状態不明'}
        {week.startedAt && ` ・ 開始 ${formatFullDate(week.startedAt)}`}
        {week.completedAt && ` ・ 完成 ${formatFullDate(week.completedAt)}`}
      </p>
      {week.repoUrl && (
        <p className="mt-2 break-all text-sm">
          <span className="text-ink-dim">リポジトリ: </span>
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="underline">
              {week.repoUrl}
            </a>
          ) : (
            week.repoUrl
          )}
        </p>
      )}
      {week.memo.trim() !== '' && (
        <div className="mt-3 border-t-2 border-line pt-3">
          <h4 className="text-xs font-bold text-ink-dim">週のメモ</h4>
          <Markdown text={week.memo} html="text" className="mt-1 !text-sm" />
        </div>
      )}
      {week.skills.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs text-ink-dim">
            チェック項目 {checked} / {week.skills.length}
          </summary>
          <ul className="mt-2 grid gap-1 text-sm">
            {week.skills.map((s, i) => (
              <li key={i} className="flex gap-2">
                <span aria-hidden="true">{s.checked ? '■' : '□'}</span>
                <span className="sr-only">{s.checked ? '済' : 'まだ'}</span>
                {s.label}
                {s.checkedAt && (
                  <span className="text-xs text-ink-faint">{formatShortDate(s.checkedAt)}</span>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

function LegacyBody({ legacy, view }: { legacy: Legacy; view: LegacyView }) {
  return (
    <div className="grid gap-6">
      <p className="text-sm">
        これまで{' '}
        <span className="font-display text-display-s">{formatMinutes(view.totalMinutes)}</span>
        <span className="ml-2 text-xs text-ink-dim">
          （{legacy.source === 'json' ? 'ファイルから' : 'v1 のアプリから'}
          {formatDateTime(legacy.importedAt)}に読み込み）
        </span>
      </p>
      {!legacy.valid && (
        <p role="note" className="bg-panel-2 p-3 text-sm shadow-[inset_2px_0_0_rgb(var(--torch))]">
          v1
          の検査を通らない部分がありました。読めたところだけ出しています（元のデータはそのまま残してあり、エクスポートにも入ります）。
        </p>
      )}

      <section aria-labelledby="legacy-weeks" className="grid gap-3">
        <h2 id="legacy-weeks" className="font-display text-display-s">
          週ごとのメモとリポジトリ
        </h2>
        {view.weeks.length === 0 ? (
          <p className="text-sm text-ink-dim">記録の残っている週はありません。</p>
        ) : (
          view.weeks.map((w) => <WeekCard key={w.id} week={w} />)
        )}
        {view.emptyWeekCount > 0 && (
          <p className="text-xs text-ink-faint">
            何も記録していない週 {view.emptyWeekCount} 件は省きました。
          </p>
        )}
      </section>

      <section aria-labelledby="legacy-logs">
        <h2 id="legacy-logs" className="font-display text-display-s">
          学習ログ（{view.logs.length}件）
        </h2>
        {view.logs.length === 0 ? (
          <p className="mt-2 text-sm text-ink-dim">ログはありません。</p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {view.logs.map((l) => (
              <li key={l.id} className="bg-panel px-4 py-3 shadow-edge">
                <p className="text-xs text-ink-dim">
                  {l.date ? formatFullDate(l.date) : '日付不明'} ・{' '}
                  {l.minutes !== null ? formatMinutes(l.minutes) : '時間不明'}
                  {l.weekLabel && ` ・ ${l.weekLabel}`}
                </p>
                {l.content && (
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm">{l.content}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="legacy-badges">
        <h2 id="legacy-badges" className="font-display text-display-s">
          旧バッジ（{view.badges.length}個）
        </h2>
        {view.badges.length === 0 ? (
          <p className="mt-2 text-sm text-ink-dim">バッジはありません。</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {view.badges.map((b) => (
              <li key={b.id} className="notch-2 bg-panel-2 px-3 py-2 text-sm">
                {b.name}
                {b.earnedAt && !Number.isNaN(Date.parse(b.earnedAt)) && (
                  <span className="ml-2 text-xs text-ink-faint">{formatDateTime(b.earnedAt)}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function LegacyRecord() {
  const legacy = useLiveQuery(async () => (await v2db.legacy.get('v1')) ?? null, []);
  const migration = useLiveQuery(
    async () => ((await v2db.meta.get('migration')) as MetaMigration | undefined) ?? null,
    [],
  );
  const view = useMemo(() => (legacy ? readLegacy(legacy) : null), [legacy]);
  if (legacy === undefined || migration === undefined) {
    return <p className="text-sm text-ink-dim">読み込み中…</p>;
  }
  if (legacy && view) return <LegacyBody legacy={legacy} view={view} />;
  if (migration?.status === 'failed') {
    return (
      <div className="grid gap-3 text-sm">
        <p>v1 の記録を読み込めませんでした（{migration.error ?? '理由不明'}）。</p>
        <Link to="/settings" className={buttonClass('secondary', 'md', 'justify-self-start')}>
          設定で読み直す・書き出す
        </Link>
      </div>
    );
  }
  return <p className="text-sm">v1 の記録はありません。</p>;
}

export function JournalPage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'legacy' ? 'legacy' : 'this';
  const tabRefs = useRef(new Map<Tab, HTMLButtonElement>());
  useEffect(() => {
    document.title = '記録 - Java ダンジョン工房';
  }, []);

  const select = (next: Tab, focus = false) => {
    setParams(next === 'legacy' ? { tab: 'legacy' } : {}, { replace: true });
    if (focus) tabRefs.current.get(next)?.focus();
  };
  // タブは左右の矢印キーで移る（WAI-ARIA のタブの決まり）
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    select(tab === 'this' ? 'legacy' : 'this', true);
  };

  return (
    <div className="grid max-w-[760px] gap-6">
      <h1 className="font-display text-display-m">記録</h1>
      <div role="tablist" aria-label="記録の種類" className="flex gap-1 border-b-2 border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              if (el) tabRefs.current.set(t.id, el);
            }}
            type="button"
            role="tab"
            id={`journal-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`journal-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => select(t.id)}
            onKeyDown={onKeyDown}
            className={`px-3 py-2 text-sm focus-visible:shadow-focus-in focus-visible:outline-none ${
              tab === t.id
                ? 'font-bold text-ink shadow-[inset_0_-2px_0_rgb(var(--torch))]'
                : 'text-ink-dim hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`journal-panel-${tab}`} aria-labelledby={`journal-tab-${tab}`}>
        {tab === 'this' ? <ThisRecord /> : <LegacyRecord />}
      </div>
    </div>
  );
}
