// クリアの表示の中の「Lv 4 → 5」と、手に入れた技カード、章の完成（05-visual-design.md 4-6・7-9、02-requirements.md 4-2 の 4）。
// 動きは小さく1回だけ。prefers-reduced-motion のときは index.css の決まりで最後の形をすぐ出す（火の粉は見えない）
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';

import { buttonClass } from '@/components/game/buttonStyles';
import type { ChapterDone, ClearRewards } from '@/db/v2/rewards';
import { RANK_LABELS } from '@/domain/progress/cards';
import { WORK_TITLE, WorkPicture } from '@/features/works/workParts';

/** 火の粉（4方向。ドット 4px） */
const SPARKS: { dx: string; dy: string; delay: number }[] = [
  { dx: '-28px', dy: '-14px', delay: 60 },
  { dx: '30px', dy: '-18px', delay: 0 },
  { dx: '-22px', dy: '12px', delay: 120 },
  { dx: '26px', dy: '14px', delay: 90 },
];

function LevelUp({ from, to }: { from: number; to: number }) {
  return (
    <p className="flex items-center gap-3">
      <span className="relative inline-block animate-levelup font-display text-display-s text-moss">
        Lv {from} → {to}
        {SPARKS.map((s, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-1 w-1 animate-spark bg-torch"
            style={
              {
                '--dx': s.dx,
                '--dy': s.dy,
                animationDelay: `${200 + s.delay}ms`,
              } as CSSProperties
            }
          />
        ))}
      </span>
      <span className="text-xs text-ink-dim">レベルアップ</span>
    </p>
  );
}

/** 章の完成（作品の版が上がった）。作品の絵と「v0.◯ 完成」を1回だけ大きめに見せる */
export function ChapterDoneCard({ done }: { done: ChapterDone }) {
  return (
    <section
      aria-labelledby="chapter-done-title"
      className="notch-2 relative animate-rise overflow-hidden border-2 border-torch bg-panel p-4"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 w-1/3 animate-sweep bg-gradient-to-r from-transparent via-torch/25 to-transparent [animation-delay:300ms]"
        style={{ left: '120%' }}
      />
      <p className="eyebrow text-torch-text">
        第{done.number}章 {done.title} 完成
      </p>
      <h3 id="chapter-done-title" className="mt-1 font-display text-display-m">
        {WORK_TITLE} <span className="font-mono text-torch-text">{done.version}</span>
      </h3>
      <p className="mt-1 text-sm text-ink-dim">{done.adds}。作品に新しい版が飾られました。</p>
      {done.showcase && (
        <div className="on-well mt-3 grid place-items-center overflow-auto bg-well p-3">
          <WorkPicture
            output={done.showcase.output}
            render={done.showcase.render}
            tiles={done.showcase.tiles}
            size={16}
            label={`第${done.number}章の作品「${done.showcase.title}」の自分の出力`}
          />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Link to="/works" className={buttonClass('secondary', 'sm')}>
          作品を見る
        </Link>
        {done.project && (
          <Link
            to={`/project/${done.project.id}?stage=${done.project.n}`}
            className={buttonClass('link', 'sm')}
          >
            この章の手元課題 {done.project.id}「{done.project.title}」（約{done.project.minutes}
            分・VS Code）
          </Link>
        )}
      </div>
    </section>
  );
}

export function RewardLine({ rewards }: { rewards: ClearRewards | null | undefined }) {
  const promoted = rewards?.promoted ?? [];
  if (
    !rewards ||
    (!rewards.levelUp &&
      rewards.cards.length === 0 &&
      !rewards.chapterDone &&
      promoted.length === 0 &&
      !rewards.reviewPoint)
  ) {
    return null;
  }
  return (
    <div className="mt-3 grid gap-2">
      {rewards.levelUp && <LevelUp from={rewards.levelUp.from} to={rewards.levelUp.to} />}
      {rewards.cards.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-xs text-ink-dim">
          技カード
          {rewards.cards.map((c) => (
            <Link
              key={c.id}
              to="/dex"
              aria-label={`${c.name}（銅）`}
              className="notch-2 bg-panel-2 px-2 py-1 font-mono text-torch-text hover:bg-line focus-visible:shadow-focus-in focus-visible:outline-none"
            >
              {c.name}
              <span className="ml-1 font-sans text-ink-dim">銅</span>
            </Link>
          ))}
          を手に入れました
        </p>
      )}
      {promoted.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-xs text-ink-dim">
          技カード
          {promoted.map(({ concept, rank }) => (
            <Link
              key={concept.id}
              to="/dex"
              aria-label={`${concept.name}（${RANK_LABELS[rank]}）`}
              className="notch-2 bg-panel-2 px-2 py-1 font-mono text-torch-text hover:bg-line focus-visible:shadow-focus-in focus-visible:outline-none"
            >
              {concept.name}
              <span className="ml-1 font-sans text-ink">{RANK_LABELS[rank]}</span>
            </Link>
          ))}
          に上がりました（日を空けて、また正解できたので）
        </p>
      )}
      {rewards.reviewPoint && (
        <p className="text-xs text-ink-dim">解き直しの正解で 1 点（1日2点まで）</p>
      )}
      {rewards.chapterDone && <ChapterDoneCard done={rewards.chapterDone} />}
    </div>
  );
}
