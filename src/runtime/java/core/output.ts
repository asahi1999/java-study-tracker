// 実行中の出力をまとめて送る（設計書 4-4）。teavm は1文字（UTF-16 の1単位）ずつ渡してくるので、
// ためて、行の終わり・50ms ごと・一定の量のどれかで送る（1文字ずつは送らない）。出力の上限も数える（ハーネスの JqCapture と二重の守り）。
// 判定の行（行の頭が「U+001E @@jq 」の6文字の行）は数えない。6文字がそろうまでは数えるのを保留し、
// そろわなければ保留した分も数える（U+001E だけで始めた学習者の出力で上限を外せないように。コードレビュー 1a L-1）。

export const OUTPUT_MAX_CHARS = 100_000;
export const OUTPUT_MAX_LINES = 2_000;
// Worker 側の上限は少し大きくする。判定の行の前の改行も数えてしまうのと、ハーネスの limit の行を先に届けるため
export const WORKER_LIMIT_MARGIN = { chars: 10_000, lines: 500 };

export type Stream = 'stdout' | 'stderr';

export type OutputBufferOptions = {
  flushMs?: number;
  flushChars?: number;
  maxChars?: number;
  maxLines?: number;
  now?: () => number;
  onFlush: (stream: Stream, text: string) => void;
  onLimit: () => void;
};

export type OutputBuffer = {
  /** 1文字ためる。上限を超えたら false（以後は捨てる） */
  put(stream: Stream, code: number): boolean;
  flush(): void;
  readonly limited: boolean;
};

const RS = 0x1e;
const NL = 0x0a;
const PREFIX = [RS, ...Array.from('@@jq ', (c) => c.charCodeAt(0))];

export function createOutputBuffer(options: OutputBufferOptions): OutputBuffer {
  const flushMs = options.flushMs ?? 50;
  const flushChars = options.flushChars ?? 8192;
  const maxChars = options.maxChars ?? OUTPUT_MAX_CHARS + WORKER_LIMIT_MARGIN.chars;
  const maxLines = options.maxLines ?? OUTPUT_MAX_LINES + WORKER_LIMIT_MARGIN.lines;
  const now = options.now ?? (() => performance.now());
  const pending: Record<Stream, number[]> = { stdout: [], stderr: [] };
  const atLineStart: Record<Stream, boolean> = { stdout: true, stderr: true };
  // stderr の行の状態: normal = 数える、prefix = 判定の行の頭かもしれない（保留中）、protocol = 判定の行
  let lineState: 'normal' | 'prefix' | 'protocol' = 'normal';
  let prefixLen = 0;
  let chars = 0;
  let lines = 0;
  let limited = false;
  let lastFlush = now();

  const flushStream = (stream: Stream) => {
    const codes = pending[stream];
    if (codes.length === 0) return;
    let text = '';
    for (let i = 0; i < codes.length; i += 4096) {
      text += String.fromCharCode(...codes.slice(i, i + 4096));
    }
    pending[stream] = [];
    options.onFlush(stream, text);
  };

  const flush = () => {
    flushStream('stdout');
    flushStream('stderr');
    lastFlush = now();
  };

  return {
    get limited() {
      return limited;
    },
    put(stream, code) {
      if (limited) return false;
      pending[stream].push(code);
      let count = 1; // このあと数える文字の数（保留していた分を足すことがある）
      if (stream === 'stderr') {
        if (atLineStart.stderr && code === RS) {
          lineState = 'prefix';
          prefixLen = 1;
          count = 0;
        } else if (lineState === 'prefix') {
          if (code === PREFIX[prefixLen]) {
            prefixLen++;
            count = 0;
            if (prefixLen === PREFIX.length) lineState = 'protocol';
          } else {
            lineState = 'normal';
            count = prefixLen + 1;
          }
        } else if (lineState === 'protocol') {
          count = 0;
        }
      }
      if (code === NL) {
        if (stream === 'stderr') lineState = 'normal';
        atLineStart[stream] = true;
      } else {
        atLineStart[stream] = false;
      }
      if (count > 0) {
        // サロゲートペアの後ろ半分は数えない（= 文字数）
        if (code < 0xdc00 || code > 0xdfff) chars += count;
        else chars += count - 1;
        if (code === NL) lines++;
        if (chars > maxChars || lines > maxLines) {
          limited = true;
          flush();
          options.onLimit();
          return false;
        }
      }
      // 行の終わりでも送る。Wasm の実行中はタイマーが動かないので、無限ループの前の出力（判定の行を含む）を
      // ためたままにしないため（行の数は上限 2,000 行なので、送る回数も限られる）
      if (code === NL || pending[stream].length >= flushChars || now() - lastFlush >= flushMs)
        flush();
      return true;
    },
    flush,
  };
}
