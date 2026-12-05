import { X } from 'lucide-react';
import { type MouseEvent, type ReactNode, useEffect, useId, useRef } from 'react';

type ModalProps = {
  open: boolean;
  /** 閉じるボタン・Escキー・背景のクリックのどれで閉じても呼ばれる */
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** 下部に並べる操作（「保存」「キャンセル」など） */
  footer?: ReactNode;
  /** center は画面中央、sheet は画面の下から出る（スマホのメニュー向け） */
  variant?: 'center' | 'sheet';
  /** center の幅。wide は文章やコードを見せるとき（質問文・手元で実行）。xl は宝箱（2列） */
  size?: 'normal' | 'wide' | 'xl';
};

// dialog 要素そのものには display を指定しない。
// 閉じているときに非表示にするブラウザ標準のスタイルを打ち消してしまうため
// 色は v2 のトークン（05-visual-design.md 4章・7-2 のカード）
const DIALOG_BASE = 'bg-panel p-0 text-ink shadow-2xl backdrop:bg-black/60';

const DIALOG_VARIANTS = {
  center: 'm-auto w-[min(32rem,calc(100vw-2rem))] border-2 border-line',
  wide: 'm-auto w-[min(46rem,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] border-2 border-line',
  xl: 'm-auto w-[min(1100px,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] border-2 border-line',
  sheet: 'mb-0 mt-auto w-full max-w-none border-t-2 border-line',
};

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  variant = 'center',
  size = 'normal',
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // ブラウザ標準の dialog を使う。フォーカスを中に閉じ込める・Escで閉じる・
  // 閉じたら元のボタンにフォーカスを戻す、といった動きを自前で書かずに済むため
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // 中身の外側（暗い背景）をクリックしたときだけ閉じる。
  // 背景のクリックは dialog 要素自身がターゲットになる
  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={handleBackdropClick}
      className={`${DIALOG_BASE} ${DIALOG_VARIANTS[variant === 'center' && size !== 'normal' ? size : variant]}`}
    >
      {/* 閉じている間は中身を描画しない。次に開いたとき、入力内容が残らないようにするため */}
      {open && (
        <div
          className={
            variant === 'sheet' ? 'px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4' : 'p-5'
          }
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id={titleId} className="font-display text-display-s">
              {title}
            </h2>
            <button
              type="button"
              aria-label="閉じる"
              onClick={onClose}
              className="-mr-2 grid size-9 place-items-center text-ink-dim transition-colors hover:bg-panel-2 hover:text-ink focus-visible:shadow-focus-in focus-visible:outline-none"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          {children}
          {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
