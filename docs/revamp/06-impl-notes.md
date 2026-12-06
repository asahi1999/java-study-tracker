# 実装の記録（設計書から変えたこと・分かったこと）

- 設計書（[03-design.md](03-design.md)）と違うことをしたとき、その理由をフェーズごとに書く

## フェーズ1a（Java と教材の土台）

- 実施: 2026-11-27（実装担当: Java 実行と教材の土台）
- 範囲: teavm-javac の同梱、ハーネス（`mode: output`）・外枠・事前の検査、`src/content/schema.ts` と content-build（`ids.lock` を除く）、content-verify の最小、CI の `content` ジョブ、Java 実行の中核（`src/runtime/java/`）。画面・v2 の DB・第0章の教材は次の担当

### 型とメッセージ（4-3・5-4）

| 設計                                       | 実装                                                                                                                                                       | 理由                                                                                                  |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `RunJob` に「そのまま実行」の入力が無い    | `stdin: string` を足した                                                                                                                                   | 段階0に渡す入力（前書きの `stdin`）が要る                                                             |
| `RunResult` の種類                         | `cancelled` を足した（次の `run` か `cancel()` で止めたもの）。`precheck` に `line`、`timeout` に `timeoutMs`、`judged` に `asIs`（段階0のケース）を足した | 止めた `run` の Promise を必ず終わらせるため。画面の表示（「3秒たっても…」、事前の検査の行）に使う    |
| `Diagnostic`・`StageResult` などは名前だけ | `JavaRunner.ts` に定義した。`Diagnostic.origin`（`learner`・`given`・`tests`・`harness`）で 4-7 の表示を分けられる                                         | 型が無かった                                                                                          |
| `case` の行                                | `expected` は失敗したときだけ。`actual` はいつも入れる。`error` に `file` を足した                                                                         | content-verify がケースごとの JDK と teavm の一致を見るため。配るファイルの中の例外の行を見分けるため |
| `AssetUrls.shimClasses`                    | `string \| null`（フェーズ1は `null`）                                                                                                                     | 代わりの Scanner（jq-shim）はフェーズ2                                                                |

### Java の実行（4-2・4-4）

- run.worker の出力は「50ms ごと」に加えて「行の終わり」でも送る。Wasm を実行している間は Worker のタイマーが動かないので、50ms ごとだけだと、無限ループの前に出した行（判定の行を含む）がたまったまま届かず、時間切れのときの「途中までの出力」が空になった（Node で実測）。行の数は上限 2,000 行なので、送る回数も限られる
- Worker 側の出力の上限は、ハーネスの上限より少し大きくした（+1万文字・+500行）。判定の行の前の改行も数えてしまうのと、ハーネスの `limit` の行を先に届けるため。上限を超えたら、putchar の中で例外を投げて Wasm の実行を止める
- ハーネスの `JqCapture` は上限を超えたら `limit` の行を出して `System.exit(0)`
- Node では teavm の読み込み用 JS が `System.exit` で `onExit` ではなく `process.exit` を呼ぶ（`compiler.wasm-runtime.js` の中で `typeof process` を見ている）。そのため Node では app.wasm を Worker スレッドで動かし、`process.exit` を差し替えて終わりを知らせてから本当に終わらせる（`scripts/lib/teavm-node-worker.ts`）
- teavm の `putcharStdout` は UTF-16 の1単位を渡す（日本語・絵文字・`System.out.write(byte[])` の UTF-8 も正しく届く。実測）
- 学習者の `main` は「そのまま実行」とケースの数だけ呼ばれる。標準エラーに書いたものも回数分出る（画面の表示で気にするところ）
- 4-9 の対応ブラウザの判定（WasmGC の最小モジュール・`support.ts`）と `prefetch.ts` は作っていない（フェーズ4a と画面の担当）。4-10 の「Service Worker の管理を待つ」は `teavmRunner` の `prepare()` に入れた（登録が無ければ待たない）

### ハーネス（5章）

- ブラウザ版の `StdinBridge` は何もしない（フェーズ2で `java.util.Scanner.setInput(input)` にする）。入力を読む問題は teavm-javac でコンパイルできないので、content-verify が落とす
- 捕まえなかった例外は、`Exception in thread "main" <型>` と学習者・配るファイルの行だけを標準エラーに出す（メッセージは出さない。teavm で null になり JDK と食い違うため）
- 判定の行の JSON は ASCII だけ（日本語は `\uXXXX`）。手元のターミナルの文字コードに左右されないように
- `JqCases.tests(stage)` はフェーズ1では `{0, 0}` を返すだけ（テスト関数はフェーズ2）

### 教材（6章）

- content-verify の子プロセスは「問題ごと」ではなく「1回のコンパイルごと」に1つ（Node で同じ compiler.wasm を何度も使うと落ちることがある、への備えを強めた。1回あたり約1.2秒）
- content-verify のフェーズ1の範囲: Solution・alt・Starter・wrong の落ち方、`--update`、JDK と teavm の一致、既定の `toString`、predict・card の出力。**`errors.yaml` の fixture の検証も入れた**（`compile <図鑑 ID>` の宣言を確かめるのに判定の正規表現が要るため）。`--no-cache`（キャッシュ）・JDK で2回動かす・時間の 1/3・使ってよい文法・`prohibited.ts` はフェーズ2
- `errors.yaml` に MVP の12種を入れ、`errors-fixtures/` の11本で、javac（英・日）と teavm-javac の文言が 4-8 の正規表現に当たることを確かめた（15-2「teavm-javac の javac の英語の文言が JDK と同じか」は、この11種については一致）
- content-build の検査で、設計に無いものを足した: 書く問題の `expected/<i>.txt` が無い（`--update` の検証のときは除く）、predict の choice の正解がちょうど1つ、タイルの大きさ（80×40）、`Jq` で始まるクラス名。どれも 6-9 の表にあり、JDK が要らないので content-build でも見る
- `course.yaml` の `parts` は空でもよい（教材を作る前の章のため）。`project` の参照は `projects/` が1つも無い間は見ない（手元課題はフェーズ5）
- 手元課題の段階の `minutes` は 5〜25（設計は 15〜25）。p00 は約10分のため
- 「使ってよい文法」の `allow` の書き方（`course.yaml`）は、02-requirements.md 8-1 を写しただけ。検査（6-10）を作るフェーズ2で、語の形を決め直してよい

### 道具

- `test:teavm` は `vitest run --config vitest.teavm.config.ts`（設計は `--project teavm`）。テストのファイル名を `*.teavm.test.ts` にし、`npm test` からは外した
- `scripts/` のテストは `npm test`（jsdom の環境）で動く。`tests/setup.ts` が `window` を使うので、`@vitest-environment node` にはしない
- `public/java/manifest.json` は content-build が作るので git に入れない
- ESLint の対象からデザインのモックの JS（`docs/revamp/mockups`。今はリポジトリに残していない）を外した。前のコミットからこのファイルで `npm run lint` が落ちていたため

### ブラウザでの確認（`#/dev/java` の代わり）

- `#/dev/java` は画面の担当とぶつからないよう作らず、scratchpad の確認ページ（`teavmRunner` を直接使う。CSP の `<meta>` つき）を、開発サーバーと `vite build` → `vite preview` の両方でヘッドレス Chrome 158 で動かした
- 結果（どちらも同じ）: 準備 93〜135ms（ローカル配信）、1回目 917〜958ms、2回目以降 597〜668ms、コンパイルエラー 85ms。判定・失敗・コンパイルエラー（行と列）・例外（型と行）・時間切れ（2秒、途中までの出力あり）・出力の上限・StackOverflowError・`System.exit`・事前の検査・時間切れのあとの実行、すべて期待どおり。CSP の違反なし
- 画面の担当は、`#/dev/java` を作るなら `createTeavmRunner({ baseUrl: import.meta.env.BASE_URL, harness: browserHarness })` で同じことができる

### 未確認のまま

- `actions/setup-java@v6` の `java-version-file: java/JDK_VERSION`（最初の CI のログで Java の版を見る）
- CI（ubuntu）で content-verify と `test:teavm` が時間内に終わるか（手元では content-verify の見本 16秒、壊した見本 30秒、`test:teavm` 全体 約50秒）

## フェーズ1b（画面と DB）

- 実施: 2026-11-27（実装担当: 画面と DB）
- 範囲: v2 の DB、ホーム（次の1ステップのカード）、ステップ画面（説明カード・予想・穴埋め・修理・実装・絵。クイズも同じ部品で開ける）、デザイントークンとフォント、v1 の画面をルートから外す、開発サーバーのポート、CSP、対応ブラウザの判定（案内まで）、Playwright の e2e 1・2

### 置き場所

| 設計                                    | 実装                                                                                    | 理由                                                                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `src/db/database.ts` を v2 に作り直す   | `src/db/v2/`（`database.ts`・`types.ts`・`progress.ts`・`drafts.ts`・`meta.ts`）        | v1 のファイルとテストはフェーズ3で消すまで `src/db/database.ts` を使う。消すときに名前を戻してよい              |
| `src/App.tsx` を v2 に作り直す          | `src/app/App.tsx`・`routes.tsx`。`main.tsx` はこちらを読む                              | v1 の `src/App.tsx` とテストを残したまま、ルートから外すため（ファイルはフェーズ3で消す）                       |
| `src/components/tiles/sprites.svg`      | `src/domain/tiles/tileTable.ts` のドットの表から `TileSprites.tsx` が `<symbol>` を作る | 色と形を1か所にまとめ、コントラストを Vitest で確かめやすくするため                                             |
| タイルは CSS グリッド（`div role=img`） | 格子全体を1枚の `<svg role="img">` にし、マスは `<use>`                                 | 80×40 でも要素が少なく、ドットがにじまない。読み上げは格子の `aria-label` だけで同じ                            |
| 床は1種類                               | `floor-a`・`floor-b` を市松に置く                                                       | 「行ごとに粒の位置をずらす」（05-visual-design.md 6-2）を簡単に出すため                                         |
| ロゴは 16×16 ドットの松明               | 8×8 の松明のタイルを拡大                                                                | 絵を増やさないため                                                                                              |
| 画面のテストの教材                      | `tests/contentFixture.ts` が見本の教材を content-build と同じ処理で JSON にする         | `scripts/` は Node の型を使うので、型を追わない動的 import で読む（`tsconfig.json` に Node の型を足さないため） |

### 画面

- ホームはカードだけ。持ち時間の3つのボタン（F-HOME-3）は、フェーズ1ではどれも同じ結果（手元課題が無い）なので出していない。ナビ・レベル・作品・下段はフェーズ3・4b。カードの幅はほかの枠が無いので 560px まで（05-visual-design.md 5-1 の 460px は作品の枠と並べたとき）
- ステップ画面の上の帯のパンくずは「部品の番号＋部品の名前」（モックと同じ）。部品に名前が無ければステップの題名
- 実行ボタンの横の時間は、押してから結果が出るまで（コンパイルを含む）。`attempts.durationMs` は設計どおり実行だけの時間
- 実行中の出力は流さず、結果が出てから出す。ハーネスは「そのまま実行」とケースの数だけ `main` を呼ぶので、流すと同じ出力が何度も出るため
- エラーの表示はフェーズ1の範囲（原文と行）に「◯行目へ移動」だけ足した。日本語の説明・図鑑はフェーズ2・4b
- 予想で間違えたらクリアにしない。解説と実際の出力を見せ、「もう一度答える」で答え直せる。「次のステップへ」は答えたあとならいつでも出す
- 説明カードの「わかった」は `progress` だけ書く（`attempts` には残さない。試行ではないため）
- 「書くのはここ」と折りたたみの印は、書きかけの行の並びが教材と同じときだけ付ける（ずれた範囲を畳んで学習者のコードを隠さないため）。折りたたみの帯はボタンで、押すと開く
- 非対応のブラウザ: ステップ画面の上に案内（N-BR-2）、説明カードと予想の「動かす」ボタンを隠す。「手元で実行」はフェーズ4a

### Java と対応ブラウザ

- WasmGC の判定のバイト列（4-9）: `00 61 73 6d 01 00 00 00 01 05 01 5f 01 7f 00`（struct を1つ持つ型の節）。Chrome 158 と Node 24 で `WebAssembly.validate` が true（実測）。`src/runtime/java/support.ts`
- 判定に通れば `meta.java.support = 'ok'`、通らなければ `unsupported` と、何もしない `JavaRunner`（`createUnsupportedRunner`）を使う。「Hello を実際に動かす」確かめはフェーズ4a
- 先読み（4-10）はホームの表示のあと `requestIdleCallback`（無ければ 1.5秒後）。ステップ画面を直接開いたときは、最初の実行で準備する

### 道具・設定

- 開発サーバーのポートは 5179（設計書 2-2 の仮の値のまま。3000・3001・5000・7000 と重ならず、空いていた）。`vite.config.ts` の `server: { port: 5179, strictPort: true }`、`npm run dev` は `vite --open`
- CSP（11-4）は `scripts/lib/csp.ts` の Vite のプラグインで、本番のビルドの `index.html` にだけ付ける。設計との違いが2つ
  - `index.html` の起動前のテーマのスクリプト（インライン）を許すため、中身の sha256 を `script-src` に足す
  - Vite は 4KB 未満のフォントを `data:` にして CSS に埋め込み、`font-src 'self'` で止められた（e2e で見つけた）。`build.assetsInlineLimit` でフォントだけ埋め込まない
- CSP を付けた本番のビルドで CodeMirror に色が付くことを e2e の 1 で確かめた（15-2 の「CSP で CodeMirror の色が付くか」は済み。`style-src 'unsafe-inline'` を外すと付かないかは試していない）
- e2e は `npm run e2e`: 見本の教材（`tests/content-fixtures/good`）で `.cache/e2e-dist` にビルドし、`vite preview --port 4317` で Chromium を動かす。ビルドのあと `src/content/generated` は本物の教材に作り直す。CI に `e2e` ジョブを足した
- フォントは `@fontsource/dotgothic16` 5.3.1（パッケージ名は 05-visual-design.md 9章のとおり）、`@fontsource/ibm-plex-mono` 5.3.0。v1 の Barlow Semi Condensed は `main.tsx` から外した（パッケージの削除はフェーズ3）
- `tests/setup.ts` で jsdom の `Range.getClientRects` を空の値にした（CodeMirror が位置を測ろうとして例外を出すため）。v2 の DB の表も毎回空にする

### 未確認のまま

- フォントの初回のダウンロード量（05-visual-design.md 9章）。PWA の precache から外すのはフェーズ5
- `prefers-reduced-motion` のときに松明の動きが止まることは、CSS の決まり（4-6）を入れただけで画面では確かめていない

## 教材担当（第1章）

- 実施: 2026-11-27。説明カード4枚・小問11問（`reviewed: false`）。02-requirements.md 7-3 の12問のうち、Scanner を使う1問はフェーズ2に回した
- 部品（`course.yaml` の `parts`）: 1 勇者の名前と HP／2 ダメージの計算／3 スライムとの戦い／4 HP バー／5 ステータス画面
- おかわり（`optional: true`）: `ch01.modulo`・`ch01.bar-scale`
- `double` は `println` で出さず、`printf` の `%.1f` だけで出した（`Double.toString` の一致がまだ未確認のため。02-requirements.md 8-3）
- 第1章では `if` を使えないので、「最低でも 1」は `Math.max` で書かせた（`ch01.damage`）。バーの長さは `repeat` と整数の割り算で作る

### Scanner でフェーズ2に回したもの（代わりの Scanner ができたら作る）

| ID（予定）         | 種類      | 部品 | order | 中身                                                                                                                                                                                                                    |
| ------------------ | --------- | ---- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ch01.scanner`     | card      | 5    | 160   | `new Scanner(System.in)`、`nextInt`・`nextLine`・`next`。コンパクトソースでは `import` が要らないこと（手元の `public class` では要る）。カードが5枚になる（要件は4枚）ので、`ch01.printf` にまとめるかはその時に決める |
| `ch01.read-attack` | implement | 5    | 170   | 入力で攻撃力と相手の守りを受け取り、`Math.max(攻撃 - 守り, 1)` のダメージと残り HP を `printf`（`%s`・`%d`）で出す。ケース2つ（例: `7 3`・`2 9`）。02-requirements.md 7-3 の「入力を受けて表示」                        |

- 入力の問題はケースが2つ以上になる。`Scanner` は `main` の中で作る（`static` にしない。02-requirements.md 8-3）
- draw にはしない（`stdin` とケース1の入力をそろえる決まりがあり、入力で絵が変わる問題は第2章の部屋ジェネレーターで扱う）

## 教材担当（第2章）

- 実施: 2026-11-27。説明カード4枚・小問12問（予想3・穴埋め2・修理2・実装2・絵3。02-requirements.md 7-2 のとおり）。すべて `reviewed: false`
- 第1章の問題 ID・技カードには依存しない（`concepts` は第0章と第2章のものだけ）

### 今の仕組みに合わせて変えたこと

- 実装2問（勝敗判定・属性の相性）は `mode: output` で作った。入力（`Scanner`）も `mode: tests` もまだ使えないため、ひな形の折りたたみ（`//@fold`）の中で、ループと `switch` で場面（5つの戦い・9通りの組）を用意し、学習者は1回の実行で全部の分かれ道を通る判定を書く。ケースは1つずつ
- 修理「終わらない while」は、ループの中で何も出さない形にした。出し続けると時間切れではなく出力の上限（`output-limit`）で止まり、`expectError: timeout` に合わないため
- おかわり（`optional: true`）は「市松模様の床」と「属性の相性」の2問

### 後回しにした問題（今の仕組みで検証できない）

- 入力（`Scanner`、フェーズ2）を使う版
  - 勝敗判定: 勇者と魔物の HP を入力で受け、ケースごとに勝ち・負け・つづくを確かめる
  - 部屋の大きさ: 幅と高さを入力で受け、壁で囲んだ部屋を描く（手元課題 p02 の段階3と同じ形。ブラウザの小問として足すなら）
- テスト関数（`mode: tests`、フェーズ2）を使う版
  - 第2章はメソッドの宣言をまだ使わない（02-requirements.md 8-2）ので、テスト関数で値を確かめる問題は第3章から。第2章で作るものは無い

## フェーズ2（第1〜2章を学べる）

- 実施: 2026-11-27〜29（実装担当: Java と教材の仕組み）
- 範囲: コードレビュー 1a の指摘の修正、ハーネスの `mode: tests`・`both`、代わりの Scanner と classlib-patch・適合テスト、double の一致、content-verify の残り、`ids.lock`、F-RUN-7 の注意、エラーの整形と図鑑の判定（記録だけ）、地図、ステップ画面の入力の表示
- 教材担当が後回しにした Scanner の問題（第1章 `ch01.scanner`・`ch01.read-attack`、第2章の入力を使う版）は作っていない（仕組みだけ。書き方は content/README.md 4章）

### コードレビュー 1a の指摘

- 高・中は全部直した。H-1 は本筋（javac に見せる classlib から `org/teavm/` を除く）で直し、つなぎの事前の検査は入れていない。`@JSBody` を書いたコードが teavm でコンパイルエラーになることを `test:teavm` で確かめる
- 低で直したもの: L-1〜L-14、読みやすさの4件（`course.yaml` を1回だけ読む、`unreachable` の行、`finishedStages`、「15秒」を `compileTimeoutMs` から作る）
- 低で直さなかったもの
  - L-7 の後半（実行ごとの逆難読化の Wasm の取得と読み込み）: 準備のときに取得してキャッシュに入れるところまで。`Module` を run.worker に渡すのは、Worker 間の受け渡しの確かめが要るので見送った（取得は HTTP のキャッシュに当たる）
  - L-15（`runtime-core.teavm.test.ts` が1つのプロセスで teavm を何度も読む）: 手元では毎回通る。レビューのとおり、CI でたまに落ちたら `runTeavmIsolated` にする
  - L-16（`java-version-file`）: push しないと確かめられない。最初の CI のログで Java の版を見る（未確認のまま）
  - L-17（CSP の担当）: フェーズ1b で入れ済み（`scripts/lib/csp.ts`）。やることなし

