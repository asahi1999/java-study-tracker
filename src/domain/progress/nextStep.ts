// 次の1ステップの選び方（設計書 9-1）。React・Dexie に依存しない
import type { GeneratedCourse, StepSummary } from '../../content/schema.ts';

/** 次の1ステップを選ぶのに使う progress の項目だけ */
export type ProgressLike = {
  stepId: string;
  status: 'new' | 'trying' | 'cleared';
  lastOpenedAt: string | null;
  clearedAt: string | null;
};

export type NextStep =
  | { kind: 'step'; step: StepSummary; reason: 'resume' | 'next' | 'first' | 'leftover' }
  | { kind: 'done' } // 公開済みのステップを全部クリアした（F-HOME-6）
  | { kind: 'empty' }; // 公開済みのステップが1つも無い

/** 'p02.walls' → 'p02'。手元課題の段階でなければ null */
export function projectIdOf(stepId: string): string | null {
  return /^(p\d{2})\./.exec(stepId)?.[1] ?? null;
}

/** ステップの行き先（手元課題の段階は手元課題の画面） */
export function stepHref(step: Pick<StepSummary, 'id'>): string {
  const project = projectIdOf(step.id);
  return project ? `/project/${project}` : `/step/${step.id}`;
}

/**
 * コースの並びに入れる手元課題の段階（第0章の手元の準備 p00 だけ。設計書 9-1）。
 * ほかの課題は「持ち時間: 30分以上」で出す（20分の課題が「次の1ステップ」に来ないように）
 */
export function projectCourseSteps(course: GeneratedCourse, chapter: number): StepSummary[] {
  if (chapter !== 0) return [];
  return (course.projects ?? [])
    .filter((p) => p.chapter === chapter)
    .flatMap((p) =>
      p.stages.map((s) => ({
        id: s.stepId,
        rev: p.rev,
        type: 'project' as const,
        title: p.stages.length === 1 ? p.title : `${p.title} ${s.title}`,
        chapter: p.chapter,
        part: 0,
        order: 10_000 + s.n,
        minutes: s.minutes,
        optional: false,
        easy: false,
        goal: null,
        render: 'text' as const,
        concepts: [],
        showcase: false,
      })),
    );
}

/** コースの並び（章 → content-build が並べた順。第0章の最後に p00 の段階） */
export function courseSteps(course: GeneratedCourse): StepSummary[] {
  return course.chapters.flatMap((ch) => [...ch.steps, ...projectCourseSteps(course, ch.number)]);
}

/** 最後にクリアしたもの（今のコースにあるものだけ） */
function lastClearedOf(byId: Map<string, ProgressLike>): ProgressLike | null {
  let lastCleared: ProgressLike | null = null;
  for (const p of byId.values()) {
    if (
      p.status === 'cleared' &&
      p.clearedAt &&
      (!lastCleared || p.clearedAt > (lastCleared.clearedAt ?? ''))
    ) {
      lastCleared = p;
    }
  }
  return lastCleared;
}

function progressById(steps: StepSummary[], progress: ProgressLike[]): Map<string, ProgressLike> {
  const inCourse = new Set(steps.map((s) => s.id));
  // 今のコースに無い ID の記録は飛ばす（設計書 3-2）
  return new Map(progress.filter((p) => inCourse.has(p.stepId)).map((p) => [p.stepId, p]));
}

/**
 * 「先へ」の順（9-1 の 2）に、cleared でないステップを並べる: 最後にクリアしたステップの次から、
 * 最後まで行ったら頭から。レベルの「次まで ◯ステップ」（9-2）にも使う
 */
export function courseOrderFromNext(
  steps: StepSummary[],
  progress: ProgressLike[],
  /** 近道ルート（後続 F-FC-2）: おかわり（optional）を後回しにする。必須が残っていなければ、おかわりも出す */
  shortcut = false,
): StepSummary[] {
  const byId = progressById(steps, progress);
  const lastCleared = lastClearedOf(byId);
  const start = lastCleared ? steps.findIndex((s) => s.id === lastCleared.stepId) + 1 : 0;
  const out: StepSummary[] = [];
  for (let i = 0; i < steps.length; i++) {
    const step = steps[(start + i) % steps.length];
    if (byId.get(step.id)?.status !== 'cleared') out.push(step);
  }
  return shortcut ? deferOptional(out) : out;
}

/** おかわりを後ろに回す（必須の並びのあとに、おかわりの並び） */
function deferOptional(steps: StepSummary[]): StepSummary[] {
  return [...steps.filter((s) => !s.optional), ...steps.filter((s) => s.optional)];
}

