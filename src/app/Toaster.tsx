import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { type Toast, useToastStore } from '@/stores/toastStore';

/** 通知を出しておく時間（ミリ秒）。カーソルを合わせている間・フォーカスがある間は止める */
export const TOAST_DURATION_MS = 6000;

/**
 * 通知（トースト）を出す場所。全画面で1つだけ置く（v1 の components/layout から移した）。
 * スマホは下のナビのバーの上、PC は右下（ステップ画面は右上）
 */
export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  // ステップ画面では、結果の列の下の［次のステップへ］［ここで終える］をふさがないように、PC は右上に出す（最終レビュー 低-1）
  const onStep = useLocation().pathname.startsWith('/step/');

  return (
    <section
      aria-label="通知"
      className={`pointer-events-none fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 md:inset-x-auto md:right-6 md:w-80 ${
        onStep ? 'md:bottom-auto md:top-16' : 'md:bottom-5'
      }`}
    >
      {/* 読み上げの通知領域は、中身が入る前から置いておく必要がある */}
      <ol aria-live="polite" className="flex flex-col gap-2">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </ol>
    </section>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToastStore((state) => state.dismiss);
  const [paused, setPaused] = useState(false);
  const Icon = toast.icon;

  // 一定時間で消す。読んでいる途中（カーソル・フォーカスがある間）は消さない
  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => dismiss(toast.id), TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [paused, toast.id, dismiss]);

  return (
    <li
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      className="notch-2 pointer-events-auto flex items-start gap-3 border-2 border-line-strong bg-panel p-4 text-ink shadow-[inset_2px_0_0_rgb(var(--torch))]"
    >
      {Icon && (
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center bg-torch text-torch-ink"
        >
          <Icon className="size-5" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-bold leading-snug">{toast.title}</p>
        {toast.description && <p className="mt-0.5 text-sm text-ink-dim">{toast.description}</p>}
        {toast.action && (
          <Link
            to={toast.action.to}
            onClick={() => dismiss(toast.id)}
            className="mt-2 inline-block text-sm font-bold text-torch-text underline underline-offset-2 focus-visible:shadow-focus-in focus-visible:outline-none"
          >
            {toast.action.label}
          </Link>
        )}
      </div>
      <button
        type="button"
        aria-label="通知を閉じる"
        onClick={() => dismiss(toast.id)}
        className="-mr-1.5 -mt-1.5 grid size-8 shrink-0 place-items-center text-ink-dim transition-colors hover:bg-panel-2 hover:text-ink focus-visible:shadow-focus-in focus-visible:outline-none"
      >
        <X aria-hidden className="size-4" />
      </button>
    </li>
  );
}
