// 問題を報告（設計書 10-3、F-STEP-12）。GitHub の Issue 作成画面を、題名と本文を入れた URL で新しいタブで開く。
// 送るのは利用者（アプリからは送らない）。本文が長すぎたら URL には先頭だけを入れ、全文をクリップボードに入れる
import { useState } from 'react';

import { useServices } from '@/app/services';
import type { StepContent } from '@/content/schema';
import { buildReport, reportUrl } from '@/domain/ask/askText';
import { copyText, openInNewTab } from '@/lib/clipboard';
import type { RunResult } from '@/runtime/java/JavaRunner';

type Props = {
  step: StepContent;
  /** 書く問題のときの、今のエディタの中身 */
  getCode?: () => string;
  result?: RunResult | null;
};

export function ReportButton({ step, getCode, result = null }: Props) {
  const { content } = useServices();
  const [message, setMessage] = useState('');

  const report = async () => {
    const r = buildReport({
      stepId: step.id,
      rev: step.rev,
      title: step.title,
      contentVersion: content.course.version,
      browser: navigator.userAgent,
      code: getCode ? getCode() : null,
      result,
    });
    const { url, truncated } = reportUrl(r);
    if (truncated) {
      const copied = await copyText(r.body);
      setMessage(
        copied
          ? '本文が長いので、URL には先頭だけを入れました。全文はクリップボードに入れました。貼ってください。'
          : '本文が長いので、URL には先頭だけを入れました（全文はコピーできませんでした）。',
      );
    } else {
      setMessage(
        'GitHub の Issue の画面を開きました。中身を確かめて、送るかどうかを決めてください。',
      );
    }
    openInNewTab(url);
  };

  return (
    <div className="mt-8 border-t-2 border-line pt-3">
      <button
        type="button"
        onClick={() => void report()}
        className="text-xs text-ink-dim underline underline-offset-2 hover:text-ink focus-visible:shadow-focus-in focus-visible:outline-none"
      >
        問題を報告（GitHub）
      </button>
      <p role="status" className="mt-1 text-xs text-ink-dim">
        {message}
      </p>
    </div>
  );
}
