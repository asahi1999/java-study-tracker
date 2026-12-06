// 振り返り（後続 F-REFLECT-1）。使い始めて14日後に1回だけ、ホームの下段の上に出す。
// 学習時間を記録した日数（開いただけの日は数えない）とクリアの数は事実だけを書き、目標や前と比べない。答えても閉じても、二度と出さない
import { useLiveQuery } from 'dexie-react-hooks';
import { useId, useState } from 'react';

import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { v2db } from '@/db/v2/database';
import { getMeta } from '@/db/v2/meta';
import { oneLine } from '@/db/v2/notes';
import type { MetaReflection } from '@/db/v2/types';
import { reflectionStats, shouldReflect } from '@/domain/progress/reflection';

export function ReflectionCard() {
  const { now } = useServices();
  const id = useId();
  const [text, setText] = useState('');
  const data = useLiveQuery(async () => {
    const [app, reflection] = await Promise.all([getMeta('app'), getMeta('reflection')]);
    if (!shouldReflect(app?.createdAt, reflection, now())) return null;
    return reflectionStats(await v2db.sessions.toArray(), await v2db.progress.toArray());
  }, [now]);
  if (!data) return null;

  const finish = async (answer: string | null) => {
    const line = answer === null ? '' : oneLine(answer);
    const row: MetaReflection = {
      key: 'reflection',
      doneAt: now().toISOString(),
      text: line === '' ? null : line,
    };
    await v2db.meta.put(row);
  };

  return (
    <section aria-labelledby={`${id}-title`} className="notch-2 border-2 border-line bg-panel p-6">
      <h2 id={`${id}-title`} className="font-display text-display-s">
        2週間のふり返り
      </h2>
      <p className="mt-2 text-sm text-ink-dim">
        使い始めてから2週間がすぎました。1回だけ、ここまでをふり返ってみませんか。
      </p>
      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="text-ink-dim">学習時間を記録した日</dt>
          <dd className="font-mono">{data.days} 日</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-ink-dim">クリアしたステップ</dt>
          <dd className="font-mono">{data.cleared}</dd>
        </div>
      </dl>
      <form
        className="mt-4 grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void finish(text);
        }}
      >
        <label htmlFor={`${id}-input`} className="text-sm">
          使っていて嫌だったこと・合わなかったことを1行で（空のままでもかまいません）
        </label>
        <input
          id={`${id}-input`}
          type="text"
          value={text}
          maxLength={200}
          onChange={(e) => setText(e.target.value)}
          className="border-2 border-line bg-panel px-2 py-1 text-sm focus-visible:shadow-focus-in focus-visible:outline-none"
        />
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={buttonClass('secondary', 'sm')}>
            残す
          </button>
          <button
            type="button"
            onClick={() => void finish(null)}
            className={buttonClass('ghost', 'sm')}
          >
            閉じる（もう出しません）
          </button>
        </div>
      </form>
      <p className="mt-2 text-xs text-ink-dim">
        残した1行は「記録」で見られます。アプリから外へは送りません。
      </p>
    </section>
  );
}
