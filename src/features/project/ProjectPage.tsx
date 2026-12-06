// 手元課題（#/project/:projectId。F-PROJ-1〜4、設計書 1-3・6-7・9-8）。
// 段階を選んで、やること・ヒントを読み、作業フォルダの zip を落として VS Code で書き、
// Cmd+Shift+B（java Check.java）の結果を貼って記録する
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useId, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { Chip } from '@/components/game/Chip';
import { Markdown } from '@/components/game/Markdown';
import { TileGrid } from '@/components/tiles/TileGrid';
import { loadProject } from '@/content/loader';
import type { ProjectContent, ProjectSummary } from '@/content/schema';
import { v2db } from '@/db/v2/database';
import { recordDex } from '@/db/v2/dex';
import { getMeta } from '@/db/v2/meta';
import { recordHint } from '@/db/v2/progress';
import {
  defaultLocalMinutes,
  LOCAL_MINUTES_MAX,
  recordProjectResult,
  stageRef,
  startLocal,
} from '@/db/v2/projects';
import type { Progress } from '@/db/v2/types';
import { matchCompileDex } from '@/domain/java/diagnostics';
import { levelOf, totalPoints } from '@/domain/progress/level';
import { stageStates } from '@/domain/progress/projects';
import { type CheckReading, readCheckOutput } from '@/domain/project/checkOutput';
import { layoutTiles } from '@/domain/tiles/layout';
import { tileOf } from '@/domain/tiles/tileTable';
import type { ClearState } from '@/features/clear/ClearPage';
import { HintList } from '@/features/step/HintList';

import { ProjectAskDialog } from './ProjectAskDialog';

const panel = 'notch-2 border-2 border-line bg-panel p-6';
const inputClass =
  'block w-full bg-panel px-3 py-2 text-sm shadow-edge focus-visible:shadow-focus-in focus-visible:outline-none';

/** zip の場所（public/java-quest/。workspace-build が作る） */
export function zipUrl(name: string): string {
  return `${import.meta.env.BASE_URL}java-quest/${name}`;
}

type Loaded =
  { status: 'loading' } | { status: 'missing' } | { status: 'ready'; project: ProjectContent };

export function ProjectPage() {
  const { projectId = '' } = useParams();
  const { content } = useServices();
  const summary = content.course.projects?.find((p) => p.id === projectId) ?? null;
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    if (!summary) return;
    void loadProject(content, projectId).then(
      (p) => !cancelled && setLoaded(p ? { status: 'ready', project: p } : { status: 'missing' }),
      () => !cancelled && setLoaded({ status: 'missing' }),
    );
    return () => {
      cancelled = true;
    };
  }, [content, projectId, summary]);

  useEffect(() => {
    document.title = `手元課題 ${summary?.title ?? ''} - Java ダンジョン工房`;
  }, [summary]);

  if (loaded.status === 'loading' && summary)
    return (
      <p role="status" className="text-sm text-ink-dim">
        読み込み中…
      </p>
    );
  if (loaded.status !== 'ready' || !summary)
    return (
      <section className={panel}>
        <h1 className="font-display text-display-m">手元課題が見つかりません</h1>
        <p className="mt-2 text-sm text-ink-dim">まだ公開していない課題かもしれません。</p>
        <Link to="/" className={buttonClass('secondary', 'md', 'mt-4')}>
          ホームへ
        </Link>
      </section>
    );
  return <ProjectView key={summary.id} summary={summary} project={loaded.project} />;
}

