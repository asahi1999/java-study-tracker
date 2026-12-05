// 教材の本文（Markdown）。生の HTML は描かない（設計書 6-3）。
// 学習者が書いた文章（v1 の週のメモ）は html="text" で、HTML を消さずに文字として出す（書いた文を必ず読めるように）。
// 学習者の文章の画像（![](https://…)）は読み込まず、文字として出す（外への通信をしない。コードレビュー 2〜4a L-5）。
// 消毒で URL が空になったリンク（javascript: など）は、リンクにせず文字だけにする
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

type Props = {
  text: string;
  className?: string;
  /** skip: HTML を消す（教材）。text: HTML を文字のまま見せる（学習者の文章） */
  html?: 'skip' | 'text';
};

const learnerComponents: Components = {
  img: ({ src, alt }) => (
    <span className="text-ink-dim">
      ［画像{alt ? `: ${alt}` : ''}］{typeof src === 'string' && src !== '' ? ` ${src}` : ''}
    </span>
  ),
  a: ({ href, children }) => (href ? <a href={href}>{children}</a> : <span>{children}</span>),
};

export function Markdown({ text, className, html = 'skip' }: Props) {
  return (
    <div className={`prose-jq ${className ?? ''}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml={html === 'skip'}
        components={html === 'text' ? learnerComponents : undefined}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
