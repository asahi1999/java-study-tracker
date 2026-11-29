// 教材の本文（Markdown）。生の HTML は描かない（設計書 6-3）。
// 学習者が書いた文章（v1 の週のメモ）は html="text" で、HTML を消さずに文字として出す（書いた文を必ず読めるように）
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type Props = {
  text: string;
  className?: string;
  /** skip: HTML を消す（教材）。text: HTML を文字のまま見せる（学習者の文章） */
  html?: 'skip' | 'text';
};

export function Markdown({ text, className, html = 'skip' }: Props) {
  return (
    <div className={`prose-jq ${className ?? ''}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml={html === 'skip'}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
