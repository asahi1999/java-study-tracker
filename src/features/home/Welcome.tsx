// おかえりの宝箱（設計書 9-5、F-BACK-1・2、05-visual-design.md 7-8）。
// ホームの「次の1ステップ」の上の帯と、宝箱のモーダル。空いた日数・遅れ・連続記録の話はしない
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { Chip } from '@/components/game/Chip';
import { Markdown } from '@/components/game/Markdown';
import { TileGrid } from '@/components/tiles/TileGrid';
import { Modal } from '@/components/ui/Modal';
import { loadStep } from '@/content/loader';
import type { Gift, StepContent, StepSummary } from '@/content/schema';
import { v2db } from '@/db/v2/database';
import type { MetaWelcome } from '@/db/v2/types';
import { finishReview, openChest } from '@/db/v2/welcome';
import { chooseNextStep, courseSteps, placeOf } from '@/domain/progress/nextStep';
import { type ChestGrade, nextGift, reviewStep } from '@/domain/progress/welcome';
import { currentVersion } from '@/domain/progress/works';
import { layoutTiles } from '@/domain/tiles/layout';
import { STEP_TYPE_LABELS } from '@/features/step/labels';
import { useShortcut } from '@/hooks/useShortcut';

import { firstLines } from './NextStepCard';

/** 宝箱の部屋（タイル 32px） */
const ROOM = [
  '#*#########*#',
  '#...........#',
  '#...........#',
  '#..@........#',
  '#...........#',
  '#...........#',
  '#############',
].join('\n');

/** 16×16 の宝箱。o 縁、L 蓋の明るい面、w 本体、B 帯、K 錠 */
const CHEST = [
  '................',
  '................',
  '................',
  '...oooooooooo...',
  '..oLLLLLLLLLLo..',
  '.oLLLLLLLLLLLLo.',
  '.owwwwwwwwwwwwo.',
  '.oBBBBBKKBBBBBo.',
  '.oooooKffKooooo.',
  '.owwwwwKKwwwwwo.',
  '.owwwwwwwwwwwwo.',
  '.oBBBBBBBBBBBBo.',
  '.owwwwwwwwwwwwo.',
  '.owwwwwwwwwwwwo.',
  '.oooooooooooooo.',
  '................',
];

const CHEST_COLORS: Record<ChestGrade, Record<string, string>> = {
  wood: { w: '#b5793f', L: '#c08a3e', B: '#7a5634' },
  silver: { w: '#8a83ad', L: '#b2abc2', B: '#4a4462' },
  gold: { w: '#f2cc60', L: '#ffe2a0', B: '#c08a3e' },
};

const GRADE_LABEL: Record<ChestGrade, string> = { wood: '木', silver: '銀', gold: '金' };

function ChestSprite({ grade, size = 128 }: { grade: ChestGrade; size?: number }) {
  const colors: Record<string, string> = {
    o: '#121019',
    K: '#ffe2a0',
    f: '#121019',
    ...CHEST_COLORS[grade],
  };
  return (
    <svg
      role="img"
      aria-label={`${GRADE_LABEL[grade]}の宝箱`}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
    >
      {CHEST.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === '.' ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={colors[c]} />
          ),
        ),
      )}
    </svg>
  );
}

