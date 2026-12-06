// クリアの受け取り（#/clear/<クリアコード>。F-PROJ-6、設計書 1-1）。
// Check.java が出す URL を開くと、その手元課題の画面に、クリアコードを貼った状態で移る。
// 記録は手元課題の画面の［記録する］で（かかった時間を確かめてから。F-PROJ-4）
import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { findClearCode, verifyClearCode } from '@/domain/project/clearCode';

/** 手元課題の画面に渡す、受け取ったクリアコード（location.state） */
export type ClearState = { clearCode: string };

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function ClearPage() {
  const { content } = useServices();
  const { '*': rest = '' } = useParams();
  useEffect(() => {
    document.title = 'クリアの受け取り - Java ダンジョン工房';
  }, []);
  const code = findClearCode(decode(rest));
  const project = code
    ? (content.course.projects ?? []).find((p) => p.id === code.projectId)
    : undefined;
  const check =
    code && project ? verifyClearCode(code, project.id, project.rev, project.stages.length) : null;
  if (code && project && check?.kind === 'ok' && code.passed >= 1) {
    const text = `JQ1-${code.projectId}-${code.passed}/${code.total}-${code.check}`;
    const state: ClearState = { clearCode: text };
    return <Navigate to={`/project/${project.id}?stage=${code.passed}`} replace state={state} />;
  }
  return (
    <section className="grid max-w-[720px] gap-4">
      <h1 className="font-display text-display-m">クリアコードを読めませんでした</h1>
      <p className="text-sm text-ink-dim">
        {!code
          ? 'URL にクリアコード（JQ1- で始まる文字）が見つかりません。'
          : !project
            ? `手元課題 ${code.projectId} は、この版のアプリにはありません。`
            : check?.kind === 'ok'
              ? '通った段階がまだありません（クリアコード: なし）。'
              : '確認用の文字が合いません。URL を写し間違えたか、作業フォルダが古い可能性があります。'}
        手元課題の画面に、ターミナルの出力をまるごと貼っても記録できます。
      </p>
      <div className="flex flex-wrap gap-3">
        {project && (
          <Link to={`/project/${project.id}`} className={buttonClass('secondary', 'md')}>
            手元課題 {project.id} を開く
          </Link>
        )}
        <Link to="/" className={buttonClass('ghost', 'md')}>
          ホームへ
        </Link>
      </div>
    </section>
  );
}
