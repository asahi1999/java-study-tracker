import { describe, expect, it, vi } from 'vitest';

import { classifyError, runApp, type RunSink, runUnits } from './run.ts';
import type { TeavmConsoleImports, TeavmLoad, TeavmLoadOptions } from './teavmApi.ts';

/** teavm の load の偽物。main で「出力して終了する」などの動きを書く */
function fakeLoad(
  main: (
    io: TeavmConsoleImports['teavmConsole'],
    options: TeavmLoadOptions,
    args: string[],
  ) => void,
): TeavmLoad {
  return (async (_wasm: unknown, options?: TeavmLoadOptions) => {
    const imports = {
      teavmConsole: {
        putcharStdout: () => {},
        putcharStderr: () => {},
      } as TeavmConsoleImports['teavmConsole'],
    };
    options?.installImports?.(imports);
    return {
      exports: { main: (args: string[]) => main(imports.teavmConsole, options ?? {}, args) },
    };
  }) as TeavmLoad;
}

function sink() {
  const events: string[] = [];
  const s: RunSink = {
    started: () => events.push('started'),
    output: (stream, text) => events.push(`${stream}:${text}`),
    exit: (code) => events.push(`exit:${code}`),
    limit: () => events.push('limit'),
    crash: (kind) => events.push(`crash:${kind}`),
  };
  return { s, events };
}

const write = (put: (c: number) => void, text: string) => {
  for (let i = 0; i < text.length; i++) put(text.charCodeAt(i));
};

describe('runApp', () => {
  it('started → 出力 → exit の順に知らせる', async () => {
    const { s, events } = sink();
    await runApp(
      fakeLoad((io, options) => {
        write(io.putcharStdout, 'hi\n');
        options.onExit?.(0);
        throw Object.assign(new Error('exit'), { name: 'TeaVMExitError' });
      }),
      new ArrayBuffer(0),
      s,
    );
    expect(events).toEqual(['started', 'stdout:hi\n', 'exit:0']);
  });

  it('main が例外（RangeError）で止まったら crash', async () => {
    const { s, events } = sink();
    await runApp(
      fakeLoad(() => {
        throw new RangeError('Maximum call stack size exceeded');
      }),
      new ArrayBuffer(0),
      s,
    );
    expect(events).toEqual(['started', 'crash:stack-overflow']);
  });

  it('出力の上限を超えたら limit を知らせて実行を止める', async () => {
    const { s, events } = sink();
    const after = vi.fn();
    await runApp(
      fakeLoad((io) => {
        for (let i = 0; i < 5000; i++) write(io.putcharStdout, 'x\n');
        after();
      }),
      new ArrayBuffer(0),
      s,
    );
    expect(after).not.toHaveBeenCalled();
    expect(events.at(-1)).toBe('limit');
    expect(events.filter((e) => e === 'limit')).toHaveLength(1);
  });

  it('Node では bindExit の口から終わりを知らせる', async () => {
    const { s, events } = sink();
    let report: ((code: number) => void) | null = null;
    await runApp(
      fakeLoad(() => report?.(3)),
      new ArrayBuffer(0),
      s,
      { bindExit: (r) => (report = r) },
    );
    expect(events).toEqual(['started', 'exit:3']);
  });
});

describe('runUnits（単位ごとにインスタンスを作り直す。コードレビュー 2〜4a H-1）', () => {
  const unitLine = (k: number, carry: string | null) =>
    `\n\u001e@@jq ${JSON.stringify({ t: 'unit', k, carry })}\n`;
  const exit = (options: TeavmLoadOptions, code: number) => {
    options.onExit?.(code);
    throw Object.assign(new Error('exit'), { name: 'TeaVMExitError' });
  };

  it('unit の carry を次の単位の引数に渡し、最後の単位（carry: null）で exit を1回だけ知らせる', async () => {
    const { s, events } = sink();
    const calls: string[][] = [];
    let loads = 0;
    const load = fakeLoad((io, options, args) => {
      calls.push(args);
      const k = Number(args[1]);
      write(io.putcharStdout, `u${k}\n`);
      write(io.putcharStderr, unitLine(k, k < 2 ? `c${k}` : null));
      exit(options, 0);
    });
    await runUnits(
      ((wasm: never, o: never) => {
        loads++;
        return load(wasm, o);
      }) as TeavmLoad,
      new ArrayBuffer(0),
      s,
    );
    await vi.waitFor(() => expect(events.at(-1)).toBe('exit:0'));
    expect(calls).toEqual([
      ['--unit', '0', ''],
      ['--unit', '1', 'c0'],
      ['--unit', '2', 'c1'],
    ]);
    expect(loads).toBe(3);
    expect(events.filter((e) => e === 'started')).toHaveLength(1);
    expect(events.filter((e) => e.startsWith('exit'))).toHaveLength(1);
    expect(events.filter((e) => e.startsWith('stdout')).join('')).toBe(
      'stdout:u0\nstdout:u1\nstdout:u2\n',
    );
  });

  it('unit を出さずに終わったら（学習者の System.exit）、そこで終わる', async () => {
    const { s, events } = sink();
    const calls: string[][] = [];
    await runUnits(
      fakeLoad((_io, options, args) => {
        calls.push(args);
        exit(options, 0);
      }),
      new ArrayBuffer(0),
      s,
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(calls).toHaveLength(1);
    expect(events).toEqual(['started', 'exit:0']);
  });

  it('途中の単位が落ちたら crash を知らせて、次は動かさない', async () => {
    const { s, events } = sink();
    const calls: string[][] = [];
    await runUnits(
      fakeLoad((io, options, args) => {
        calls.push(args);
        if (args[1] === '1') throw new RangeError('deep');
        write(io.putcharStderr, unitLine(0, 'c0'));
        exit(options, 0);
      }),
      new ArrayBuffer(0),
      s,
    );
    await vi.waitFor(() => expect(events.at(-1)).toBe('crash:stack-overflow'));
    expect(calls).toHaveLength(2);
  });
});

describe('classifyError', () => {
  it('種類を見分ける', () => {
    expect(classifyError(new RangeError('x')).kind).toBe('stack-overflow');
    expect(classifyError(new Error('out of memory')).kind).toBe('out-of-memory');
    expect(classifyError(new TypeError('y'))).toEqual({ kind: 'unknown', message: 'TypeError: y' });
  });
});