### 設計から変えたこと・決めたこと

| 設計                                                         | 実装                                                                                                                                                                                                                                                                                                     | 理由                                                                                                                  |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 5-4: `done` が無く終了コード ≠ 0 なら `crash`                | `exited-early`（`code` に終了コード）                                                                                                                                                                                                                                                                    | L-10。例外の型の欄に `exit-code` を入れないため。`done` の無い ≠ 0 は学習者の `System.exit(3)` がほとんど             |
| 4-6: `compile-classlib-teavm.jq.bin` は Scanner を足したもの | さらに `org/teavm/` の377件を除いた                                                                                                                                                                                                                                                                      | H-1。TeaVM に渡す `runtime-classlib` はそのまま                                                                       |
| 4-6: `shim-classes.bin` の形                                 | 同じ並びの形で、gzip しない（8KB）                                                                                                                                                                                                                                                                       | 小さいので展開の手間を省いた                                                                                          |
| 4-6: `new Scanner(System.in)` は作った時点の入力を持つ       | それに加えて「最初に読んだ Scanner が残りを全部持っていく」                                                                                                                                                                                                                                              | JDK は System.in を 8KB ずつ読むので、短い入力では2つ目の `new Scanner(System.in)` に何も残らない。同じ結果にするため |
| 4-6: 代わりの Scanner の対応                                 | 設計の10個。数は `1,000` の桁区切り・全角の数字・`+5` も JDK と同じに読む。`nextDouble` は JDK と同じく `3.5f` を読まない。閉じたあとは `IllegalStateException`                                                                                                                                          | 適合テスト（34組）で JDK と一致させた                                                                                 |
| 6-9: Scanner・double は content-verify の確かめること        | ハーネスの共通テストデータ（scanner・normalize・json-escape・double）を、それぞれ1つのプログラムにして、エンジンごとに1回だけ動かす項目にした（`--only` のときは動かさない）                                                                                                                             | CI の時間を短くするため（1項目 3〜5秒）                                                                               |
| 5-3: `check` は `Objects.equals`                             | `Objects.deepEquals`                                                                                                                                                                                                                                                                                     | 配列を返すメソッドを中身で比べるため                                                                                  |
| 5-3: テスト関数                                              | `run(stage)` の中で check の外の例外が起きたら「テストの準備」という名前の1件の失敗にする。`JqData.map`・`JqText.show` を足した                                                                                                                                                                          | 例外で判定が止まらないように                                                                                          |
| `buildRunJob`                                                | `mode: tests` はケースが無くても段階1を置く                                                                                                                                                                                                                                                              | 段階が無いとテスト関数が動かない                                                                                      |
| 6-10: 検査の対象                                             | Starter・Solution・Program・Example・本文の java のコードブロック（落とす）、given（注意だけ）。alt・wrong・Tests は見ない                                                                                                                                                                               | 設計の対象のとおり。alt は Solution と同じ文法のはずなので省いた                                                      |
| 6-10: 取り出すもの                                           | 全部大文字の名前（定数・`T`）は型として見ない。`new java.util.Random(…)` は型の名前で見る。import の文の中身は見ない。キーワードのほかに `var`・`record`・`sealed`・`permits`・`yield` は使い方で見る                                                                                                    | 誤判定を減らすため。第0〜2章の教材は全部通る（誤判定0件）                                                             |
| 6-9: ブラウザで使わない書き方の対象                          | Starter・Solution・alt・Program・Example・given・Tests（`runtime: browser` のとき）。static なフィールドはケースが2つ以上のときだけ                                                                                                                                                                      | ハーネスと同じく Tests も禁止リストを守る（5-2）                                                                      |
| 02-requirements.md 8-3                                       | 2行足した: 文字列・文字の8進のエスケープ、極端に小さい小数の表示                                                                                                                                                                                                                                         | 下の「分かったこと」                                                                                                  |
| content-verify の流れ                                        | 使ってよい文法・使わない書き方で落ちても、JDK と teavm では動かす（全部の理由を一度に出す）                                                                                                                                                                                                              | 1回で直すところが全部分かるように                                                                                     |
| 6-9: キャッシュのキー                                        | 問題のフォルダの全ファイル ＋ 検証の仕組み（`scripts/`・`src/domain/java`・`src/runtime/java/core` などの検証に関わるソース、`java/` 全部、`public/java/` の同梱物、`course.yaml`・`concepts.yaml`・`errors.yaml`、`java -version`、使うエンジン）。通ったものだけ残す。テストからの呼び出しでは使わない | 仕組みのどこかが変われば全部やり直す（安全側）。教材だけを直したときは、その問題だけ動く                              |
| 6-8: `ids.lock` の形                                         | `step <ID> <rev> <ハッシュ>`・`stage …`（手元課題の段階）と、`concept`・`error`・`gift` は ID だけ。ハッシュは Starter（印つきのまま）・Tests・given・judge・expected・stdin・source・expectError・Program・Example・選択肢・answer・inputMode                                                           | 文の直しでは変わらず、判定・表示の正解に関わるものは変わるように                                                      |
| `ids.lock` と `--update`                                     | content-verify `--update` は ids.lock のずれを見ない。`content:lock` は、ほかの教材のエラーがあれば書き直さない                                                                                                                                                                                          | expected を作り直してから rev を上げる流れにするため                                                                  |
| 9-4: 抜粋                                                    | 「`> 12 \| コード`」の形（エラーの行に `>`）。捕獲の抜粋は、発見したステップならその行、ほかのステップは画面を開いている間に覚えた行                                                                                                                                                                     | `DexEntry` に行の項目が無いので、抜粋から行を読み戻す                                                                 |
| 9-4: 捕獲の条件「そのステップで出た」                        | そのステップの `attempts.errorIds` にある                                                                                                                                                                                                                                                                | 記録から判定できるように                                                                                              |
| 4-8: 固定の ID                                               | 時間切れ `infinite-loop`、出力の上限 `too-much-output`、StackOverflow `stack-overflow`。errors.yaml に無い ID は記録しない（今は `infinite-loop` だけある）                                                                                                                                              | 図鑑の項目を足せばそのまま記録される                                                                                  |
| 4-7・7-7: エラーの説明                                       | 学習者のファイルの最初の1件を「何が起きた・よくある原因・直し方・行へ移動・元のメッセージ」。2件目からは1行と元のメッセージ。発見カードと「図鑑 No.06 発見済み」のチップは出さない（フェーズ4b）。「質問文を作る」のボタンも無い（フェーズ4a。説明の無いエラーは文だけ）                                 | フェーズ2は図鑑の記録だけ（13章）                                                                                     |
| 4-7: 判定用のファイルの `cannot find symbol` 系              | `cannot find symbol` と `method … cannot be applied`（引数の違い）。書きかけが古い版のときは「最初のコードに戻す」の案内を足す                                                                                                                                                                           | 設計の「名前や引数」                                                                                                  |
| F-RUN-7 の文言                                               | 「この書き方はブラウザと本物で結果が変わることがあります（当たった理由、…）。おかしいと思ったら手元で」。実行したときのコードで判定し、次に実行するまで出す                                                                                                                                              | 設計（4-7）のとおり。理由は全部並べる                                                                                 |
| ステップ画面の入力                                           | 書く問題: 出力欄の上に「入力（そのまま実行）」、失敗したケースに「入力」。予想・説明カード: コードの下に入力。学習者が入力を打つ欄は無い                                                                                                                                                                 | 入力は問題が決める（5-3）。何が渡るかを見せる                                                                         |
| 松明（`mode: tests`）                                        | 実行するまでは「実行すると、テストの数だけ松明が並びます」                                                                                                                                                                                                                                               | テストの数は実行するまで分からない                                                                                    |
| 地図                                                         | 上の帯のナビは「地図」だけ（ほかの画面ができたら足す）。マスはステップへのリンク（`aria-label` に題名・種類・状態）、いまここは `aria-current="step"`。手元課題の段階はまだ無い（フェーズ5）                                                                                                             | 地図へ行く道が要るため                                                                                                |
| e2e                                                          | 12-2 の 1・2 に加えて「Scanner の問題とテスト関数」を1本                                                                                                                                                                                                                                                 | Chromium で代わりの Scanner（`Scanner.setInput`）が動くことを確かめるため                                             |

### 分かったこと（実測）

- **teavm-javac の javac は、文字列・文字の8進のエスケープの直後の1文字を落とす**（`"\001ab"` が `\u0001 b`、`"\036@@"` が `\u001e @`）。`\uXXXX`・`\t` などは正しい。JDK は正しい。JqCases の文字列は制御文字を `\uXXXX` で書くように変えた（`javaString.ts`）。`cases.json` の読み戻しを teavm でも確かめる
- **double・float の `println`**: 普通の値（110の式のうち `0.1 + 0.2`・`1.0 / 3`・`Math.PI`・`1e7`・`1e-4`・`1e21`・float など）は JDK と同じ。違うのは非正規化数とその近く（`Double.MIN_VALUE` が `4.940656458412465E-324`、`Double.MIN_NORMAL` は値まで違って見える）。15-2 の「double の表示」は、この範囲で確かめ済み
- 15-2 の「代わりの Scanner が JDK と同じ動きか」は、scanner.json の34組で一致
- teavm の app は `main` が戻っただけでは終わらない（`System.exit` で終わりを知らせる）。テストデータのプログラムも最後に `System.exit(0)` を書く
- content-verify（第0〜2章 42問＋図鑑11＋テストデータ3）: キャッシュなしで約2〜4分（手元。ほかの作業と重なると遅い）、変わっていなければ 0.3秒

### 教材担当へ

- Scanner と `mode: tests` の書き方は content/README.md 4章。入力を読む問題はケース2つ以上
- 後回しにしていた第1章の `ch01.scanner`（card）・`ch01.read-attack`（implement）と、第2章の入力を使う版は、今の仕組みで作れる
- `reviewed: true` にしたら `npm run content:lock`。別の作業ツリーの章を取り込んだあとも、もう一度 `content:lock` を実行する（ids.lock は1つのファイル）
- 使ってよい文法の検査が自動になった。誤判定に見えたら `allowExtra` に理由を書き、検査の直しが要るならこの担当に知らせる

### 未確認のまま

- CI（ubuntu）での content-verify の時間と `actions/cache@v6` の持ち越し（push していない）
- L-16 の `java-version-file`

## 教材担当（第3章）

- 実施: 2026-11-28。説明カード4枚・小問12問（予想3・穴埋め3・修理2・実装2・絵2。02-requirements.md 7-2 のとおり）。すべて `reviewed: false`
- 部品（`course.yaml` の `parts`）: 1 持ち物を並べる／2 マップを読みこむ／3 メソッドに分ける／4 勇者が歩く／5 ゴールをめざす
- おかわり（`optional: true`）: `ch03.item-slot`・`ch03.map-edge`
- マップは第3章を通して同じ 9×5 の迷路（スタート `(1, 1)`、階段 `>` が `(7, 3)`）。読みこむ → 描く → `canMove` → 歩く → 記録 → ゴールの順に、同じマップで育てる

### errors.yaml に足したもの（第3章の修理2問に要る）

- `array-index`（No.13 配列のはみ出し、`java.lang.ArrayIndexOutOfBoundsException`）と `missing-return`（No.14 return 忘れ）。設計書 4-8 の「第3章以降で足す」から。`errors-fixtures/` に1本ずつ足し、javac（英・日）と teavm-javac で判定に当たることを content-verify で確かめた
- 例外は型だけで判定する（メッセージは teavm で null）。教材でもメッセージには触れていない

### 今の仕組みに合わせて変えたこと

- メソッドの問題は `mode: output` で作った。`main` からメソッドを呼び、結果を出力で比べる（`can-move` は4つのマスの結果、`walked-path`・`goal-check` は3通りの `moves`）
- 移動の文字（`RRDL`）は入力ではなく、`main` の中の文字列か配列に書いた

### 後回しにした問題（今の仕組みで検証できない）

- 入力（`Scanner`、フェーズ2）を使う版
  - 移動の入力: `moves` を入力で受け取って歩き、歩いたあとのマップを描く（手元課題 p03 の段階2と同じ形）。ケースを2〜3個（壁に当たる・当たらない）にできる
- テスト関数（`mode: tests`、フェーズ2）を使う版
  - `canMove` を直接呼んで確かめる（`canMove(map, 0, 0)` が `false`、床・階段が `true`、マップの外が `false`）。今の `can-move`・`map-edge` は出力の比較なので、答えの文字列をそのまま出しても通る
  - `walkedPath`・`goalStep` の戻り値を直接確かめる。いまは `main` の出力だけで見ている
  - 戻り値の型を書かせる問題（`int countWalls(char[] row)` などを1から宣言する）。出力の比較だけだと、メソッドを作らずに `main` に書いても通るため、テスト関数ができてから作る

## 教材担当（第4章）

- 実施: 2026-11-28。説明カード4枚・小問12問（予想3・穴埋め3・修理2・実装3・絵1。02-requirements.md 7-2 のとおり）。すべて `reviewed: false`
- 部品（`course.yaml` の `parts`）: 1 勇者と魔物をクラスに／2 コンストラクタで作る／3 ターン制の戦い／4 守る・見せる／5 位置と空き部屋
- おかわり（`optional: true`）: `ch04.heal-cap`・`ch04.static-count`
- 作品に飾る（`showcase`）: `ch04.battle-log`（戦闘ログ）・`ch04.positions`（第3章の迷路に勇者とスライム）

### 今の仕組みに合わせて変えたこと

- 第4章の問題はすべて `source: class`（`public class Main` と `public static void main(String[] args)`）。`source: compact` だと、事前の検査（4-5）が一番外の `class` で止めるため、クラスを書く問題はコンパクトソースで作れない。切り替えと「現場ではこの形」は最初のカード `ch04.classes` で説明した
- クラスは全部 `Main.java` の1ファイルに並べた。`given/*.java`（配るファイル）は実行には渡るが、画面にまだ読み取り専用のタブが無いため。「現場ではクラスごとにファイルを分ける」はカードの説明だけ
- `static` なフィールドは、予想（`ch04.static-count`）とカードの例だけで使った。判定のある問題は「そのまま実行」とケースで `main` が2回呼ばれ、値が持ち越されるため（5-3）
- 修理「コンストラクタの引数の取り違え」は、型の違う値を入れかえたコンパイルエラーにした。javac（英・日）と teavm の最初のエラーが、既存の `incompatible-types` に当たる（簡略化された「int を String に変換できません」）。同じ型どうし（HP と攻撃）の入れかえは、間違いの解答 `SwapNumbers` で扱った
- 戦闘ログ（`ch04.battle-log`）は、ユウの攻撃をひな形に書いておき、ゴブリンの番だけを書かせる。ループの中が空のままだと、ずっと「ターン N」を出し続けて出力の上限で止まり、`test` の落ち方に合わないため
- 絵（`ch04.positions`）の `tiles: { S: slime }` は先に書いた（F-TILE-2 は後続。今は文字のタイル）

### errors.yaml に足したもの

- `null-pointer`（No.15 null のまま、`java.lang.NullPointerException`）。設計書 4-8 の「第3章以降で足す」から。`errors-fixtures/null-pointer.java` を足し、JDK と teavm で例外の型が一致することを content-verify で確かめた

### 後回しにした問題（今の仕組みで検証できない）

- テスト関数（`mode: tests`、フェーズ2）を使う版
  - クラスを1から書かせる問題（`Hero` のフィールド・コンストラクタ・ゲッターを宣言する）。出力の比較だけだと、`main` で文字列を直接出しても通るため
  - `attack`・`isAlive`・`heal` を直接呼んで、相手と自分の HP を確かめる。いまは `main` の出力だけで見ている
  - `toString` の上書きを、`println` を通さずに `toString()` の戻り値で確かめる
  - record の `equals` を使った到着の判定（勇者の `Pos` が階段の `Pos` と `equals` か）を、いくつかの位置で確かめる
- 入力（`Scanner`、フェーズ2）を使う版
  - 戦闘ログ: 勇者と魔物の HP・攻撃を入力で受け取り、ケースを2〜3個（勝つ・負ける・1ターンで終わる）にする。`Scanner` は `main` の中で作る（`static` にしない）
- 配るファイル（`given/*.java`）を画面で見せられるようになったら
  - `Hero.java` を配り、学習者は `Main.java` だけを書く問題（ファイルを分ける、を手を動かして確かめる）

## フェーズ3（v1 の記録とデータの出し入れ）

- 実施: 2026-11-29（実装担当）
- 範囲: コードレビュー 1b の指摘の修正、v1 からの移行（失敗の帯・読み直し）、v1 のデータを JSON で書き出す（F-DATA-4）、エクスポート・インポート（v1・v2 形式）、旧記録の画面（記録のタブ）、設定（テーマ・タイルの大きさ・Java 実行環境・データ）、ナビ・ヘッダー、v1 の画面とロジックの削除、e2e の 3

### コードレビュー 1b の指摘

- 中は全部直した（M1〜M8）。画面のテストを足した（戻したあとの印・クリア後の失敗・フェンスつきの冒頭・生きた領域・フォーカスの移動・アンマウントで cancel）
  - M8: 画面を離れたら `runner.cancel()`。止めた実行は記録しない（`cancelled` で抜ける）
  - M4: e2e の教材は `.cache/e2e-generated` に作り、Vite の別名 `@content-generated`（`JQ_GENERATED_DIR`）で差し替える。`src/content/generated` は触らない
  - M5: `foldKeymap`（Ctrl+Shift+]、Mac は ⌘⌥]）と、エディタの帯の「畳んだ部分を全部開く」。操作の説明は runbar に足した
- 低で直したもの: L1〜L9、L12（並びを設計どおり テスト → 出力 → 差分 にした）、L13、L15、L16（見本の絵の `timeoutMs` を 3000 に）、L17
  - L9: 押してから結果までは「コンパイル OK ・ 結果まで 1.5 秒」。実行だけの時間しか無いときは「実行 0.7 秒」（設計 7-4 の文言から変えた）
- 低で直さなかったもの
  - L10（予想で間違えたら解説を見せたうえで答え直せる）: 利用者に確かめる項目。今のまま（**確認待ち**）
  - L11（rev が違う書きかけの知らせが毎回出る）: F-STEP-13 はフェーズ4a。そのときに決める
  - L14（`npm run dev` が `--open`）: 利用者の使い方を変えないため、そのまま。エージェントや CI は `BROWSER=none` を付けて、5179 以外のポートで動かす
- 画面の使いにくさ: ホームの「Java: 準備完了」をカードのすぐ下に移した。ほかの項目は M・L と同じ
- ホームのフォーカスのテストがたまに落ちる件: フォーカスは描いたあとの effect で移すので、見出しが出た直後はまだのことがある。`waitFor` で待つようにした

### 設計から変えたこと・決めたこと

