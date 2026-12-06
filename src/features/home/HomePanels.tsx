// ホームの残り（05-visual-design.md 5-1）: 作品のカードと、下段（技カード・エラー図鑑・ペース）
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';

import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { v2db } from '@/db/v2/database';
import { getMeta, setShortcut } from '@/db/v2/meta';
import type { MetaApp } from '@/db/v2/types';
import { setRestWeek } from '@/db/v2/welcome';
import { latestCards } from '@/domain/progress/cards';
import { dexNo, englishNameOf, latestDex } from '@/domain/progress/dex';
import { forecast, forecastText } from '@/domain/progress/forecast';
import { chooseNextStep, courseSteps } from '@/domain/progress/nextStep';
import { weekOf } from '@/domain/progress/week';
import { currentVersion, latestWork, workChapters } from '@/domain/progress/works';
import { ChapterGoal, WORK_TITLE, WorkPicture } from '@/features/works/workParts';
import { useShortcut } from '@/hooks/useShortcut';

const panel = 'notch-2 border-2 border-line bg-panel p-6';

/** 作品（ちいさなダンジョン v0.◯）。最新のタイル絵と、版の並び（いまの版だけ torch） */
export function HomeWorkCard() {
  const { content } = useServices();
  const progress = useLiveQuery(() => v2db.progress.toArray(), []);
  const chapters = content.course.chapters;
  const works = useMemo(() => workChapters(chapters, progress ?? []), [chapters, progress]);
  const latest = latestWork(works);
  const version = currentVersion(chapters, progress ?? []);
  const shortcut = useShortcut();
  const next = useMemo(
    () => (progress ? chooseNextStep(courseSteps(content.course), progress, shortcut) : null),
    [content.course, progress, shortcut],
  );
  const nowChapter = next?.kind === 'step' ? next.step.chapter : null;
  const nowIndex = Math.max(
    0,
    chapters.findIndex((c) => c.number === nowChapter),
  );
  const start = Math.max(0, Math.min(nowIndex - 1, chapters.length - 5));
  const road = chapters.slice(start, start + 5);
  const firstShowcase = works.flatMap((w) => w.items)[0]?.step ?? null;

  return (
    <section aria-labelledby="home-work-title" className={`${panel} grid content-start gap-4`}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="home-work-title" className="font-display text-display-m">
          {WORK_TITLE}{' '}
          <span className="font-mono text-sm text-torch-text">{version ?? 'v0.0（作りかけ）'}</span>
        </h2>
        <Link to="/works" className={buttonClass('link')}>
          作品のコードを見る
        </Link>
      </div>
      {progress && (
        <ChapterGoal
          chapters={chapters}
          progress={progress}
          nextId={next?.kind === 'step' ? next.step.id : null}
        />
      )}
      <div className="on-well grid min-h-[160px] place-items-center overflow-auto bg-well p-4">
        {latest?.showcase ? (
          <WorkPicture
            output={latest.showcase.output}
            render={latest.step.render}
            tiles={latest.step.tiles}
            size={24}
            label={`作品「${latest.step.title}」の自分の出力`}
          />
        ) : (
          <p className="text-sm text-well-dim">
            {firstShowcase
              ? `最初の絵は「${firstShowcase.title}」をクリアすると飾られます。`
              : '作品に飾る問題は、まだありません。'}
          </p>
        )}
      </div>
      <p className="text-xs text-ink-dim">
        自分のコードが出した文字が、1文字ずつタイルになります。
        {latest && `（いちばん新しい絵:「${latest.step.title}」）`}
      </p>
      <ol className="grid grid-cols-2 gap-2 border-t-2 border-dashed border-line pt-4 sm:grid-cols-5">
        {road.map((c) => {
          const here = c.number === nowChapter;
          return (
            <li
              key={c.id}
              aria-current={here ? 'step' : undefined}
              className={`notch-2 px-3 py-2 text-xs ${
                here ? 'bg-panel-2 shadow-[inset_0_0_0_2px_rgb(var(--torch))]' : 'bg-panel-2'
              }`}
            >
              <span className={`block font-mono ${here ? 'text-torch-text' : 'text-ink-dim'}`}>
                {c.dungeon.version}
              </span>
              <span className="line-clamp-2 block text-ink">{c.dungeon.adds}</span>
              {here && <span className="block text-torch-text">第{c.number}章・いまここ</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** 技カード（最後の3枚） */
export function HomeCards() {
  const { content } = useServices();
  const cards = useLiveQuery(() => v2db.cards.toArray(), []);
  const concepts = content.course.concepts;
  const known = new Set(concepts.map((c) => c.id));
  const have = (cards ?? []).filter((c) => known.has(c.conceptId)).length;
  const latest = latestCards(concepts, cards ?? []);
  return (
    <section aria-labelledby="home-cards-title" className={`${panel} grid content-start gap-3`}>
      <h2 id="home-cards-title" className="font-display text-display-s">
        技カード
      </h2>
      <p className="text-sm text-ink-dim">
        {have === 0
          ? `${have} / ${concepts.length} 枚。最初の1枚は第0章で。`
          : `${have} / ${concepts.length} 枚。最後に手に入れたのは ${latest[0]?.concept.name ?? ''}`}
      </p>
      <ul className="flex flex-wrap gap-2" aria-label="最近の技カード">
        {latest.map(({ concept }) => (
          <li
            key={concept.id}
            className="notch-2 flex h-[104px] w-[80px] flex-col border-2 border-line bg-panel-2 p-2"
          >
            <span className="line-clamp-2 font-mono text-xs font-bold text-torch-text [overflow-wrap:anywhere] [word-break:keep-all]">
              {concept.name}
            </span>
            <span className="mt-auto line-clamp-2 text-xs text-ink-dim">{concept.oneLine}</span>
          </li>
        ))}
        {have < concepts.length && (
          <li
            aria-hidden="true"
            className="notch-2 grid h-[104px] w-[80px] place-items-center border-2 border-line bg-[repeating-linear-gradient(135deg,rgb(var(--panel-2))_0_6px,transparent_6px_12px)] font-display text-display-m text-ink-faint"
          >
            ?
          </li>
        )}
      </ul>
      <Link to="/dex" className={buttonClass('link', 'md', 'justify-self-start')}>
        技カードを全部見る
      </Link>
    </section>
  );
}

/** エラー図鑑（最近の3件） */
export function HomeDex() {
  const { content } = useServices();
  const records = useLiveQuery(() => v2db.dex.toArray(), []);
  const errors = content.course.errors;
  const latest = latestDex(errors, records ?? []);
  const ids = new Set(errors.map((e) => e.id));
  const found = (records ?? []).filter((r) => ids.has(r.errorId));
  const caught = found.filter((r) => r.capturedAt).length;
  return (
    // min-w-0: 長い英語名があっても、行と「発見」「捕獲」が枠の外に出ないように
    <section
      aria-labelledby="home-dex-title"
      className={`${panel} grid min-w-0 content-start gap-3`}
    >
      <h2 id="home-dex-title" className="font-display text-display-s text-rune">
        エラー図鑑
      </h2>
      <p className="text-sm text-ink-dim">
        {found.length === 0
          ? 'まだエラーに出会っていません。出会ったエラーはここに集まります。'
          : `${found.length} 種を発見、そのうち ${caught} 種を捕獲（直した）`}
      </p>
      {latest.length > 0 && (
        <ul className="grid min-w-0 gap-1.5" aria-label="最近のエラー">
          {latest.map(({ entry, record }) => (
            <li key={entry.id} className="flex min-w-0 items-center gap-3 bg-panel-2 px-3 py-2">
              <span className="font-mono text-xs text-ink-faint">{dexNo(entry.no)}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm">{entry.name}</span>
                <span className="block truncate font-mono text-code-sm text-ink-dim">
                  {englishNameOf(entry)}
                </span>
              </span>
              <span
                className={`notch-2 shrink-0 px-2 py-0.5 text-xs ${
                  record.capturedAt
                    ? 'bg-rune font-bold text-well'
                    : 'text-rune shadow-[inset_0_0_0_2px_rgb(var(--rune))]'
                }`}
              >
                {record.capturedAt ? '捕獲' : '発見'}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Link to="/dex?tab=errors" className={buttonClass('link', 'md', 'justify-self-start')}>
        エラー図鑑を開く
      </Link>
    </section>
  );
}

/** ペース（完走見込み。設計書 9-7）と「今週は Java を休む」（9-6） */
export function HomePace() {
  const { content, now } = useServices();
  const data = useLiveQuery(
    async () => ({
      progress: await v2db.progress.toArray(),
      sessions: await v2db.sessions.toArray(),
      restWeeks: await v2db.restWeeks.toArray(),
      app: (await v2db.meta.get('app')) as MetaApp | undefined,
      shortcut: (await getMeta('shortcut'))?.enabled ?? false,
    }),
    [],
  );
  const today = now();
  const thisWeek = weekOf(today);
  const result = useMemo(
    () =>
      data
        ? forecast({
            chapters: content.course.chapters,
            progress: data.progress,
            projectStages: (content.course.projects ?? []).flatMap((p) => p.stages),
            sessions: data.sessions,
            restWeeks: data.restWeeks,
            createdAt: data.app?.createdAt ?? null,
            now: today,
            shortcut: data.shortcut,
          })
        : null,
    // today は毎回作り直すので、日付（週）だけを見る
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, content.course.chapters, content.course.projects, thisWeek],
  );
  const resting = data?.restWeeks.some((r) => r.weekStart === thisWeek) ?? false;
  const toggle = () => void setRestWeek(thisWeek, !resting, now().toISOString());
  const shortcut = data?.shortcut ?? false;
  // 近道ルートの切り替えは、見込みが2月末を超えるとき（「おかわりを後回しにすると」の文が出るとき）と、使っているときだけ出す
  const offerShortcut =
    shortcut ||
    (result !== null && ['deferred-date', 'deferred-month', 'spring'].includes(result.result.kind));
  return (
    <section aria-labelledby="home-pace-title" className={`${panel} grid content-start gap-3`}>
      <h2 id="home-pace-title" className="font-display text-display-s">
        ペース
      </h2>
      {result && (
        <>
          <p className="text-sm">
            {forecastText(result.result, shortcut)}
            {result.provisional && result.result.kind !== 'done' && (
              <span className="ml-2 text-xs text-ink-dim">（仮: 1週3時間として計算）</span>
            )}
          </p>
          {/* 「おかわり」はここでしか出ない語なので、意味を添える */}
          {offerShortcut && (
            <p className="text-xs text-ink-dim">
              おかわり = 地図で点線の枠のステップ。飛ばしても章は完成します。
            </p>
          )}
          <div>
            <div
              role="img"
              aria-label={`本線の ${Math.round(result.doneRatio * 100)}% を終えました`}
              className="h-2 bg-line"
            >
              <div className="h-full bg-moss" style={{ width: `${result.doneRatio * 100}%` }} />
            </div>
            <p aria-hidden="true" className="mt-1 text-xs text-ink-faint">
              本線の {Math.round(result.doneRatio * 100)}%
            </p>
          </div>
        </>
      )}
      {offerShortcut && (
        <div className="flex flex-wrap items-center gap-3">
          {shortcut ? (
            <>
              <span className="text-sm">おかわりを後回しにしています</span>
              <button
                type="button"
                onClick={() => void setShortcut(false, now().toISOString())}
                className={buttonClass('ghost', 'sm')}
              >
                元に戻す
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void setShortcut(true, now().toISOString())}
              className={buttonClass('ghost', 'md')}
            >
              おかわりを後回しにする
            </button>
          )}
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {resting ? (
          <>
            <span className="text-sm">今週は休みにしています</span>
            <button type="button" onClick={toggle} className={buttonClass('ghost', 'sm')}>
              取り消す
            </button>
          </>
        ) : (
          <button type="button" onClick={toggle} className={buttonClass('ghost', 'md')}>
            今週は Java を休む
          </button>
        )}
      </div>
      <p className="text-xs text-ink-dim">
        休んだ週は見込みの計算から外します。ダンジョンはそのまま残ります。
      </p>
    </section>
  );
}
