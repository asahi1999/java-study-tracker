# Java ダンジョン工房（java-study-tracker v2）

[![CI](https://github.com/asahi1999/java-study-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/asahi1999/java-study-tracker/actions/workflows/ci.yml)

ブラウザで Java を書いて動かし、出力の文字でダンジョンを描きながら Java を学ぶアプリです。

- 公開URL：https://asahi1999.github.io/java-study-tracker/
- ログイン不要。サーバーなし。データはすべて自分のブラウザの中に保存します
- Chrome 推奨。PWA としてインストールでき、オフラインでも Java を実行できます

![ホーム。次の1ステップと、育っているダンジョン](docs/screenshots/home.png)

## 作った目的

Java を一から学ぼうとしても、勉強が続かないことはよくあります。

v1 は「学習の進み具合と時間を記録するアプリ」でした。ただ、記録するだけでは、勉強そのものを続ける助けにはなりにくいものでした。勉強が続かない理由を書き出すと、よくあるものは4つです。

| 続かない理由                       | v2 での解き方                                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1回が重く感じて、始められない      | 最小単位は1〜3分の「ステップ」。開いたら次の1ステップがもう出ている。書きかけは自動で保存        |
| 何から手をつければいいか分からない | 道は1本。ホームには次の1つだけを出す。持ち時間（5分・15分・30分以上）を選べば、合うものを1つ出す |
| 開くまでに、ほかのことに気が移る   | PWA にして Dock から1クリックで開く。実行から結果まで約1秒                                       |
| Java の勉強が退屈に感じる          | 標準出力の文字がそのままダンジョンのタイルになる。章ごとに自分のダンジョンが育つ                 |

そこで v2 は、記録するアプリではなく「開いたらそのまま Java を書いて動かすアプリ」に作り直しました。

## どんな体験か

1. アプリを開くと、ホームに「次の1ステップ」が出ている
2. 「つづける」を押す。エディタにひな形（または書きかけ）が入っている
3. `⌘ Enter` で実行。出力の `#` が壁、`.` が床のタイルになり、テストの数だけ松明がともる
4. 全部ともるとクリア。「次のステップへ」と「ここで終える」が同じ大きさで並ぶ。やめても何も言われない

![ステップの画面。コードを実行すると、出力がタイルで描かれる](docs/screenshots/step.png)

- 罪悪感を生まないように、連続学習日数・遅れの警告・予定との比較は出しません
- 7日以上空いたら「おかえりの宝箱」（易しい解き直し1問と、タイルの見た目の替え）が出ます
- 「今週は Java を休む」を自分で選べます。選んだ週は完走見込みの計算から外します

## 主な機能

- **ステップ**：説明カード・出力の予想・クイズ・穴埋め・修理・実装・絵の7種類
  - ヒントは3段（方向 → 具体例 → ほぼ答え）
  - エラーは日本語で「何が起きた・よくある原因・直し方」を出し、その行へ移動できる
- **教材**：第0〜9章（はじめの一歩 → 変数 → 条件とくりかえし → 配列とメソッド → クラス → 継承 → コレクション → 例外 → ラムダと Stream → Spring Boot 入門）
- **手元課題**：章ごとに1本。VS Code と JDK 25 で書き、`java Check.java` の結果（クリアコード）をアプリに貼ると記録される
- **地図**：全章のステップと手元課題の一覧。どこからでも始められる
- **作品**：章ごとに育つダンジョン（v0.1 → v0.2 …）。自分のコードと出力を飾る
- **図鑑**：技カード（文法を初めて使ってクリアすると手に入る）と、エラー図鑑（出したエラーを「発見」、直すと「捕獲」）
- **レベル**：クリアしたステップで上がる。時間ではなく「できたこと」に付く
- **ペース**：今のペースで続けたときの完走見込み（日付だけ。遅れとは書かない）
- **記録**：週ごとの学習時間（画面が見えていて操作がある間だけ、自動で数える）と、v1 の記録（旧記録）
- **質問文を作る**：問題文・自分のコード・結果・今の学習段階をまとめた文章をコピーし、Claude などのチャットを新しいタブで開く。アプリから外へは何も送らない
- **手元で実行**：ブラウザで動かないときは、1ファイル（`JqCheck.java`）を手元の JDK で動かして、出力を貼ると判定される
- **問題を報告**：教材がおかしいときに、GitHub の Issue 作成画面を題名と本文入りで開く
- **設定**：テーマ（ライト／ダーク／システム）、タイルの大きさ、Java 実行環境の状態、エクスポート／インポート（JSON）

| 地図                                    | 図鑑                                    |
| --------------------------------------- | --------------------------------------- |
| ![地図の画面](docs/screenshots/map.png) | ![図鑑の画面](docs/screenshots/dex.png) |

スクリーンショットは見本のデータで撮ったものです。

## 使い方

### ブラウザ

- **Chrome（PC）を使ってください。** ブラウザ内の Java は WasmGC が必要です
- ほかのブラウザでは、ステップ画面の上に「Chrome で開く」の案内が出ます。書く問題は「手元で実行」で最後まで進められます
- スマホは「読める・崩れない」までの対応です。書く問題は PC を勧めます

### PWA のインストール

1. Chrome で公開URLを開く
2. アドレスバーのインストールのボタンから、アプリとしてインストールする
3. Dock のアイコンを右クリック →「オプション」→「Dock に追加」

- 手順はアプリの「準備の手順」（`#/setup`）にもあります
- Java の実行環境（約7.6MB）は、最初に開いたときに裏でダウンロードします。終われば、ネットなしでも全画面・全教材・Java の実行が動きます。保存済みかどうかは設定画面で分かります

### 手元課題の準備

1. JDK 25 を入れる（Temurin など）。ターミナルで `java -version` を確かめる
2. VS Code を入れる
3. アプリから作業フォルダの zip（`java-quest.zip`）を落とし、ホームに `~/java-quest` として展開する
4. 章のフォルダを開く（例：`code ~/java-quest/ch00`）
5. `Cmd+Shift+B` で `java Check.java` が動く。ターミナルに段階ごとの PASS／FAIL とクリアコードが出る
6. クリアコード（または出力まるごと）をアプリの手元課題の画面に貼る

## 技術

### 全体の構成

```
[教材 content/] --content-build--> [src/content/generated/*.json] --Vite--> [画面]
      |
      +--content-verify--> JDK 25 と teavm-javac（Node）で動かして、出力を比べる
      +--workspace-build--> [public/java-quest/*.zip]（手元課題の作業フォルダ）

[画面（メインスレッド）]
   JavaRunner --> compile.worker（常駐: javac + TeaVM）--> app.wasm
              --> run.worker（毎回新しく作る: app.wasm を実行。時間切れで止める）
   IndexedDB（java-study-tracker-v2） <-- 起動時に v1 の DB を読むだけ
   Service Worker: アプリ本体は事前キャッシュ、Java 実行環境とフォントは初回に使ったときにキャッシュ
```

### 使ったもの

| 用途              | 使ったもの                                                  |
| ----------------- | ----------------------------------------------------------- |
| 言語              | TypeScript 6（strict）、Java 25（教材・判定のハーネス）     |
| UI                | React 18、Tailwind CSS 3、React Router 7（HashRouter）      |
| エディタ          | CodeMirror 6                                                |
| ブラウザ内の Java | teavm-javac（TeaVM 0.17.0 ＋ OpenJDK の javac を Wasm に）  |
| ビルド            | Vite 8                                                      |
| データ保存        | IndexedDB（Dexie.js 4 + dexie-react-hooks）                 |
| 状態管理          | Zustand 5（画面をまたぐ一時的な状態だけ）                   |
| 入力チェック      | Zod 4（インポートする JSON・教材の前書き）                  |
| PWA               | vite-plugin-pwa（Workbox）                                  |
| テスト            | Vitest + React Testing Library + fake-indexeddb、Playwright |
| コード品質        | ESLint + Prettier                                           |
| CI/CD             | GitHub Actions → GitHub Pages                               |
| 実行環境          | Node.js 24、JDK 25（Temurin）                               |

### ブラウザ内の Java 実行（teavm-javac）

- OpenJDK の javac と TeaVM を WebAssembly にした teavm-javac を、リポジトリに同梱して自分で配信しています（`public/java/teavm-javac/0.17.0-pg4/`）
- 選んだ理由
  - 無料で、外部のサーバーに頼らない（お金をかけない、サーバーを持たない、という条件）
  - オフライン（PWA）で動く
  - Java 25 の文法（`void main()` のコンパクトソース、record など）まで通る。手元の JDK 25 と学ぶ内容がずれない
  - 2回目以降の実行は 0.5 秒前後で、すぐ結果が出る
- 比べて採らなかったもの：CheerpJ（無料枠は CDN 必須でオフライン不可）、外部の実行 API（サーバーに頼る）、Doppio（Java 8 止まり）など
- 同梱ファイルは `SHA256SUMS` で固定し、CI で毎回照合します（`npm run teavm:verify`）
- 学習者のコードは Web Worker の中の Wasm で動かします。実行用の Worker は毎回作り直し、時間切れ・出力の上限で止めます
- TeaVM には `Scanner` が無いので、JDK と同じ動きをする代わりの `Scanner` を作りました。JDK との一致は、入力と結果の組で確かめています

### 判定のハーネス

- 判定は「ブラウザ・手元・CI で同じ Java のハーネス」（`java/harness/`）を使います
  - ブラウザ：teavm-javac でハーネスと学習者のコードを一緒にコンパイル
  - 手元：1ファイルの `JqCheck.java`、手元課題は `Check.java`
  - CI：JDK 25 と teavm-javac（Node）の両方
- 判定の形は2つ：出力の比較と、テスト関数（`check(名前, 実際の値, 期待する値)`）
- ハーネスは結果を「判定の行」（JSON）で出し、画面はそれを読むだけです。どこで動かしても同じ結果になります
- 判定の単位（そのまま実行・ケース1件・段階ごとのテスト）ごとに、`static` な状態を新しくします。ブラウザでは Wasm のインスタンスを、JDK ではクラスローダーを作り直します

### 教材の自動検証

- 教材は1問1フォルダの本物の `.java` です（`Starter.java`・`Solution.java`・`wrong/`・`expected/`・`problem.md`）
- `npm run content:verify` が全問を確かめます
  - 模範解答と別解が、JDK 25 と teavm-javac の両方で通り、出力が一致する
  - ひな形と「よくある間違い」（`wrong/`）が、決めたとおりに落ちる
  - その章で「使ってよい文法」だけを使っている
  - ブラウザと JDK で結果が変わる書き方（`HashMap` の順番、`Random`、例外のメッセージなど）を使っていない
- 手元課題は `npm run workspace:verify` で、作業フォルダを組み立てて全課題の `Check.java` を JDK で動かします
- 問題 ID と判定の中身は `content/ids.lock` に記録し、ID を変えない・判定を黙って変えないことを確かめます
- 文章は作成者とは別のレビューを通し、`reviewed: true` のものだけを公開します

### v1 からの移行

- v2 は新しい DB（`java-study-tracker-v2`）を使います。v1 の DB（`java-study-tracker`）は読むだけで、書き込みません
- 起動時に v1 の DB を読み、学習ログ・メモ・リポジトリの URL・バッジを「旧記録」として引き継ぎます
- v1 の DB はスキーマを宣言せずに開きます。宣言と実物が違うと、Dexie が版を上げて作り直すことがあるためです。v1 へのトランザクションが全部読み取りだけであることを、テストで確かめています
- 読めなかったときのために、v1 のデータを JSON で書き出すボタンがあります

### PWA

- vite-plugin-pwa（Workbox）で、アプリ本体と教材を事前キャッシュします
- teavm-javac（約7.6MB）は事前キャッシュに入れず、初回に使ったときのキャッシュ（CacheFirst）に入れます。インストールのたびに 7.6MB を落とさないためです。版はフォルダ名に入れているので、中身は変わりません
- 更新は「更新があります［更新する］」を押したときだけ。書きかけを保存してから再読み込みします

### CSP

- 本番の `index.html` に `<meta>` で CSP を付けます（`script-src 'self' 'wasm-unsafe-eval'`、`connect-src 'self'` など。`unsafe-eval` なし）
- 学習者の Java から JavaScript を呼ぶ口は渡しません。アプリから外への通信もしません
- 教材と旧記録の Markdown は、生の HTML を通さずに描きます

## 工夫したこと

- **出力の文字をそのままタイルにした**\
  独自の描画 API を作らず、`System.out.println("#####")` の文字をタイルにしました。手元のターミナルでも同じ文字が出るので、ブラウザと手元で学ぶことが変わりません。判定も文字列の比較だけで済みます。
- **判定を1つの Java のハーネスにまとめた**\
  ブラウザ・手元・CI で同じハーネスを使い、結果を JSON の行で返します。「ブラウザでは通るのに手元では落ちる」が起きにくい作りです。
- **教材を CI で自動検証した**\
  模範解答が通るだけでなく、よくある間違いがちゃんと落ちるか、JDK と teavm-javac で出力が一致するかまで確かめます。教材を足すたびに手で確かめなくて済みます。
- **AI 機能を入れずに、質問しやすくした**\
  お金をかけない条件なので、アプリから AI は呼びません。代わりに、問題文・自分のコード・エラーをまとめた質問文を作り、自分でチャットに貼れるようにしました。
- **罪悪感を生まない表示**\
  v1 には連続日数や遅れの警告がありました。v2 では、休んだときに開きにくくなる表示（連続日数・遅れ・減る数字）を出さず、休んだあとは宝箱で迎えます。
- **作る順番を「すぐ使える」に合わせた**\
  全部できるのを待たずに、第0章だけで遊べる状態を最初に作りました。作り終わるのを待たずに使い始められるようにするためです。
- **決めた理由を文書に残した**\
  要件、設計、見た目の仕様、実装中に設計から変えたこと、公開の手順を [docs/revamp/](docs/revamp/) に残しています。なぜその作りにしたのかを、あとから追えます。
- **AI と一緒に開発した**\
  v1 と同じく Claude Code を使いました。設計・実装・教材の作成・レビューを役割ごとに分けて進めています。

## 苦労したこと

実装中に本当にぶつかったものだけを書きます。詳しくは [docs/revamp/06-impl-notes.md](docs/revamp/06-impl-notes.md)。

- **teavm-javac と JDK の細かい違い**\
  teavm-javac は、文字列の8進のエスケープ（`"\036@@"`）の直後の1文字を落としました。JDK では正しく動きます。1文字ずつのコードを両方で出して比べて見つけ、制御文字は `\uXXXX` で書くようにし、教材の禁止リストにも足しました。
- **teavm のプログラムが終わらない**\
  `main` が最後まで動いても、終わりの知らせが届かず時間切れになりました。teavm は `System.exit` でしか終わりを知らせないので、ハーネスは必ず `System.exit` で終えるようにしました。
- **ケースをまたいで `static` の値が残る**\
  同じ実行の中でケースを続けて動かしていたので、`static` なフィールドの値が次のケースに持ち越され、正しいコードが落ちていました。判定の単位ごとに、ブラウザは Wasm のインスタンス、JDK はクラスローダーを作り直す形に設計ごと改めました。
- **CSP でフォントが止められた**\
  Vite は小さいフォントを `data:` URI にして CSS に埋め込みます。CSP の `font-src 'self'` で止められていました。開発サーバーには CSP を付けないので気づかず、本番のビルドを動かす e2e で見つけました。フォントだけ埋め込まない設定にしました。
- **オフライン用のキャッシュが当たらない**\
  Java の実行環境をキャッシュしたのに「保存済み」になりませんでした。`vite preview` が JS に `Vary: Origin` を付けていて、キャッシュの照合で外れていました。`ignoreVary` で照合するようにしました。
- **負荷が高いとテストが時間切れになる**\
  ほかの作業で javac・teavm が動いていると、教材の検証のテストが時間の上限で落ちました。中身の失敗ではありませんでした。上限を延ばす前に、まず負荷を確かめて流し直すようにしました。

## 開発

### 始め方

Node.js 24 と JDK 25 が必要です（JDK は教材の検証と手元課題の確認に使います）。

```bash
npm ci
npm run dev          # 開発サーバー（http://localhost:5179/java-study-tracker/）
```

- `npm run dev` の前に、教材の JSON と作業フォルダの zip を作ります（`predev`）
- 開発サーバーはポート 5179 に固定しています。ポートが変わると IndexedDB の保存先が変わり、記録が見えなくなるためです

### コマンド一覧

| コマンド                   | 内容                                                                    |
| -------------------------- | ----------------------------------------------------------------------- |
| `npm run dev`              | 開発サーバー                                                            |
| `npm run build`            | 型チェック＋作業フォルダの zip＋本番用のビルド                          |
| `npm run preview`          | ビルド結果の確認                                                        |
| `npm run lint`             | ESLint（`lint:fix` で直す）                                             |
| `npm run format:check`     | Prettier の整形の確認（`format` で整形）                                |
| `npm run typecheck`        | 型チェック（画面・設定・スクリプト）                                    |
| `npm test`                 | 単体テストと画面のテスト（`test:watch`、`coverage` もある）             |
| `npm run test:teavm`       | 本物の teavm-javac と JDK を使うテスト                                  |
| `npm run e2e`              | Playwright の通しのテスト（見本の教材でビルドして Chromium で動かす）   |
| `npm run content:build`    | 教材を JSON にする                                                      |
| `npm run content:verify`   | 教材を JDK 25 と teavm-javac で動かして確かめる（`--only <ID>` で1問）  |
| `npm run content:lock`     | `content/ids.lock` を書き直す                                           |
| `npm run workspace:build`  | 手元課題の作業フォルダの zip を作る                                     |
| `npm run workspace:verify` | 全課題の `Check.java` を JDK で動かして確かめる                         |
| `npm run teavm:verify`     | 同梱の teavm-javac を `SHA256SUMS` で照合する                           |
| `npm run classlib:patch`   | 代わりの `Scanner` を入れた classlib を作る（`classlib:verify` で照合） |

### ディレクトリ構成

```
content/               # 教材（1問1フォルダの .java と problem.md）、手元課題（projects/）
java/                  # 判定のハーネス、代わりの Scanner、手元課題の Check.java、共通テストデータ
scripts/               # content-build・content-verify・workspace-build などのスクリプト
public/java/           # 同梱する teavm-javac と、代わりの Scanner の classlib
src/
├── app/               # 起動・ルーティング・レイアウト・PWA の更新
├── features/          # 画面ごとの部品（home・step・map・works・dex・journal・settings など）
├── components/        # エディタ・タイル・松明などの共通部品
├── domain/            # 計算（次のステップ・レベル・見込み・判定の読み取り・移行など。純粋関数）
├── runtime/java/      # JavaRunner と Worker（ブラウザ内の Java 実行）
├── db/                # v2 の DB（v2/）と、v1 の DB を読む部分（v1/）
└── content/           # 教材のスキーマと読み込み
tests/                 # テストの共通設定、e2e、見本の教材と v1 の fixture
docs/revamp/           # v2 の要件・設計・実装の記録
docs/SPEC.md           # v1 の仕様書（履歴として残す）
```

- テストは対象ファイルの隣に置いています
- 公開は `main` への push で動きます（CI が通ったら `deploy.yml` が GitHub Pages に公開）。手順は [docs/revamp/07-release.md](docs/revamp/07-release.md)

## データについての注意

- データはブラウザごと・URL ごとに保存されます。**PC とスマホ、開発サーバーと本番では共有されません。** 移すときは、設定画面の「エクスポート」と「インポート」（JSON）を使ってください
- 起動時に保存の継続（`navigator.storage.persist()`）を頼んでいますが、大事な記録は定期的にエクスポートしてください
- ブラウザの「サイトデータの削除」をすると、記録も消えます
- v1 の DB は消さずに残しています（読むだけ）

## ライセンス表記

- このリポジトリのコード（アプリ・スクリプト・教材・手元課題の作業フォルダ）は [MIT License](LICENSE) です（Copyright (c) 2026 asahi1999）。下の同梱物と、作業フォルダに入れている Maven Wrapper（`mvnw`・`mvnw.cmd`。Apache License 2.0）は、それぞれのライセンスのままです
- 同梱している teavm-javac・TeaVM は Apache License 2.0 です。teavm-javac が使う OpenJDK の部品は GPLv2 と Classpath Exception で提供されています
- 告知の全文は [public/java/teavm-javac/0.17.0-pg4/THIRD_PARTY_NOTICES.md](public/java/teavm-javac/0.17.0-pg4/THIRD_PARTY_NOTICES.md)、取得元は [SOURCE.md](public/java/teavm-javac/0.17.0-pg4/SOURCE.md) にあります。アプリの「ライセンス」画面からも見られます
