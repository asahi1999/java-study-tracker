// 文字列を Java の文字列リテラル（"..."）にする。
// 改行・引用符・\・タブはエスケープし、そのほかの制御文字は \uXXXX にする。
// 8進のエスケープ（\001）は使わない: teavm-javac の javac は、8進のエスケープの直後の1文字を落とす
// （"\036@@" が "\u001e@" になる。2026-11-28 に実測。JDK は正しい）。
// \uXXXX は Java がソースを読む前に変換するが、改行（\u000a・\u000d）・引用符・\ は先に \n などにしているので、
// 制御文字（0x00〜0x1f・0x7f）を \uXXXX で書いても文字列の外には出ない。
// 日本語などはそのまま書く（ソースは UTF-8 で読む）。

export function toJavaStringLiteral(s: string): string {
  let out = '"';
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (code < 0x20 || code === 0x7f) out += `\\u${code.toString(16).padStart(4, '0')}`;
    else out += ch;
  }
  return `${out}"`;
}

export function toJavaStringOrNull(s: string | null): string {
  return s === null ? 'null' : toJavaStringLiteral(s);
}
