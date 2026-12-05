// teavm が作った app.wasm を読み込んで main を呼ぶ（run.worker と、Node の Worker スレッドが使う）。
// 終わりは teavm の onExit だけで知らせる。main() が戻っただけでは終わりにしない
// （Thread.sleep などで途中で JS に戻ることがあるため。設計書 4-3）。

import { parseProtocol } from '../../../domain/java/protocol.ts';
import type { CrashKind } from './messages.ts';
import { createOutputBuffer, type OutputBufferOptions, type Stream } from './output.ts';
import type { TeavmApp, TeavmLoad } from './teavmApi.ts';

export type RunSink = {
  started(): void;
  output(stream: Stream, text: string): void;
  exit(code: number): void;
  limit(): void;
  crash(kind: CrashKind, message: string): void;
};

export type RunAppOptions = {
  deobfuscatorPath?: string;
  /** Node では teavm が onExit ではなく process.exit を呼ぶので、そこから終わりを知らせる口を渡す */
  bindExit?: (reportExit: (code: number) => void) => void;
  buffer?: Partial<Omit<OutputBufferOptions, 'onFlush' | 'onLimit'>>;
  /** main に渡す引数（既定は無し） */
  args?: string[];
};

export type RunHandle = {
  /** 例外（main の外で起きたもの）を crash として送る */
  reportError(error: unknown): void;
  /** process.exit などで外から終わりを知らせる（Node 用） */
  reportExit(code: number): void;
};

export function classifyError(error: unknown): { kind: CrashKind; message: string } {
  const e = error as { name?: unknown; message?: unknown } | null;
  const name = typeof e?.name === 'string' ? e.name : '';
  const message = typeof e?.message === 'string' ? e.message : String(error);
  if (name === 'RangeError') return { kind: 'stack-overflow', message };
  if (/out of memory|allocation|memory access out of bounds/i.test(message)) {
    return { kind: 'out-of-memory', message };
  }
  return { kind: 'unknown', message: name ? `${name}: ${message}` : message };
}

class OutputLimitStop extends Error {
  constructor() {
    super('output limit');
    this.name = 'OutputLimitStop';
  }
}

export async function runApp(
  load: TeavmLoad,
  wasm: ArrayBuffer | Int8Array | Uint8Array,
  sink: RunSink,
  options: RunAppOptions = {},
): Promise<RunHandle> {
  let ended = false;
  let timer: ReturnType<typeof setInterval> | null = null;
  const finish = () => {
    ended = true;
    if (timer !== null) clearInterval(timer);
  };
  const buffer = createOutputBuffer({
    ...options.buffer,
    onFlush: (stream, text) => sink.output(stream, text),
    onLimit: () => {
      if (ended) return;
      finish();
      sink.limit();
    },
  });
  const handle: RunHandle = {
    reportExit(code) {
      if (ended) return;
      buffer.flush();
      finish();
      sink.exit(code);
    },
    reportError(error) {
      if (ended) return;
      const name = (error as { name?: unknown } | null)?.name;
      if (name === 'TeaVMExitError' || error instanceof OutputLimitStop) return;
      buffer.flush();
      finish();
      const { kind, message } = classifyError(error);
      sink.crash(kind, message);
    },
  };
  options.bindExit?.((code) => handle.reportExit(code));
  const put = (stream: Stream, code: number) => {
    // 上限を超えたら、例外で Wasm の実行を止める（ブラウザでは、メインスレッドも Worker を止める）
    if (!buffer.put(stream, code)) throw new OutputLimitStop();
  };
  const app = await load<TeavmApp>(wasm, {
    stackDeobfuscator: options.deobfuscatorPath
      ? { enabled: true, path: options.deobfuscatorPath }
      : { enabled: false },
    onExit: (code) => handle.reportExit(code),
    installImports(imports) {
      imports.teavmConsole.putcharStdout = (code) => put('stdout', code);
      imports.teavmConsole.putcharStderr = (code) => put('stderr', code);
    },
  });
  sink.started();
  // main が途中で JS に戻ったあと（Thread.sleep など）の出力も送れるように、時間でも送る
  timer = setInterval(() => buffer.flush(), 50);
  try {
    app.exports.main(options.args ?? []);
    buffer.flush();
  } catch (error) {
    handle.reportError(error);
  }
  return handle;
}

/** k 番目の単位の判定の行 unit を、その単位の標準エラーから探す */
function findUnit(stderr: string, k: number): { carry: string | null } | null {
  for (const e of parseProtocol(stderr, { requireRs: true }).events) {
    if (e.t === 'unit' && e.k === k) return e;
  }
  return null;
}

/**
 * 判定（JqRun）を、実行の単位ごとに新しい Wasm のインスタンスで動かす（コードレビュー 2〜4a H-1）。
 * static なフィールド・static な Scanner・出力の上限の数えは、単位ごとに初めから。
 * 単位が判定の行 unit を出して System.exit(0) で終わったら、carry を渡して次の単位を動かす。
 * unit が無いまま終わった（学習者の System.exit・出力の上限）・落ちた・最後の単位なら、そこで終わりを知らせる。
 * started は最初の単位のときだけ送る（時間切れは全部の単位で1つ。読み込み直しの時間も含む）
 */
export async function runUnits(
  load: TeavmLoad,
  wasm: ArrayBuffer | Int8Array | Uint8Array,
  sink: RunSink,
  options: Omit<RunAppOptions, 'args'> = {},
): Promise<RunHandle> {
  let current: RunHandle | null = null;
  let started = false;
  let ended = false;
  const end = (f: () => void) => {
    if (ended) return;
    ended = true;
    f();
  };
  const start = async (k: number, carry: string): Promise<void> => {
    let stderr = '';
    current = await runApp(
      load,
      wasm,
      {
        started: () => {
          if (started) return;
          started = true;
          sink.started();
        },
        output: (stream, text) => {
          if (stream === 'stderr') stderr += text;
          sink.output(stream, text);
        },
        exit: (code) => {
          const unit = code === 0 ? findUnit(stderr, k) : null;
          const next = unit?.carry;
          if (typeof next !== 'string') {
            end(() => sink.exit(code));
            return;
          }
          // 今の単位の main が JS に戻ってから次を始める
          setTimeout(() => {
            if (ended) return;
            start(k + 1, next).catch((e: unknown) =>
              end(() => sink.crash('unknown', String((e as Error)?.message ?? e))),
            );
          }, 0);
        },
        limit: () => end(() => sink.limit()),
        crash: (kind, message) => end(() => sink.crash(kind, message)),
      },
      { ...options, args: ['--unit', String(k), carry] },
    );
  };
  await start(0, '');
  return {
    reportError: (error) => current?.reportError(error),
    reportExit: (code) => current?.reportExit(code),
  };
}
