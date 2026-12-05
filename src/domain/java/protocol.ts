// 判定の行（設計書 5-4）を読む。行の頭（U+001E があればその後ろ）が "@@jq " の行を判定の行とする。
// 手元で貼られた出力では U+001E が消えることがあるので、"@@jq " だけでも受け付ける。
// 知らない t は無視する（あとで増やせるように）。

export type CaseError = { type: string; line: number | null; file: string | null };

export type JqEvent =
  | {
      t: 'hello';
      v: number;
      step: string;
      rev: number;
      source: string;
      /** 学習者のコードの短いハッシュ（JqCheck.java だけ。古い JqCheck.java の結果か見分ける。コードレビュー 2〜4a L-11） */
      code?: string;
    }
  | {
      t: 'case';
      stage: number;
      i: number;
      name: string;
      ok: boolean | null;
      expected?: string | null;
      actual?: string | null;
      error: CaseError | null;
    }
  | {
      t: 'check';
      stage: number;
      name: string;
      ok: boolean;
      expected?: string;
      actual?: string;
      error?: CaseError | null;
    }
  | { t: 'stage'; stage: number; passed: number; total: number }
  | { t: 'done'; step: string; rev: number; passed: number; total: number }
  | { t: 'limit'; reason: 'output' }
  /** 実行の単位の終わり（コードレビュー 2〜4a H-1）。carry は次の単位に渡す数。最後の単位は null */
  | { t: 'unit'; k: number; carry: string | null };

export type CaseEvent = Extract<JqEvent, { t: 'case' }>;
export type CheckEvent = Extract<JqEvent, { t: 'check' }>;

const MARK = '@@jq ';
const RS = '\u001e';

export type ParsedOutput = {
  events: JqEvent[];
  /** 判定の行と、その直前の改行1つを取り除いた残り（画面に出す標準エラー） */
  text: string;
};

const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);

/** 知っている t で、数の項目がそろっているものだけ受け付ける（形の違う行は無視する。コードレビュー 1a L-2） */
function isKnown(value: unknown): value is JqEvent {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  switch (v.t) {
    case 'hello':
      return typeof v.step === 'string' && isNum(v.rev);
    case 'case':
      return isNum(v.stage) && isNum(v.i) && typeof v.name === 'string';
    case 'check':
      return isNum(v.stage) && typeof v.name === 'string' && typeof v.ok === 'boolean';
    case 'stage':
      return isNum(v.stage) && isNum(v.passed) && isNum(v.total);
    case 'done':
      return typeof v.step === 'string' && isNum(v.rev) && isNum(v.passed) && isNum(v.total);
    case 'limit':
      return true;
    case 'unit':
      return isNum(v.k) && (typeof v.carry === 'string' || v.carry === null);
    default:
      return false;
  }
}

export type ParseOptions = {
  /** true なら行の頭に U+001E がある行だけを判定の行にする（ブラウザ・CI の実行）。貼り付けは false */
  requireRs?: boolean;
};

export function parseProtocol(text: string, options: ParseOptions = {}): ParsedOutput {
  const events: JqEvent[] = [];
  let out = '';
  let pos = 0;
  while (pos <= text.length) {
    const nl = text.indexOf('\n', pos);
    const lineEnd = nl < 0 ? text.length : nl;
    let line = text.slice(pos, lineEnd);
    if (line.endsWith('\r')) line = line.slice(0, -1);
    const hasRs = line.startsWith(RS);
    let body = hasRs ? line.slice(1) : line;
    // 貼り付け: 行の頭の空白と、@@jq の前の1文字（U+001E が別の記号に化けた端末）までは許す（コードレビュー 2〜4a L-9）
    if (!options.requireRs && !body.startsWith(MARK)) {
      const m = /^\s*[^\s@]?(@@jq .*)$/.exec(body);
      if (m) body = m[1];
    }
    if (body.startsWith(MARK) && (hasRs || !options.requireRs)) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(body.slice(MARK.length));
      } catch {
        parsed = null;
      }
      if (isKnown(parsed)) events.push(parsed);
      // 直前の改行1つを取り除く（ハーネスが判定の行の前に必ず書く改行）
      if (out.endsWith('\r\n')) out = out.slice(0, -2);
      else if (out.endsWith('\n')) out = out.slice(0, -1);
    } else {
      out += text.slice(pos, nl < 0 ? text.length : nl + 1);
    }
    if (nl < 0) break;
    pos = nl + 1;
  }
  return { events, text: out };
}