| 設計                                                                      | 実装                                                                                                                                                  | 理由                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3-3: v1 の DB を v1 と同じスキーマ（`version(1).stores`）で開く           | スキーマを宣言せずに開く（Dexie の動的に開く）                                                                                                        | 宣言と実物が違うと Dexie が版を上げて作り直すことがあり、v1 に書き込みうるため。読むのは読み取りのトランザクションだけ。テストで v1 の DB へのトランザクションが全部 `readonly` で、中身と版が変わらないことを確かめた |
| 3-2: `Legacy.raw` は表示しない                                            | v1 の検査を通らなくても、raw から読める分（ログの内容・週のメモ・URL・チェック・バッジ）を旧記録に出す。「検査を通らない部分がありました」の注記つき  | 学習者が書いた文章は必ず読めるように（指示）                                                                                                                                                                           |
| v1 の週のメモの Markdown                                                  | HTML は消さずに文字のまま見せる（`Markdown` の `html="text"`）。教材は今までどおり消す                                                                | 消すと、HTML の後ろに書いた文まで消える（HTML ブロックは行の終わりまで続く）。文字のまま出せば実行はされない                                                                                                           |
| 旧記録の週                                                                | メモ・URL・チェック・状態・ログのどれかがある週だけ並べ、空の週は件数だけ                                                                             | seed のロードマップ（10週）が全部並ぶと読みにくい                                                                                                                                                                      |
| 3-3: テーマを `meta.settings` に移す                                      | v2 の設定がまだ無いときだけ移す                                                                                                                       | v2 で選んだテーマを、読み直しで上書きしないため                                                                                                                                                                        |
| 3-3: インポート（v2）で旧記録が空なら今の旧記録と `meta.migration` を残す | 今の `meta.migration` が無いときは、ファイルの `meta.migration` も入れない                                                                            | 開発サーバーの「not-found」を本番に持ち込むと、本番で v1 を読まなくなるため                                                                                                                                            |
| 設定「もう一度ダウンロード」                                              | 準備に失敗したときだけ押せる「もう一度ダウンロード」（ふだんは「今すぐ準備する」）。キャッシュを消して取り直すのはフェーズ5（PWA）                    | 取り直しは Service Worker のキャッシュと一緒に扱うため                                                                                                                                                                 |
| 設定: おみやげの見た目・アプリの更新・準備の手順・ライセンス              | 出していない                                                                                                                                          | フェーズ4b・5                                                                                                                                                                                                          |
| 記録「この記録」: 週ごとの学習時間                                        | 週ごとのクリアの数（`progress.clearedAt` から）                                                                                                       | 学習時間の記録（`sessions`）はフェーズ4b                                                                                                                                                                               |
| ナビ: 地図 作品 図鑑 記録 設定                                            | 地図・記録・設定。スマホ幅の下のバーは「ホーム」を足した4つ                                                                                           | 作品・図鑑はフェーズ4b。項目が少ない間は、下のバーからもホームへ戻れるように                                                                                                                                           |
| 移行に失敗した帯の「閉じる」                                              | zustand の `sessionStore`（再読み込みで戻る）                                                                                                         | ステップ画面は別の枠なので、画面の移動で忘れないように                                                                                                                                                                 |
| ファイルの置き場所                                                        | v2 の DB は `src/db/v2/` のまま（`src/db/database.ts` に戻していない）。v1 を読むものは `src/db/v1/`、v1 の型とバッジの名前は `src/domain/migration/` | 名前を戻すと差分が大きいだけで得るものが無いため                                                                                                                                                                       |
| 移行のトースト                                                            | 「旧記録を見る」のリンクつき（`#/journal?tab=legacy`）                                                                                                | 記録のタブを URL で開けるようにした                                                                                                                                                                                    |
| v1 のエクスポート・インポートのファイル名                                 | v2 は `java-study-tracker-v2-YYYY-MM-DD.json`、v1 の書き出しは `java-study-tracker-v1-YYYY-MM-DD.json`                                                | v1 のエクスポート（`java-study-tracker-YYYY-MM-DD.json`）と見分けるため                                                                                                                                                |

### 移行の fixture

- `tests/fixtures/v1/`: v1 のコード（`createInitialRoadmap`・`createInitialSettings`・`createBackup`）で、v1 を消す前に作った。`seed-only.json`（旧記録なし）、`with-records.json`（ログ3・メモ2・URL・チェック・バッジ2・テーマ dark）、`invalid.json`（分が 0 のログと、無い週を指すチェック項目。v1 の検査を通らない）
- 「v1 の DB が開けない」は、読み込みを差し替えて確かめる（`migrateFromV1(now, { read })`）
- e2e の 3 は、アプリを開く前に同じオリジン（`favicon.svg`）で v1 の DB（IndexedDB の版 10）を作る

### 消した v1 のファイル（設計書 2-2）

- 画面: `src/App.tsx`（とテスト2本）、`src/pages/*`（NotFoundPage を含む。v2 は `src/app/NotFound.tsx`）、`src/features/{dashboard,roadmap,week,timer,logs,stats,badges,editor,settings}/`（settings は v2 で作り直した）
- データ: `src/db/database.ts`（v1）、`src/db/seed.ts`、`src/db/repositories/*`、`src/db/services/*`、`src/data/{initialRoadmap,badges}.ts`、`src/types/index.ts`
- 計算: `src/lib/{streak,schedule,pace,progress,weekView,weekStatus,week,rail,heatmap,chart,stats,timer,badges,reorder,roadmapReset,logFilter,editorValidation,settingsValidation,backup,validation}.ts` とテスト
- そのほか: `src/stores/timerStore.ts`、`src/hooks/{useBadgeWatcher,useRoadmapData,useAppBootstrap,useTheme}.ts`（useTheme は v1 の設定を読むので、v2 の `useApplyTheme` に置きかえ）、`src/components/layout/*`（Toaster は `src/app/` へ移した）、`src/components/ui/{ProgressRing,PagePlaceholder}.tsx`、`tests/factories.ts`
- 依存: `recharts`・`react-is`（recharts のため）・`@fontsource/barlow-semi-condensed`
- 移したもの: v1 の Zod（`lib/backup.ts`・`lib/validation.ts`）→ `src/db/v1/v1Schema.ts`、v1 の型 → `src/domain/migration/v1Types.ts`、バッジの名前 → `src/domain/migration/v1Badges.ts`、Zod の誤りの日本語化 → `src/domain/backup/issues.ts`
- 残したもの: `lib/{date,format,theme}.ts`、`hooks/{useAutoSave,useNow,useToday}.ts`、`db/{persistence,themeCache}.ts`、`stores/toastStore.ts`、`components/ui/*`。`Modal`・`LoadingScreen`・`Toaster` は v2 の色に直した。ほかの UI 部品（Button・Card など）は v1 の色の名前のままで、v2 の画面では使っていない（フォローアップ: 使うときに直すか消す）

### 未確認のまま

- 本物の v1 の DB（利用者の Chrome の `localhost` のオリジン）での移行。公開の手順（13章 フェーズ6）の予行で確かめる
- スマホ幅の下のバーのドットのアイコンは仮の絵（8×8）

## 教材担当（第5章）

- 実施: 2026-11-29。説明カード4枚・小問12問（予想3・穴埋め3・修理2・実装3・絵1。02-requirements.md 7-2 のとおり）。すべて `reviewed: false`
- 部品（`course.yaml` の `parts`）: 1 魔物の親子／2 追ってくる魔物／3 形だけ決める／4 決まった道を巡回する／5 魔物を見分ける
- おかわり（`optional: true`）: `ch05.turn-right`・`ch05.action-log`
- 作品に飾る（`showcase`）: `ch05.monster-map`（第3章の迷路で、動かない・追ってくる・巡回する3体を3ターン動かす。`tiles: { S: slime, C: chaser, B: bat }`）
- 第4章の `Monster`（`name`・`mark`・`pos`）と `record Pos` をそのまま使い、部品1〜2は `next` に中身のある親、部品3からは `abstract` な親にした。向きの enum は全部の問題で `UP, RIGHT, DOWN, LEFT`（右回り）にそろえた
- sealed・`switch` の型のパターン・record のパターン・`instanceof` のパターン・enum の `switch`・`values`・`ordinal` は、teavm-javac と JDK で同じ出力になることを content-verify で確かめた。`ClassCastException` は、キャストの結果を使う書き方（`c.distance(hero)`・`c.speed`）で teavm でも出ることを確かめた

### errors.yaml に足したもの（第5章の修理2問に要る）

- `unimplemented-abstract`（No.16 書き忘れたメソッド。`is not abstract and does not override abstract method` / `はabstractでなく、…内のabstractメソッド…をオーバーライドしません`。javac 英・日と teavm で実測）と `class-cast`（No.17、`java.lang.ClassCastException`。設計書 4-8 の「第3章以降で足す」の `class-cast`）。`errors-fixtures/` に1本ずつ足した
- 穴埋め `ch05.on-map` も、ひな形のままだと `unimplemented-abstract` のコンパイルエラーになる（`implements` したのにメソッドが無い）。前書きの `expectError` に書いた

### 今の仕組みに合わせて変えたこと

- `Integer.compare` は、カードではなく実装 `ch05.chaser` の問題文で説明した（カードの例に入れると、その問題の答えが見えるため）
- 穴埋め `ch05.dir-step` のひな形は、コンパイルが通るように `default -> this;` を置き、それを書きかえさせる。`default` を消して1つだけ書くと「switch の式が全部の値をカバーしていない」のエラーになる（間違いの解答 `MissingLeft`）

### 後回しにした問題（今の仕組みで検証できない）

- テスト関数（`mode: tests`、フェーズ2）を使う版
  - `Chaser#next` を直接呼んで、いろいろな位置（左上・右下・x だけそろう・同じマス）で戻り値を確かめる。いまは `main` の出力だけで見ているので、答えの文字列をそのまま出しても通る
  - `Bat#next` を何十回も呼んで、`index` が回り続けることを確かめる
  - クラスを1から書かせる問題（`class Slime extends Monster` のコンストラクタと `next` を、ひな形なしで宣言する）
  - `describe(Action)` に、問題文に無い行動（`new Move(new Pos(0, 0))` など）を渡して確かめる
- 入力（`Scanner`、フェーズ2）を使う版
  - 巡回の道を `"RRLL"` のような入力で受け取り、`Dir` に直して巡回させる。ケースを2〜3個（道の長さ・向きが違う）にする。`Scanner` は `main` の中で作る
  - 勇者の位置を入力で受け取り、チェイサーの3ターンを出す（ケースを複数）
- 配るファイル（`given/*.java`）を画面で見せられるようになったら
  - `Monster.java`・`Pos.java` を配り、学習者は `Slime.java` などの子のクラスだけを書く（手元課題 p05 と同じ形）

## フェーズ4a（学びを助ける）

- 実施: 2026-12-02（実装担当）
- 範囲: 質問文を作る（10章）、問題を報告（10-3）、「手元で実行」（`JqCheck.java` の作成と貼り付けの判定、コンパイルエラーの読み取り。5-6）、非対応ブラウザの判定と案内（4-9。Hello の確かめを含む）、教材の更新時の知らせ（F-STEP-13）、コードレビュー 1b の L10・L11、e2e の 5

### コードレビュー 1b の残り

- L10（予想で間違えたら解説を見せたうえで答え直せる）: まとめ役の判断で「答え直しできる」に決めた（02-requirements.md 3章の「罪悪感を生まないための決まり」）。画面は今のまま。最初の答えも `attempts` に `wrong-answer` で残る（テストで確かめている）
- L11（rev が違う書きかけの知らせが毎回出る）: 「閉じる」を押したら、今の rev で書きかけを保存し直す。次に開いたときは出さない。閉じずに書き進めたときは古い rev のまま保存するので、次も出る

### 設計から変えたこと・決めたこと

| 設計                                                      | 実装                                                                                                                                                                                                              | 理由                                                                                                                                                     |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5-6: 1行目の `import module java.base;` は compact のとき | class の形でも置く。ハーネスの import は書かない。配るファイル・テストの import は1行目に集める                                                                                                                   | ハーネスは `java.io` などを使う。単独の import にすると、学習者のクラスと同じ名前のときにぶつかる（module の import は、同じファイルの型の宣言に負ける） |
| 5-6: 一番外の `public` を外す                             | 同じ長さの空白に置き換える（配るファイル・テスト・ハーネス。学習者のコードはそのまま）                                                                                                                            | 行と列を変えないため                                                                                                                                     |
| `JqCases.FILES`                                           | `JqCheck.java` だけ。判定の行の `error.line`（JqCheck.java の行）は、学習者の範囲なら −2、配るファイルならそのファイルの中の行、判定用のコードなら `null`                                                         | 1つのファイルなので、ファイル名では学習者のコードか見分けられない                                                                                        |
| 5-4: `done` の無い貼り付け                                | 記録しない。「最後まで動いた出力ではないようです」と出す                                                                                                                                                          | 手元には時間切れが無く、Ctrl+C で止めた出力と `System.exit` を見分けられない                                                                             |
| 4-7: 判定用のコードが名前を見つけられない                 | 日本語の JDK の文言（`シンボルを見つけられません`、`…のメソッド …は指定された型に適用できません`）も見る                                                                                                          | 手元の JDK は日本語で出す（手元で実測）                                                                                                                  |
| 4-9 の 2: Hello で確かめる                                | `teavmRunner` の最初の準備の中で Hello をコンパイル・実行する。出力が `hello` でない・実行で落ちる → `unsupported`。時間切れは決めない。コンパイラが動かないのは準備の失敗（`failed`）。結果は `meta.java` に残す | 準備の途中で `run` を呼んでも、動かないと分かれば `unsupported` を返す                                                                                   |
| 4-9: 次の起動                                             | 起動時は今までどおり WasmGC の判定だけで `meta.java` を書き、最初の準備でもう一度 Hello を確かめる                                                                                                                | `JavaRunner` は起動時に1つだけ作るため                                                                                                                   |
| 設定の「もう一度確かめる」                                | WasmGC だけ。Hello で非対応になっていたら「再読み込みしたあとの準備でもう一度行います」と出す                                                                                                                     | 同上                                                                                                                                                     |
| 4-9: 非対応のときの書く問題                               | 実行の帯の主ボタンを「手元で実行」に替える（⌘Enter も手元で実行を開く）。`runtime: local` の問題も同じ（これまではブラウザで動かしていた）。問題文の列の「手元で実行」は、主ボタンと重なるので出さない            | 6-2 の `runtime: local` は「ブラウザでは動かさない」                                                                                                     |
| 1-3: 質問文を作るの枠を光らせる                           | この画面を開いてから、失敗かエラー（ブラウザ・手元）が2回以上。光っている間は「行き詰まったら、質問文を作って聞いてみるのも手です。」を1行出す                                                                    | 前の日の記録までは数えない（責めないため）                                                                                                               |
| 10章: 質問文を作る場所                                    | 書く問題の問題文の列と、エラーの説明（7-7）。予想・説明カードには出さない                                                                                                                                         | 予想は答えたあとに解説と実際の出力が出る                                                                                                                 |
| 10-1: 問題                                                | 題名と `## 問題` の本文。コンパクトソースの注意は「今の学習段階」の次の行                                                                                                                                         |                                                                                                                                                          |
| 10-2: コピーできないとき                                  | Claude は開かず、質問文の欄を選んだ状態にして ⌘C を案内する                                                                                                                                                       | 何も貼れない Claude を開かないため                                                                                                                       |
| 10-3: 問題を報告                                          | 書く問題・予想・説明カードの問題文の列の下。題名は「教材: ID「題」」。本文の頭に「どこがおかしいか」の欄                                                                                                          | 何がおかしいかを利用者が書けるように                                                                                                                     |
| 手元の結果の表示                                          | 結果の列の上に「手元（JDK 25）で動かして貼った結果です」、実行の帯の右に「手元（JDK）の結果」。F-RUN-7 の注意と「手元の VS Code で動かしても…」は出さない。質問文の「環境」は JDK 25                              | どこで動いた結果かを分けるため                                                                                                                           |
| Modal                                                     | `size: 'wide'` を足した                                                                                                                                                                                           | 質問文とファイルの手順が 32rem では狭い                                                                                                                  |

### 分かったこと（実測。JDK 25.0.5）

- `java JqCheck.java`（ソースファイルのまま実行）で、compact と class（`public class Main`・`public record` の配るファイル・`JqProblemTests`）が1ファイルで動く（`scripts/lib/jqCheck.teavm.test.ts`）
- 手元の JDK は、何も指定しないと日本語で出す（`JqCheck.java:6: エラー: ';'がありません`、`エラー1個`、`エラー: コンパイルが失敗しました`）。`^` の列は文字の位置（全角も1文字）
- 例外のスタックトレース（`printUncaught`）には、判定用のクラスの行（`JqRun.runCase(JqCheck.java:259)` など）も出る。画面は判定の行の `error.line` だけを使う

### 未確認のまま

- Hello の確かめで `unsupported` になる本物のブラウザ（WasmGC はあるが動かない）では見ていない。偽の Worker でだけ確かめた
- Windows の JDK の出力（パスの区切りの `\` は読むようにした）
- GitHub の Issue の URL の長さの上限（設計どおり本文 6,000文字で切る）

## 教材担当（後回しの問題）

- 実施: 2026-11-29。第1〜5章で「仕組みがまだ無い」と後回しにした問題のうち、6問（カード1枚・小問5問）を作った。すべて `reviewed: false`
- 量: 02-requirements.md 7-2 の数を大きく超えないように、第1章は要件どおりの1問（＋カード1枚）、第2〜5章は1章に1問だけ、おかわり（`optional: true`）で足した。近道ルートの量は第1章の1問ぶんしか増えない
- 部品の大きさ（設計書 6-5 の「2〜4ステップ」）を超えないように、空きのある部品に置いた。既存の問題の中身・並び順は変えていない
- 技カード `scanner`（第1章）を `concepts.yaml` の第1章の最後に足し、`npm run content:lock` で ids.lock に足した（増えたのはこの1行だけ）

### 作ったもの

| ID                 | 種類      | 部品 | order | 必修か   | 判定                    | 中身                                                                                                                       |
| ------------------ | --------- | ---- | ----- | -------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `ch01.scanner`     | card      | 5    | 160   | —        | —                       | `new Scanner(System.in)`・`nextLine`・`nextInt`・`next`、手元の `import`。次の read-attack が章で最初に Scanner を使う位置 |
| `ch01.read-attack` | implement | 5    | 170   | 必修     | 出力（入力のケース3つ） | 名前と攻撃・守りを読み、`Math.max` のダメージと残り HP を `printf` で出す。02-requirements.md 7-3 の「入力を受けて表示」   |
| `ch02.room-size`   | draw      | 5    | 145   | おかわり | 出力（入力のケース2つ） | 幅・高さを入力で受け、壁と扉の条件を `h - 1`・`w - 1`・`w / 2` に直す（room-door の続き）                                  |
| `ch03.count-walls` | implement | 3    | 105   | おかわり | テスト関数（5件）       | `int countWalls(char[] row)` を1から宣言する。fix-missing-return の `main` の数え方をメソッドに分ける                      |
| `ch04.chest-class` | implement | 2    | 65    | おかわり | テスト関数（6件）       | `Chest`（フィールド・コンストラクタ・`String label()`）を1から書く。2つ作っても別々であることも確かめる                    |
| `ch05.golem-class` | implement | 3    | 85    | おかわり | テスト関数（6件）       | `abstract` な `Monster` を受けつぐ `Golem` を1から書く（`super(...)`・`@Override`）                                        |

- 第1章のカードは5枚になった（要件は4枚）。`ch01.printf`（レビュー済み）にまとめると既存の中身を大きく変えるので、別のカードにした
- ひな形のままだとコンパイルエラーになる3問（count-walls・chest-class・golem-class）は、`expectError: compile cannot-find-symbol`。`main` が学習者のこれから書く名前を使うので、chest-class・golem-class は前書きの `allowExtra` に理由を書いた（第5章のカードと同じ扱い）
- テスト関数の問題は `mode: tests`（出力のケースなし）。`main` も動くので、「そのまま実行」で結果を見られる

### 作らなかったもの

| 章  | 後回しの一覧の問題                              | 理由                                                                                                                              |
| --- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 2   | 勝敗判定を入力で                                | battle-result（5戦を1回で通す）と判定の中身が同じ。入力の練習は room-size で足した                                                |
| 3   | 移動の入力で歩いて、移動後のマップを描く        | after-walk・walked-path と中身が同じで、手元課題 p03 の段階2そのもの。第3章は count-walls を足したので量も増やさない              |
| 3   | `canMove` をテスト関数で直接確かめる            | can-move・map-edge と学習者の書く中身が同じ（判定が強くなるだけ）。既存の問題をテスト関数に変えるのは中身の変更になるので、しない |
| 3   | `walkedPath`・`goalStep` の戻り値をテスト関数で | 同上（walked-path・goal-check と重複）                                                                                            |
| 4   | `attack`・`isAlive`・`heal` をテスト関数で      | attack-method・battle-log・heal-cap と重複。クラスを1から書く問題は chest-class で足した                                          |
| 4   | `toString()` の戻り値をテスト関数で             | to-string と重複。`println` を通しても通さなくても、学ぶことは同じ                                                                |
| 4   | record の `equals` で到着を判定                 | same-pos・record-equals と重複。第4章の部品はどれも4ステップか空きが小さく、足すと部品が大きくなる                                |
| 4   | 戦闘ログを入力で（勝つ・負ける・1ターン）       | battle-log と重複し、手元課題 p04 の段階3そのもの                                                                                 |
| 4   | `Hero.java` を配る（`given`）                   | 画面に配るファイルの読み取り専用のタブがまだ無い（`src/features` に given の表示が無い）。今の仕組みでは作れない                  |
| 5   | `Chaser#next` をテスト関数で                    | chaser・chaser-steps と重複（判定が強くなるだけ）                                                                                 |
| 5   | `Bat#next` を何十回も呼ぶ                       | patrol と重複                                                                                                                     |
| 5   | `class Slime extends Monster` を1から           | `Slime` は fix-missing-method のひな形とカードにそのまま出ていて、写すだけになる。同じ形を `Golem` に替えて golem-class で作った  |
| 5   | `describe(Action)` に問題文に無い行動を渡す     | action-log（おかわり）と重複。教育的な価値が小さい                                                                                |
| 5   | 巡回の道を入力で受けて `Dir` に直す             | 置ける部品（4）がもう4ステップ。第5章は golem-class を足したので、量も増やさない。手元課題 p05 で扱える                           |
| 5   | 勇者の位置を入力で受け、チェイサーの3ターン     | chaser-steps と重複。書くのは入力を読む2行だけになる                                                                              |
| 5   | `Monster.java`・`Pos.java` を配る（`given`）    | 上の `Hero.java` と同じ（読み取り専用のタブが無い）                                                                               |