function ProjectView({ summary, project }: { summary: ProjectSummary; project: ProjectContent }) {
  const { content } = useServices();
  const [params, setParams] = useSearchParams();
  const progress = useLiveQuery(
    () => v2db.progress.bulkGet(summary.stages.map((s) => s.stepId)),
    [summary],
  );
  const rows = useMemo(
    () =>
      stageStates(
        summary,
        (progress ?? []).filter((p): p is Progress => p !== undefined),
      ),
    [summary, progress],
  );
  const chapter = content.course.chapters.find((c) => c.number === summary.chapter);
  const asked = Number(params.get('stage'));
  const current = rows.find((r) => r.state === 'current')?.stage ?? summary.stages[0];
  const selected = summary.stages.find((s) => s.n === asked) ?? current;
  const stage = project.stages.find((s) => s.id === selected.id) ?? project.stages[0];
  const stageProgress = progress?.find((p) => p?.stepId === selected.stepId);
  const allCleared = rows.every((r) => r.state === 'cleared');
  const chapterDir = `ch${String(summary.chapter).padStart(2, '0')}`;

  return (
    <div className="grid gap-6">
      <header>
        <p className="text-sm text-ink-dim">
          <Link to="/" className="underline hover:text-ink">
            ホーム
          </Link>{' '}
          ／ 第{summary.chapter}章 {chapter?.title ?? ''}
        </p>
        <h1 className="mt-1 font-display text-display-l">
          手元課題 {summary.id} {summary.title}
        </h1>
      </header>

      <nav aria-label="段階">
        <ol className="flex flex-wrap gap-2">
          {rows.map(({ stage: s, state }) => {
            const here = s.n === selected.n;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-current={here ? 'step' : undefined}
                  onClick={() => setParams({ stage: String(s.n) }, { replace: true })}
                  className={`notch-2 flex items-center gap-2 px-3 py-2 text-sm focus-visible:shadow-focus-in focus-visible:outline-none ${
                    here
                      ? 'bg-panel font-bold shadow-[inset_0_0_0_2px_rgb(var(--torch))]'
                      : 'bg-panel-2 hover:bg-line'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2 w-2 ${state === 'cleared' ? 'bg-moss' : here ? 'bg-torch' : 'shadow-[inset_0_0_0_1px_rgb(var(--line-strong))]'}`}
                  />
                  {s.n} {s.title}{' '}
                  <span className="text-xs font-normal text-ink-dim">
                    {state === 'cleared' ? '済' : state === 'current' ? 'いまここ' : '未'}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-labelledby="stage-title" className={panel}>
          <h2 id="stage-title" className="font-display text-display-m">
            段階{stage.n} {stage.title}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Chip tone="torch">約{stage.minutes}分</Chip>
            <Chip>手元で実行</Chip>
            <Chip>書くファイル {stage.file}</Chip>
            {stageProgress?.status === 'cleared' && <Chip tone="moss">クリア済み</Chip>}
          </div>
          <Markdown text={stage.body} className="mt-4" />
          <GoalOutput expected={stage.cases[0]?.expected ?? null} />
          <HintList
            hints={stage.hints}
            opened={stageProgress?.maxHint ?? 0}
            onOpen={(level) => void recordHint(stageRef(summary, selected), level)}
          />
          {allCleared && (
            <section className="mt-6 bg-panel-2 p-4 shadow-[inset_2px_0_0_rgb(var(--moss))]">
              <h3 className="text-sm font-bold text-moss">全部の段階をクリアしました</h3>
              {project.summary && <Markdown text={project.summary} className="mt-1 !text-sm" />}
              {/* 次へ進む入口（パンくずを探さなくてよいように） */}
              <Link to="/" className={buttonClass('primary', 'md', 'mt-4')}>
                ホームへ（次の1ステップ）
              </Link>
            </section>
          )}
        </section>

        <WorkPanel
          summary={summary}
          project={project}
          stageN={selected.n}
          chapterDir={chapterDir}
          localStartedAt={stageProgress?.localStartedAt ?? null}
        />
      </div>
    </div>
  );
}

/** output の段階の目標の出力（タイル）。テスト関数の段階は本文に目標を書く */
function GoalOutput({ expected }: { expected: string | null }) {
  // 文字（glyph）が混ざる出力（日本語の文など）はタイルにしない。床・壁などだけの絵のときに出す
  const grid = useMemo(() => {
    if (!expected || [...expected.replace(/\n/g, '')].some((ch) => tileOf(ch) === 'glyph'))
      return null;
    const l = layoutTiles(expected);
    return l.kind === 'grid' ? l.grid : null;
  }, [expected]);
  if (!expected) return null;
  return (
    <div className="mt-4">
      <p className="text-sm font-bold">目標の出力</p>
      <div className="on-well mt-1 flex flex-wrap items-start gap-4 bg-well p-4">
        {grid && <TileGrid grid={grid} size={16} label="目標の出力のタイル絵" />}
        <pre className="m-0 font-mono text-code text-well-ink">{expected}</pre>
      </div>
    </div>
  );
}

type Message = { tone: 'ok' | 'info' | 'warn'; lines: string[] };

function messageOf(
  reading: CheckReading,
  summary: ProjectSummary,
  newly: string[],
  levelUp: string | null,
): Message {
  switch (reading.kind) {
    case 'result': {
      const lines: string[] = [];
      if (newly.length > 0)
        // 「点」が何の点か分かるように（レベルの点。設計書 9-2）
        lines.push(`${newly.join('、')} をクリアしました（レベルの点 +${newly.length * 10}）。`);
      if (levelUp) lines.push(levelUp);
      if (reading.passed === reading.total) lines.push('全部の段階をクリアしました。');
      else
        lines.push(
          `段階${reading.passed + 1}「${summary.stages[reading.passed]?.title ?? ''}」はまだです。ターミナルの FAIL の下を見て直しましょう。`,
        );
      if (reading.oldRev)
        lines.push('作業フォルダが古いかもしれません（新しい zip があります）。記録はしました。');
      return { tone: newly.length > 0 ? 'ok' : 'info', lines };
    }
    case 'compile-error':
      return {
        tone: 'warn',
        lines: [
          'コンパイルエラーです。直してから、もう一度 Cmd+Shift+B を押してください。',
          ...reading.errors.map((e) => `${e.file} ${e.line}行目: ${e.message}`),
        ],
      };
    case 'other-project':
      return {
        tone: 'warn',
        lines: [`別の課題（${reading.projectId}）の結果のようです。記録していません。`],
      };
    case 'mismatch':
      return {
        tone: 'warn',
        lines: [
          'クリアコードが合いません。打ち間違いがないか見てください（コピーして貼ると確実です）。',
        ],
      };
    case 'unfinished':
      return { tone: 'warn', lines: ['最後の行（クリアコード）まで貼ってください。'] };
    case 'nothing':
      return {
        tone: 'warn',
        lines: [
          'Check.java の結果が見つかりません。クリアコードか、ターミナルの出力をまるごと貼ってください。',
        ],
      };
  }
}

function WorkPanel({
  summary,
  project,
  stageN,
  chapterDir,
  localStartedAt,
}: {
  summary: ProjectSummary;
  project: ProjectContent;
  stageN: number;
  chapterDir: string;
  localStartedAt: string | null;
}) {
  const { content, now } = useServices();
  const id = useId();
  const stage = summary.stages.find((s) => s.n === stageN) ?? summary.stages[0];
  // #/clear/<コード>（Check.java の URL。F-PROJ-6）から来たときは、クリアコードを貼った状態にする
  const location = useLocation();
  const navigate = useNavigate();
  const fromUrl = (location.state as ClearState | null)?.clearCode ?? null;
  const [pasted, setPasted] = useState(fromUrl ?? '');
  // null のあいだは「始める」からの経過（または段階の目安）を初期値として見せる
  const [editedMinutes, setMinutes] = useState<number | null>(null);
  const minutes = editedMinutes ?? defaultLocalMinutes(localStartedAt, stage.minutes, now());
  const [message, setMessage] = useState<Message | null>(null);
  const [askOpen, setAskOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const start = () => {
    setMinutes(null);
    void startLocal(summary, stage, now().toISOString());
  };

  const record = async () => {
    const reading = readCheckOutput(pasted, {
      id: summary.id,
      rev: summary.rev,
      stageCount: summary.stages.length,
      // Spring Boot の課題は、コンパイルエラーのとき Maven の形のエラーだけが出る
      maven: project.source === 'spring',
    });
    if (reading.kind !== 'result' && reading.kind !== 'compile-error') {
      setMessage(messageOf(reading, summary, [], null));
      return;
    }
    setBusy(true);
    try {
      const at = now();
      // 解き直しの点（meta.reviewPoints）も合計に入れる（レベルの表示とそろえる）
      const reviewPoints = (await getMeta('reviewPoints'))?.total ?? 0;
      const before = levelOf(totalPoints(await v2db.progress.toArray()) + reviewPoints);
      const hits =
        reading.kind === 'compile-error'
          ? reading.errors
              .map((e) => ({
                entry: matchCompileDex(e.message, content.course.errors),
                line: e.line,
              }))
              .filter((h) => h.entry !== null)
              .map((h) => ({ id: h.entry?.id ?? '', line: h.line }))
          : [];
      const passed = reading.kind === 'result' ? reading.passed : 0;
      const recorded = await recordProjectResult(
        summary,
        {
          passed,
          failResult: reading.kind === 'compile-error' ? 'compile-error' : 'fail',
          errorIds: hits.map((h) => h.id),
          minutes: Math.min(Math.max(Math.round(minutes), 0), LOCAL_MINUTES_MAX),
        },
        at,
      );
      const worked = recorded.workedStage;
      if (worked) {
        await recordDex(
          { id: worked.stepId },
          { hits, code: '', cleared: recorded.newlyCleared.some((s) => s.id === worked.id) },
          at.toISOString(),
        );
      }
      const after = levelOf(totalPoints(await v2db.progress.toArray()) + reviewPoints);
      const levelUp = after > before ? `Lv ${before} → ${after}` : null;
      const newly = recorded.newlyCleared.map((s) => `段階${s.n}「${s.title}」`);
      setMessage(messageOf(reading, summary, newly, levelUp));
      // 同じ結果を二度記録しない（かかった時間が二重に入る）。貼る欄を空にし、
      // #/clear/ から来たクリアコードは履歴の state から消す（再読み込み・戻る/進むで、もう一度入らないように）
      setPasted('');
      if (fromUrl) {
        void navigate(
          { pathname: location.pathname, search: location.search },
          { replace: true, state: null },
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const toneClass =
    message?.tone === 'ok'
      ? 'shadow-[inset_2px_0_0_rgb(var(--moss))]'
      : message?.tone === 'warn'
        ? 'shadow-[inset_2px_0_0_rgb(var(--ember))]'
        : 'shadow-[inset_2px_0_0_rgb(var(--torch))]';

  return (
    <section aria-labelledby={`${id}-work`} className={panel}>
      <h2 id={`${id}-work`} className="font-display text-display-m">
        手元で進める
      </h2>
      <ol className="mt-4 grid list-decimal gap-5 pl-5 text-sm">
        <li>
          <p>
            作業フォルダ <code className="font-mono">~/java-quest/{chapterDir}</code>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <a href={zipUrl('java-quest.zip')} download className={buttonClass('secondary', 'sm')}>
              全章の zip
            </a>
            <a
              href={zipUrl(`java-quest-${chapterDir}.zip`)}
              download
              className={buttonClass('ghost', 'sm')}
            >
              第{summary.chapter}章だけの zip
            </a>
          </div>
          <p className="mt-2 text-xs text-ink-dim">
            初めてなら{' '}
            <Link to="/setup" className="underline hover:text-ink">
              準備の手順
            </Link>
            へ。章だけの zip は、展開してできた <code className="font-mono">{chapterDir}</code> を{' '}
            <code className="font-mono">~/java-quest</code>{' '}
            に入れます。前のフォルダがあるときは、名前を変えてから入れます（書いたコードを残すため）。
          </p>
        </li>
        <li>
          <button type="button" onClick={start} className={buttonClass('primary', 'md')}>
            VS Code で始める
          </button>
          <p className="mt-2 text-xs text-ink-dim">
            {localStartedAt
              ? `始めた時刻 ${new Date(localStartedAt).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}。`
              : '押した時刻から、かかった時間を数えます。'}
            ターミナルで <code className="font-mono">code ~/java-quest/{chapterDir}</code>{' '}
            と打つと、VS Code で開けます。
          </p>
        </li>
        <li>
          <p>
            VS Code で <code className="font-mono">{stage.file}</code> を書いて{' '}
            <kbd className="kbd">Cmd+Shift+B</kbd>
          </p>
          <p className="mt-1 text-xs text-ink-dim">
            ターミナルに段階ごとの PASS・FAIL と、クリアコードが出ます。
          </p>
        </li>
        <li>
          <label htmlFor={`${id}-paste`} className="block">
            結果を貼る（クリアコード、またはターミナルの出力まるごと）
          </label>
          {fromUrl && (
            <p role="status" className="mt-1 text-xs text-ink-dim">
              Check.java の URL
              から開きました。クリアコードを入れてあります。かかった時間を確かめて［記録する］を押すと記録します。
            </p>
          )}
          <textarea
            id={`${id}-paste`}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={5}
            spellCheck={false}
            placeholder={`JQ1-${summary.id}-1/${summary.stages.length}-XXXX`}
            className={`${inputClass} mt-1 resize-y font-mono`}
          />
          <div className="mt-2 flex flex-wrap items-end gap-3">
            <label className="text-sm">
              かかった時間
              <span className="mt-1 flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={LOCAL_MINUTES_MAX}
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                  className={`${inputClass} w-24`}
                />
                分
              </span>
            </label>
            <button
              type="button"
              onClick={() => void record()}
              disabled={busy || pasted.trim() === ''}
              className={buttonClass('secondary', 'md')}
            >
              記録する
            </button>
          </div>
          <p className="mt-1 text-xs text-ink-dim">
            時間は「始める」からの経過が初期値です（最大120分）。直してかまいません。
          </p>
        </li>
      </ol>
      <div role="status" aria-live="polite" className="mt-4">
        {message && (
          <div className={`bg-panel-2 px-3 py-2 text-sm ${toneClass}`}>
            {message.lines.map((l, i) => (
              <p key={i} className={i === 0 ? 'font-bold' : 'mt-1'}>
                {l}
              </p>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => setAskOpen(true)}
        className={buttonClass('ghost', 'md', 'mt-4')}
      >
        質問文を作る
      </button>
      <ProjectAskDialog
        open={askOpen}
        onClose={() => setAskOpen(false)}
        project={project}
        stageN={stage.n}
        output={pasted}
      />
    </section>
  );
}
