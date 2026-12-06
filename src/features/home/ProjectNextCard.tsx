// 次の1ステップが手元課題の段階（第0章の最後の p00「手元の準備」。設計書 9-1）のときのカード
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { buttonClass } from '@/components/game/buttonStyles';
import { Chip } from '@/components/game/Chip';
import type { GeneratedChapter, StepSummary } from '@/content/schema';
import { projectIdOf } from '@/domain/progress/nextStep';
import { isEditingText } from '@/lib/browser';

type Props = { step: StepSummary; chapter: GeneratedChapter | undefined };

export function ProjectNextCard({ step, chapter }: Props) {
  const buttonRef = useRef<HTMLAnchorElement>(null);
  // 先に文字を入れる欄にフォーカスがあれば奪わない（NextStepCard と同じ）
  useEffect(() => {
    if (isEditingText()) return;
    buttonRef.current?.focus();
  }, [step.id]);
  const projectId = projectIdOf(step.id) ?? '';
  return (
    <section
      aria-labelledby="next-step-title"
      className="notch-2 border-2 border-torch/40 bg-panel bg-gradient-to-b from-torch/[.07] to-transparent p-8"
    >
      <p className="eyebrow text-torch-text">次の1ステップ</p>
      <p className="mt-3 text-sm text-ink-dim">
        <span className="font-bold text-ink">
          第{step.chapter}章 {chapter?.title ?? ''}
        </span>{' '}
        ／ 手元課題 {projectId}
      </p>
      <h1 id="next-step-title" className="mt-2 font-display text-display-l">
        {step.title}
      </h1>
      <p className="mt-2 text-ink-dim">
        手元の PC の VS Code と JDK 25 で、Java を1回動かします。作業フォルダの zip を落として、
        Cmd+Shift+B の結果を貼ります。
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Chip tone="torch">約{step.minutes}分</Chip>
        <Chip>手元で実行</Chip>
        <Chip>手元課題</Chip>
      </div>
      <Link
        ref={buttonRef}
        to={`/project/${projectId}`}
        className={buttonClass('primary', 'lg', 'mt-6')}
      >
        <span aria-hidden="true">▶</span> つづける
        <kbd className="kbd !bg-torch-ink/15">Enter</kbd>
      </Link>
      <p className="mt-4 text-sm text-ink-dim">
        <span className="font-bold text-moss">準備だけで終えてOK。</span>
        初めてなら、
        <Link to="/setup" className="underline hover:text-ink">
          準備の手順
        </Link>
        も見られます。
      </p>
    </section>
  );
}