function ChestRoom({ grade, version }: { grade: ChestGrade; version: string }) {
  const room = useMemo(() => {
    const l = layoutTiles(ROOM);
    return l.kind === 'grid' ? l.grid : null;
  }, []);
  return (
    <figure className="m-0">
      <div className="on-well notch-4 relative grid place-items-center overflow-hidden bg-well p-3">
        {room && (
          <TileGrid
            grid={room}
            size={32}
            label="ダンジョンの入口の部屋"
            className="max-h-[240px] w-auto max-w-full md:max-h-none"
          />
        )}
        <div className="absolute bottom-[18%] left-1/2 -translate-x-1/2">
          <span
            aria-hidden="true"
            className="absolute -inset-16 animate-breathe bg-[conic-gradient(from_180deg,transparent_0deg,rgb(var(--torch)/0.35)_30deg,transparent_60deg,transparent_150deg,rgb(var(--torch)/0.3)_180deg,transparent_210deg,transparent_300deg,rgb(var(--torch)/0.35)_330deg,transparent_360deg)] [mask-image:radial-gradient(circle,black_30%,transparent_70%)]"
          />
          <span className="relative block">
            <ChestSprite grade={grade} />
          </span>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-sm text-ink-dim">
        あなたのダンジョンの入口。<span className="font-mono">{version}</span>
        のまま、何も壊れていません。
      </figcaption>
    </figure>
  );
}

function GiftPreview({ gift }: { gift: Gift }) {
  return (
    <svg aria-hidden="true" width={48} height={32} viewBox="0 0 24 16" shapeRendering="crispEdges">
      {[0, 1, 2].flatMap((x) =>
        [0, 1].map((y) => (
          <use
            key={`${x}-${y}`}
            href={`#skin-${gift.sprite}`}
            x={x * 8}
            y={y * 8}
            width={8}
            height={8}
          />
        )),
      )}
    </svg>
  );
}

/** 「1問だけやる」で解き直すステップの中身（読むだけのコードか、問題文の冒頭） */
function ReviewCard({ step }: { step: StepSummary }) {
  const { content } = useServices();
  const [full, setFull] = useState<StepContent | null>(null);
  useEffect(() => {
    let cancelled = false;
    void loadStep(content, step.id).then((s) => !cancelled && setFull(s));
    return () => {
      cancelled = true;
    };
  }, [content, step.id]);
  const code = full?.program ?? null;
  const intro = full ? firstLines(full.body.problem, 2) : '';
  return (
    <section
      aria-labelledby="welcome-review-title"
      className="notch-2 border-2 border-torch/40 bg-panel p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h4 id="welcome-review-title" className="font-display text-display-s">
          ウォームアップ
        </h4>
        <Chip tone="torch">約{step.minutes}分</Chip>
        <Chip>{STEP_TYPE_LABELS[step.type]}</Chip>
      </div>
      <p className="mt-2 text-sm font-bold">{step.title}</p>
      {intro && <Markdown text={intro} className="mt-1 !text-sm !text-ink-dim [&_p]:my-1" />}
      {code && (
        <pre className="on-well mt-3 max-h-40 overflow-auto bg-well p-3 font-mono text-code-sm text-well-ink">
          {code}
        </pre>
      )}
      <p className="mt-2 text-xs text-ink-dim">
        前にクリアした問題です。点やレベルは変わりません。
      </p>
    </section>
  );
}

type ModalProps = {
  open: boolean;
  onClose: () => void;
  welcome: MetaWelcome;
  review: StepSummary | null;
  gift: Gift | null;
};