### 確かめたこと

- `npm run content:verify -- --only <ID>` で6問とも OK（JDK・teavm）。入力のケースは、ケースごとに違う出力になる（`--update` で作った `expected` を見た）
- 間違いの解答の落ち方: 入力の順番を逆にする（`test`）、読む回数が多い（`NoSuchElementException`）、数を直接書く（`test`）、`void` にして `println`（`compile`）、`this.` を忘れる（`test`）、`super(...)` を忘れる（`compile`）、`next` を書き忘れる（`compile unimplemented-abstract`）など

## 教材担当（第6章）

- 実施: 2026-11-29。説明カード4枚・小問12問（予想3・穴埋め3・修理2・実装3・絵1。02-requirements.md 7-2 のとおり）。すべて `reviewed: false`
- 部品（`course.yaml` の `parts`）: 1 持ち物を並べる／2 種類ごとに数える／3 魔物図鑑／4 同じアイテムとは／5 階段までの近道
- おかわり（`optional: true`）: `ch06.step-count`・`ch06.shortest-path`（どちらも ArrayDeque の最短経路。部品5がまるごとおかわり）
- 作品に飾る（`showcase`）: `ch06.monster-dex`（魔物図鑑）・`ch06.shortest-path`（11×7 の迷路で、近道に松明）
- 第6章は第4・5章と同じく `source: class`。コンパクトソースでないので、`java.util` の型はファイルの先頭で1つずつ `import` する（カード `ch06.lists` で説明）。ひな形には、答えと別解に要る `import` を先に書いた

### 今の仕組みに合わせて変えたこと

- `HashMap`・`HashSet`・`Map.of`・`Set.of` は使っていない（ブラウザと JDK で順番が違う）。表示する Map・Set は `TreeMap`・`TreeSet`・`LinkedHashMap`。カードの文で「この章では使わない」とだけ書いた
- `TreeMap`・`TreeSet` の順番が問題になる予想（map-order）とカードは、カタカナの魔物の名前にした（文字の番号の順が、だいたい五十音順になる）。漢字のアイテム（薬・金貨・鍵）を `TreeMap` で数える問題は、できあがりの出力を問題文に出している
- `Map#merge` は使っていない（`Integer::sum` かラムダが要り、第8章まで使えない）。数えるのは `getOrDefault` と `put`
- テスト関数を初めて使った: bag-list（`checkOutput` で別の持ち物）・fix-equals（`equals` と `hashCode` を直接呼ぶ）・step-count（別の迷路で `distances`）。`hashCode` は表示せず、`Objects.hashCode(a) == Objects.hashCode(b)` を `check` で比べる（`.hashCode()` は禁止の書き方に当たるため）
- 入力（Scanner）を初めて使った: count-items・dex-check・monster-dex。どれもケース2つで、入力は1行を `split(" ")` で分ける（`hasNext` は使ってよい API に無いため）
- Tests.java の型は `java.util.List.of` のように完全な名前で書いた（`import` を書かない。手元の1ファイル `JqCheck.java` にまとめたときに、ファイルの途中の `import` にならないように）
- shortest-path のひな形は `if (false)` で、そのままでも止まる（階段のマスに松明を置くだけ）。戻り道を `while` で書くと、ひな形のままで時間切れになるため、`step` を減らす `for` にした

### ids.lock

- 第6章の concept 9件が ids.lock に無いので、`content:build`（`npm test`・`typecheck` の前にも動く）が落ちる。concept には `reviewed` が無く、足したときから公開済みとして扱われる。`npm run content:lock` が要る（この担当の環境では実行できなかった）

### 後回しにした問題

- `Map#merge`（第8章でラムダ・メソッド参照を習ったあと）
- `Collections.sort` を書く問題は無い（カードの例だけ）。手元課題 p06 の段階2・3（`TreeMap` で数える、`TreeSet` の図鑑）で使う候補
- `ArrayDeque` はカードでなく、おかわりの step-count の問題文で説明した（カードは章に4枚まで）

## フェーズ4b（報酬と見通し）

- 実施: 2026-12-05（実装担当）
- 範囲: レベル（「次まで ◯ステップ」）、技カード（銅。過去のクリアから埋める）、エラー図鑑の画面と発見カード、おかえりの宝箱と易しい解き直し（`meta.welcome`）、おみやげ（タイルの見た目の替え）、今週は休む、完走見込み（ホームの「ペース」）、学習時間の自動記録と記録の画面、作品、ホームの残り（05-visual-design.md 5-1）、ナビに作品・図鑑
- 画面はヘッドレス Chrome で、ライト・ダーク、幅 1366・1280・700（宝箱）・390 を撮ってモック（home・welcome-back・problem-error）と比べた

### 設計から変えたこと・決めたこと

| 設計                                              | 実装                                                                                                                                                                                                     | 理由                                                                                                                                      |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `course.json` のステップの要約（`StepSummary`）   | `concepts` と `showcase` を足した（content-build）                                                                                                                                                       | 技カードを過去のクリアから埋めるのと、作品の一覧に、章ごとの JSON を全部読まずに済ませるため。教材の中身・判定は変えていない              |
| 9-7: `R` は「必須ステップ（おかわりは含めない）」 | 最初の見込みは、おかわりを含めた残りで計算し、2/28 を超えたらおかわりを除いて計算し直す                                                                                                                  | 書いてあるとおりだと、計算し直しても同じ値になり、「おかわりを後回しにすると」の文が意味を持たない。「次の1ステップ」はおかわりも順に出す |
| 9-7: `k` はクリア済みステップ全部                 | `activeSeconds` が 0 のクリア（学習時間の記録を始める前のクリア）は数えない                                                                                                                              | フェーズ1〜4a のクリアは時間が 0 なので、k が下限の 0.7 に張りつく                                                                        |
| 9-7: `P` は `meta.app.createdAt` の週以降         | `createdAt` の週と、最初の学習時間の記録の週の遅いほう以降                                                                                                                                               | 記録を始める前の週を 0 分と数えると、見込みが大きくずれる                                                                                 |
| 9-7: 表示                                         | 見込みの文の下に、本線の目安のうち終えた割合の帯（`moss`、数字つき）を足した。日付の目盛りは出さない                                                                                                     | モックの帯。期限と並べると「遅れ」に読めるので、終えた割合だけにした                                                                      |
| 9-7: 手元課題の段階の `minutes`                   | 今は空（`projectStages: []`）                                                                                                                                                                            | 手元課題はフェーズ5。`forecast` は段階を受け取れる                                                                                        |
| F-HOME-3: 30分以上は手元課題                      | 手元課題が無いので「手元課題はまだ準備中です。このステップから…」と出す                                                                                                                                  | 同上（フェーズ5で差し替える）                                                                                                             |
| 1-3: 記録は「1分以上の週と休みの週だけ」          | クリアがある週も並べる（学習時間は 0 分と出す）                                                                                                                                                          | 記録を始める前に学んだ週が消えないように                                                                                                  |
| 9-5: 易しい解き直しの選び方                       | 最後にクリアした章の easy のうち、一番前にクリアしたもの                                                                                                                                                 | 同じ章に複数あるときの決まりが無かった。前にやったものほど解き直しの意味がある                                                            |
| 9-5: 宝箱を「開ける」とき                         | 帯の［開ける］でモーダルを出すだけ。「1問だけやる」（解き直しが無ければ「受け取る」）で `chests` に書き、おみやげを付ける。「宝箱はあとで開ける」なら何も変えない                                        | 「あとで開ける」で宝箱が残る決まり（9-5）と合わせるため                                                                                   |
| 9-5: 宝箱を開けたあと、解き直しが残っているとき   | ホームの帯を「おかえり。ウォームアップの1問があります［やってみる］」に替える                                                                                                                            | 「次に宝箱の帯から開ける」の帯が、宝箱が無くても要る                                                                                      |
| 9-5: 解き直しの画面                               | `#/step/<id>?review=1`。上に「ウォームアップ … ［飛ばす］」。書きかけを使わず、保存もしない。正解・クリアで `pendingReview = false`、主ボタンは「ホームへ（次の1ステップ）」                             | 下書きを上書きしないため                                                                                                                  |
| F-HOME-6: 「解き直しを1問」                       | 9-5 と同じ選び方の1問を `?review=1` で開く                                                                                                                                                               | 解き直し（F-REV-1）は後続なので                                                                                                           |
| 9-5: 宝箱の見た目                                 | 16×16 の宝箱を 128px。等級（木・銀・金）は色だけ。部屋はタイル 32px（13×7）。空いた日数は出さない                                                                                                        |                                                                                                                                           |
| 6-5: おみやげの sprite（`sprites.svg`）           | `tileTable.ts` の `SKIN_SPRITES`（floor-moss・wall-brick）。選んだタイルは `TileSprites` が symbol を差し替えるので、どの画面のタイルも替わる。見本用に `#skin-<sprite>` も定義                          | 既存のタイルと同じく、ドットの表から作るほうが確かめやすい（コントラストの検査にも足した）                                                |
| 9-2: レベルの点                                   | `progress.points` の合計。今のコースに無いステップの点も数える                                                                                                                                           | レベルは減らない（F-LV-1）                                                                                                                |
| 9-2: 「Lv 4 → 5」                                 | `recordAttempt`・`markCleared` が「この記録で初めてクリアになったか」（`firstClear`）を返す。初めてのクリアのときだけ、そのステップの点を引いた合計と比べる                                              | 時刻の比較だと、同じ時刻の2回目の実行でも初めてと判定してしまう                                                                           |
| 7-9: レベル表示                                   | ホームなどの上の帯とステップ画面の帯の右端。ステップ画面は「次まで」を省く（幅が足りない）。目盛りは今のレベルの中で進んだ割合                                                                           |                                                                                                                                           |
| 7-10: 図鑑の横の数                                | 技カードの枚数＋発見したエラーの数（読み上げない。リンクの名前は「図鑑」のまま）                                                                                                                         | 数の中身が決まっていなかった                                                                                                              |
| 7-7: エラーごとのドット絵                         | 共通のルーンの印（8×8）                                                                                                                                                                                  | エラーごとの絵は教材の作業になるので後回し                                                                                                |
| 7-7: 英語の名前                                   | `errors.yaml` に無いので、`javacEn` の最初の正規表現から作る（`variable … might not have been initialized`）。実行時は例外の短い型名、時間切れは `time limit exceeded`                                   |                                                                                                                                           |
| 9-8: 学習時間                                     | `useStudyClock`（起動後の `AppShell`）。最後に数えてから30分以上たったら新しいセッション（画面が隠れた場合を含む）。キー・ポインター・入力を操作とみなす。開いているステップは `sessionStore.openStepId` | 再読み込みの直前の30秒未満は書けないことがある（`pagehide` で書くが、終わる前に閉じることがある）                                         |
| 9-8: `meta.app.lastActiveAt`                      | 起動時だけ更新（今までどおり）                                                                                                                                                                           | 開いたまま7日たった場合は宝箱が出ない（再読み込みで出る）                                                                                 |
| 作品: 記録を始める前のクリア                      | `showcase` が無いので「記録を始める前にクリアしました。もう一度テストを通すと、ここに飾られます」。`showcase` は初めて通したときだけ書き、上書きしない                                                   | フェーズ1〜4a は出力を残していない                                                                                                        |
| Modal                                             | `size: 'xl'`（1100px）を足した                                                                                                                                                                           | 宝箱のモーダルは2列                                                                                                                       |
| 見本の教材（`tests/content-fixtures/good`）       | `sample-predict` に `easy: true`、`sample-draw` に `showcase: true` を足した（ids.lock は変わらない）                                                                                                    | 画面のテストで解き直しと作品を確かめるため                                                                                                |

### 未確認のまま

- 本物の利用者のデータ（フェーズ1からの記録）で、起動時に技カードが埋まり、レベルが出ることは、見本のデータでだけ確かめた
- PWA とタブを同時に開いたときの二重の数え（設計どおり防いでいない）
- 宝箱の部屋と光の筋の見た目は、ヘッドレス Chrome でだけ見た（動きは `prefers-reduced-motion` で止まる）

## フェーズ5（手元課題と PWA）

- 実施: 2026-12-06（実装担当）
- 範囲: workspace-build（作業フォルダの zip）、`Check.java`、クリアコード、出力の貼り付け、手元課題の画面、準備の手順、ライセンス画面、p00 をコースの並びに入れる、持ち時間「30分以上」と見込みに手元課題の段階（フェーズ4b の残り）、PWA（11章）、インストールのカード、CI の `workspace:verify`、e2e の 4、手元課題 p00〜p02 の中身（`reviewed: false`）
- **ハーネス（`java/harness/`）と JqCheck（`src/domain/java/jqCheckFile.ts`）は変えていない**。`Check.java` は新しい `java/workspace/Check.java`。`generateJqCases`（`src/domain/java/harness.ts`）は読むだけで使った
- 手元で確かめたこと（JDK 25.0.5）: zip を展開し、章のフォルダで `java Check.java`（`.vscode/tasks.json` の既定のビルドタスクと同じコマンド・cwd）を動かした。ひな形 → 段階1 FAIL、模範解答 → 全段階 PASS と正しいクリアコード、コンパイルエラー（日本語の文言）・例外（型と行）・無限ループ（20秒で止まる）・`public class` の形・`import` あり、の表示を見た。1回 約0.9秒
- 画面はヘッドレス Chromium で、手元課題（p00・p02、ライト・ダーク・幅 390）、準備の手順、ライセンス、地図、設定を撮って見た。`Page.getInstallabilityErrors` は 0 件（インストールできる）

### 設計から変えたこと・決めたこと

