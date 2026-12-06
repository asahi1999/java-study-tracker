// 図鑑（#/dex。設計書 1-3、F-CARD-1・F-DEX-2、05-visual-design.md 7-11）。タブ: 技カード／エラー図鑑／分かったこと。
// 集めるのは技カードとエラー図鑑の2つだけ（分かったことは数えない。後続 F-ASK-4）
import { useLiveQuery } from 'dexie-react-hooks';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { useServices } from '@/app/services';
import { v2db } from '@/db/v2/database';
import type { Note } from '@/db/v2/types';
import { type CardView, cardViews, RANK_LABELS, rankDate } from '@/domain/progress/cards';
import { dexNo, type DexView, dexViews, englishNameOf } from '@/domain/progress/dex';
import { RuneMark } from '@/features/step/DexDiscoveries';
import { toDateString } from '@/lib/date';
import { formatShortDate } from '@/lib/format';

type Tab = 'cards' | 'errors' | 'notes';
const TAB_ORDER: Tab[] = ['cards', 'errors', 'notes'];

function shortDate(iso: string): string {
  return formatShortDate(toDateString(new Date(iso)));
}

// 題は語の途中で折らない（「コンパイルエラ／ー」にならないように。はみ出すときだけ折る）
const CARD_TITLE =
  'line-clamp-2 shrink-0 font-mono text-xs font-bold text-torch-text [overflow-wrap:anywhere] [word-break:keep-all]';
const CARD_BOX = 'notch-2 flex h-[148px] w-full flex-col border-2 border-line';

/** 技カード（128×148px。未発見は斜線の地＋「?」）。持っているカードは押すと詳しく見られる */
function TechCardTile({
  view,
  selected,
  onSelect,
}: {
  view: CardView;
  selected: boolean;
  onSelect: () => void;
}) {
  const { concept, card } = view;
  if (!card) {
    return (
      <li
        className={`${CARD_BOX} items-center justify-center gap-1 bg-[repeating-linear-gradient(135deg,rgb(var(--panel-2))_0_6px,transparent_6px_12px)] text-ink-faint`}
        aria-label={`まだ持っていない技カード（第${concept.chapter}章）`}
      >
        <span aria-hidden="true" className="font-display text-display-m">
          ?
        </span>
        <span aria-hidden="true" className="text-xs">
          第{concept.chapter}章
        </span>
      </li>
    );
  }
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={`${CARD_BOX} bg-panel-2 p-2 text-left hover:border-line-strong focus-visible:shadow-focus-in focus-visible:outline-none ${
          selected ? '!border-torch' : ''
        }`}
      >
        <span className={CARD_TITLE}>{concept.name}</span>
        <span className="mt-1 line-clamp-3 text-xs text-ink-dim">{concept.oneLine}</span>
        <span className="mt-auto shrink-0 pt-1 text-xs text-ink-faint">
          <span className="sr-only">ランク</span>
          <span className={card.rank === 'bronze' ? '' : 'font-bold text-torch-text'}>
            {RANK_LABELS[card.rank]}
          </span>{' '}
          {shortDate(rankDate(card))}
        </span>
      </button>
    </li>
  );
}

