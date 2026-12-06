// content/ids.lock（公開済みの ID を守る。設計書 6-8、F-CONTENT-5）。
// 1行1件: 「step <ID> <rev> <ハッシュ12文字>」「stage <ID> <rev> <ハッシュ>」「concept <ID>」「error <ID>」「gift <ID>」
// ハッシュは判定に関わる中身（Starter・Tests・given・ケース・expected・judge など）の SHA-256 の先頭12文字。
// 文の直し（problem.md の本文）ではハッシュは変わらない
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import type { Issue, LoadedContent, LoadedProblem, LoadedProject } from './content.ts';

export const LOCK_FILE = 'ids.lock';

export type LockKind = 'step' | 'stage' | 'concept' | 'error' | 'gift';
export type LockEntry = { kind: LockKind; id: string; rev: number | null; hash: string | null };

const KINDS: LockKind[] = ['step', 'stage', 'concept', 'error', 'gift'];
const WITH_REV: LockKind[] = ['step', 'stage'];

const short = (data: unknown) =>
  createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 12);

/** 小問・カードの判定に関わる中身のハッシュ */
export function stepHash(p: LoadedProblem): string {
  const f = p.front;
  return short({
    type: f.type,
    source: f.source ?? null,
    stdin: f.stdin,
    judge: f.judge ?? null,
    expectError: f.expectError ?? null,
    inputMode: f.inputMode ?? null,
    choices: f.choices ?? null,
    answer: f.answer ?? null,
    starter: p.starterRaw,
    tests: p.tests,
    given: p.given,
    program: p.program,
    example: p.example,
    expected: [...p.expected.entries()].sort((a, b) => a[0] - b[0]),
    // 並べ替えは模範解答の行とダミーの行が問題そのもの（ほかの種類のハッシュは変えない）
    ...(f.type === 'parsons' ? { parsons: [p.solution, p.distractors] } : {}),
  });
}

/** 手元課題の段階の判定に関わる中身のハッシュ */
export function stageHash(p: LoadedProject, stageId: string): string {
  const stage = p.front.stages.find((s) => s.id === stageId);
  return short({
    stage,
    source: p.front.source,
    learnerFiles: p.front.learnerFiles,
    starter: p.starter,
    given: p.given,
    tests: p.tests,
    // 段階の ID が walls と walls-2 のとき、walls に walls-2-1 を入れない
    expected: [...p.expected.entries()]
      .filter(([k]) => k.startsWith(`${stageId}-`) && /^\d+$/.test(k.slice(stageId.length + 1)))
      .sort(),
  });
}

/** 今の教材の、公開済み（reviewed: true）のもの */
export function currentEntries(c: LoadedContent): LockEntry[] {
  const out: LockEntry[] = [];
  for (const p of c.problems) {
    if (p.front.reviewed)
      out.push({ kind: 'step', id: p.front.id, rev: p.front.rev, hash: stepHash(p) });
  }
  for (const p of c.projects) {
    if (!p.front.reviewed) continue;
    for (const s of p.front.stages)
      out.push({
        kind: 'stage',
        id: `${p.front.id}.${s.id}`,
        rev: p.front.rev,
        hash: stageHash(p, s.id),
      });
  }
  for (const x of c.concepts) out.push({ kind: 'concept', id: x.id, rev: null, hash: null });
  for (const x of c.errors) out.push({ kind: 'error', id: x.id, rev: null, hash: null });
  for (const x of c.gifts) out.push({ kind: 'gift', id: x.id, rev: null, hash: null });
  return out;
}

const keyOf = (e: Pick<LockEntry, 'kind' | 'id'>) => `${e.kind} ${e.id}`;

export function parseLock(text: string): { entries: LockEntry[]; errors: string[] } {
  const entries: LockEntry[] = [];
  const errors: string[] = [];
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const parts = line.split(/\s+/);
    const kind = parts[0] as LockKind;
    if (!KINDS.includes(kind)) {
      errors.push(`${i + 1}行目: 知らない種類「${parts[0]}」`);
      return;
    }
    if (WITH_REV.includes(kind)) {
      const rev = Number(parts[2]);
      if (parts.length !== 4 || !Number.isInteger(rev) || !/^[0-9a-f]{12}$/.test(parts[3] ?? '')) {
        errors.push(`${i + 1}行目: 「${kind} <ID> <rev> <ハッシュ12文字>」の形にする`);
        return;
      }
      entries.push({ kind, id: parts[1], rev, hash: parts[3] });
    } else {
      if (parts.length !== 2) {
        errors.push(`${i + 1}行目: 「${kind} <ID>」の形にする`);
        return;
      }
      entries.push({ kind, id: parts[1], rev: null, hash: null });
    }
  });
  return { entries, errors };
}