| 設計                                                         | 実装                                                                                                                                                                                                                                                          | 理由                                                                                                                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5-5・6-7: `Check.java` が子プロセスで `java JqRun.java`      | `Check.java` の中で `javax.tools`（`ToolProvider.getSystemJavaCompiler()`）でコンパイルし、判定は子プロセスの `java -cp out JqRun`（標準出力・標準エラーはファイル、20秒で止める）                                                                            | ソースファイルのまま実行（複数ファイル）は、ほかのクラスをファイル名で探すため、包んだファイルの名前を選べない。コンパイルエラーの行とファイル名を自分で出せる            |
| 6-7: `JqCases.java` は `Check.java` の中の文字列から書き出す | `.jq/JqCases.java` として zip に入れる。`.jq/JqEntry.java` も workspace-build が作る（main の形はリフレクションでその場で調べて呼ぶ）。全部の段階が `tests` なら「そのまま実行」はしない                                                                      | 文字列の中の Java の文字列という二重のエスケープを避けるため。手元では学習者のコードが変わるので、引数の有無を前もって決められない                                        |
| 4-5: コンパクトソースは `final class Main` で包む            | 手元課題ではファイル名のクラス（`Room.java` → `final class Room`）で包む。一番外に `class <ファイル名>` があれば包まない                                                                                                                                      | ファイルが複数あり、Tests.java から `new Floor().main()` のように呼ぶため。`public class Room` の形で書いても動くように                                                   |
| 6-6: 段階はひとつの `mainFile` を書き足していく              | 段階ごとに書くファイルを `file`（前書きの段階の項目。無ければ `mainFile`）で指定できるようにした。p01・p02 は段階ごとに別のファイル、判定は `mode: tests` の `checkOutput` で、入力を変えて各ファイルの `main` を動かす                                       | 出力の比較は完全一致なので、1つのプログラムで段階1（床だけ）と段階2（壁で囲む）の両方の期待に合わせられない。第0〜2章はメソッドの宣言を使わない（02-requirements.md 8-2） |
| 6-8: `course.yaml` の `project` は projects/ に必要          | まだ作っていない課題（p03〜p09）を書いてよい。作った課題は、その章の `project` と一致すること                                                                                                                                                                 | 課題は章ごとに後から作る。未公開の章の `plannedMinutes` と同じ扱い                                                                                                        |
| 6-9: 手元課題の検証は content-verify                         | `npm run workspace:verify`（CI の content ジョブ）。課題の `expected/*.txt` は `workspace:verify -- --update`（模範解答を JDK で動かす）                                                                                                                      | content-verify は並行の担当が直しているので、別のスクリプトにした。手元課題は JDK だけで動かす                                                                            |
| 6-10: 手元課題の starter・solution の使ってよい文法の検査    | まだ入れていない                                                                                                                                                                                                                                              | 範囲を絞った（残り）                                                                                                                                                      |
| 6-7: 作業フォルダの `.vscode/`                               | 全体の `.vscode/`（cwd は `${fileDirname}`）に加え、章のフォルダにも `.vscode/`（cwd は `${workspaceFolder}`）を入れる。`.jq/` は `files.exclude` で隠す。案内は「章のフォルダを開く」（`code ~/java-quest/ch02`）                                            | 15-2 の「Java 拡張が章ごとの同じ名前のクラスを重複エラーにするか」を確かめられないので、確かめなくても困らない開き方にした                                                |
| 6-7: 出力の形                                                | 1行目の `JQ-CHECK` の次に、output の段階があれば `--- Room.java の出力 ---` で「そのまま実行」の出力を出す。失敗の期待・実際が複数行なら行ごとに字下げ。時間切れ・出力の上限・途中で止まった、を最初の FAIL の下に出す。最後に「アプリに貼ってください」の1行 | ターミナルで読みやすくするため。アプリは `JQ-CHECK`・`[n/N] … PASS/FAIL`・`JQ-COMPILE`・`クリアコード:` の行だけを読む                                                    |
| 3-2: コースの並び                                            | `course.json` に手元課題の要約 `projects`（段階の ID・題・目安・ファイル）を足した。p00（第0章の課題）の段階は `courseSteps` が第0章の最後に足す（`type: 'project'`）。`chNN.json` には入れない                                                               | 地図・レベル・見込みが同じ並びを使えるように。ステップの画面は `#/step/p00.setup` を手元課題の画面に移す                                                                  |
| 9-1: 30分以上                                                | 前の章の課題の残りを先に、無ければ今の章。p00 は除く（コースの並びにあるため）。「手元課題を開く」のボタンを出す                                                                                                                                              | 習い終えた章の課題から片づけるほうが自然                                                                                                                                  |
| 9-2: レベル                                                  | 段階は10点。「次まで ◯ステップ」は段階を数えない（設計どおり）                                                                                                                                                                                                |                                                                                                                                                                           |
| 9-7: `R` の手元課題                                          | 公開済みの課題の段階だけ足す。公開済みのステップがあり課題が未公開の章は、課題の分が入らない                                                                                                                                                                  | 章の `plannedMinutes` は、ステップが1つでも公開されると使わないため（小さなずれとして残す）                                                                               |
| 9-8・F-PROJ-3: 貼ったときの記録                              | 段階1〜passed を初めてならクリア（試行 `pass`・`where: 'local'`）、次の段階に失敗の試行（コンパイルエラーは `compile-error`）。時間は `kind: 'local'` のセッション（貼る前の最初の未クリアの段階）と、その段階の `activeSeconds`。`localStartedAt` は消す     | 1回の貼り付けで複数の段階が進むことがあるため                                                                                                                             |
| 9-4: 手元課題のコンパイルエラー                              | `JQ-COMPILE` の文言で図鑑を判定し、発見を記録する（抜粋のコードは無い）                                                                                                                                                                                       | 課題 ID が出力にあるので、どの段階のエラーか分かる                                                                                                                        |
| 6-7: 質問文                                                  | 手元課題の画面の「質問文を作る」。コードは VS Code から貼ってもらう欄を置いた（`src/domain/project/askProject.ts`。小問の `askText.ts` は変えていない）                                                                                                       | コードは手元にしか無い                                                                                                                                                    |
| 11-1: `runtimeCaching` の `urlPattern`                       | 関数ではなく正規表現。`java/manifest.json` は別のキャッシュで NetworkFirst。teavm の CacheFirst に `matchOptions: { ignoreVary: true }`                                                                                                                       | 関数は SW に文字として書き出され、外の変数を使えない。manifest.json は版のフォルダの外にある。`Vary: Origin` の付いた JS が照合できなかった（ERRORS.md）                  |
| 11-1: アイコン                                               | `scripts/make-icons.ts` が松明のタイルから PNG（192・512・maskable 512）を作る。出力はコミット                                                                                                                                                                | 絵を増やさないため                                                                                                                                                        |
| 11-3: 更新                                                   | 画面の上の中央に「更新があります［更新する］」（ステップ画面にも出す）。押すと `jq:flush-drafts` を出して書きかけの保存待ちを書き、0.4秒待ってから `updateServiceWorker(true)`                                                                                | ステップ画面にはヘッダーのナビが無い                                                                                                                                      |
| 4-10: 先読みは SW の管理を待つ                               | ホームの先読みだけ、管理下になるまで最大8秒待つ（本番のビルドだけ）                                                                                                                                                                                           |                                                                                                                                                                           |
| 11-2: 「オフライン用に保存済み」                             | 設定の Java 実行環境に出す。保存前のあいだは3秒ごとに確かめ直す。「保存し直す」はキャッシュを消して再読み込み                                                                                                                                                 | 取得が終わってから書き込みが終わるまで少しかかる                                                                                                                          |
| F-SET-3: ライセンス                                          | 表（teavm-javac・TeaVM・OpenJDK の javac・フォント）と、配布物と同じフォルダの `THIRD_PARTY_NOTICES.md`・`SOURCE.md` を読んで出す（読めなければリンク）                                                                                                       | 告知を1か所だけに持つため                                                                                                                                                 |
| F-SETUP-1: インストールのカード                              | ホームで、クリアが3つ以上・Chrome・アプリとして開いていない・閉じていない、のときに出す。閉じたら `meta.onboarding.installCardDismissedAt`                                                                                                                    |                                                                                                                                                                           |
| 12-3: `npm run build` に workspace:build                     | `build` と `predev` で動かす。zip に入るのは `reviewed: true` の課題だけ（開発で未レビューも入れるなら `npm run workspace:build -- --all`）                                                                                                                   | 公開するものだけ配る                                                                                                                                                      |

### 未確認のまま

- VS Code の画面（Problems・Java 拡張の重複エラー）。タスクは `java` コマンドで同じものを動かしただけ
- 本物の Chrome でのインストールと Dock（ヘッドレスでインストールの条件だけ確かめた）。GitHub Pages での配信
- `registerType: 'prompt'` と `clientsClaim` での更新の流れ（14章の「更新で書きかけが消えない」の e2e は作っていない）
- macOS の Finder で zip を展開したときの名前・権限（`unzip` でだけ確かめた）
- 手元課題 p00〜p02 はレビュー前（`reviewed: false`）なので、本番と `npm run dev` の画面にはまだ出ない

## レビュー 2〜4a の対応

- 実施: 2026-12-02〜05（実装担当）。対象: コードレビュー 2〜4a（高1・中9・低15・画面の使いにくさ7。レビューの記録のファイルはリポジトリに残っていない）
- 高・中は全部直した。低と画面の使いにくさは、L-1・L-10 のほかは直した（下の「直さなかったもの」）
- 既存の教材の中身は変えていない。判定の形式の変更で機械的に変えたものも無い

### H-1（そのまま実行のあとの static）: 設計の前提ごと改めた

| 設計（前の版）                                                               | 実装（今）                                                                                                                                                                                    | 理由                                                                                                                                       |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 5-3 ケースは同じ実行の中で続けて動かす。static を使わせる問題はケースを1つに | 判定を「単位」（そのまま実行・ケース1件・段階ごとのテスト関数）に分け、単位ごとに状態を新しくする（設計書 5-3 を書き直した）                                                                  | 段階0が必ず先に動くので、ケース1つでも static が持ち越された。正しいコードがブラウザ・手元・CI のどこでも落ちていた                        |
| （無し）                                                                     | ブラウザ・CI の teavm: `runUnits`（`src/runtime/java/core/run.ts`）が単位ごとに Wasm のインスタンスを作り直し、`main(["--unit", 番号, carry])` を呼ぶ。コンパイルは1回                        | TeaVM にはクラスローダーが無い。インスタンスを作り直せば static も代わりの Scanner も初めから                                              |
| （無し）                                                                     | JDK（content-verify・手元の JqCheck.java）: `java/harness-jdk/JqIsolate.java` が単位ごとに新しいクラスローダー（親に先に聞かない）で JDK 以外のクラスを読み直し、その中の `JqRun.unit` を呼ぶ | 手元は `java JqCheck.java` の1プロセスで完結させたい。「ソースファイルのまま実行」でもクラスのバイト列を読めることを JDK 25.0.5 で確かめた |
| 5-4 判定の行                                                                 | `{"t":"unit","k":番号,"carry":"…"}` を足した。carry は「段階の通った数,段階の数,全体の通った数,全体の数」。最後の単位が `stage`・`done` を出す                                                | stage・done を Java が出す形はそのまま（TS は数を足さない）。読む側は `unit` を使わない                                                    |
| 4-4 出力の上限は、そのまま実行と全部のケースの合計                           | 単位ごとに数える（`JqCapture` は単位ごとに読み直されるので自然にそうなる。run.worker の二重の守りも単位ごと）                                                                                 | ブラウザと JDK で数え方をそろえるため。content/README.md の「行数 ×（ケースの数＋1）」の決まりは「1回が 2,000 行まで」に緩めた             |
| 4-4 時間切れ                                                                 | 全部の単位で1つのまま（最初の単位の `started` から）。作り直しの時間も入るが、実測で単位あたり数 ms（3単位で 10〜14ms）                                                                       | 測り方を変えずに済む                                                                                                                       |
| 02-requirements.md 8-3・prohibited.ts の `static-state`                      | 規則を消した（F-RUN-7 の注意も出ない）。content/README.md の「static はケース1つ」の行も消した。02-requirements.md は直していない                                                             | static を書いた正しいコードが通るようになったので、禁止する理由が無い。要件書の 8-3 の扱いはまとめ役の確認待ち                             |

- 学習者の `System.exit`・出力の上限・例外で落ちた単位は `unit` を出さないので、そこで止まる（次の単位は動かさない。結果は前と同じ `exited-early`・`output-limit`・`crash`）
- Node の teavm（content-verify・test:teavm）は、teavm が `System.exit` で `process.exit` を呼ぶ。単位のときは本当には終わらず `TeaVMExitError` を投げて Wasm だけを止める（`scripts/lib/teavm-node-worker.ts`）。`try { System.exit(3); } catch (Throwable t)` でも捕まらないことを JDK・teavm で確かめた
- 共通テストデータ `java/test-vectors/state.json`（static なフィールド・static な Scanner・static final のリスト・compact の static・そのまま実行のあとのテスト関数）。content-verify の項目「test-vectors state.json」が JDK・teavm・手元の JqCheck.java（JDK のソースファイルのまま実行）の全部で全部の松明がともることを確かめる。JqIsolate をクラスローダーなしにすると全部落ちることも確かめた
- `JqCases` に `HAS_TESTS`（単位の数を決める）と `CODE`（L-11）を足した
- M-9 は H-1 を判定の側で直したので不要（static の注意そのものが無くなった）

### 設計から変えたこと・決めたこと（H-1 以外）

