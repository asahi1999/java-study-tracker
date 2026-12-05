// ハーネスの Java のソース（java/harness と java/harness-browser・java/harness-jdk）。Vite の ?raw で文字列にする
import jqCapture from '../../../java/harness/JqCapture.java?raw';
import jqData from '../../../java/harness/JqData.java?raw';
import jqProtocol from '../../../java/harness/JqProtocol.java?raw';
import jqRun from '../../../java/harness/JqRun.java?raw';
import jqTests from '../../../java/harness/JqTests.java?raw';
import jqText from '../../../java/harness/JqText.java?raw';
import jqIsolate from '../../../java/harness-browser/JqIsolate.java?raw';
import stdinBridge from '../../../java/harness-browser/StdinBridge.java?raw';
import jqIsolateJdk from '../../../java/harness-jdk/JqIsolate.java?raw';
import stdinBridgeJdk from '../../../java/harness-jdk/StdinBridge.java?raw';
import type { HarnessSources } from '../../domain/java/harness.ts';

const common = [
  { path: 'JqCapture.java', content: jqCapture },
  { path: 'JqData.java', content: jqData },
  { path: 'JqProtocol.java', content: jqProtocol },
  { path: 'JqRun.java', content: jqRun },
  { path: 'JqTests.java', content: jqTests },
  { path: 'JqText.java', content: jqText },
];

export const browserHarness: HarnessSources = {
  files: [
    ...common,
    { path: 'JqIsolate.java', content: jqIsolate },
    { path: 'StdinBridge.java', content: stdinBridge },
  ],
};

/** 手元で実行する JqCheck.java に入れる（JDK 版の JqIsolate・StdinBridge。設計書 5-6） */
export const jdkHarness: HarnessSources = {
  files: [
    ...common,
    { path: 'JqIsolate.java', content: jqIsolateJdk },
    { path: 'StdinBridge.java', content: stdinBridgeJdk },
  ],
};
