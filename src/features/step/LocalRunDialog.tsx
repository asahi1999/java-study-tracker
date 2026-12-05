// 手元で実行（設計書 5-6、F-STEP-10）。JqCheck.java をコピーかダウンロード → 手元で java JqCheck.java →
// 出力を貼ると判定の行を読む。コードはアプリで書き、手元は判定するだけ（手元で直したらエディタに貼り戻す）
import { useId, useMemo, useRef, useState } from 'react';

import { buttonClass } from '@/components/game/buttonStyles';
import { Modal } from '@/components/ui/Modal';
import { buildRunJob } from '@/content/runJob';
import type { StepContent } from '@/content/schema';
import {
  buildJqCheckFile,
  JQ_CHECK_FILE,
  type LocalReading,
  readLocalOutput,
} from '@/domain/java/jqCheckFile';
import { PRECHECK_MESSAGE, precheckCompact } from '@/domain/java/precheck';
import { copyText } from '@/lib/clipboard';
import { downloadText } from '@/lib/download';
import { jdkHarness } from '@/runtime/java/harnessSources';

/** 記録・表示する読み取り（結果とコンパイルエラー）。それ以外はダイアログの中で知らせる */
export type AcceptedReading = Extract<LocalReading, { kind: 'result' | 'compile-error' }>;

type Props = {
  open: boolean;
  onClose: () => void;
  step: StepContent;
  /** 開いたときのエディタの中身 */
  code: string;
  onAccept: (reading: AcceptedReading) => void;
};

export function LocalRunDialog({ open, onClose, step, code, onAccept }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="手元で実行" size="wide">
      {open && <LocalRunForm step={step} code={code} onAccept={onAccept} />}
    </Modal>
  );
}

function rejectMessage(reading: LocalReading): string {
  switch (reading.kind) {
    case 'other-step':
      return `別の問題（${reading.step}）の出力のようです。この問題の JqCheck.java で動かしてください。`;
    case 'unfinished':
      return '最後まで動いた出力ではないようです（終わりの判定の行がありません）。無限ループで止めたときや、途中までしか貼っていないときに出ます。';
    case 'mixed':
      return '2回分の出力が混ざっているようです。最後に動かした1回分だけを貼ってください。';
    case 'old-jdk':
      return 'JDK 25 より古い Java で動かしたようです。java -version で版を確かめ、JDK 25 で動かしてください。';
    case 'nothing':
      return '判定の行（@@jq で始まる行）も、コンパイルエラーも見つかりません。java JqCheck.java で出た文字を、まるごと貼ってください。';
    default:
      return '';
  }
}

function LocalRunForm({
  step,
  code,
  onAccept,
}: {
  step: StepContent;
  code: string;
  onAccept: Props['onAccept'];
}) {
  const id = useId();
  const [pasted, setPasted] = useState('');
  const [message, setMessage] = useState('');
  const [copyNote, setCopyNote] = useState('');
  const [showSource, setShowSource] = useState(false);
  const sourceRef = useRef<HTMLTextAreaElement>(null);

  // コンパクトソースの問題で、外側に class を書いていたら作らない（ブラウザの実行と同じ事前の検査。F-RUN-8）
  const precheck = step.source === 'compact' ? precheckCompact(code) : { ok: true as const };
  const file = useMemo(() => buildJqCheckFile(buildRunJob(step, code), jdkHarness), [step, code]);

  const copy = async () => {
    if (await copyText(file.source)) {
      setCopyNote(
        `${JQ_CHECK_FILE} の中身をコピーしました。同じ名前のファイルに貼って保存してください。`,
      );
      return;
    }
    setShowSource(true);
    setCopyNote('コピーできませんでした。下の中身を選んだので、⌘C（Ctrl+C）でコピーしてください。');
    // 描いたあとに選ぶ
    window.setTimeout(() => {
      sourceRef.current?.focus();
      sourceRef.current?.select();
    }, 0);
  };

  const judge = () => {
    const reading = readLocalOutput(pasted, file, step.id, step.rev);
    if (reading.kind === 'result' || reading.kind === 'compile-error') {
      onAccept(reading);
      return;
    }
    setMessage(rejectMessage(reading));
  };

  return (
    <div className="grid max-h-[70vh] gap-4 overflow-auto pr-1 text-sm">
      <p className="text-ink-dim">
        コードはこのアプリで書きます。手元では判定するだけです。手元で直したときは、エディタに貼り戻してください。
      </p>
      {!precheck.ok ? (
        <p role="alert" className="shadow-[inset_2px_0_0_rgb(var(--ember))] bg-ember/10 px-3 py-2">
          {PRECHECK_MESSAGE}（{precheck.line}行目）
        </p>
      ) : (
        <ol className="grid list-decimal gap-4 pl-5">
          <li>
            <p>
              判定用のファイル <code className="font-mono">{JQ_CHECK_FILE}</code>{' '}
              を保存します（今のエディタのコードが入っています）。
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copy()}
                className={buttonClass('secondary', 'sm')}
              >
                中身をコピー
              </button>
              <button
                type="button"
                onClick={() => downloadText(file.source, JQ_CHECK_FILE, 'text/x-java')}
                className={buttonClass('secondary', 'sm')}
              >
                {JQ_CHECK_FILE} をダウンロード
              </button>
            </div>
            <p role="status" className="mt-1 text-xs text-ink-dim">
              {copyNote}
            </p>
            {showSource && (
              <textarea
                ref={sourceRef}
                readOnly
                value={file.source}
                rows={6}
                aria-label={`${JQ_CHECK_FILE} の中身`}
                spellCheck={false}
                className="on-well mt-2 block w-full bg-well p-2 font-mono text-code-sm text-well-ink"
              />
            )}
          </li>
          <li>
            <p>
              ターミナルで、保存したフォルダに移って動かします（JDK 25 が要ります。版は java
              -version で確かめられます）。
            </p>
            <pre className="on-well mt-2 bg-well px-3 py-2 font-mono text-code-sm text-well-ink">
              <span className="block">java -version</span>
              <span className="block">java {JQ_CHECK_FILE}</span>
            </pre>
          </li>
          <li>
            <label htmlFor={`${id}-pasted`}>出た文字をまるごとコピーして、ここに貼ります。</label>
            <textarea
              id={`${id}-pasted`}
              value={pasted}
              onChange={(e) => {
                setPasted(e.target.value);
                setMessage('');
              }}
              rows={6}
              spellCheck={false}
              aria-describedby={`${id}-message`}
              className="on-well mt-2 block w-full resize-y bg-well p-2 font-mono text-code-sm text-well-ink focus-visible:shadow-focus-in focus-visible:outline-none"
            />
          </li>
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={judge}
          disabled={!precheck.ok || pasted.trim() === ''}
          className={buttonClass('primary', 'md')}
        >
          貼った出力で判定する
        </button>
      </div>
      <p id={`${id}-message`} role="status" className="text-ink">
        {message}
      </p>
    </div>
  );
}
