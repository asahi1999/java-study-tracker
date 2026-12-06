// 分かったこと（後続 F-ASK-4）を1行残す。問題文の列の下。図鑑の「分かったこと」と、解き直しの帯で見られる
import { useLiveQuery } from 'dexie-react-hooks';
import { useId, useState } from 'react';

import { useServices } from '@/app/services';
import { buttonClass } from '@/components/game/buttonStyles';
import { addNote, NOTE_MAX, notesOfStep } from '@/db/v2/notes';

export function LearnedNote({ stepId }: { stepId: string }) {
  const { now } = useServices();
  const id = useId();
  const [text, setText] = useState('');
  const [saved, setSaved] = useState('');
  const notes = useLiveQuery(() => notesOfStep(stepId), [stepId]);
  const save = async () => {
    const note = await addNote(stepId, text, now().toISOString());
    if (!note) return;
    setText('');
    setSaved('残しました。図鑑の「分かったこと」で見られます。');
  };
  return (
    <section aria-labelledby={`${id}-title`} className="mt-6">
      <h2 id={`${id}-title`} className="text-xs font-bold text-ink-dim">
        分かったこと（1行。書かなくてもかまいません）
      </h2>
      {notes && notes.length > 0 && (
        <ul className="mt-2 grid gap-1 text-sm">
          {notes.map((n) => (
            <li key={n.id} className="bg-panel-2 px-2 py-1">
              {n.text}
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label htmlFor={`${id}-input`} className="sr-only">
          分かったことを1行で
        </label>
        <input
          id={`${id}-input`}
          type="text"
          value={text}
          maxLength={NOTE_MAX}
          onChange={(e) => {
            setText(e.target.value);
            setSaved('');
          }}
          placeholder="1行で"
          className="min-w-0 flex-1 border-2 border-line bg-panel px-2 py-1 text-sm focus-visible:shadow-focus-in focus-visible:outline-none"
        />
        <button type="submit" disabled={text.trim() === ''} className={buttonClass('ghost', 'sm')}>
          残す
        </button>
      </form>
      <p role="status" className="mt-1 text-xs text-ink-dim">
        {saved}
      </p>
    </section>
  );
}