export type StageSummary = {
  stage: number;
  passed: number;
  total: number;
  cases: CaseEvent[];
  checks: CheckEvent[];
};

export type ProtocolSummary = {
  hello: Extract<JqEvent, { t: 'hello' }> | null;
  done: Extract<JqEvent, { t: 'done' }> | null;
  limit: boolean;
  /** 段階0（そのまま実行）のケース */
  asIs: CaseEvent | null;
  /** 段階1以降。stage の行が来ていない段階も、来たケースから作る */
  stages: StageSummary[];
  /** stage の行が来た（最後まで動いた）段階 */
  finishedStages: number[];
};

export function summarize(events: JqEvent[]): ProtocolSummary {
  const summary: ProtocolSummary = {
    hello: null,
    done: null,
    limit: false,
    asIs: null,
    stages: [],
    finishedStages: [],
  };
  const stageOf = (n: number): StageSummary => {
    let s = summary.stages.find((x) => x.stage === n);
    if (!s) {
      s = { stage: n, passed: 0, total: 0, cases: [], checks: [] };
      summary.stages.push(s);
    }
    return s;
  };
  const finished = new Set<number>();
  for (const e of events) {
    switch (e.t) {
      case 'hello':
        summary.hello ??= e;
        break;
      case 'done':
        summary.done = e;
        break;
      case 'limit':
        summary.limit = true;
        break;
      case 'case':
        if (e.stage === 0) summary.asIs ??= e;
        else stageOf(e.stage).cases.push(e);
        break;
      case 'check':
        stageOf(e.stage).checks.push(e);
        break;
      case 'stage': {
        const s = stageOf(e.stage);
        s.passed = e.passed;
        s.total = e.total;
        finished.add(e.stage);
        break;
      }
    }
  }
  // stage の行が来ていない段階（途中で止まった）は、来たケースとテストから数える
  for (const s of summary.stages) {
    if (finished.has(s.stage)) continue;
    const items = [...s.cases.filter((c) => c.ok !== null), ...s.checks];
    s.total = items.length;
    s.passed = items.filter((c) => c.ok === true).length;
  }
  summary.stages.sort((a, b) => a.stage - b.stage);
  summary.finishedStages = [...finished].sort((a, b) => a - b);
  return summary;
}

/** 合格は「done があり、total ≥ 1 で、passed = total」のときだけ（設計書 5-4） */
export function isPassed(summary: ProtocolSummary): boolean {
  const d = summary.done;
  return d !== null && d.total >= 1 && d.passed === d.total;
}

/**
 * 最後の hello から後ろだけ（1回分の実行）。貼られた出力に2回分が続いていても、混ぜて数えない（コードレビュー 2〜4a M-8）
 */
export function lastRun(events: JqEvent[]): JqEvent[] {
  for (let i = events.length - 1; i >= 0; i--) if (events[i].t === 'hello') return events.slice(i);
  return events;
}

/**
 * 貼られた出力の問題 ID の確かめ（設計書 5-4）。hello・done の step が今の問題と違えば別の問題。
 * hello と done の step・rev が食い違えば、2回分の出力が混ざっている（M-8）
 */
export function checkStep(
  summary: ProtocolSummary,
  stepId: string,
  rev: number,
): 'same' | 'old-rev' | 'other-step' | 'mixed' | 'unknown' {
  const { hello, done } = summary;
  if (hello && done && (hello.step !== done.step || hello.rev !== done.rev)) return 'mixed';
  const step = done?.step ?? hello?.step;
  const r = done?.rev ?? hello?.rev;
  if (step === undefined) return 'unknown';
  if (step !== stepId) return 'other-step';
  return r === rev ? 'same' : 'old-rev';
}
