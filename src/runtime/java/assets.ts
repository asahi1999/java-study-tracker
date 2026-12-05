// teavm-javac の同梱ファイルの場所（public/ からの相対パス）。
// 画面（Worker）と scripts/（Node）の両方が使う。版を上げたらフォルダ名をここで変える（SOURCE.md）

export const TEAVM_VERSION = '0.17.0-pg4';
export const TEAVM_DIR = `java/teavm-javac/${TEAVM_VERSION}/`;

export const TEAVM_FILES = {
  compilerWasm: 'compiler.wasm',
  runtimeJs: 'compiler.wasm-runtime.js',
  runtimeClasslib: 'runtime-classlib-teavm.bin',
  compileClasslib: 'compile-classlib-teavm.bin',
  deobfuscator: 'compiler.wasm-deobfuscator.wasm',
} as const;

export type TeavmFileKey = keyof typeof TEAVM_FILES;

/**
 * 代わりの Scanner を足した javac 用の標準ライブラリと、代わりのクラス（設計書 4-6。scripts/classlib-patch.ts が作る）。
 * java/shim を変えたら版を上げて新しいフォルダにする
 */
export const JQ_SHIM_VERSION = '1';
export const JQ_SHIM_DIR = `java/jq-shim/${JQ_SHIM_VERSION}/`;

export const JQ_SHIM_FILES = {
  compileClasslib: 'compile-classlib-teavm.jq.bin',
  shimClasses: 'shim-classes.bin',
} as const;

/** content-build が作る public/java/manifest.json の形（4-10。進み具合の表示に使う大きさ） */
export type JavaManifest = {
  teavm: {
    version: string;
    dir: string;
    /** ファイル名 → バイト数（teavm-javac と jq-shim の両方。名前は重ならない） */
    sizes: Record<string, number>;
  };
};

/**
 * teavm-javac と jq-shim を入れる実行時のキャッシュ（Service Worker の CacheFirst。設計書 11-1・11-2）。
 * 版を名前に入れ、版を上げたら起動時に古いものを消す（cleanupOutdatedCaches は事前キャッシュしか消さないため）
 */
export const TEAVM_CACHE_PREFIX = 'java-study-tracker-teavm-';
export const TEAVM_CACHE_NAME = `${TEAVM_CACHE_PREFIX}${TEAVM_VERSION}-shim${JQ_SHIM_VERSION}`;

/** オフライン用に保存するファイル（BASE_URL からの相対パス。Worker が取得するものと同じ） */
export const OFFLINE_ASSET_PATHS: string[] = [
  // javac 用の標準ライブラリは jq-shim の版を使う（teavm-javac の compile-classlib-teavm.bin は取得しない）
  ...[
    TEAVM_FILES.compilerWasm,
    TEAVM_FILES.runtimeJs,
    TEAVM_FILES.runtimeClasslib,
    TEAVM_FILES.deobfuscator,
  ].map((f) => TEAVM_DIR + f),
  ...Object.values(JQ_SHIM_FILES).map((f) => JQ_SHIM_DIR + f),
];