/**
 * 章を出るときに拾う、飛ばした必須（optional でない）のステップ。最後にクリアしたステップの章までで、コース順の最初のもの。
 * 同じ章の中で先へ進むあいだは拾わない（今の流れを止めない）
 */
function leftoverBeforeLeaving(
  steps: StepSummary[],
  byId: Map<string, ProgressLike>,
  lastCleared: ProgressLike,
  first: StepSummary,
): StepSummary | null {
  const lastIndex = steps.findIndex((s) => s.id === lastCleared.stepId);
  const last = steps[lastIndex];
  if (!last) return null;
  const leaving = first.chapter !== last.chapter || steps.indexOf(first) < lastIndex;
  if (!leaving) return null;
  return (
    steps.find(
      (s) => s.chapter <= last.chapter && !s.optional && byId.get(s.id)?.status !== 'cleared',
    ) ?? null
  );
}

export function chooseNextStep(
  steps: StepSummary[],
  progress: ProgressLike[],
  /** 近道ルート（後続 F-FC-2）。「先へ」でおかわりを飛ばす */
  shortcut = false,
): NextStep {
  if (steps.length === 0) return { kind: 'empty' };
  const byId = progressById(steps, progress);
  const lastCleared = lastClearedOf(byId);

  // 1. 書きかけ: trying のうち lastOpenedAt が一番新しいもの。そのあとに別のステップをクリアしていれば対象にしない
  let resume: ProgressLike | null = null;
  for (const p of byId.values()) {
    if (p.status !== 'trying' || !p.lastOpenedAt) continue;
    if (!resume || p.lastOpenedAt > (resume.lastOpenedAt ?? '')) resume = p;
  }
  if (resume && !(lastCleared?.clearedAt && lastCleared.clearedAt > (resume.lastOpenedAt ?? ''))) {
    const step = steps.find((s) => s.id === resume.stepId);
    if (step) return { kind: 'step', step, reason: 'resume' };
  }

  // 2. 先へ: 最後にクリアしたステップの次から、最初の cleared でないもの。最後まで無ければ頭から
  const first = courseOrderFromNext(steps, progress, shortcut)[0];
  // 2'. 章を出る前（次が別の章か、一周して頭に戻るとき）に、その章までで飛ばした必須のステップを拾う
  //     （予想を間違えたまま先へ進んだものなど。拾わないと章が完成しない）
  const leftover =
    first && lastCleared ? leftoverBeforeLeaving(steps, byId, lastCleared, first) : null;
  if (leftover) return { kind: 'step', step: leftover, reason: 'leftover' };
  if (first) return { kind: 'step', step: first, reason: lastCleared ? 'next' : 'first' };

  // 3. 全部終わった
  return { kind: 'done' };
}

/** ステップの場所（第N章 ／ 部品 N-P ／ ステップ k / n。05-visual-design.md 7-3） */
export type StepPlace = {
  chapter: GeneratedCourse['chapters'][number];
  partTitle: string | null;
  partSteps: StepSummary[]; // 同じ部品のステップ（並び順）
  indexInPart: number; // 0始まり
};

export function placeOf(course: GeneratedCourse, stepId: string): StepPlace | null {
  for (const chapter of course.chapters) {
    const step = chapter.steps.find((s) => s.id === stepId);
    if (!step) continue;
    const partSteps = chapter.steps.filter((s) => s.part === step.part);
    return {
      chapter,
      partTitle: chapter.parts.find((p) => p.n === step.part)?.title ?? null,
      partSteps,
      indexInPart: partSteps.findIndex((s) => s.id === stepId),
    };
  }
  return null;
}

/** 「次のステップへ」の行き先: 今のステップのあとから順に、最初の cleared でないもの（今のものは除く） */
export function stepAfter(
  steps: StepSummary[],
  progress: ProgressLike[],
  currentId: string,
  shortcut = false,
): StepSummary | null {
  const cleared = new Set(progress.filter((p) => p.status === 'cleared').map((p) => p.stepId));
  const start = steps.findIndex((s) => s.id === currentId) + 1;
  const rest: StepSummary[] = [];
  for (let i = 0; i < steps.length; i++) {
    const step = steps[(start + i) % steps.length];
    if (step.id !== currentId && !cleared.has(step.id)) rest.push(step);
  }
  return (shortcut ? deferOptional(rest) : rest)[0] ?? null;
}
