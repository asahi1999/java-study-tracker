// 手元課題の Check.java の出力（またはクリアコードだけ）を読む（設計書 6-7、F-PROJ-3）。
// 出力の形（Check.java が出す。固定）
//   JQ-CHECK 2 p02 rev1 content 2026.12.01-1
//   [1/3] 床を描く ........ PASS
//   [2/3] 壁で囲む ........ FAIL
//   JQ-COMPILE Room.java:12: ';' expected
//   クリアコード: JQ1-p02-1/3-K7QF（または「なし」）
// 開いている課題と違うものは記録しない。クリアコードは確認用の文字で打ち間違いを弾く
// Spring Boot の課題（p09）は ./mvnw test の出力。コンパイルエラーのときは JQ-CHECK の行が出ず、
// Maven の形（[ERROR] /…/Hero.java:[12,5] ';' expected）だけが出るので、それも読む（maven: true のとき）
// Windows の出力（CRLF・CR だけの改行、C:\… のパス）と、色の付いた出力（ANSI のエスケープ）も読む
import { findClearCode, verifyClearCode } from './clearCode.ts';

export type ProjectRef = {
  id: string;
  rev: number;
  stageCount: number;
  /** Maven のコンパイルエラーの形も読む（source: spring の課題） */
  maven?: boolean;
};

export type CompileLine = { file: string; line: number; message: string };

export type CheckReading =
  | {
      kind: 'result';
      /** 段階1から続けて通った数 */
      passed: number;
      total: number;
      /** 出力に段階の行があれば、その PASS・FAIL（無ければ空。クリアコードだけを貼ったとき） */
      stages: { n: number; title: string; ok: boolean }[];
      /** 1つ前の rev の作業フォルダの結果（新しい zip がある） */
      oldRev: boolean;
    }
  | { kind: 'compile-error'; errors: CompileLine[] }
  | { kind: 'other-project'; projectId: string }
  /** クリアコードの確認用の文字が合わない（打ち間違い） */
  | { kind: 'mismatch' }
  /** JQ-CHECK はあるが、最後（クリアコードの行）まで無い */
  | { kind: 'unfinished' }
  | { kind: 'nothing' };

const HEADER_RE = /^JQ-CHECK\s+\d+\s+(p\d{2})\s+rev(\d+)\b/;
const STAGE_RE = /^\[(\d+)\/(\d+)\]\s+(.*?)\s+\.{3,}\s+(PASS|FAIL)$/;
const COMPILE_RE = /^JQ-COMPILE\s+(?:.*[\\/])?([^\\/]+?\.java):(\d+):\s?(.*)$/;
/** maven-compiler-plugin のエラー（パスは /…/X.java・C:\…\X.java・/C:/…/X.java。[行,列]） */
const MAVEN_RE = /^\[ERROR\]\s+(?:.*[\\/])?([^\\/\s]+\.java):\[(\d+),\d+\]\s?(.*)$/;
// eslint-disable-next-line no-control-regex -- 端末の色（ESC [ … m）を消す
const ANSI_RE = /\u001b\[[0-9;]*[A-Za-z]/g;

/** 貼られた文字を行に分ける（\r\n・\r・\n のどれでも。色のエスケープは消す） */
export function splitPastedLines(text: string): string[] {
  return text.replace(ANSI_RE, '').split(/\r\n|\r|\n/);
}
const CODE_LINE_RE = /^クリアコード:\s*(.*)$/;

export function readCheckOutput(text: string, project: ProjectRef): CheckReading {
  let header: { projectId: string; rev: number } | null = null;
  const stages: { n: number; title: string; ok: boolean }[] = [];
  const errors: CompileLine[] = [];
  const mavenErrors: CompileLine[] = [];
  let codeLine: string | null = null;
  for (const raw of splitPastedLines(text)) {
    const line = raw.trim();
    const h = HEADER_RE.exec(line);
    if (h && !header) header = { projectId: h[1], rev: Number(h[2]) };
    const s = STAGE_RE.exec(line);
    if (s) stages.push({ n: Number(s[1]), title: s[3], ok: s[4] === 'PASS' });
    const c = COMPILE_RE.exec(line);
    if (c) errors.push({ file: c[1], line: Number(c[2]), message: c[3] });
    const m = project.maven ? MAVEN_RE.exec(line) : null;
    if (m) mavenErrors.push({ file: m[1], line: Number(m[2]), message: m[3].trim() });
    const k = CODE_LINE_RE.exec(line);
    if (k) codeLine = k[1].trim();
  }

  if (header && header.projectId !== project.id)
    return { kind: 'other-project', projectId: header.projectId };
  if (errors.length > 0) return { kind: 'compile-error', errors };
  // Maven は同じエラーを2回（COMPILATION ERROR の節と、最後の Failed to execute goal の節）出す
  if (mavenErrors.length > 0) return { kind: 'compile-error', errors: unique(mavenErrors) };

  const code = findClearCode(text);
  if (code) {
    const checked = verifyClearCode(code, project.id, project.rev, project.stageCount);
    if (checked.kind === 'other-project') return checked;
    if (checked.kind === 'mismatch') return checked;
    return {
      kind: 'result',
      passed: checked.passed,
      total: checked.total,
      stages,
      oldRev: checked.oldRev || (header !== null && header.rev !== project.rev),
    };
  }
  if (codeLine !== null && /^なし/.test(codeLine)) {
    return {
      kind: 'result',
      passed: 0,
      total: project.stageCount,
      stages,
      oldRev: header !== null && header.rev !== project.rev,
    };
  }
  if (header || stages.length > 0) return { kind: 'unfinished' };
  return { kind: 'nothing' };
}

function unique(errors: CompileLine[]): CompileLine[] {
  const seen = new Set<string>();
  return errors.filter((e) => {
    const key = `${e.file}:${e.line}:${e.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