function CardsTab({ views }: { views: CardView[] }) {
  const have = views.filter((v) => v.card).length;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = views.find((v) => v.concept.id === selectedId && v.card) ?? null;
  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-dim">
        {have === 0
          ? `技カード 0 / ${views.length} 枚。最初の1枚は第0章で。`
          : `技カード ${have} / ${views.length} 枚。その技を使うステップを初めてクリアすると銅、7日以上空けてまた正解すると銀、さらに30日以上空けて正解すると金になります。カードを押すと詳しく見られます。`}
      </p>
      {selected?.card && (
        <section
          aria-label={`技カード「${selected.concept.name}」`}
          className="notch-2 border-2 border-torch/60 bg-panel p-4"
        >
          <p className="font-mono text-sm font-bold text-torch-text">{selected.concept.name}</p>
          <p className="mt-1 text-sm">{selected.concept.oneLine}</p>
          <p className="mt-2 text-xs text-ink-dim">
            第{selected.concept.chapter}章 ・ 銅 {shortDate(selected.card.bronzeAt)}
            {selected.card.silverAt && ` ・ 銀 ${shortDate(selected.card.silverAt)}`}
            {selected.card.goldAt && ` ・ 金 ${shortDate(selected.card.goldAt)}`}
          </p>
        </section>
      )}
      <ul
        className="grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-3"
        aria-label="技カードの一覧"
      >
        {views.map((v) => (
          <TechCardTile
            key={v.concept.id}
            view={v}
            selected={v.concept.id === selectedId}
            onSelect={() => setSelectedId(v.concept.id === selectedId ? null : v.concept.id)}
          />
        ))}
      </ul>
    </div>
  );
}

function Excerpt({ label, text }: { label: string; text: string }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-xs text-ink-dim">{label}</summary>
      <pre className="on-well mt-1 overflow-x-auto bg-well p-2 font-mono text-code-sm text-well-ink">
        {text}
      </pre>
    </details>
  );
}

function DexRow({ view, stepTitle }: { view: DexView; stepTitle: (id: string) => string }) {
  const { entry, record } = view;
  if (!record) {
    return (
      <li className="flex items-center gap-4 border-2 border-line px-4 py-3 text-ink-faint">
        <span className="w-12 font-display text-display-s">{dexNo(entry.no)}</span>
        <span className="font-display text-display-s">？</span>
        <span className="ml-auto text-xs">第{entry.chapter}章あたりで出会いやすい</span>
      </li>
    );
  }
  const captured = record.capturedAt !== null;
  return (
    <li className="border-2 border-line bg-panel px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="w-12 font-display text-display-s text-rune">{dexNo(entry.no)}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{entry.name}</span>
          <span className="block break-words font-mono text-code-sm text-ink-dim">
            {englishNameOf(entry)}
          </span>
        </span>
        <span
          className={`notch-2 px-2 py-1 text-xs ${
            captured
              ? 'bg-rune font-bold text-well'
              : 'text-rune shadow-[inset_0_0_0_2px_rgb(var(--rune))]'
          }`}
        >
          {captured ? '捕獲' : '発見'}
        </span>
      </div>
      <p className="mt-2 text-xs text-ink-dim">
        発見 {shortDate(record.discoveredAt)}「{stepTitle(record.discoveredStepId)}」
        {record.capturedAt && (
          <>
            {' ／ '}捕獲 {shortDate(record.capturedAt)}
            {record.capturedStepId && `「${stepTitle(record.capturedStepId)}」`}
          </>
        )}
      </p>
      <p className="mt-1 text-sm">{entry.summary}</p>
      <Excerpt label="出会ったコード" text={record.discoveredExcerpt} />
      {record.capturedExcerpt && <Excerpt label="直したコード" text={record.capturedExcerpt} />}
    </li>
  );
}

function ErrorsTab({ views }: { views: DexView[] }) {
  const { content } = useServices();
  const titles = useMemo(
    () => new Map(content.course.chapters.flatMap((c) => c.steps).map((s) => [s.id, s.title])),
    [content.course],
  );
  const found = views.filter((v) => v.record).length;
  const caught = views.filter((v) => v.record?.capturedAt).length;
  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-dim">
        {found === 0
          ? 'まだエラーに出会っていません。出会ったエラーは「発見」、直してテストが通ると「捕獲」になります。'
          : `${found} 種を発見、そのうち ${caught} 種を捕獲（直した）。`}
      </p>
      <ul className="grid gap-2" aria-label="エラー図鑑の一覧">
        {views.map((v) => (
          <DexRow key={v.entry.id} view={v} stepTitle={(id) => titles.get(id) ?? id} />
        ))}
      </ul>
    </div>
  );
}

