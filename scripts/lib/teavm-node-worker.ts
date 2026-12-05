// Node の Worker スレッドで app.wasm を動かす（teavm-node.ts から使う）。
// teavm の読み込み用 JS は、Node では System.exit のときに process.exit を呼ぶ。
// Worker スレッドの process.exit はこのスレッドだけを終わらせるので、その前に終わりを知らせる。
// 判定（JqRun）は単位ごとにインスタンスを作り直す（runUnits。コードレビュー 2〜4a H-1）ので、
// そのときは本当には終わらず、TeaVMExitError を投げて Wasm の実行だけを止める（最後は親が terminate する）。
import { parentPort, workerData } from 'node:worker_threads';

import type { RunOut } from '../../src/runtime/java/core/messages.ts';
import { runApp, runUnits } from '../../src/runtime/java/core/run.ts';
import type { TeavmRuntimeModule } from '../../src/runtime/java/core/teavmApi.ts';

const data = workerData as { runtimeJs: string; deobfuscator: string; units: boolean };
const port = parentPort;
if (!port) throw new Error('Worker スレッドとして動かす');
const id = 'node';
const send = (m: RunOut) => port.postMessage(m);

port.once('message', async (wasm: ArrayBuffer) => {
  const runtime = (await import(data.runtimeJs)) as TeavmRuntimeModule;
  const realExit = process.exit.bind(process);
  try {
    const handle = await (data.units ? runUnits : runApp)(
      runtime.load,
      wasm,
      {
        started: () => send({ type: 'started', id }),
        output: (stream, text) => send({ type: stream, id, text }),
        exit: (code) => send({ type: 'exit', id, code }),
        limit: () => send({ type: 'limit', id, reason: 'output' }),
        crash: (kind, message) => send({ type: 'crash', id, kind, message }),
      },
      {
        deobfuscatorPath: data.deobfuscator,
        bindExit: (reportExit) => {
          process.exit = ((code?: number | string | null) => {
            reportExit(typeof code === 'number' ? code : 0);
            if (!data.units) return realExit(code ?? 0);
            const stop = new Error('exit');
            stop.name = 'TeaVMExitError';
            throw stop;
          }) as typeof process.exit;
        },
      },
    );
    process.on('uncaughtException', (e) => handle.reportError(e));
  } catch (e) {
    send({ type: 'crash', id, kind: 'unknown', message: String(e) });
  }
});
