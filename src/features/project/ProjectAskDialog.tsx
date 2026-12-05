// 手元課題の質問文（設計書 6-7・10章）。貼った出力と、VS Code から貼ったコードで作る
import { useId, useMemo, useRef, useState } from 'react';

import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { Modal } from '@/components/ui/Modal';
import type { ProjectContent } from '@/content/schema';
import { ASK_REQUESTS, type AskRequest } from '@/domain/ask/askText';
import { buildProjectAskText } from '@/domain/project/askProject';
import { CLAUDE_NEW_URL } from '@/features/step/AskDialog';
import { copyText, openInNewTab } from '@/lib/clipboard';

type Props = {
  open: boolean;
  onClose: () => void;
  project: ProjectContent;
  stageN: number;
  /** 貼った Check.java の出力 */
  output: string;
};

const inputClass =
  'mt-1 block w-full bg-panel px-3 py-2 text-sm shadow-edge focus-visible:shadow-focus-in focus-visible:outline-none';

export function ProjectAskDialog({ open, onClose, ...rest }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="質問文を作る" size="wide">
      {open && <AskForm {...rest} />}
    </Modal>
  );
}

function AskForm({ project, stageN, output }: Omit<Props, 'open' | 'onClose'>) {
  const { content } = useServices();
  const id = useId();
  const [request, setRequest] = useState<AskRequest>('hint');
  const [guess, setGuess] = useState('');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);
  const stage = project.stages.find((s) => s.n === stageN) ?? project.stages[0];
  const chapter = content.course.chapters.find((c) => c.number === project.chapter);
  const text = useMemo(
    () =>
      buildProjectAskText({
        chapter: {
          number: project.chapter,
          title: chapter?.title ?? '',
          askStage: chapter?.askStage ?? '',
        },
        project: { id: project.id, title: project.title, source: project.source },
        stage: { n: stage.n, title: stage.title, file: stage.file, body: stage.body },
        output,
        code,
        request,
        guess,
      }),
    [project, chapter, stage, output, code, request, guess],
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
    textRef.current?.focus();
    textRef.current?.select();
    setMessage('コピーできませんでした。下の文章を選んだので、⌘C（Ctrl+C）でコピーしてください。');
  };

  return (
    <div className="grid max-h-[70vh] gap-4 overflow-auto pr-1">
      <p className="text-sm text-ink-dim">
        問題・自分のコード・貼った結果をまとめます。模範解答は入りません。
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
      <label className="block text-sm">
        自分のコード（VS Code の {stage.file} を貼る。任意）
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={5}
          spellCheck={false}
          className={`${inputClass} resize-y font-mono`}
        />
      </label>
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
        質問文
        <textarea
          ref={textRef}
          readOnly
          value={text}
          rows={8}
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