function WelcomeModal({ open, onClose, welcome, review, gift }: ModalProps) {
  const { content, now } = useServices();
  const navigate = useNavigate();
  const goRef = useRef<HTMLButtonElement>(null);
  const progress = useLiveQuery(() => v2db.progress.toArray(), []);
  const steps = useMemo(() => courseSteps(content.course), [content.course]);
  const shortcut = useShortcut();
  const next = progress ? chooseNextStep(steps, progress, shortcut) : null;
  const nextPlace = next?.kind === 'step' ? placeOf(content.course, next.step.id) : null;
  const version = currentVersion(content.course.chapters, progress ?? []) ?? 'v0.0';
  const grade = welcome.pendingChest?.grade ?? 'wood';

  // 開いたとき、最初のフォーカスは「1問だけやる」（05-visual-design.md 7-8）
  useEffect(() => {
    if (open) goRef.current?.focus();
  }, [open]);

  const go = async () => {
    const at = now().toISOString();
    await openChest(content.course.gifts, at);
    if (review) {
      navigate(`/step/${review.id}?review=1`);
    } else {
      await finishReview(at);
      onClose();
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="おかえりなさい" size="xl">
      <div className="grid gap-8 md:grid-cols-[440px_minmax(0,1fr)] md:gap-12">
        <ChestRoom grade={grade} version={version} />
        <div className="grid content-start gap-5">
          <div>
            <h3 className="font-display text-display-l">宝箱をひとつ、置いておきました。</h3>
            <p className="mt-2 text-sm text-ink-dim">
              {review && gift
                ? '中身は、1分で終わる問題がひとつと、おみやげがひとつ。この問題だけで今日を終えても大丈夫です。'
                : review
                  ? '中身は、1分で終わる問題がひとつ。この問題だけで今日を終えても大丈夫です。'
                  : '中身は、おみやげがひとつ。'}
            </p>
          </div>
          {review && <ReviewCard step={review} />}
          {gift && (
            <section className="notch-2 flex items-center gap-4 border-2 border-line bg-panel p-4">
              <GiftPreview gift={gift} />
              <div>
                <p className="text-sm font-bold">おみやげ：{gift.name}</p>
                <p className="text-xs text-ink-dim">
                  見た目だけの変化です。設定でいつでも切り替えられます。
                </p>
              </div>
            </section>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              ref={goRef}
              type="button"
              onClick={() => void go()}
              className={buttonClass('primary', 'lg')}
            >
              <span aria-hidden="true">▶</span> {review ? '1問だけやる' : '受け取る'}
            </button>
            <button type="button" onClick={onClose} className={buttonClass('ghost', 'lg')}>
              今はやめておく（宝箱は残ります）
            </button>
          </div>
          {nextPlace && next?.kind === 'step' && (
            <p className="border-t-2 border-dashed border-line pt-4 text-sm text-ink-dim">
              ウォームアップのあとは{' '}
              <span className="font-bold text-ink">
                {nextPlace.chapter.number}-{next.step.part}「{next.step.title}」ステップ{' '}
                {nextPlace.indexInPart + 1}
              </span>{' '}
              から。
              {next.reason === 'resume' && '前に書いたコードも残っています。'}
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}

/** ホームの「次の1ステップ」の上に出す帯。宝箱か、解き直しが残っているときだけ */
export function WelcomeBanner() {
  const { content } = useServices();
  const [open, setOpen] = useState(false);
  const data = useLiveQuery(
    async () => ({
      welcome: (await v2db.meta.get('welcome')) as MetaWelcome | undefined,
      progress: await v2db.progress.toArray(),
      chests: await v2db.chests.toArray(),
    }),
    [],
  );
  const steps = useMemo(() => courseSteps(content.course), [content.course]);
  if (!data?.welcome) return null;
  const { welcome } = data;
  const review = reviewStep(steps, data.progress);
  const gift = nextGift(content.course.gifts, data.chests);
  if (welcome.pendingChest) {
    return (
      <>
        <p className="flex flex-wrap items-center justify-between gap-3 bg-panel px-4 py-3 text-sm shadow-[inset_2px_0_0_rgb(var(--torch))]">
          おかえり。宝箱があります
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={buttonClass('secondary', 'sm')}
          >
            開ける
          </button>
        </p>
        <WelcomeModal
          open={open}
          onClose={() => setOpen(false)}
          welcome={welcome}
          review={review}
          gift={gift}
        />
      </>
    );
  }
  if (welcome.pendingReview && review) {
    return (
      <p className="flex flex-wrap items-center justify-between gap-3 bg-panel px-4 py-3 text-sm shadow-[inset_2px_0_0_rgb(var(--torch))]">
        おかえり。ウォームアップの1問があります
        <Link to={`/step/${review.id}?review=1`} className={buttonClass('secondary', 'sm')}>
          やってみる
        </Link>
      </p>
    );
  }
  return null;
}
