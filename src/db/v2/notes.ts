// 分かったこと（後続 F-ASK-4）の読み書き。1行のメモ。図鑑と解き直しで見られる
import { v2db } from './database';
import type { Note } from './types';

/** 1行の長さの上限 */
export const NOTE_MAX = 200;

/** 1行にそろえる（改行は空白に、前後の空白を落とし、長すぎれば切る） */
export function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX);
}

export async function addNote(
  stepId: string | null,
  text: string,
  now: string,
): Promise<Note | null> {
  const line = oneLine(text);
  if (line === '') return null;
  const note: Note = { id: crypto.randomUUID(), stepId, text: line, createdAt: now };
  await v2db.notes.add(note);
  return note;
}

/** そのステップの分かったこと（新しい順） */
export async function notesOfStep(stepId: string): Promise<Note[]> {
  const notes = await v2db.notes.where('stepId').equals(stepId).toArray();
  return notes.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}
