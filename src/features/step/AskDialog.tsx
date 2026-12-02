// 質問文を作る（設計書 10章、F-ASK-1〜3）。要望は作るたびに選ぶ（既定はヒントだけ。設定は持たない）。
// 「コピーして Claude を開く」は、コピーできたら claude.ai/new を新しいタブで開く。
// コピーできないときは、文章を選択した状態にして ⌘C を案内する（API は使わない）
import { useId, useMemo, useRef, useState } from 'react';

import { buttonClass } from '@/components/game/buttonStyles';
import { Modal } from '@/components/ui/Modal';
import { ASK_REQUESTS, type AskInput, type AskRequest, buildAskText } from '@/domain/ask/askText';
import { copyText, openInNewTab } from '@/lib/clipboard';

export const CLAUDE_NEW_URL = 'https://claude.ai/new';

type Props = {
  open: boolean;
  onClose: () => void;
  /** 要望・予想・試したこと以外の中身（開いたときの問題・コード・結果） */
  base: Omit<AskInput, 'request' | 'guess' | 'tried'>;
};

const inputClass =
  'mt-1 block w-full bg-panel px-3 py-2 text-sm shadow-edge focus-visible:shadow-focus-in focus-visible:outline-none';

export function AskDialog({ open, onClose, base }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="質問文を作る" size="wide">
      {/* 開くたびに作り直す（前の予想などを残さない） */}
      {open && <AskForm base={base} />}
    </Modal>
  );
}

function AskForm({ base }: { base: Props['base'] }) {
  const id = useId();
  const [request, setRequest] = useState<AskRequest>('hint');
  const [guess, setGuess] = useState('');
  const [tried, setTried] = useState('');
  const [message, setMessage] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);
  const text = useMemo(
    () => buildAskText({ ...base, request, guess, tried }),
    [base, request, guess, tried],
  );

  const copy = async (thenOpen: boolean) => {
    if (await copyText(text)) {
      setMessage(
        thenOpen
          ? 'コピーしました。開いた Claude の入力欄に貼ってください。'
          : 'コピーしました。チャットに貼ってください。',
      );
      if (thenOpen) openInNewTab(CLAUDE_NEW_URL);
      return;
    }
    // コピーできない: 文章を選んだ状態にする（設計書 10-2）
    textRef.current?.focus();
    textRef.current?.select();
    setMessage('コピーできませんでした。下の文章を選んだので、⌘C（Ctrl+C）でコピーしてください。');
  };

  return (
    <div className="grid max-h-[70vh] gap-4 overflow-auto pr-1">
      <p className="text-sm text-ink-dim">
        問題・自分のコード・結果をまとめます。模範解答は入りません。Claude に貼って聞いてください。
      </p>
      <fieldset>
        <legend className="text-sm font-bold">してほしいこと</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ASK_REQUESTS.map((r) => (
            <label
              key={r.value}
              className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm shadow-edge has-[:checked]:bg-panel-2 has-[:checked]:shadow-[inset_0_0_0_2px_rgb(var(--torch))] has-[:focus-visible]:shadow-focus-in"
            >
              <input
                type="radio"
                name={`${id}-request`}
                checked={request === r.value}
                onChange={() => setRequest(r.value)}
                className="accent-[rgb(var(--torch))]"
              />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          どこが怪しいと思う？（任意）
          <input
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            maxLength={200}
            className={inputClass}
          />
        </label>
        <label className="block text-sm">
          試したこと（任意）
          <input
            value={tried}
            onChange={(e) => setTried(e.target.value)}
            maxLength={200}
            className={inputClass}
          />
        </label>
      </div>
      <label className="block text-sm">
        質問文
        <textarea
          ref={textRef}
          readOnly
          value={text}
          rows={10}
          spellCheck={false}
          className="on-well mt-1 block w-full resize-y bg-well p-3 font-mono text-code-sm text-well-ink focus-visible:shadow-focus-in focus-visible:outline-none"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void copy(true)}
          className={buttonClass('primary', 'md')}
        >
          コピーして Claude を開く
        </button>
        <button
          type="button"
          onClick={() => void copy(false)}
          className={buttonClass('ghost', 'md')}
        >
          コピーだけする
        </button>
      </div>
      <p role="status" className="text-sm text-ink-dim">
        {message}
      </p>
    </div>
  );
}