| 指摘                   | 実装                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 理由・メモ                                                                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M-1                    | `extractImports` が元の位置を返し、`JqCheckFile.learnerImports` に1行目の列の範囲と元の行・列を持つ。1行目のエラーは列から学習者の import に戻す                                                                                                                                                                                                                                                                                                                                                                                                                                  | 行へ移動できる学習者のエラーになる                                                                                                                                                                 |
| M-2                    | 貼られた出力が、1行目の学習者の import の外のエラー・`class file has wrong version`・`Could not find or load main class JqCheck.java` なら `old-jdk`（「JDK 25 より古い Java で動かしたようです。java -version で…」）。手順に `java -version` を足した                                                                                                                                                                                                                                                                                                                           | `preview`・`--release` の文言は見ない（JDK 25 でも学習者のプレビュー機能で出るため）。JDK 21〜24 で本当にこの形になるかは**確かめていない**（手元に無い）。1行目のエラーなら版によらず当たる       |
| M-3                    | v1 のファイルを読み込んだら `meta.migration` を `done`（`hasLegacy` は中身から）にする。自動の読み直し（`force: false`）は `legacy.source === 'json'` があれば書かず `done` にする                                                                                                                                                                                                                                                                                                                                                                                                |                                                                                                                                                                                                    |
| M-4                    | 本文の上限をエンコードしたあとの長さ（6,000）で見て、コードポイントの途中で切らない（`encodedPrefix`）。`report` 全体を try/catch                                                                                                                                                                                                                                                                                                                                                                                                                                                 | GitHub の上限は**確かめていない**（前と同じ 6,000 を、エンコード後の長さとして使う。日本語は約 660字）                                                                                             |
| M-5                    | `%g`・`%a`、例外を文字にする書き方（`e.toString()`・`String.valueOf(e)`・`e + ""`・`printf("%s", e)`）、`ConcurrentHashMap`・`Map.copyOf`・`Set.copyOf`・`Collectors.toSet`・`toMap`・`groupingBy`、`SplittableRandom`・`StrictMath.random`・`Collections.shuffle` など、`new java.util.Date()`、`for (… : this.items)` を足した。`new java.util.Scanner(System.in)` の誤判定を直した。配列・toString の無いオブジェクトの表示は、実行の出力に既定の toString が出たら注意（`findOutputHazards`。content-verify と同じ正規表現 `DEFAULT_TO_STRING_RE` を prohibited.ts に移した） | `Objects.hashCode(x)` は足さなかった。既存の教材（`ch06.fix-equals` の Tests.java）が値を比べるために使っていて、表示かどうかを見分けられないため。static の項目は H-1 で不要                      |
| M-6                    | パッケージ名つきの名前（`java.util.Arrays.sort`・`new java.util.ArrayList`・`java.util.List`）は前のパッケージ名を消して型の名前で見る。`import static` をキーワード `import static` として数える。`case` の直後の1つだけを矢印とみなす。全部大文字の型の `new`（`new URI(`）を見る                                                                                                                                                                                                                                                                                               | キャスト・テキストブロック・ビット演算は設計 6-10 の対象外のまま（足していない）                                                                                                                   |
| M-7                    | `asIs.error` があれば出力欄の下に「main が ◯行目で止まりました（例外の型: 図鑑の説明）」を出し、「同じ文字が出ます」は出さない                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 学習者の標準エラーの表示は足していない。今の `stderr` は全部の単位の分がつながっていて、そのまま実行の分だけを取り出せないため（単位ごとに分けるのは別の課題）                                     |
| M-8                    | 最後の `hello` から後ろだけを読む（`lastRun`）。そのあとにコンパイルエラーがあればコンパイルエラーとして読む。`hello` と `done` の step・rev が違えば `mixed`（「2回分の出力が混ざっている…」）で記録しない                                                                                                                                                                                                                                                                                                                                                                       | `java/test-vectors/protocol.json` の「rev だけ違う」は hello と done の rev が食い違う形だったので、両方を同じ rev にし、食い違う形は `mixed` の組として足した（テストデータの変更。教材ではない） |
| L-2                    | `check` の期待と実際が、表示が同じで型が違えば「5（int）」「5（long）」と型を付ける（`JqText.showPair`）。`byte[]`・`short[]`・`float[]` も中身で見せる                                                                                                                                                                                                                                                                                                                                                                                                                           |                                                                                                                                                                                                    |
| L-3・L-4               | v1 のファイルの `data` がオブジェクトでなければ読まない。v2 のファイルは表ごとに主キーの重なりを見て、書く前に「data.progress[1].stepId：同じ値（…）が2つあります」                                                                                                                                                                                                                                                                                                                                                                                                               |                                                                                                                                                                                                    |
| L-5 と旧記録の外部画像 | 学習者の文章（`Markdown html="text"`）の画像は読み込まず「［画像: alt］ URL」の文字にする。消毒で空になったリンクは文字だけ。CSP の `img-src 'self' data:` は前から（変えていない）                                                                                                                                                                                                                                                                                                                                                                                               | 開発サーバー（CSP なし）でも外へ通信しない                                                                                                                                                         |
| L-6                    | `force` のときの失敗は `meta.migration` に書かない                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |                                                                                                                                                                                                    |
| L-7・L-8               | コピーを始めてから待たずにタブを開く。URL の本文の注記は「アプリがクリップボードに入れています。入っていれば…」                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Safari で非同期の `window.open` が止まるかは**確かめていない**                                                                                                                                     |
| L-9                    | 貼り付けでは、行の頭の空白と `@@jq ` の前の1文字までは許す                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |                                                                                                                                                                                                    |
| L-11                   | `hello` に学習者のコードのハッシュ（`code`。FNV-1a 32bit。JqCheck.java だけ）を入れ、今のコードと違えば「エディタのコードを変える前の JqCheck.java の結果かもしれません」                                                                                                                                                                                                                                                                                                                                                                                                         |                                                                                                                                                                                                    |
| L-12                   | 手元課題の段階の expected を `段階ID-数字` だけにした                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 手元課題はまだ0件なので ids.lock は変わらない                                                                                                                                                      |
| L-13                   | エラーの説明のボタンを「このエラーで質問文を作る」にした                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |                                                                                                                                                                                                    |
| L-14                   | `name: /^エクスポート/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |                                                                                                                                                                                                    |
| U-1                    | 光らせるときは、結果の列にも「行き詰まったら質問文を作る」を出す                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |                                                                                                                                                                                                    |
| U-5                    | 非対応のブラウザの出力欄の文を「まだ結果がありません。」だけにした（案内は結果の列の上に1つ）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |                                                                                                                                                                                                    |
| U-7                    | 設定の押せないボタン（今すぐ準備する・v1 のデータから読み直す）は塗りを消して枠だけにし、「準備できています」を押せないボタンのすぐ隣に移した                                                                                                                                                                                                                                                                                                                                                                                                                                     | 見た目の変更は設定の画面だけ（`buttonStyles.ts` は変えていない）                                                                                                                                   |

### 直さなかったもの

- L-1（代わりの Scanner の細かいずれ: 例外のメッセージ・`0,123`・全角の指数・16進の小数）: 直すと `public/java/jq-shim/` の配布物を作り直して版のフォルダを上げる（Service Worker のキャッシュも替わる）大きな変更になる。メッセージは表示が禁止の書き方（`exception-message`）に当たり、ほかは初心者の入力ではまず出ない。直すなら jq-shim の次の版でまとめて
- L-10（手元のコンパイルエラーは試行に残らないので「捕獲」にならない）: 設計どおり（コンパイルエラーには問題 ID が入らない）。図鑑（フェーズ4b）で扱いを決める

### 未確認のまま

- JDK 21〜24 で JqCheck.java を動かしたときの実際の出力（M-2。1行目のエラーになるはず）
- GitHub の Issue の URL の長さの上限（M-4）、Safari の非同期の `window.open`（L-7）
- Windows の端末で貼ったときの `U+001E` の化け方（L-9）

## 教材担当（手元課題 p06〜p08）

- 実施: 2026-12-06（教材の作成担当）。p06 持ち物と図鑑・p07 セーブとロード・p08 冒険の記録。各3段階、`reviewed: false`（ids.lock はレビュー担当が足す）
- `course.yaml` は変えていない（第6〜8章の `project` は前から p06〜p08）
- 手元で確かめたこと（JDK 25）: zip を展開し、章のフォルダで `java Check.java`。ひな形 → 段階1 FAIL、模範解答 → 全段階 PASS とクリアコード。よくある間違い（下の表）の出方。1回 約3秒

### 決めたこと

| 項目                 | 決めたこと                                                                                                                                                                                          | 理由                                                                                                                                                                |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ファイルの数         | 課題ごとに1ファイル（`Explore.java`・`SaveGame.java`・`Ranking.java`）。段階ごとに、同じファイルのメソッドを書き足す。`main`（冒険の画面）は、ひな形に書いてある                                    | 第4章からメソッドとクラスを使えるので、p01・p02 のように段階ごとにファイルを分けなくてよい。同じ画面が段階ごとに埋まっていくので「自分のゲームが育つ」              |
| 判定の形             | 全部の段階を `mode: tests`。画面まるごとは、段階3の最後のテスト（`checkOutput(… main …)`）で比べる。画面は `java Explore.java` などで見る（本文に書いた）                                           | `both` の出力のケースは、テスト関数より先に失敗として出る。段階3で間違えると、30行の期待と実際が並び、どのメソッドが悪いか分からなかった（試した）                  |
| ひな形の値           | メソッドは、`main` が止まらない値（`false`・空の List・空の TreeMap・`Optional.empty()`・はじめの値の勇者）を返す                                                                                   | ひな形のまま `java X.java` を動かしても例外で止まらず、空の画面が出るように                                                                                         |
| p07 のファイル       | 学習者のメソッドは `Path` を引数で受け取る。テストは章のフォルダの `.jq/work/` にだけ書き、終わったら消す。学習者のコードが `save.txt` に書いてしまっても、テストの前の中身に戻す（無かったら消す） | 判定で学習者の `save.txt` を壊さないため。`Path.of("save.txt")` と決め打ちにする間違いは「save: 渡された file に書く」で落ちる。`save.txt` が残らないことを確かめた |
| p07 の `main`        | `save.txt` があればロード、無ければはじめから。1回動かすごとに右へ1歩・金貨 +10 してセーブ。段階3の前に `save.txt` を手で壊して、`NumberFormatException` で止まるのを見てもらう                     | 本物のファイルで「続きから始まる」「壊れても止まらない」を体験するため                                                                                              |
| p07 の使ってよい文法 | `Files.writeString`・`readAllLines`・`exists`・`Path.of`・`IOException` は本文で説明した（02-requirements.md 8-1 の「手元課題のみ」）                                                               |                                                                                                                                                                     |
| 名前                 | 学習者のファイル名は、ほかの章と重ならない名前にした。トップレベルのクラスは `Explore`・`SaveGame`・`Player`・`BrokenSaveException`・`Ranking`・`Log`                                               | 全体を開いたときの重複を避ける。`Player`・`Log` はほかの章の課題とクラス名が重なるおそれがある（ファイル名は重ならない）                                            |

### よくある間違いの出方（手元で確かめた）

- p06: 6個目も拾える（`>` と `>=`）→ 期待と実際の持ち物／`get` に `+ 1` → `NullPointerException（Explore.java:行）`／同じ数で後のほうを選ぶ／図鑑を `dex` で回す・番号が 0 から → showDex のテストで期待と実際
- p07: 最後の改行が無い／`save.txt` 決め打ち／`name` も数として調べる／`i` を渡す／try を `for` の外／`NumberFormatException` を投げ直さない（例外の型と行）／`load` に try が無い（コンパイルエラー「報告されません」）
- p08: `reversed` を忘れる／空の行を飛ばさない（`ArrayIndexOutOfBoundsException`）／`logs.sort`（`UnsupportedOperationException`）／`best` で `filter` を忘れる／割り算を先にする（棒が空）／`TreeMap::new` が無い／`counting()`（コンパイルエラー）

### 未確認のまま

- VS Code の Java 拡張の「Run」で `main` を動かしたときの作業フォルダ（`save.txt` ができる場所）。本文はターミナルの `java SaveGame.java` で案内した
- 学習者が `save.txt` を壊したまま判定しても、判定は `save.txt` を読まない（確かめた）。ただし `main` を判定から呼ばないので、`main` の中の間違いは段階のテストでは見つからない（p06・p08 は段階3の最後のテストで見る）

## 教材担当（手元課題 p03〜p05）

- 実施: 2026-12-06（教材の作成担当）。`reviewed: false`。ids.lock はレビュー担当が足す
- 範囲: p03 迷路を歩く（`Maze.java`。compact）、p04 勇者と魔物（`Hero.java`・`Monster.java`・`Battle.java`。class）、p05 性格の違う魔物（`Slime.java`・`Chaser.java`・`Lair.java`、配る `Pos.java`・`Enemy.java`・`Bat.java`。class）。各3段階・15〜20分
- 手元で確かめたこと（JDK 25.0.5）: zip を展開し、章のフォルダで `java Check.java`。ひな形 → 段階1 FAIL、模範解答 → 全段階 PASS とクリアコード、よくある間違い（p03: `{y, x}` で返す・元のマスを戻さない・配列を `==` で比べる・壁の分も数える、p04: `this.` 忘れ・HP を入れ忘れ・最低 1 なし・`if` なしで倒れた魔物が攻撃、p05: `"S"`・`dx != 0` を調べない・壁を見ない・勇者の描き忘れ・`[x][y]`）のメッセージを見た。`java Maze.java`・`java Battle.java`・`java Lair.java` でも動く

| 決めたこと                                                                                                                  | 理由                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3本とも、全段階 `mode: tests`。`main` は書いてあり、判定に使わない。動かして見るのは `java <ファイル>.java`（本文に書いた） | `both` で `main` の出力をケースにすると、最初の失敗にケースの長い期待・実際（17行×2）が出て、ねらったテストの名前が出ない（ケースがテストより先に報告されるため）。`main` を判定に使わなければ、学習者が `moves` や魔物を変えて遊べる |
| ひな形は、メソッドの形と仮の値（`return false;`・`super("？", '?', pos)` など）まで書く                                     | Tests.java がひな形のままでもコンパイルできないと、段階1が FAIL ではなくコンパイルエラーになる（workspace-verify が落とす）                                                                                                           |
| 学習者のファイル名と配るファイル名を、p00〜p05 で重ねない（p05 の親クラスは第5章の `Monster` ではなく `Enemy`）             | 教材のレビューの提案。`java-quest` 全体を開いたときの重複エラーを避ける                                                                                                                                                               |
| `learnerFiles` の先頭を `mainFile` にした（p04 `Battle.java`、p05 `Lair.java`）                                             | `Check.java` の「そのまま実行」の見出しが `LEARNER_FILES[0]` を使うため（今は全段階 tests なので出ない。将来 output の段階を足したとき用）                                                                                            |
| 地図は p03 の迷路を p05 でも使う。p04 の HP バーは p01 と同じ形                                                             | 自分の作品が育っている感じを出すため                                                                                                                                                                                                  |

## フェーズ6（仕上げと公開の準備）

- 実施: 2026-12-06（実装担当）
- 範囲: README を v2 に書き直す、スクリーンショット（`docs/screenshots/`）、`package.json` の版を 2.0.0 に、公開の手順（[07-release.md](07-release.md)）、v1 から残っていた使っていない UI 部品の削除
- 教材（`content/`）は触っていない（第9章と p09 は並行の担当）。公開（main への反映）はしていない

### 消したもの（v2 の画面から使われていない v1 の部品）

| ファイル                                                        | 理由                                                                                                  |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `src/components/ui/Badge.tsx`                                   | どこからも使われていない                                                                              |
| `src/components/ui/Button.tsx`・`Button.test.tsx`               | 使っていたのは下の ConfirmDialog・ErrorScreen だけ（v2 のボタンは `components/game/buttonStyles.ts`） |
| `src/components/ui/Card.tsx`・`Card.test.tsx`                   | どこからも使われていない                                                                              |
| `src/components/ui/ConfirmDialog.tsx`・`ConfirmDialog.test.tsx` | どこからも使われていない（v2 の確認は `Modal`）                                                       |
| `src/components/ui/EmptyState.tsx`                              | どこからも使われていない                                                                              |
| `src/components/ui/ErrorScreen.tsx`・`ErrorScreen.test.tsx`     | どこからも使われていない                                                                              |
| `src/components/ui/FormField.tsx`・`field.ts`                   | どこからも使われていない（field.ts は FormField だけが使っていた）                                    |
| `src/components/ui/LoadingText.tsx`                             | どこからも使われていない                                                                              |
| `src/components/ui/PageHeader.tsx`                              | どこからも使われていない                                                                              |
| `src/components/ui/ProgressBar.tsx`・`ProgressBar.test.tsx`     | どこからも使われていない                                                                              |
| `src/hooks/useNow.ts`                                           | どこからも使われていない（v1 のタイマー用）                                                           |
| `src/hooks/useToday.ts`・`useToday.test.tsx`                    | どこからも使われていない（v1 のダッシュボード用）                                                     |

- 残した: `components/ui/{Modal,LoadingScreen}.tsx`（v2 で使っている）、`hooks/{useAutoSave,useLevel,useSettings}.ts`、`lib/*`、`db/{persistence,themeCache}.ts`、`stores/*`、`docs/SPEC.md`（設計書 2-2 のとおり履歴として）
- 消していない（ファイルは使われているが、中の関数が使われていない）: `lib/format.ts` の `formatDateWithWeekday`・`formatHours`・`formatStepNumber`、`lib/theme.ts` の型 `ResolvedTheme` の export。関数単位の整理は今回の範囲の外
- 依存は変えていない（`lucide-react` は Modal・Toaster・toastStore が使う）

### 決めたこと

| 項目                      | 決めたこと                                                                                                                                                        | 理由                                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `package.json`            | `version` 2.0.0、`description` にアプリ名（Java ダンジョン工房）。`package-lock.json` の版も合わせた                                                              | 設定画面の「版」は `package.json` から作る（`__APP_VERSION__`）                                   |
| スクリーンショット        | ホーム・ステップ（実行してクリアしたところ）・地図・図鑑の4枚。ダーク、幅 1366px。`npm run build` → `vite preview`（4391）とヘッドレス Chrome（一時プロファイル） | 見本のデータ（第0〜1章と第2章の途中までクリア、学習時間10日分、図鑑6件）を IndexedDB に直接入れた |
| README の「苦労したこと」 | 06-impl-notes.md にある実際のもの（8進のエスケープ、System.exit、static の持ち越し、CSP とフォント、Vary、負荷での時間切れ）だけ                                  | 作り話をしない                                                                                    |
| 07-release.md             | 03-design.md 13章 フェーズ6 の (1)〜(6) に、Chrome での確かめ方と戻し方（`git revert -m 1`、Service Worker の外し方）を足した                                     | 公開は利用者が決める                                                                              |

### 気づいたこと（直していない）

- ホームのエラー図鑑の枠で、幅 1366px のとき右端の「発見」「捕獲」のチップが枠の外に切れている（`docs/screenshots/home.png` の下段）
- 本番のビルドの最初の JS（`index-*.js`）が gzip 後 約413KB。02-requirements.md N-PERF-2（250KB 以下）を超えている。Vite の「500kB を超えるチャンク」の警告も出ている

### 確かめたこと

- lint・整形・型チェック・`npm test`（84ファイル 731件）・`build`・`teavm:verify`・`test:teavm`（28件）・`e2e`（6件）・`workspace:verify`（10件）・`content:verify`（`--jobs 2`、164件 OK・NG 0、638秒）が全部通った

### 未確認のまま

- 本物の v1 の DB での移行（07-release.md の予行で確かめる）
- 公開したあとの GitHub Pages での配信（`.wasm` の gzip、Service Worker、インストール）
- v1 に戻したとき、v2 の Service Worker が自動で外れるか（07-release.md 3章）

## 教材担当（第9章・p09）

- 実施: 2026-12-06。説明カード3枚・小問8問（クイズ6・実装2）・手元課題 p09（6段階）。すべて `reviewed: false`
- 部品（`course.yaml` の `parts`）: 1 Spring Boot を動かす／2 URL とメソッド／3 層に分ける／4 注入とテスト
- おかわり（`optional: true`）: `ch09.run-command`（p09 の段階1でも打つ）・`ch09.post-body`（p09 の段階4で書く）
- 技カード4件（`spring-boot`・`rest-controller`・`service-di`・`junit`）を `concepts.yaml` に足した。ids.lock はレビュー担当が足す

### Spring Boot の版と JDK 25（15-2 の確かめ方どおり）

- 版: **Spring Boot 4.2.0**（2026-12-06 の Spring Initializr の既定。ほかに 4.1.3・4.0.10 が選べた）。4.0 系にしなかったのは、Initializr で作ると既定がこの版になり、現場で新しく作るときと同じになるため
- 公式ドキュメントの System Requirements: 4.2.0 は「Java 17 以上、Java 27 まで対応」（4.0.10 も同じ）。Maven は 3.6.3 以上
- Initializr（Maven・Java 25・依存 Spring Web）で作ったプロジェクトを、Temurin 25.0.5 で `./mvnw test` → BUILD SUCCESS。Maven Wrapper 3.3.4（`distributionType=only-script`。jar なし）が Maven 3.10.2 を取る。`./mvnw spring-boot:run`（`server.port` を指定）で起動し、API と配る画面を curl とヘッドレス Chromium で確かめてから止めた
- 4.x で変わった名前: 依存は `spring-boot-starter-webmvc`・`spring-boot-starter-webmvc-test`（Initializr が出す形のまま）。JSON は Jackson 3。`int` の部品のキーが無い JSON（`steps` が無い）は 400（レビューで訂正: `String` の部品のキー違い `"Name"` は 400 にならず `null` が入る）、`@RequestBody` の付け忘れも 400、GET だけの URL に POST は 405（手元で確かめ、クイズの解説に使った）
- 15-2 の「MockMvc の設定が 4.0 で変わったか」は確かめていない。判定は MockMvc も `@SpringBootTest` も使わない形にした（下）。学習者のテストは Spring を使わない Service の単体テスト（15-2 のとおり）

### p09 の作り（設計 6-6 の「形は第9章を作るときに決める」）

| 設計                                                       | 実装                                                                                                                                                                                                                                                                         | 理由                                                                                                                                      |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 6-6: p09 は 10段階前後（02-requirements.md 7-3 の 10段階） | 6段階（各15〜25分）: 起動と `/api/hello`／record の勇者／`@PathVariable` のマップ（配る画面で描く）／`POST` のスコアと一覧／Service に分けてランキング／テスト1本。README の段階は外した（まとめに起動の仕方）                                                               | 教材担当への指示（4〜6段階）。7-3 の 10段階を2つずつまとめた。章の `plannedMinutes`（312）は直していない（レビューで決める）              |
| 7-2: 第9章の小問はクイズ8                                  | クイズ6・実装2（`mode: tests`。Spring を使わない Service の `top3`、コンストラクタ注入を手で書く）                                                                                                                                                                           | 教材担当への指示。ブラウザで動く部分で「書く」練習を入れる                                                                                |
| 6-6: `./mvnw test` の結果から段階ごとのクリアコード        | 課題の `Tests.java` を JUnit のテスト `JqStagesTest` として `src/test/java` に入れる。`SpringApplication.run`（`server.port=0`）で学習者のアプリを起動し、`java.net.http` で URL を呼んで確かめる。出力は Check.java と同じ形（`JQ-CHECK`・`[n/N] … PASS`・`クリアコード:`） | アプリの読み取り（`readCheckOutput`）を変えずに貼れる。MockMvc・`@SpringBootTest` の 4.x の違いに頼らない。起動に失敗しても結果の行が出る |
| —                                                          | 学習者のクラスは `Class.forName` で探す。段階5は `@Service`・コンストラクタの引数・Controller に List のフィールドが無いことも見る。段階6は学習者のテストを反射で動かし、`assertEquals` と `top3` がソースにあるかも見る                                                     | まだ書いていないクラスがあっても判定がコンパイルできるように。空のテストで通らないように                                                  |
| —                                                          | 段階が FAIL でも、判定のテストは失敗にしない（`BUILD SUCCESS` のまま）。学習者のテストが落ちれば `BUILD FAILURE`                                                                                                                                                             | 途中の段階で毎回 `BUILD FAILURE` が出ると、何が悪いのか分からない。結果は `JQ-CHECK` の行で見る                                           |
| 6-7: `ch09/dungeon-web/`（pom.xml、mvnw、src/）            | 課題の `spring/` をそのまま入れ、ひな形・模範解答・配るファイルは `src/main/java/com/example/dungeon/`（`〜Test.java` は `src/test/java`）。zip に入るのは `mvnw` と `.mvn/wrapper/` だけで jar は無い（ch09 の zip は約20KB）。`mvnw.cmd`・`HELP.md` は入れない             | Initializr と同じ形。Windows は対象外                                                                                                     |
| 6-7: `mvnw` に 0755                                        | zip の外部属性（Unix）で 0755。`unzip` と `ditto -x -k`（macOS のアーカイブユーティリティと同じ展開）で残ることを確かめた。それでも `.vscode/tasks.json` は `sh mvnw test`、本文に `sh mvnw spring-boot:run` も書いた                                                        | 15-2 の「Finder で展開して `./mvnw -v`」は、Finder の画面では試していない                                                                 |
| 6-7: `Cmd+Shift+B` は `java Check.java`                    | `ch09/.vscode/tasks.json` だけ `sh mvnw test`（cwd は `dungeon-web`）。手元課題の画面の手順（章のフォルダを開いて `Cmd+Shift+B`）はそのまま使える                                                                                                                            | 画面を変えずに済む。`java-quest` 全体を開いたときのタスク（`java Check.java`）は ch09 では動かない（案内は「章のフォルダを開く」のまま）  |
| 12-1: p09 は `content-spring.yml`                          | `.github/workflows/content-spring.yml`（p09・作業フォルダの組み立て・`src/domain/project` が変わったときだけ。`~/.m2` をキャッシュ）。`npm run workspace:verify` は spring の課題を飛ばし（`SKIP p09`）、`--spring` か `--only p09` で確かめる                               | 依存のダウンロードで重い。Actions ではまだ動かしていない                                                                                  |
| 入口のクラス                                               | `DungeonWebApplication`（Initializr が artifactId `dungeon-web` から付ける名前のまま）                                                                                                                                                                                       | Initializr と同じにする                                                                                                                   |

- 配る画面 `static/index.html`: `/api/hello`・`/api/hero`・`/api/maps/{n}` を読んで描き、矢印キーで歩き、階段で `POST /api/scores`、`/api/ranking`・`/api/scores` を出す。まだ無い API は「（段階N）」と出す。外部のライブラリは使わない
- `mvnw` は Apache License 2.0 の見出しのまま配る（Initializr が出したもの）

### 確かめたこと

- `npm run content:verify -- --only ch09 --update`: 11件 OK（JDK・teavm。間違いの解答・別解・ひな形の落ち方を含む）。`--update` なしは ids.lock で止まる（下）
- `npm run workspace:verify`: p00〜p02 OK、p09 は SKIP。`npm run workspace:verify -- --only p09`: ひな形で段階1が FAIL、模範解答で6段階 PASS とクリアコード（1回 約5〜20秒。依存がそろっていれば）
- 判定の出方（手で壊して `sh mvnw test`）: `@PathVariable` 忘れ → 段階3が 500、`@RequestBody` 忘れ → 段階4が 400、`@Service` 忘れ → アプリが起動せず全段階 FAIL（理由の1行と Spring のログ）、`top3` で List そのものを並べる → 段階5の「登録した順のまま」で FAIL、record に `public` が無くても通る
- クイズ・カードの Spring のコードは、手元のプロジェクトに入れてコンパイルし、起動して返る中身（`鍵`・`{"name":"ミナ",…}`・`ユウ は 15 歩`・405 など）を確かめた
- Vitest（全部）・eslint（scripts）・`tsc -p tsconfig.scripts.json`・prettier

### ids.lock

- 第9章の concept 4件が ids.lock に無いので、`content:build`（`npm test`・`typecheck`・`build` の前にも動く）と `content:verify`（`--update` なし）が落ちる。レビュー担当の `npm run content:lock` で直る

### 後回し・未確認

- Maven のコンパイルエラー（`[ERROR] …/Hero.java:[3,8] …`）を貼ったとき、アプリは `JQ-COMPILE` として読まない（「Check.java の結果が見つかりません」になる）。読むなら `readCheckOutput` に Maven の形を足す
- VS Code の Java 拡張が、`ch09` を開いたときにサブフォルダの Maven プロジェクトを読むか（Problems が0件か）
- 最初の `./mvnw` のダウンロードにかかる時間（利用者の回線）。依存は `~/.m2` に入る
- Spring Boot 4.2 系のサポート期間

## 最終レビューの対応

- 実施: 2026-12-06（実装担当）。対象: 通し試験のレビュー（高1・中6・低12）と、公開の準備のレビュー（高1・中6・低10）。レビューの記録のファイルはリポジトリに残っていない
- 教材（`content/`）の中身は変えていない。push・main への反映はしていない
- 画面は本番のビルドを `vite preview`（ポート 4473）とヘッドレス Chromium（一時プロファイル）で撮って確かめた（画像は scratchpad。リポジトリには README の `docs/screenshots/home.png` だけ撮り直して入れた）

### 通し試験

| 指摘            | 対応     | 内容・理由                                                                                                                                                                                                                                                                                                                                                                        |
| --------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 高-1            | 直した   | 次の1ステップに 9-1 の 2' を足した: 別の章へ進む前・一周する前に、その章までで飛ばした必須のステップを出す（理由 `leftover`。「飛ばしたステップに戻ります。これで第0章が完成します」）。地図に飛ばしたマス（点）と「v0.◯ の完成まで、あと ◯ ステップ」、作品とホームの作品のカードにも残り。予想・クイズを間違えたときに「章を終える前にもう一度出てきます」。設計書 9-1 を直した |
| 中-1            | 直した   | 説明カードと予想の「動かす」で、そのまま実行が例外で止まったら「main が 5行目で止まりました（InputMismatchException: …）」を出す（本物の teavm で Scanner のカードを撮って確かめた）                                                                                                                                                                                              |
| 中-2            | 直した   | 高-1 の 2' で、地図から先の章を解いても、その章を出るときに前の章の残りへ戻る。地図の注記に本線の動き方とおかわりの意味を書いた。「開いて実行しただけで前回の続きに出る」は設計 9-1 の 1（実行したら `trying`）のとおりなので変えていない                                                                                                                                         |
| 中-3            | 直した   | ホームのエラー図鑑の枠・行・下段の列に `min-w-0`、チップに `shrink-0`。長い英語名でも枠の中（README の home.png も撮り直した）                                                                                                                                                                                                                                                    |
| 中-4            | 直した   | (1) 「おかわりを後回しにすると」の下に「おかわり = 地図で点線の枠のステップ」。(2) 1週の学習時間 P に、使い始めた週（途中から）と0分の週を入れない（休みと同じ扱い）。設計書 9-7 を直した。過ぎた週を休みにするボタンは足していない（0分の週を自動で外すので要らない）                                                                                                            |
| 中-5            | 直した   | レベルアップ（`levelup`＋火の粉 `spark`）と、章の完成（作品の版・自分の絵・［作品を見る］・この章の手元課題、`rise`＋`sweep`）の小さな演出。全画面にはしない。動きを減らす設定では最後の形だけ。05-visual-design.md 4-6・7-9 に足した                                                                                                                                             |
| 中-6            | 直した   | 小問を全部終えた章の手元課題を、ホームの次の1ステップの下に控えめに出す（設計 9-1 の「目立たせる」）。章の完成の表示にも「この章の手元課題」の入口                                                                                                                                                                                                                                |
| 低-1            | 直した   | ステップ画面ではトーストを右上に出す（結果の列の下のボタンをふさがない）                                                                                                                                                                                                                                                                                                          |
| 低-2            | 直した   | ［ここで終える］でホームに戻ったら「おつかれさまでした。続きはホームの「次の1ステップ」から。」                                                                                                                                                                                                                                                                                   |
| 低-3            | 直した   | 技カードを 128×148px にして題を語の途中で折らない（`word-break: keep-all`＋はみ出すときだけ折る）。押すと上に詳しく出す。一覧は幅いっぱいの格子。ホームの技カードも 80px にして同じ折り方                                                                                                                                                                                         |
| 低-4            | 直した   | 手元課題の全段階クリアのあとに［ホームへ（次の1ステップ）］                                                                                                                                                                                                                                                                                                                       |
| 低-5            | 直した   | 時間切れ・出力の上限のときは「手元の VS Code で動かしても、同じ文字が出ます」を出さない                                                                                                                                                                                                                                                                                           |
| 低-6            | 直した   | 宝箱のダイアログの副ボタンを「今はやめておく（宝箱は残ります）」に                                                                                                                                                                                                                                                                                                                |
| 低-7            | 直した   | 1本のときは「松明がともった」。手元課題は「（レベルの点 +10）」                                                                                                                                                                                                                                                                                                                   |
| 低-8            | 直さない | 教材（ch00 wall-line の `____` と `"_____"`）の中身は変えない指示のため。教材担当へ回す                                                                                                                                                                                                                                                                                           |
| 低-9            | 直した   | ナビの図鑑の横の数を出さない（未読の通知に見えるため。数は図鑑のタブにある）。05-visual-design.md 7-10 を直した                                                                                                                                                                                                                                                                   |
| 低-10           | 直した   | 1280〜1439px のステップ画面を 280px・1fr・380px の3列に（幅 1366px でエディタ約 700px）。05-visual-design.md 5-2 を直した。［次のステップへ］の文字を少し小さくして、狭くなった列で切れないように                                                                                                                                                                                 |
| 低-11           | 直した   | パンくずの「ホーム」を折らない                                                                                                                                                                                                                                                                                                                                                    |
| 低-12           | 直した   | 公開の準備の M-1 と同じ                                                                                                                                                                                                                                                                                                                                                           |
| ゲーム性（3点） | 直した   | 中-5 の演出                                                                                                                                                                                                                                                                                                                                                                       |

### 公開の準備

| 指摘 | 対応     | 内容・理由                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H-1  | 直した   | 07-release.md 3章に、revert と同じ push で自己破棄の `public/sw.js` を置く手順・確かめ方・v2 を出し直す前に消すことを足した。中身は [rollback/sw.js](rollback/sw.js)（レビュー役のものに v1 の lint 用の `/* global */` を足しただけ）。本物の v1（main）のビルドに入れて予行した: v2 の SW の管理下から、1回目の再読み込みで v1 になり、登録 0・キャッシュ 0、IndexedDB は両方残った。v1 のブランチには置いていない                                             |
| M-1  | 直した   | ホーム以外の画面を `React.lazy`、ステップの種類を Zod の無い `stepTypes.ts` に、v1 の移行は済んでいないときだけ動的 import、`parseDateString` を正規表現に。最初の JS（index と modulepreload の合計、gzip）: **約413KB → 約235KB**。index だけなら 413.6KB → 186.6KB。分けたチャンクは事前キャッシュに入る（e2e のオフラインが通る）。フォントの使わない `.woff` は直していない（低。woff2 だけを Chrome が取りに行くので、配信の害は無く、CSS が少し重いだけ） |
| M-2  | 直した   | content ジョブの上限 40分、キャッシュを restore と save（`if: always()`）に分けた、CI だけ実行時間の検査を 1/2 に（`JQ_SPEED_DIVISOR`）。Actions での実際の時間は、push しないので確かめていない（07-release.md 0章に、見ることを足した）                                                                                                                                                                                                                        |
| M-3  | 直した   | `public/java/jq-shim/1/` に SOURCE.md（元のファイル・変えたこと・作り方・日付）と THIRD_PARTY_NOTICES.md。ライセンスの画面の文を「teavm-javac の配布物は直していない。jq-shim だけ直した」に。teavm-javac の告知にも1行。`.md` は teavm:verify の照合の外（通った）                                                                                                                                                                                              |
| M-4  | 直した   | Vite 8 の `build.license`（`licenses.md`）で npm のパッケージとフォント（OFL の本文つき）のライセンスを書き出し、ライセンスの画面の「アプリに入れているライブラリ」で開く。Workbox（sw.js の中）は表に行を足した。licenses.md は事前キャッシュに入れた                                                                                                                                                                                                           |
| M-5  | 直した   | `tests/e2e/update.spec.ts`。作る途中で、初めて開いた画面のまま更新が来たとき［更新する］で読み直さない不具合が見つかった（workbox-window が `isUpdate` でないと読み直さない）ので、`controllerchange` で読み直すようにした（`PwaUpdate.tsx`）。設計書 12-2 に足した                                                                                                                                                                                              |
| M-6  | 直さない | 4b・5・6 のコードレビューは、実装担当ではなく別のレビュー役がするもの。公開を止める理由にはしない（レビューの指摘どおり）。公開のあとに回す                                                                                                                                                                                                                                                                                                                      |
| L-1  | 直した   | 2〜4a のレビューのファイルは見つからなかったので、リンクを外し「記録のファイルはリポジトリに残っていない」と書いた                                                                                                                                                                                                                                                                                                                                               |
| L-2  | 直した   | README を「クイズ」を含む7種類に                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| L-3  | 直した   | `navigateFallbackDenylist: [/\/java\//, /\/java-quest\//, /\.md$/]`。SW の管理下で `java/jq-shim/1/SOURCE.md` に移動して Markdown が返ることを確かめた                                                                                                                                                                                                                                                                                                           |
| L-4  | 直した   | `onRegisteredSW` で1時間ごとに `registration.update()`                                                                                                                                                                                                                                                                                                                                                                                                           |
| L-5  | 直した   | manifest の `theme_color` を index.html と同じ `#14121b`（ダークの上の帯）、`background_color` をダークの地 `#1a1824` に                                                                                                                                                                                                                                                                                                                                         |
| L-6  | 直した   | deploy.yml の `workflow_dispatch` は `github.ref == 'refs/heads/main'` のときだけ。GitHub の Settings の環境の制限は見ていない（外の操作のため）                                                                                                                                                                                                                                                                                                                 |
| L-7  | 直した   | teavm-javac の SOURCE.md に、teavm-javac・TeaVM 0.17.0・jdk25u の該当コミットの tarball の URL を足した。これで GPLv2 の3条を満たすかの法律の判断はしていない（自信がない）                                                                                                                                                                                                                                                                                      |
| L-8  | 直さない | 利用者自身がしたことは、利用者が書く（作り話をしない）                                                                                                                                                                                                                                                                                                                                                                                                           |
| L-9  | 直した   | 07-release.md 2章に「content-spring.yml も成功している」を足した                                                                                                                                                                                                                                                                                                                                                                                                 |
| L-10 | 直した   | 質問文の前置きを、一般的な表現（「Java を学んでいる初学者です」）にした                                                                                                                                                                                                                                                                                                                                                                                          |

### 設計から変えたこと

- 03-design.md: 9-1（2' 飛ばしたステップを章を出る前に拾う、地図・作品の残りの表示）、9-5（副ボタンの文言）、9-7（P に使い始めた週と0分の週を入れない、おかわりの説明）、12-2（6. 更新の知らせの e2e）
- 05-visual-design.md: 4-6（`levelup`・`spark`・`rise`）、5-2（1280〜1439px の列）、7-8（副ボタンの文言）、7-9（レベルアップと章の完成）、7-10（ナビの図鑑の数を出さない）

### 未確認のまま

- GitHub Actions での content ジョブの時間（main への最初の push で全問）。07-release.md 0章のとおり、公開前に Actions の画面で見る
- 自己破棄の `sw.js` を本番の GitHub Pages で使ったときの動き（手元の予行は本物の v1 のビルドで通った）
- GitHub の Settings → Environments → github-pages の「Deployment branches」

## 後続の実装

- 範囲: 02-requirements.md の「後」の項目（03-design.md 13章「7〜 後続」の番号順）。教材の作成（5）は別の担当
- 画面は見本の教材（`tests/content-fixtures/good`）の本番ビルドを `vite preview` で開き、Playwright で撮って確かめた

### 1 確認クイズ（F-STEP-6）

- MVP の時点で実装済みだった（`PredictStep` が `quiz` も扱う。スキーマ・content-build・画面のテストあり）。今回は変えていない

### 2 並べ替え（F-STEP-5）

- 教材: `problem.md`・`Solution.java`（空行でない1行が画面の1行）・任意の `distractors.txt`・`expected/<i>.txt`。`judge`・`source`・`concepts` が必須。`Starter.java`・`wrong/` は使わない（書き方は content/README.md 4章）
- content-build: 模範解答の行とダミーの行を、`<ID>@<rev>` を種にした決まった順にかき混ぜ、`StepContent.parsons.blocks` に入れる（模範解答の順は JSON に残さない。かき混ぜた結果が模範解答の順のままなら1つずらす）。種と並べ方は `src/domain/parsons/parsons.ts`（Node と画面で共通）
- content-verify: 模範解答の行を上から並べたもの（画面で正しく並べたときと同じコード）で全部の松明がともることを確かめる。`--update` も同じコードで expected を作る
- ids.lock: 並べ替えだけ、ハッシュに `Solution.java` と `distractors.txt` を足した（ほかの種類のハッシュは変わらない）
- 画面: 書く問題の画面（`WriteStep`）のエディタの場所に、行を並べる盤（`ParsonsBoard`）を出す。判定・松明・差分・手元で実行・質問文は書く問題と同じ。ドラッグは使わず［入れる］［↑］［↓］［外す］のボタンだけ（キーボードだけで操作できるように）。「最初のコードに戻す」は「全部外す」
- 書きかけ: `drafts.files` に、組み立てたコード（`Main.java`。ホームの「前回の続き」に出る）と行の並び（`.parsons-order.json`）を残す
- 見本: `tests/content-fixtures/good/ch01/sample-parsons`、`tests/content-fixtures/broken/ch00/parsons-wrong`

### 3 解き直し（ライトナー方式、F-REV-1）・技カードの銀と金（F-CARD-2）・魔物のタイル（F-TILE-2）

| 設計                                                | 実装                                                                                                                                                                                                                                                           | 理由                                                                                                                  |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `reviews`: `{ stepId, box: 1〜5, due, lastAt }`     | そのまま使う。箱ごとの日数は 1・3・7・14・30 日。クリア済みの問題（説明カード・手元課題の段階を除く）を、ホームを開いたときに箱1（クリアの翌日から）で入れる。過去のクリアも同じ                                                                               | 設計に日数が無かったので、一般的なライトナーの間隔にした                                                              |
| 箱の動き（設計に無い）                              | 解き直しの画面で、1回目で正解なら次の箱（5 が上限）。途中で一度でも失敗・不正解なら、正解しても箱1。飛ばしたら動かさない（翌日また出る）                                                                                                                       | 「飛ばせる」を損にしない                                                                                              |
| 「1回最大2問」                                      | 1日に最大2問。`meta.warmup = { day, done, skipped }`。ホームの「次の1ステップ」の上に帯を1つ（問題の種類と題名、［解き直す］［今日は飛ばす］）。宝箱・宝箱の解き直しが残っているあいだは出さない。たまった数は出さない                                         | 帯が2つ並ばないように。数を出すと遅れの表示に見えるため                                                               |
| 解き直しの正解 1点（1日2点まで）                    | `meta.reviewPoints = { total, day, today }` に足し、レベルの合計に入れる（`useLevel`・クリアの「Lv ◯ → ◯」）。宝箱の易しい解き直しも同じく1点で、箱も動かす                                                                                                    | レベルは progress から計算する決まりだが、日ごとの上限を attempts から数え直すより、小さい行を1つ持つほうが簡単なため |
| URL                                                 | 宝箱の解き直しは今までどおり `?review=1`、ウォームアップは `?review=warmup`。帯の［飛ばす］は、宝箱なら「解き直しがまだ」を消し、ウォームアップなら「今日は飛ばす」                                                                                            |                                                                                                                       |
| 銀: 銅の日から7日以上あとに正解。金: 銀から30日以上 | 日付（端末の時刻の日）で数える。正解（実行して全部の松明・予想とクイズの正解。解き直しを含む）のたびに、そのステップの技のカードを見る。説明カードの「わかった」は正解に数えない。クリアの表示に「技カード『…』銀 に上がりました」、図鑑のカードに銀・金と日付 | 説明カードは読むだけなので                                                                                            |
| 魔物: 英大文字 → `slime` など7種                    | `tileOf(ch, tiles)`・`layoutTiles(output, tiles)`。8×8 の絵を `tileTable.ts` に足した（地は床、図は rune 系の `#b8a2f2`・`#8f78d8`、骨は `#ece4d3`、村人の服は `#6fb3d9`）。読み上げ・凡例の名前も足した                                                       | 05-visual-design.md 6-2 で「ここでは決めない」とされていたので、決めて Vitest でコントラスト 3:1 以上を確かめた       |
| 作品の絵                                            | `StepSummary` に `tiles` を足し、作品・章の完成・ホームの「できあがるとこうなる」でも魔物で描く                                                                                                                                                                |                                                                                                                       |

- エクスポートの検査（`v2Backup.ts`）に `warmup`・`reviewPoints` の meta を足した（足さないとインポートで落ちる）

### 4 近道ルート（F-FC-2）

- 切り替えは `meta.shortcut = { enabled, at }`（設計書 3-2 のまま）。ホームの「ペース」に［おかわりを後回しにする］を出す。出すのは、見込みが2月末を超えて「おかわりを後回しにすると…」の文が出るときと、切り替えて使っているときだけ（2/28 を超えたことを知らせる文は足さない）。使っているあいだは「おかわりを後回しにしています ［元に戻す］」
- 使っているとき: 次の1ステップ（9-1 の「先へ」）・「次のステップへ」・地図の「今ここ」・作品・レベルの「次まで ◯ステップ」で、おかわりを必須のあとに回す。必須を全部終えたら、後回しにしたおかわりを出す（「全部終わった」にはしない）。見込みはおかわりを除いて計算し、「おかわりを後回しにして ◯月◯日ごろ（3月は予備）」と出す
- おかわりは地図から今までどおり開ける（鍵はかけない）
- あわせて、手元課題の画面の「Lv ◯ → ◯」の計算に解き直しの点（3 で足した `meta.reviewPoints`）を入れた

### 6 `#/clear/` の受け取り（F-PROJ-6）

- 画面 `ClearPage`（`#/clear/*`）。クリアコードは `1/3` のように `/` を含むので、ルートは残り全部を受け取る形にした。`%2F` のエスケープも読む
- 設計からの変更: 「開くと記録される」ではなく、確認用の文字を照らしてから手元課題の画面（`?stage=<通った数>`）に移り、貼る欄にクリアコードを入れておく。記録は［記録する］で（かかった時間を確かめる F-PROJ-4 を飛ばさないため。リンクを開いただけで記録が書かれないようにするため）
- 読めないとき（コードが無い・課題が無い・確認用の文字が合わない・通った段階が0）は理由と入口だけを出し、何も書かない
- **`java/workspace/Check.java` を変えた**（並行の担当の範囲）: 定数 `APP_URL` を足し、段階が1つでも通ったら最後に `ブラウザで開いても記録できます: <APP_URL>#/clear/<クリアコード>` の1行を出す。アプリの出力の読み取り（`checkOutput.ts`）は変えていない（同じクリアコードを読むので影響なし。workspace-verify で確認）。形は `scripts/lib/check-java.test.ts` で確かめる

### 7 分かったこと（F-ASK-4）

- `notes` 表（設計書 3-2 の `{ id, stepId, text, createdAt }`）に1行で残す。改行は空白にし、200文字まで。空は残さない
- 書く場所: 問題の画面（書く問題・並べ替え・予想・クイズ）の問題文の列の下「分かったこと（1行。書かなくてもかまいません）」。そのステップで残したものを並べる
- 見る場所: 図鑑の3つ目のタブ「分かったこと」（新しい順。問題の題名から開ける。数は数えない）と、解き直しの帯（そのステップで最後に残したもの）
- 質問文のダイアログには入れていない（質問文を作らなくても書けるように、問題の画面に置いた）。消す・直す操作は作っていない

### 8 振り返り（F-REFLECT-1）

- `meta.app.createdAt` の日から14日以上たったら、ホームの下段の上に「2週間のふり返り」を1回だけ出す。中身は開いた日数（学習時間を記録した日の数）・クリアしたステップの数・「使っていて嫌だったこと・合わなかったことを1行で（空のままでもかまいません）」
- ［残す］でも［閉じる（もう出しません）］でも `meta.reflection = { doneAt, text }` を書き、二度と出さない。残した1行は「記録」の「この記録」の下に出す
- 数字は事実だけ。目標・前の週・予定と比べる文は出さない。エクスポートの検査に `reflection` の meta を足した

### 9 色とコマ送り（F-TILE-3）

- 設計（8-1）の予定どおり、出力の行の頭が `@@jq ` の行を指示にした。読むのはタイルの表示だけ（`src/domain/tiles/frames.ts`）。判定・「文字」表示・手元の JDK の出力は、指示の行も含めた出力そのまま
  - `@@jq frame`: ここまでを1コマ。最後の `frame` のあとが空ならコマを足さない。コマは200まで
  - `@@jq color <x> <y> <色>`: そのコマのマスに色（6色。タイルの色から選んだ）を不透明度 45% で重ねる
  - 読めない指示・知らない色は絵に入れず、出力の下に1行ずつ知らせる（5件まで）
- 判定の行（5-4）は標準エラーの `U+001E @@jq {JSON}` なので、学習者の標準出力の指示の行とは混ざらない。手元で貼った出力の読み取りも、JSON でない `@@jq` の行は無視する（テストで確認）
- コマ送りは［前のコマ］［▶ 再生］［次のコマ］。再生は押したときだけ 0.5秒ごとに進み、最後のコマで止まる（自動では動かさないので、`prefers-reduced-motion` のときも勝手に動かない）
- 教材の書き方は content/README.md 3章に足した。今の教材の中身は変えていない

### 10 旧データの削除（F-DATA-3）

- 設定の「v1 からの移行」に［v1 のデータを削除する］。v1 の DB がこのブラウザにあるときだけ出し、移行が済んで（`meta.migration.status === 'done'`）旧記録が v2 にあるときだけ押せる（済んでいなければ理由を横に出す）。公開直前のレビューで、押せる条件を「このブラウザの v1 の中身が旧記録に入っていると確かめられたとき」に変えた（下の「公開直前のレビューの対応」の高）
- 押すと、同じ場所で確認の文（v2 の旧記録は残る・元に戻せない・v1 のデータからの読み直しと JSON の書き出しができなくなる・先に書き出すと安心）と［削除する］［やめる］。フォーカスは［削除する］へ。消すのは `Dexie.delete('java-study-tracker')` だけで、v2 の DB には触らない
- 設定の説明の「v1 のデータは消しも書きかえもしません」を「下の『v1 のデータを削除する』を押さない限り」に直した

### 11 ログイン時に開く案内（F-SETUP-2）

- 確かめ方（15-2 の「ログイン項目に足せるか試す」）: 利用者の Mac の設定を変えることになるので、実機でログイン項目に足す試しはしていない。代わりに公式のヘルプを読んで確かめた（2026-12）
  - Chrome のヘルプ「Use web apps」（support.google.com/chrome/answer/9658361）: 「Start apps when you sign in」の節に、Windows・Mac・Linux で `chrome://apps` → アプリを右クリック →「Launch at startup」とある。日本語の表示名は確かめていない
  - Apple のサポート「Mac にログインしたときに項目を自動的に開く」（mh15189）: アップルメニュー →「システム設定」→「一般」→「ログイン項目と機能拡張」→ リストの下の追加ボタン → 項目を選んで「追加」。読めたのは新しい版の文で、版ごとの名前の違いは確かめていない
  - インストールした Chrome のアプリが Mac のどこに置かれるかは、Chrome のヘルプに書かれていないので書かない
- 準備の手順（`#/setup`）の「Dock に置く」のあとに「（任意）Mac にログインしたときに開く」を足し、上の2つの手順と「どちらも Chrome と Apple のヘルプに書かれている手順です。このアプリで動きを確かめたものではありません」を書いた

### 12 `.jq-ask.md`（F-PROJ-5）

- **`java/workspace/Check.java` を変えた**（並行の担当の範囲）。`main` で画面に出した文字を写し取り（`System.out` を同じ文字コードのまま二手に分ける）、判定のあとで:
  - 通らない段階があれば（コンパイルエラーを含む）、章のフォルダに `.jq-ask.md` を書き、`質問文の下書きを .jq-ask.md に書きました（チャットに貼る前に読み直してください）。` を出す
  - 全部通ったら、前の `.jq-ask.md` を消す。判定まで行かなかったとき（ファイルが無いなど）は何もしない
- 中身はアプリの手元課題の質問文（`askProject.ts`）の形にそろえた: 先頭に「自分のコードが入っている・貼る前に読み直す」の注、前置き（課題 ID・最初に通らない段階の番号と題名・コンパクトソースの注・「ヒントだけ」の要望）、「結果（java Check.java の出力）」、学習者のファイルごとの「自分のコード」、「環境」。章の題名・学習段階・段階の本文は Check.java の設定に無いので入れていない（アプリの［質問文を作る］なら入る）。長い部分は 5,000 文字で切る
- 設計 10-2 の「テンプレートは TypeScript の1か所だけ」から変えた: 文の一部（前置き・要望・環境）を Check.java にも持ち、`scripts/lib/check-java.test.ts` で TypeScript の文と同じことを確かめる（workspace-build の設定の部分を増やさず、Check.java だけの変更で済ませるため）
- 確かめたこと: 作業フォルダを組み立てて、ひな形のまま `java Check.java`（`.jq-ask.md` ができる）と、模範解答を入れて `java Check.java`（全部 PASS で消える、`#/clear/` の URL が出る）を手元の JDK 25 で動かした。workspace:verify も通る

## 手元課題の仕上げ

- 実施: 2026-12-07（実装担当）。範囲: 作業フォルダ全体を開いたときのクラスの重複、Windows（CRLF・パス・`mvnw.cmd`）、p09 の Maven のコンパイルエラーの読み取り、LICENSE
- 教材の小問（`content/ch*`）と、手元課題の判定に関わる中身（ひな形・Tests.java・expected）は変えていない（ids.lock はそのまま）。p09 の `spring/` に `mvnw.cmd` を足しただけ

### 作業フォルダ全体を開いたときの `Check` の重複

| 案                                                    | 採否     | 理由                                                                                                                                                                                                                                                     |
| ----------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 章ごとに package を分ける                             | 採らない | 第0〜3章の学習者のファイルはコンパクトソース（`void main()`）で、package を宣言できない。Check.java だけ package にすると、章のフォルダをソースのフォルダとしたときに合わない                                                                            |
| `.vscode/settings.json` の `java.project.sourcePaths` | 採らない | 章のフォルダを並べても1つのプロジェクトの無名パッケージに入るので、同じ名前のクラスは重複のまま                                                                                                                                                          |
| Check.java の中のクラス名を章ごとにする               | **採る** | ファイル名は `Check.java` のまま（手順・タスク・画面の文は変わらない）。クラスは `final class JqCheckCh02`（`public` を外す。ソースファイルのまま実行はファイルの最初のクラスを動かすので、ファイル名と違ってよい）。`Jq` で始まる名前は学習者が使わない |

- `scripts/lib/workspace.ts` の `buildChapterCheckJava` が、雛形の `public class Check {` を書き換える（雛形 `java/workspace/Check.java` は `Check` のまま。clear-code.json の検証が `Check.clearCode` を呼ぶため）
- 重複していたのは `Check` だけだった（学習者・配るファイルの名前は章をまたいで重ならない。p04 と p09 の `Hero` は、p09 が Maven のプロジェクトで package も違う）
- `workspace:verify` に「全体のコンパイル」を足した: 作業フォルダの `.java`（`.jq/`・`.vscode/` と spring の章を除く）を1回の `javac` でまとめてコンパイルする。ひな形のままと、模範解答を入れたあとの2回。直す前の作業フォルダでは `クラスCheckが重複しています` が8件出た。直したあとは0件
- `.jq/` を除いた理由: `.jq` はパッケージの名前にならないフォルダなので、Java の拡張（Eclipse JDT）はソースとして数えない（はず）。ハーネスは章ごとに同じ名前なので、数えられると重複する
- 作業フォルダの README に「全体を開いてもよい（課題のファイルを開いて `Cmd+Shift+B`。ch09 は章のフォルダを開く）」を足した。手元課題の画面・準備の手順の案内（章のフォルダを開く）はそのまま

### Windows

- Check.java: 学習者のファイルの先頭の BOM を外す（javac が `'\ufeff'は不正な文字です` にする）。期待・実際・そのまま実行の出力の表示で `\r\n` を `\n` に（判定は前から JqText が同じことをしている）。判定の行（`@@jq`）の読み取りは前から `\r` を外していた
- `workspace:verify` で、模範解答を CRLF・BOM 付きにしても全段階 PASS とクリアコードになることを確かめる（直す前の Check.java では BOM でコンパイルエラーになることを手元で確かめた）
- 貼り付けの読み取り（`readCheckOutput`）: 改行は `\r\n`・`\r`・`\n` のどれでも、端末の色（ANSI のエスケープ）を消す、`JQ-COMPILE` にパスが付いていてもファイル名だけにする
- JqCheck（`readLocalOutput`）: Windows の println が出す `\r\n` を、ケースの期待・実際・そのまま実行の出力で `\n` にそろえる。`C:\…\JqCheck.java:5: エラー:` は前から読めていた（テストを足した）
- p09: `spring/mvnw.cmd`（Maven Wrapper 3.3.4 の `only-script`。`maven-wrapper-plugin:3.3.4:wrapper` で作り、`mvnw` と `maven-wrapper.properties` が今のものと同じことを確かめた）を足した。改行は CRLF（`spring/.gitattributes` の `*.cmd text eol=crlf`）。`ch09/.vscode/tasks.json` に `windows: cmd.exe /d /c mvnw.cmd test` の上書き。上の「教材担当（第9章・p09）」の表の「`mvnw.cmd`・`HELP.md` は入れない／Windows は対象外」は、`mvnw.cmd` について改めた
- 作業フォルダの README に「Windows のとき」（`Ctrl` に読みかえ、置き場所、`mvnw.cmd`）を足した。アプリの画面の文（`Cmd+Shift+B`・`~/java-quest`）は macOS のまま

### p09 の Maven のコンパイルエラー

- `./mvnw test` をわざと壊したコードで動かして集めた形（Maven 3.10.2・maven-compiler-plugin 3.16.0・JDK 25.0.5）: `[ERROR] /…/src/main/java/com/example/dungeon/Hero.java:[5,22] ';'がありません`。同じエラーが「COMPILATION ERROR」の節と最後の「Failed to execute goal」の節の2回出る。2行目からの説明（`symbol:`）は、前の節では字下げだけ、後の節では `[ERROR]   ` の後ろ。テストのコンパイル（`testCompile`）も同じ形。`-q` でも同じ行が出る。英語は `MAVEN_OPTS=-Duser.language=en` で取った
- `readCheckOutput` は、`maven: true`（`source: spring` の課題の画面）のときだけ `[ERROR] <パス>/X.java:[行,列] 文言` を読み、ファイル名・行・最初の行の文言で重複を除いて `compile-error` にする（JQ-COMPILE と同じ扱い。図鑑の判定と、次の段階の `compile-error` の記録）。Windows のパス（`C:\…`・`/C:/…`）・CRLF・色の付いた出力もテストした。テストのデータのパスは見本に置き換えた
- 手元で: zip（`java-quest-ch09.zip`）を展開し、模範解答で `sh mvnw test` → 6段階 PASS とクリアコード、壊したコードの出力 → `ScoreService.java` の2件。判定の Spring は `server.port=0` で動くので、決まったポートは使っていない

### LICENSE

- リポジトリの直下に MIT License（`Copyright (c) 2026 asahi1999`）。README の「ライセンス表記」と、ライセンスの画面の一番上（「このアプリ」。同梱しているものの表の前）に書いた。`mvnw`・`mvnw.cmd` は Apache License 2.0 の見出しのまま配る（README に書いた）

### 確かめたこと

- `npm run lint`・`format:check`・`typecheck`・`build`・`workspace:verify`（12 OK）・`workspace:verify -- --only p09`（Maven）
- `npm test`: 全部の並列（既定）では、画面のテストのうち4〜5件が時間切れで落ちることがある（このブランチの分かれ目の 6d04246 でも同じ。1つずつなら通る）。`--maxWorkers=3` で 762件すべて通った
- `npm run build` の zip を `unzip` と `ditto -x -k` で展開し、全体を1回の `javac` でコンパイル（エラー0）、各章で `java Check.java`（ひな形は段階1が FAIL）、章だけの zip（ch02）に CRLF・BOM の模範解答 → 全段階 PASS、コンパイルエラー → 正しい行の `JQ-COMPILE`、`\r\n` を出すコード（Windows の println の代わり）→ PASS と表示の崩れなし

### 未確認のまま

- VS Code の Java の拡張そのもの（全体を開いたときに Problems が0件か、`.jq` をソースに数えないか）。`javac` で同じ集まりをコンパイルしただけ
- Windows の実機（`mvnw.cmd`・`cmd.exe` のタスク・PowerShell の文言）。テストデータと、CRLF・BOM を作って確かめただけ
- Windows のコンソール（コードページ 932 など）で JqCheck.java を動かしたときの、学習者の日本語の出力の表示（ハーネスは UTF-8 のバイトをそのまま書く。判定の行は ASCII だけなので読み取りには関係しない）

## 公開直前のレビューの対応

- 実施: 2026-12-07（実装担当）。対象: 公開直前のレビュー（高1・中3・低9）。レビューの記録のファイルはリポジトリに残っていない
- 教材（`content/`）の中身は変えていない。push・main への反映はしていない
- 画面は本番のビルド（本物の教材と見本の教材）を `vite preview` とヘッドレス Chromium（一時プロファイル）で開いて撮って確かめた（画像は scratchpad）

| 指摘 | 対応     | 内容・理由                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 高   | 直した   | ［v1 のデータを削除する］は、`checkV1Deletable`（`src/db/v1/migrate.ts`）が ok のときだけ押せる。旧記録が `source: 'indexeddb'` で、v1 の DB をもう一度読んで旧記録に直したものと中身（`valid`・`data`・`raw`。キーの順は見ない）が同じこと。JSON の読み込み（`source: 'json'`）・v2 のバックアップで入った別のブラウザの旧記録・移行のあとで v1 に増えた記録では押せず、理由と「先に［v1 のデータから読み直す］」を出す。［削除する］を押したときにも照らし直し、違えば消さない。確認の文に、消えるもの（学習ログの件数と合計・週のメモ・バッジ・週の状態などと v1 の設定）を並べた |
| 中 1 | 直した   | 書く問題・並べ替え（`WriteStep`）と予想・クイズ（`PredictStep`）で、解き直しの記録（`recordReviewPass`）は1回の画面で1回だけ（`reviewedRef`）。正解のあとにもう一度実行しても、箱・点・その日の数は進まない。2回目の正解では「解き直しの正解で 1 点」の行も出ない                                                                                                                                                                                                                                                                                                                    |
| 中 2 | 直した   | 手元課題の画面で、記録できたら貼る欄を空にし、`#/clear/` から来たときは履歴の state を消す（同じ URL に `replace`）。再読み込み・戻る/進むで、クリアコードがもう一度入らない。貼る欄を空にするのは、ふつうに貼ったときも同じ（同じ結果をもう一度押して時間を二重に入れないように）                                                                                                                                                                                                                                                                                                   |
| 中 3 | 直した   | 並べ替えの盤（`ParsonsBoard`）で、［入れる］のあとは使える行の同じ位置（無ければ前の行。全部入れたら組み立てたコードの最後の行の［外す］）へ、［外す］のあとは組み立てたコードの同じ位置（無ければ前の行。空になったら使える行の先頭の［入れる］）へフォーカスを移す。読み上げ用に「…を◯行目に入れました」「◯行目「…」を外しました」を `aria-live` で出す                                                                                                                                                                                                                            |
| 低 1 | 直した   | 書きかけの rev が今の rev と違うときは、番号の並び（`.parsons-order.json`）を使わず、組み立てたコード（`Main.java`）の行を今の行から文字で探し直す（`orderFromCode`）。今の行に無い行は落とす                                                                                                                                                                                                                                                                                                                                                                                        |
| 低 2 | 直した   | 原因を下の「並列で落ちる振り返りのテスト」に書いた                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 低 3 | 直した   | 見出しを「学習時間を記録した日」にした（数えるものは変えていない）。要件 F-REFLECT-1 の「開いた日数」どおりに開いた日を数えるには、日ごとの記録を新しく持つ必要があり、公開の直前に表を増やさないため                                                                                                                                                                                                                                                                                                                                                                                |
| 低 4 | 直さない | `#/clear/` は通った段階（`?stage=<通った数>`）を開いたまま。記録の「かかった時間」の初期値は選んでいる段階の目安から作るので、時間をかけた段階（通った段階）を選んでおくほうが合う。記録は段階の選び方に関係なく正しく入る                                                                                                                                                                                                                                                                                                                                                           |
| 低 5 | 直した   | 02-requirements.md（F-PROJ-5・6 の表の下）と 03-design.md（1-1 の表の下、10-2）に「後続の実装で変えた」と1行ずつ足した                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 低 6 | 直した   | 07-release.md の「公開されたあと確かめること」に、ライセンスの画面の LICENSE のリンクを足した（main に反映するまでは 404）                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 低 7 | 直した   | `.jq-ask.md` の「自分のコード」でも BOM を外す（`java/workspace/Check.java`）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 低 8 | 直した   | 知らせの一覧の key を `${i}-${n}` に。目標（影）も `splitFrames` を通し、指示があれば最後のコマを描く                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 低 9 | 直した   | 高・中のテストを足した（設定・ウォームアップ・`#/clear/`・並べ替え）。`workspace:verify` で、ひな形を CRLF・BOM にして `java Check.java` → `.jq-ask.md` があり BOM が残らない、模範解答のあと → `.jq-ask.md` が無い、を確かめる（直す前の Check.java では「BOM が残る」で NG になることを確かめた）                                                                                                                                                                                                                                                                                  |

### 並列で落ちる振り返りのテスト

- 再現: テストの全体を2本同時に流しながら、振り返りのテストのファイルを6回流すと、4回落ちた（「残す」のあとの `text` が null）
- 原因: ホームの「次の1ステップ」のカード（`NextStepCard`・`ProjectNextCard`）は、表示したときに［つづける］へフォーカスを移す。負荷が高いと、振り返りのカードが先に出て1行を入力している途中でカードが出て、フォーカスが［つづける］に移り、残りの文字が入らなかった。待つ上限や個別の短い timeout の問題ではなかった
- 直し方: 文字を入れる欄（input・textarea・select・contenteditable）にフォーカスがあるときは、カードはフォーカスを移さない（`isEditingText`、`src/lib/browser.ts`）。実際の画面でも、読み込みが遅いと同じことが起きる。章の中身の読み込みを止めておき、入力し始めてから読み込ませるテストで再現し、直したあとに通ることを確かめた
- あわせて、共通の待つ上限（10秒）より短い個別の `timeout` を2か所消した（`ParsonsStep.test.tsx` の 8秒、`TileOutput.test.tsx` の 3秒）
- `#/clear/` の既存のテストが、記録（学習時間の書き込み）の終わりを待たずに終わり、次のテストの DB に1行入ることがあったので、終わりを待つようにした
- 確かめたこと: `npm test`（既定の並列）を3回続けて全件通った（839件）。全体を2本同時に流す負荷では、まだ7件が落ちる（初めて開く画面の遅延読み込みが10秒を超える。振り返りも「記録」の画面を開くところ）。既定の並列では起きないので、上限は変えていない

### 確かめたこと

- `npm run lint`・`format:check`・`typecheck`・`npm test`（3回）・`build`・`teavm:verify`・`test:teavm`・`e2e`・`workspace:verify`（12 OK）
- 画面: 設定の旧データの削除（移行したあとは押せて、確認の文に消えるものが出る。中身の違う v1 の JSON を読み込むと押せず理由が出る）、並べ替えのフォーカス（［入れる］［外す］のあとに `document.activeElement` が次のボタン）、`#/clear/` から記録したあとと再読み込みのあとに貼る欄が空。コンソールのエラーは 0 件