export function formatLock(entries: LockEntry[]): string {
  const sorted = [...entries].sort(
    (a, b) =>
      KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  return [
    '# 公開済みの ID（設計書 6-8）。npm run content:lock で書き直す。消すときは手で消し、理由をコミットに書く',
    '# step・stage: <種類> <ID> <rev> <判定に関わる中身のハッシュ>',
    ...sorted.map((e) =>
      e.rev === null ? `${e.kind} ${e.id}` : `${e.kind} ${e.id} ${e.rev} ${e.hash}`,
    ),
    '',
  ].join('\n');
}

export function readLock(root: string): string | null {
  const file = path.join(root, LOCK_FILE);
  return existsSync(file) ? readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
}

const RUN_LOCK = 'npm run content:lock を実行する';

/** ids.lock と今の教材を比べる（content-build が落とす。設計書 6-8） */
export function checkLock(c: LoadedContent, lockText: string | null): Issue[] {
  const current = currentEntries(c);
  if (lockText === null) {
    return current.length === 0
      ? []
      : [{ file: LOCK_FILE, message: `ファイルが無い（${RUN_LOCK}）`, code: 'ids-lock' }];
  }
  const { entries, errors } = parseLock(lockText);
  const issues: Issue[] = errors.map((message) => ({ file: LOCK_FILE, message }));
  const now = new Map(current.map((e) => [keyOf(e), e]));
  const locked = new Map(entries.map((e) => [keyOf(e), e]));
  for (const e of entries) {
    if (!now.has(keyOf(e))) {
      issues.push({
        file: LOCK_FILE,
        message: `${e.kind}「${e.id}」が無くなった（公開済みの ID は消さない。消すなら ids.lock の行を手で消し、理由をコミットに書く）`,
      });
    }
  }
  for (const e of current) {
    const old = locked.get(keyOf(e));
    if (!old) {
      issues.push({
        file: LOCK_FILE,
        message: `${e.kind}「${e.id}」は公開済みなのに ids.lock に無い（${RUN_LOCK}）`,
        code: 'ids-lock',
      });
      continue;
    }
    if (e.rev === null) continue;
    if (old.rev === e.rev && old.hash !== e.hash) {
      issues.push({
        file: LOCK_FILE,
        message: `${e.kind}「${e.id}」の判定に関わる中身が変わったのに rev が ${e.rev} のまま（rev を上げて ${RUN_LOCK}）`,
        code: 'ids-lock',
      });
    } else if ((old.rev ?? 0) > (e.rev ?? 0)) {
      issues.push({
        file: LOCK_FILE,
        message: `${e.kind}「${e.id}」の rev が ids.lock（${old.rev}）より小さい`,
      });
    } else if (old.rev !== e.rev) {
      issues.push({
        file: LOCK_FILE,
        message: `${e.kind}「${e.id}」の rev が上がった（${RUN_LOCK}）`,
        code: 'ids-lock',
      });
    }
  }
  return issues;
}

/** content:lock: 新しい ID を足し、rev を上げたものを書き直す。rev が同じでハッシュだけ違うもの・無くなったものはそのまま */
export function updateLock(c: LoadedContent, lockText: string | null): string {
  const entries = lockText === null ? [] : parseLock(lockText).entries;
  const byKey = new Map(entries.map((e) => [keyOf(e), e]));
  for (const e of currentEntries(c)) {
    const old = byKey.get(keyOf(e));
    if (!old || (e.rev !== null && (old.rev ?? 0) < e.rev)) byKey.set(keyOf(e), e);
  }
  return formatLock([...byKey.values()]);
}

export function writeLock(root: string, text: string): void {
  writeFileSync(path.join(root, LOCK_FILE), text, 'utf8');
}
