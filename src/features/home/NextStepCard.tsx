// 次の1ステップのカード（F-HOME-1・2、05-visual-design.md 7-3）
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { buttonClass } from '@/components/game/buttonStyles';
import { Chip } from '@/components/game/Chip';
import { Markdown } from '@/components/game/Markdown';
import { TileGrid } from '@/components/tiles/TileGrid';
import { LEARNER_FILE } from '@/content/runJob';
import type { ProjectStageSummary, ProjectSummary, StepContent } from '@/content/schema';
import type { Draft, Progress } from '@/db/v2/types';
import type { StepPlace } from '@/domain/progress/nextStep';
import { layoutTiles } from '@/domain/tiles/layout';
import { STEP_TYPE_LABELS } from '@/features/step/labels';
import { isEditingText } from '@/lib/browser';

type Props = {
  step: StepContent;
  place: StepPlace;
  draft: Draft | undefined;
  progress: Map<string, Progress>;
  /** 持ち時間「30分以上」で出す手元課題の段階（無ければ次の1ステップ。設計書 9-1） */
  project?: ProjectSuggestion | null;
  /** 章を出る前に拾った、飛ばしたステップのとき: その章の完成までの残り（このステップを含む。設計書 9-1 の 2'） */
  leftover?: { remaining: number } | null;
};

export type ProjectSuggestion = {
  project: Pick<ProjectSummary, 'id' | 'title'>;
  stage: Pick<ProjectStageSummary, 'n' | 'title' | 'minutes'>;
};

/**
 * 問題文の冒頭3行（空行は数えない）。コードブロック・見出し・リスト・表・引用は飛ばす
 * （3行目がコードブロックの開きだと、閉じのない空の黒い帯になるため）
 */