/** 分かったこと（後続 F-ASK-4）。新しい順。問題の題名から、その問題を開ける */
function NotesTab({ notes }: { notes: Note[] }) {
  const { content } = useServices();
  const titles = useMemo(
    () => new Map(content.course.chapters.flatMap((c) => c.steps).map((s) => [s.id, s.title])),
    [content.course],
  );
  if (notes.length === 0) {
    return (
      <p className="text-sm text-ink-dim">
        問題の画面の「分かったこと」に1行書くと、ここに並びます。書かなくてもかまいません。
      </p>
    );
  }
  return (
    <ul className="grid gap-2" aria-label="分かったことの一覧">
      {[...notes]
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
        .map((n) => (
          <li key={n.id} className="border-2 border-line bg-panel px-4 py-3">
            <p className="text-sm">{n.text}</p>
            <p className="mt-1 text-xs text-ink-dim">
              {shortDate(n.createdAt)}
              {n.stepId && titles.has(n.stepId) && (
                <>
                  {' ／ '}
                  <Link to={`/step/${n.stepId}`} className="underline hover:text-ink">
                    {titles.get(n.stepId)}
                  </Link>
                </>
              )}
            </p>
          </li>
        ))}
    </ul>
  );
}

export function DexPage() {
  const { content } = useServices();
  const [params, setParams] = useSearchParams();
  const asked = params.get('tab');
  const tab: Tab = asked === 'errors' || asked === 'notes' ? asked : 'cards';
  const tabRefs = useRef(new Map<Tab, HTMLButtonElement>());
  const data = useLiveQuery(
    async () => ({
      cards: await v2db.cards.toArray(),
      dex: await v2db.dex.toArray(),
      notes: await v2db.notes.toArray(),
    }),
    [],
  );
  const cards = useMemo(
    () => cardViews(content.course.concepts, data?.cards ?? []),
    [content.course.concepts, data],
  );
  const errors = useMemo(
    () => dexViews(content.course.errors, data?.dex ?? []),
    [content.course.errors, data],
  );
  useEffect(() => {
    document.title = '図鑑 - Java ダンジョン工房';
  }, []);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'cards', label: `技カード (${cards.filter((v) => v.card).length}/${cards.length})` },
    {
      id: 'errors',
      label: `エラー図鑑 (${errors.filter((v) => v.record).length}/${errors.length})`,
    },
    { id: 'notes', label: '分かったこと' },
  ];
  const select = (next: Tab, focus = false) => {
    setParams(next === 'cards' ? {} : { tab: next }, { replace: true });
    if (focus) tabRefs.current.get(next)?.focus();
  };
  // タブは左右の矢印キーで移る（WAI-ARIA のタブの決まり）
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const i = TAB_ORDER.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1);
    select(TAB_ORDER[(i + TAB_ORDER.length) % TAB_ORDER.length], true);
  };

  return (
    <div className="grid max-w-[960px] gap-6">
      <div className="flex items-center gap-3">
        <RuneMark size={32} />
        <h1 className="font-display text-display-m">図鑑</h1>
      </div>
      <div role="tablist" aria-label="図鑑の種類" className="flex gap-1 border-b-2 border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              if (el) tabRefs.current.set(t.id, el);
            }}
            type="button"
            role="tab"
            id={`dex-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`dex-panel-${t.id}`}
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
      <div role="tabpanel" id={`dex-panel-${tab}`} aria-labelledby={`dex-tab-${tab}`}>
        {!data ? (
          <p className="text-sm text-ink-dim">読み込み中…</p>
        ) : tab === 'cards' ? (
          <CardsTab views={cards} />
        ) : tab === 'errors' ? (
          <ErrorsTab views={errors} />
        ) : (
          <NotesTab notes={data.notes} />
        )}
      </div>
    </div>
  );
}
