// 問題文の列の下の「質問文を作る」「手元で実行」（mockups/problem.html の .helper、設計書 1-3）
type Props = {
  onAsk: () => void;
  /** 無ければ「手元で実行」を出さない（実行の帯の主ボタンが手元で実行のとき） */
  onLocal?: () => void;
  /** 同じステップで2回失敗かエラーのとき、質問文の枠を光らせる（設計書 1-3。いつでも押せる） */
  glowAsk: boolean;
};

const base =
  'notch-4 grid w-full grid-cols-[28px_1fr] items-center gap-x-3 gap-y-0.5 bg-panel-2 px-3 py-2.5 text-left hover:bg-line focus-visible:shadow-focus-in focus-visible:outline-none';

function AskIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 8 8"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className="row-span-2 text-rune"
    >
      <path
        fill="currentColor"
        d="M1 1h6v1H1zM0 2h1v3H0zM7 2h1v3H7zM1 5h3v1H1zM5 5h2v1H5zM4 6h1v1H4zM2 3h1v1H2zM4 3h1v1H4z"
      />
    </svg>
  );
}

function LocalIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 8 8"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className="row-span-2 text-moss"
    >
      <path
        fill="currentColor"
        d="M0 1h8v1H0zM0 2h1v5H0zM7 2h1v5H7zM0 7h8v1H0zM2 3h1v1H2zM3 4h1v1H3zM2 5h1v1H2zM4 5h2v1H4z"
      />
    </svg>
  );
}

export function HelperButtons({ onAsk, onLocal, glowAsk }: Props) {
  return (
    <div className="mt-6 grid gap-2">
      {/* 光のにじみは親に付ける（ボタンの clip-path で切れないように。05-visual-design.md 8章 6） */}
      <div className={glowAsk ? 'shadow-[0_0_14px_rgb(var(--rune)/0.5)]' : ''}>
        <button
          type="button"
          onClick={onAsk}
          aria-describedby={glowAsk ? 'ask-glow-note' : undefined}
          className={`${base} ${glowAsk ? 'shadow-[inset_0_0_0_2px_rgb(var(--rune))]' : 'shadow-[inset_0_0_0_2px_rgb(var(--line-strong))]'}`}
        >
          <AskIcon />
          <span className="text-sm font-medium">質問文を作る</span>
          <span className="text-xs text-ink-dim">
            問題・自分のコード・結果をまとめてコピー。チャットに貼るだけ
          </span>
        </button>
      </div>
      {glowAsk && (
        <p id="ask-glow-note" className="text-xs text-ink-dim">
          行き詰まったら、質問文を作って聞いてみるのも手です。
        </p>
      )}
      {onLocal && (
        <button
          type="button"
          onClick={onLocal}
          className={`${base} shadow-[inset_0_0_0_2px_rgb(var(--line-strong))]`}
        >
          <LocalIcon />
          <span className="text-sm font-medium">手元で実行</span>
          <span className="text-xs text-ink-dim">VS Code と JDK 25 で動かして、出力を貼る</span>
        </button>
      )}
    </div>
  );
}