export function firstLines(markdown: string | null, max = 3): string {
  if (!markdown) return '';
  const out: string[] = [];
  let fence: string | null = null;
  for (const raw of markdown.split('\n')) {
    const line = raw.trim();
    const open = /^(`{3,}|~{3,})/.exec(line);
    if (fence) {
      if (open && line.startsWith(fence)) fence = null;
      continue;
    }
    if (open) {
      fence = open[1];
      continue;
    }
    if (line === '' || /^(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|\|)/.test(line)) continue;
    out.push(line);
    if (out.length >= max) break;
  }
  return out.join('\n\n');
}

/** 書きかけの「前回の続き」: カーソルの行を中心に最大5行 */
export function draftExcerpt(
  code: string,
  cursorLine: number | null,
  size = 5,
): { from: number; lines: string[] } {
  const lines = code.split('\n');
  const center = Math.min(Math.max(cursorLine ?? 1, 1), lines.length);
  const from = Math.max(1, Math.min(center - Math.floor(size / 2), lines.length - size + 1));
  return { from, lines: lines.slice(from - 1, from - 1 + size) };
}

function formatSavedAt(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type Budget = 5 | 15 | 30;
const BUDGETS: { value: Budget; label: string }[] = [
  { value: 5, label: '5分' },
  { value: 15, label: '15分' },
  { value: 30, label: '30分以上' },
];

/**
 * 持ち時間（F-HOME-3、設計書 9-1）。押さなくてよい。5分・15分は「次の1ステップ」と同じ。
 * 30分以上は、前の章か今の章の手元課題に未クリアの段階があれば、その最初の段階を出す
 */
function TimeBudget({ minutes, project }: { minutes: number; project: ProjectSuggestion | null }) {
  const [budget, setBudget] = useState<Budget | null>(null);
  const text =
    budget === 5
      ? `このステップ（約${minutes}分）がちょうどです。`
      : budget === 15
        ? `このステップから。終わったら「次のステップへ」で続けて進めます。`
        : budget === 30
          ? project
            ? `手元課題 ${project.project.id} ${project.project.title} 段階${project.stage.n}「${project.stage.title}」（約${project.stage.minutes}分）はどうでしょう。`
            : '今は手元課題の残りがありません。このステップから、続けて進めましょう。'
          : null;
  return (
    <div className="mt-4">
      <div role="group" aria-label="持ち時間" className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-ink-dim">持ち時間</span>
        {BUDGETS.map((b) => (
          <button
            key={b.value}
            type="button"
            aria-pressed={budget === b.value}
            onClick={() => setBudget(budget === b.value ? null : b.value)}
            className={buttonClass(
              'ghost',
              'sm',
              budget === b.value ? 'bg-panel-2 font-bold' : 'text-ink-dim',
            )}
          >
            {b.label}
          </button>
        ))}
      </div>
      <div role="status" className="mt-2 text-xs text-ink-dim">
        {text && <p>{text}</p>}
        {budget === 30 && project && (
          <Link
            to={`/project/${project.project.id}?stage=${project.stage.n}`}
            className={buttonClass('secondary', 'sm', 'mt-2')}
          >
            手元課題を開く
          </Link>
        )}
      </div>
    </div>
  );
}

export function NextStepCard({
  step,
  place,
  draft,
  progress,
  project = null,
  leftover = null,
}: Props) {
  const buttonRef = useRef<HTMLAnchorElement>(null);
  // 最初の表示で「つづける」にフォーカスを置き、Enter で押せるようにする（ページ全体で Enter を横取りしない）。
  // 先に文字を入れる欄（振り返りの1行など）にフォーカスがあれば奪わない（読み込みが遅いと、入力の途中で移ってしまう）
  useEffect(() => {
    if (isEditingText()) return;
    buttonRef.current?.focus();
  }, [step.id]);

  const intro = firstLines(step.body.problem ?? step.body.explain);
  const goalOutput = step.render === 'tiles' ? (step.judge?.cases[0]?.expected ?? null) : null;
  const goalGrid = useMemo(() => {
    const l = goalOutput ? layoutTiles(goalOutput, step.tiles) : null;
    return l?.kind === 'grid' ? l.grid : null;
  }, [goalOutput, step.tiles]);
  const code = draft?.files[LEARNER_FILE];
  const excerpt = code ? draftExcerpt(code, draft?.cursorLine ?? null) : null;

  return (
    <section
      aria-labelledby="next-step-title"
      className="notch-2 border-2 border-torch/40 bg-panel bg-gradient-to-b from-torch/[.07] to-transparent p-8"
    >
      <p className="eyebrow text-torch-text">次の1ステップ</p>
      <p className="mt-3 text-sm text-ink-dim">
        <span className="font-bold text-ink">
          第{place.chapter.number}章 {place.chapter.title}
        </span>{' '}
        ／ 部品 {place.chapter.number}-{step.part}
        {place.partTitle ? `「${place.partTitle}」` : ''} ／ ステップ {place.indexInPart + 1} /{' '}
        {place.partSteps.length}
      </p>
      {leftover && (
        <p className="mt-2 text-sm font-bold text-torch-text">
          飛ばしたステップに戻ります。
          {leftover.remaining <= 1
            ? `これで第${place.chapter.number}章が完成します。`
            : `第${place.chapter.number}章の完成まで、あと ${leftover.remaining} ステップ。`}
        </p>
      )}
      <h1 id="next-step-title" className="mt-2 font-display text-display-l">
        {step.title}
      </h1>
      {intro && <Markdown text={intro} className="mt-2 !text-ink-dim [&_p]:my-1" />}

      <div className="mt-4 flex flex-wrap gap-2">
        <Chip tone="torch">約{step.minutes}分</Chip>
        <Chip>{step.runtime === 'local' ? '手元で実行' : 'ブラウザで実行'}</Chip>
        <Chip>{STEP_TYPE_LABELS[step.type]}</Chip>
      </div>

      {excerpt && draft && (
        <div className="mt-5">
          <div className="mb-1 flex items-baseline justify-between text-xs text-ink-dim">
            <span>前回の続き</span>
            <span>自動保存 {formatSavedAt(draft.updatedAt)}</span>
          </div>
          <pre
            aria-label="前回の続きのコード"
            className="on-well m-0 overflow-x-auto bg-well py-2 font-mono text-code text-well-ink"
          >
            {excerpt.lines.map((l, i) => (
              <span key={i} className="block px-3">
                <span
                  aria-hidden="true"
                  className="mr-4 inline-block w-6 text-right text-well-faint"
                >
                  {excerpt.from + i}
                </span>
                {l}
              </span>
            ))}
          </pre>
        </div>
      )}

      {(goalGrid || step.goal) && (
        <div className="on-well mt-5 flex items-center gap-4 bg-well p-4">
          {goalGrid && (
            <TileGrid grid={goalGrid} size={8} label={`できあがりの絵。${step.goal ?? ''}`} />
          )}
          <div>
            <p className="text-sm font-bold text-well-ink">できあがるとこうなる</p>
            {step.goal && <p className="text-xs text-well-dim">{step.goal}</p>}
          </div>
        </div>
      )}

      <Link
        ref={buttonRef}
        to={`/step/${step.id}`}
        className={buttonClass('primary', 'lg', 'mt-6')}
      >
        <span aria-hidden="true">▶</span> つづける
        <kbd className="kbd !bg-torch-ink/15">Enter</kbd>
      </Link>
      <p className="mt-4 text-sm text-ink-dim">
        <span className="font-bold text-moss">このステップだけで終えてOK。</span>
        書きかけも自動で保存されます。
      </p>

      {place.partSteps.length > 1 && (
        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-ink-dim">
          <span>この部品</span>
          <ol className="flex flex-wrap gap-2">
            {place.partSteps.map((s) => {
              const here = s.id === step.id;
              const done = progress.get(s.id)?.status === 'cleared';
              return (
                <li
                  key={s.id}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 ${
                    here
                      ? 'font-bold text-ink shadow-[inset_0_0_0_2px_rgb(var(--torch))]'
                      : 'bg-panel-2'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2 w-2 ${done ? 'bg-moss' : here ? 'bg-torch' : 'shadow-[inset_0_0_0_1px_rgb(var(--line-strong))]'}`}
                  />
                  <span className="sr-only">{done ? '済' : here ? 'いまここ' : 'まだ'}</span>{' '}
                  {s.title}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <TimeBudget minutes={step.minutes} project={project} />
    </section>
  );
}
