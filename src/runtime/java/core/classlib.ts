// teavm-javac の標準ライブラリの入れ物の形（設計書 4-6）:「名前の長さ 2バイト・名前（UTF-8）・データの長さ 4バイト・データ」の並び
// （ビッグエンディアン）。compile-classlib-teavm.bin はこれを gzip したもの。shim-classes.bin は gzip しない。
// classlib-patch（Node）と compile.worker（ブラウザ）の両方が使うので、Uint8Array だけで書く

export type ClassEntry = { name: string; data: Uint8Array };

export function decodeEntries(bytes: Uint8Array): ClassEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const out: ClassEntry[] = [];
  let p = 0;
  while (p < bytes.length) {
    if (p + 2 > bytes.length) throw new Error('classlib の形が違う（名前の長さ）');
    const n = view.getUint16(p);
    p += 2;
    const name = decoder.decode(bytes.subarray(p, p + n));
    p += n;
    if (p + 4 > bytes.length) throw new Error(`classlib の形が違う（${name} の長さ）`);
    const len = view.getUint32(p);
    p += 4;
    if (p + len > bytes.length) throw new Error(`classlib の形が違う（${name} のデータ）`);
    out.push({ name, data: bytes.subarray(p, p + len) });
    p += len;
  }
  return out;
}

export function encodeEntries(entries: ClassEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const names = entries.map((e) => encoder.encode(e.name));
  const size = entries.reduce((sum, e, i) => sum + 2 + names[i].length + 4 + e.data.length, 0);
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  let p = 0;
  entries.forEach((e, i) => {
    view.setUint16(p, names[i].length);
    p += 2;
    out.set(names[i], p);
    p += names[i].length;
    view.setUint32(p, e.data.length);
    p += 4;
    out.set(e.data, p);
    p += e.data.length;
  });
  return out;
}

/** shim-classes.bin を、addClassFile に渡す形（'java/util/Scanner.class' → バイト列）にする */
export function shimClassMap(bytes: Uint8Array): Record<string, Int8Array> {
  const out: Record<string, Int8Array> = {};
  for (const e of decodeEntries(bytes)) {
    out[e.name] = new Int8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
  }
  return out;
}
