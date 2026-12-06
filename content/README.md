# 教材の書き方（content/）

教材の作成担当のための手引き。正本は [設計書 6章](../docs/revamp/03-design.md)（形式）・[02-requirements.md 7〜8章](../docs/revamp/02-requirements.md)（カリキュラム・使ってよい文法・禁止の書き方）。食い違ったら設計書が正しい。

## 1. フォルダ

```
content/
  course.yaml          # 章の順番・題・部品（parts）・使ってよい文法・作品の版
  concepts.yaml        # 技カード
  errors.yaml          # エラー図鑑（判定の正規表現つき）
  gifts.yaml           # 宝箱のおみやげ
  errors-fixtures/     # エラー図鑑の判定を確かめるコード（<図鑑 ID>.java）
  ch00/<slug>/         # 1問1フォルダ（slug は英小文字・数字・-）
```

- 問題 ID は `ch<2桁>.<slug>`（例: `ch00.sign`）。フォルダと一致させる。**一度公開したら変えない**（記録が切れる）
- 新しい技カードは `concepts.yaml` に、部品は `course.yaml` の `parts` に足す（第0章の `parts` は仮。作るときに直してよい）

## 2. 1問のフォルダ

| 種類（`type`）                  | 置くファイル                                                                                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `card`（説明カード）            | `problem.md`。任意で `Example.java`（あれば `source` が必須、`expected/0.txt` を作る）                                                                |
| `predict`（予想）               | `problem.md`、`Program.java`（読むだけのコード）、`expected/0.txt`                                                                                    |
| `quiz`（確認クイズ）            | `problem.md` だけ                                                                                                                                     |
| `fill` `fix` `implement` `draw` | `problem.md`、`Starter.java`、`Solution.java`、`wrong/*.java`（2つ以上。`fix` は1つ以上）、`expected/<i>.txt`、任意で `alt/*.java`・`given/*.java`    |
| `parsons`（並べ替え）           | `problem.md`、`Solution.java`（並べる行の元）、`expected/<i>.txt`、任意で `distractors.txt`（ダミーの行）・`given/*.java`。書き方は 4章の「並べ替え」 |

- `Starter.java`: 学習者が最初に見るコード（画面では `Main.java`）。`Solution.java`: 模範解答（**画面にもビルドにも入らない**）
- `wrong/*.java`: よくある間違い。1行目に期待する落ち方を書く（4章）
- `alt/*.java`: 別解。全部の松明がともることを確かめる（テストが模範解答に寄りすぎていないか）
- `expected/<i>.txt`: ケース i（1始まり）の期待する出力。**手で書かない**（5章の `--update` で JDK の出力から作る）
- `Tests.java`（`judge.mode: tests`・`both`）: テスト関数で値を確かめる（書き方は 4章の「テスト関数」）

## 3. problem.md

先頭に `---` で囲んだ前書き（YAML）、そのあとに本文。

```yaml
---
id: ch00.sign # 必須。フォルダと一致
rev: 1 # 必須。判定に関わる中身を変えたら上げる
type: fill # 必須。card | predict | quiz | fill | fix | implement | draw | parsons
title: 看板を立てる # 必須。20文字まで
chapter: 0 # 必須。フォルダの章と一致
part: 1 # 必須。course.yaml の parts の n
order: 30 # 必須。章の中の並び（10刻みで空けておく）。重複不可
concepts: [println] # 必須（card・quiz は任意）。concepts.yaml の ID
minutes: 2 # 必須。1〜3。収まらなければ2ステップに分ける
goal: 看板が立つ # 任意。ホームの「できあがるとこうなる」（20文字まで）
source: compact # Java を含む種類で必須。第0〜3章は compact（void main() の形）
render: tiles # 任意。tiles = 出力をタイルで描く（絵の問題）
timeoutMs: 3000 # 任意。1000〜10000
stdin: '' # 任意。「そのまま実行」の入力（Scanner で読む。書き方は 4章の「入力（Scanner）」）
judge: # fill | fix | implement | draw | parsons で必須
  mode: output
  cases:
    - name: 看板 # 画面に出るケースの名前
expectError: # fix で必須。ひな形のままだと何が起きるか（ほかの種類は任意。無ければ test）
  kind: compile # compile | exception | test | timeout
  dex: semicolon-expected # compile・exception のとき必須（errors.yaml の ID）
  type: java.lang.ArithmeticException # exception のとき必須
inputMode: text # predict で必須。text | choice
choices: ["3\n", "4\n"] # predict の choice・quiz で必須（2〜4個）
answer: 1 # quiz で必須（0始まり）。predict の正解は expected/0.txt から決まる
reviewed: false # 必須。true のものだけ公開される
---
```

- 全部の項目と組み合わせの決まりは `src/content/schema.ts`（Zod）。種類に合わない項目（例: `predict` に `judge`）はエラー
- 絵（`draw`）は、最初のケースの `stdin` を前書きの `stdin` と同じにする。期待する出力は 80桁×40行まで
- `judge.mode`: `output`（出力の比較。`cases` が1件以上）、`tests`（テスト関数だけ。`cases` は書かない）、`both`（両方）

### タイルの魔物・色・コマ送り（`render: tiles` の問題）

- 魔物: 前書きに `tiles: { S: slime, C: chaser }` と書くと、出力の英大文字がその魔物のタイルになる（`slime` `bat` `skeleton` `chaser` `ghost` `dragon` `npc`）。書いていない英大文字は文字のまま
- 色とコマ送り: 出力の中の、行の頭が `@@jq ` の行は、タイルの表示への指示として読み、絵からは取り除く（「文字」表示と判定は出力そのまま。手元の JDK でもそのまま文字で出る）
  - `@@jq frame` … ここまでを1コマにする。画面に［前のコマ］［再生］［次のコマ］が出る（再生は押したときだけ）
  - `@@jq color <x> <y> <色>` … そのコマの x 列 y 行（0 始まり）のマスに色を重ねる。色は `red` `blue` `green` `yellow` `purple` `white`
- `Thread.sleep` で動かす代わりに `@@jq frame` で区切る（`Thread.sleep` はブラウザで使わない書き方。6章）

### 本文の見出し（これ以外の見出しはエラー）

| 見出し       | card | predict・quiz | fill・fix・implement・draw               | parsons        |
| ------------ | ---- | ------------- | ---------------------------------------- | -------------- |
| `## 説明`    | 必須 | —             | —                                        | —              |
| `## 問題`    | —    | 必須          | 必須                                     | 必須           |
| `## ヒント1` | —    | 任意          | 必須                                     | 任意           |
| `## ヒント2` | —    | —             | 必須                                     | 任意           |
| `## ヒント3` | —    | —             | 必須（答えそのものにしない）             | 任意           |
| `## 解説`    | —    | 必須          | 必須（2〜5行。模範解答の全体は書かない） | 必須（2〜5行） |

## 4. 印と宣言

### Starter.java の印（任意）

```java
void main() {
    //@fold 壁を描く（読むだけ）
    System.out.println("#####");
    //@end
    System.out.println("#...#"); //@write
}
```

- 行の末尾の `//@write` … 「書くのはここ」の行
- `//@fold <説明1行>` の行から `//@end` の行まで … 折りたたむ範囲。印の行そのものは消える
- content-build が印を取り除き、行番号にして JSON に入れる。検証も印を取り除いたコードで動かす

### 並べ替え（`parsons`）

学習者は、混ぜて出された行を「組み立てたコード」に入れて並べ、実行して判定する（書く問題と同じ判定。松明・差分・手元で実行も同じ）。

```
ch01/gold-count/
  problem.md        # type: parsons。judge・source・concepts が必須
  Solution.java     # 並べる行の元。空行は捨て、1行が1つの行になる（字下げはそのまま見せる）
  distractors.txt   # 任意。ダミーの行（1行に1つ）
  expected/1.txt    # 5章の --update で作る
```

- `Solution.java` の空行でない行が、そのまま画面の行になる。3行以上にする。`//@write` などの印は使わない
- 行は、問題 ID と `rev` から決まる順にかき混ぜて JSON に入れる（模範解答の順は JSON に残らない）
- `distractors.txt` の行は、`Solution.java` のどの行とも同じにしない（同じだと、どちらを使っても正解になる）。前後の空白を除いて比べる
- 判定は「組み立てたコード」を実行した結果で決まる。順番を入れ替えても同じ出力になる行は、どちらの順でも正解になる
- 検証（5章）は、`Solution.java` の行を上から順に並べたもの（画面で正しく並べたものと同じ）が全部の松明をともすことを確かめる。`Starter.java`・`wrong/` は使わない
- 見本は `tests/content-fixtures/good/ch01/sample-parsons`

### wrong/*.java の1行目（期待する落ち方。必須）

| 1行目                                                | 合う条件（JDK と teavm の両方で）                                                                 |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `// expect: test`                                    | コンパイルが通り、最後まで動き、**値・出力の不一致**で1つ以上落ちる（例外だけで落ちるのは不可）   |
| `// expect: exception java.lang.ArithmeticException` | コンパイルが通り、その型の例外で1つ以上落ちる                                                     |
| `// expect: compile`                                 | コンパイルエラーになる                                                                            |
| `// expect: compile semicolon-expected`              | コンパイルエラーになり、最初のエラーの文言がその図鑑の判定に当たる（英語・日本語の JDK と teavm） |
| `// expect: timeout`                                 | 時間切れ（`timeoutMs`）になる                                                                     |

- 宣言と違う落ち方（`test` のつもりが打ち間違いでコンパイルエラー など）は検証で落ちる
- 1行目は検証の前に取り除かれる（行番号が1つずれる）
- Starter の落ち方は前書きの `expectError`（無ければ `test`）

### 入力（Scanner）

ブラウザでは本物の `Scanner` の代わりのクラスが入力を読む（JDK と同じ結果になることを `java/test-vectors/scanner.json` の34組で確かめている）。

```yaml
stdin: "勇者\n3\n" # そのまま実行（出力欄）に渡す入力。画面にも「入力」として出る
judge:
  mode: output
  cases:
    - name: 勇者と3
      stdin: "勇者\n3\n" # ケースごとの入力（画面の失敗の表示にも出る）
    - name: スライムと10
      stdin: "スライム\n10\n"
```

```java
void main() {
    Scanner sc = new Scanner(System.in); // コンパクトソースでは import が要らない
    String name = sc.nextLine();
    int n = sc.nextInt();
    System.out.println(name + ": " + n * 2);
}
```

- 使えるメソッド: `next` `nextInt` `nextLong` `nextDouble` `nextBoolean` `nextLine` `hasNext` `hasNextInt` `hasNextLine` `close`（これ以外はブラウザでコンパイルエラー）
- 入力は問題が渡す。学習者は入力しない。入力の最後は改行で終える（`"3\n"`）
- **入力を読む問題はケースを2つ以上**にし、ケースごとに違う入力を渡す（入力によらず同じ文字を出す答えを落とすため）
- `Scanner` は `main` の中で作るのが基本（02-requirements.md 8-3）。ただし判定はケースごとに状態を新しくするので、`static` な `Scanner`・`static` なフィールドを書いた正しいコードも通る（設計書 5-3）。`new Scanner(System.in)` を2回作ると、2つ目には何も残らない（JDK と同じ）
- `wrong` でよく使う落ち方: 入力の順番を間違える → `// expect: exception java.util.InputMismatchException`、読む回数が多い → `// expect: exception java.util.NoSuchElementException`
- 図鑑: `InputMismatchException` は `number-format`（errors.yaml）に当たる

### テスト関数（`judge.mode: tests`・`both`）

学習者が書いたメソッドを、判定用のコードから呼んで確かめる。`Tests.java` を問題のフォルダに置く（画面には出ない。ビルドには入る）。クラス名は必ず `JqProblemTests`。

```java
final class JqProblemTests extends JqTests {
    @Override
    void run(int stage) {
        Main m = new Main(); // コンパクトソースの学習者のコードは Main というクラスになる
        check("twice(3) は 6", () -> m.twice(3), 6);
        checkNear("half(3) は 1.5", () -> m.half(3), 1.5, 1e-9);
        checkOutput("show(2) は ##", "", () -> m.show(2), "##\n");
        checkThrows("divide(1, 0) は例外", ArithmeticException.class, () -> m.divide(1, 0));
    }
}
```

| メソッド                                    | 確かめること                                                                                              |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `check(名前, () -> 値, 期待)`               | `Objects.deepEquals`（配列は中身で比べる）。**型も合わせる**（`long` を返すなら `6L`、`char` なら `'a'`） |
| `checkNear(名前, () -> 値, 期待, 誤差)`     | 小数が誤差以内で等しい（`double` は `check` で比べない）                                                  |
| `checkOutput(名前, 入力, () -> 呼ぶ, 期待)` | 入力（`""` で無し）を渡して呼び、標準出力を出力の比較と同じ決まりで比べる                                 |
| `checkThrows(名前, 例外.class, () -> 呼ぶ)` | その型（か子の型）の例外が起きる                                                                          |

- `check` 1件が松明1本。名前は画面にそのまま出るので「何を確かめるか」が分かる名前にする（例「canMove: 壁には入れない」）
- 値を作る途中で例外が起きたら、そのテストは失敗（例外の型と学習者のファイルの行が出る）
- `JqData.map("###", "#@#", "###")` で `char[][]` のマップを作れる
- `both` は出力のケースとテスト関数の両方を数える。`tests` は実行するまで松明の数が画面に出ない
- `Tests.java` は使ってよい文法の検査の対象外（ラムダを使ってよい）。ブラウザで使わない書き方（6章）は守る
- 第0〜2章ではメソッドの宣言を使わない（02-requirements.md 8-2）ので、テスト関数の問題は第3章から

## 5. 検証の動かし方

```sh
npm run content:build                                     # スキーマ・参照の検査と JSON の生成（JDK 不要）
npm run content:build -- --all                            # reviewed: false も含めて生成（開発サーバーで見るとき）
npm run content:verify -- --only ch00.sign --update       # expected/*.txt を JDK の出力から作る
npm run content:verify -- --only ch00.sign                # 1問だけ確かめる（--only ch00 で章ごと）
npm run content:verify                                    # 全部（CI の content ジョブと同じ）
npm run content:verify -- --no-teavm                      # JDK だけで速く（最後は teavm 込みで通す）
npm run content:verify -- --no-cache                      # 前に通った結果を使わずに全部動かす
npm run content:lock                                      # 公開したら ids.lock を書き直す（7章）
```

- 必要なもの: JDK 25（`java/JDK_VERSION`）と Node 24
- 確かめること: Solution・alt は JDK と teavm の両方で全部の松明がともり、ケースごとの出力が完全に一致する／Solution を JDK で2回動かして同じ出力／Solution の teavm での実行時間が `timeoutMs` の 1/3 以下／Starter・wrong は宣言した落ち方で落ちる／predict・card のコードの出力が `expected/0.txt` と一致する／既定の `toString`（`Hero@1b6d3586`）が出ない／使ってよい文法（6章）／ブラウザで使わない書き方（6章。`runtime: browser` のとき）／`errors.yaml` の fixture が判定に当たる／ハーネスの共通テストデータ（Scanner・正規化・エスケープ・double）
- `runtime: local` の問題は JDK だけで確かめる（ブラウザでは動かさないため）
- 通った問題は `.cache/content-verify/` に残り、問題のフォルダと検証の仕組みが変わらなければ次は動かさない（「前に通った結果」と出る）
- `given/*.java` の使ってよい文法の外は「注意」だけ（落とさない）。レビュー担当が見せてよいか決める
- `--update` は JDK と teavm の出力が違うときは書き直さずに落とす。差分は `git diff` で見る
- 出力: 問題ごとに `OK` / `NG`（理由）。NG が1つでもあれば終了コード 1

## 6. ブラウザで動かす問題で使わない書き方（02-requirements.md 8-3）

teavm-javac と JDK で結果が違う、または動かないもの。content-verify が `src/domain/java/prohibited.ts` で見つけて落とす（`runtime: browser` の問題の Starter・Solution・alt・Program・Example・given・Tests）。学習者のコードに当たったときは、画面の出力の下に注意が出る。

| 使わない                                                                                                                                                                  | 代わり                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `HashMap`・`HashSet`・`ConcurrentHashMap`・`Map.of`・`Set.of`・`Map.ofEntries`・`Map.copyOf`・`Set.copyOf`・`Collectors.toSet`・`toMap`・`groupingBy`（表示の順番が違う） | `TreeMap`・`LinkedHashMap`・`TreeSet` |
| `Random`・`Math.random`・`ThreadLocalRandom`・`SplittableRandom`・`StrictMath.random`・`Collections.shuffle`                                                              | 決まった配列・文字列                  |
| `getMessage`・`printStackTrace`・例外を文字にする（`println(e)`・`e + ""`・`e.toString()`・`String.valueOf(e)`・`printf("%s", e)`。メッセージが違う）                     | `getClass().getSimpleName()`          |
| `String.format`・`printf` の `%e`・`%g`・`%a`                                                                                                                             | `%.2f`                                |
| `Files`・`FileReader`・`FileWriter`・`Path`                                                                                                                               | 手元課題（第7章）                     |
| `System.in`（`new Scanner(System.in)` 以外）                                                                                                                              | `Scanner`                             |
| 現在時刻（`System.currentTimeMillis`・`LocalDate.now` など）                                                                                                              | 決まった日付                          |
| `System.getProperty`・`getenv`・`Runtime`・`Class.forName`・リフレクション                                                                                                | —                                     |
| `hashCode()` の値や既定の `toString`（`Hero@1b6d3586`）を表示                                                                                                             | `toString` を上書き                   |
| `Thread`・`Thread.sleep`・`System.exit`                                                                                                                                   | —                                     |
| `IO.println` など `IO` クラス                                                                                                                                             | `System.out.println`                  |
| 拡張 `for` の中で、そのリストを `remove`                                                                                                                                  | `removeIf`、新しいリスト              |
| 結果を使わないキャスト `(Integer) o`                                                                                                                                      | 結果を必ず使う                        |
| Java 22 以降で入った API                                                                                                                                                  | —                                     |
| 文字列・文字の8進のエスケープ（`"\036"`・`'\0'`）                                                                                                                         | `\u001e` などの `\u` の形             |
| 極端に小さい小数の表示（`Double.MIN_VALUE`・`1e-310` など）                                                                                                               | `printf` の `%.2f` など               |

ほかの決まり

- クラス名を `Jq` で始めない（判定用に予約。content-build が落とす）
- 章ごとの「使ってよい文法・API」（02-requirements.md 8章、`course.yaml` の `allow`）を守る。content-verify が Starter・Solution・Program・Example と problem.md の ```java のコードブロックを確かめる（設計書 6-10。簡易）。足りないときは前書きの `allowExtra` に理由を書く（`- api: 'String#repeat'`、`reason: 絵を描くため先取り`）
  - 検査の出力の形: キーワード（`int`）、static の呼び出し（`Math.max`）、インスタンスのメソッド（`.repeat()`。`allowExtra` には `String#repeat` と書く）、型の名前（`Scanner`）、記号（`->` `lambda` `?:` `[]` `[][]` `for-each` `<>` `::` `try-with-resources`）
  - 自分で宣言した名前（クラス・メソッド・レコードの部品）と given の名前はいつでも使える
- `double` の `println` は、普通の値（`0.1 + 0.2`・`1.0 / 3` など）なら JDK と teavm で同じ（`java/test-vectors/double.json`）。`printf` に限らなくてよい
- 判定は「そのまま実行」・ケース1件ずつ・テスト関数（段階ごと）を、それぞれ新しい状態で動かす（設計書 5-3）。`static` なフィールドは前のケースの値を持ち越さない。学習者の `main` は「そのまま実行」とケースの数だけ呼ばれるので、標準エラーに書いたものも回数分出る
- 出力の上限（2,000行・10万文字）は、そのまま実行・ケース1件・テスト関数の段階ごと（設計書 5-3 の単位ごと）。1回の出力が 2,000 行を超えないようにする（超えると Solution が「出力の上限」で落ちる）

## 6-2. 手元課題（content/projects/pNN。設計書 6-6・6-7）

```
content/projects/p02/
  project.md            # 前書き（id・rev・chapter・title・source・mainFile・learnerFiles・stages）＋本文
  starter/Floor.java    # 作業フォルダに入るひな形（learnerFiles の全部）
  solution/Floor.java   # 模範解答（zip にもビルドにも入らない）
  Tests.java            # mode: tests・both の段階があるとき（クラス名 JqProblemTests。run(int stage) で段階ごとに分ける）
  expected/<段階>-<i>.txt  # mode: output・both の段階のケースの期待する出力（手で書かない）
```

- 段階の項目: `id`（記録は `p02.floor`。変えない）・`n`・`title`・`minutes`（5〜25）・`mode`・`cases`・`file`（その段階で書くファイル。無ければ `mainFile`）
- 本文の見出し: `## 段階1`、`## 段階1 ヒント1`〜`3`、…、`## まとめ`
- 第0〜2章はメソッドの宣言を使わないので、段階ごとに別のファイルにして、Tests.java の `checkOutput(名前, 入力, () -> new Floor().main(), 期待)` で確かめる（出力の比較は完全一致なので、1つのプログラムで段階ごとの違う絵には合わせられない）
- 手元課題は JDK だけで動かす（`Files` などブラウザで使えないものも使える）
- 確かめ方: `npm run workspace:verify`（ひな形は段階1が FAIL、模範解答は全段階 PASS と正しいクリアコード）。`expected` は `npm run workspace:verify -- --update` で作る。`--only p02` で1つだけ
- 作業フォルダを手元で見る: `node scripts/workspace-build.ts --all --dir <フォルダ>` → 章のフォルダで `java Check.java`
- `course.yaml` の章の `project` と、課題の `chapter` を合わせる
- `source: spring`（p09）: `Check.java` を使わない。`spring/` にプロジェクトのひな形（`pom.xml`・`mvnw`・`mvnw.cmd`（Windows 用。改行は CRLF のまま）・`.mvn/wrapper/`・`src/main/resources/`）を置き、作業フォルダの `chNN/dungeon-web/` にそのまま入る。`starter/`・`solution/`・`given/` のファイルは `src/main/java/com/example/dungeon/`（名前が `Test.java` で終わるものは `src/test/java/…`）に入る。`Tests.java` は JUnit のテスト `JqStagesTest`（`@@CONFIG` の印は Check.java と同じ）で、`./mvnw test` が段階の結果とクリアコードを出す。確かめ方は `npm run workspace:verify -- --only p09`（Maven と依存のダウンロードが要る。ふだんの `workspace:verify` は飛ばす）

## 7. 公開まで（設計書 6-11）

1. フォルダを作る（`reviewed: false`）
2. `npm run content:verify -- --only <id> --update` で `expected` を作り、差分を見る
3. レビュー担当がチェックリストで確かめる（問題文だけから期待する出力を書いて `expected` と比べる、ヒント3が答えそのものでない、解説が出力と矛盾しない、まだ習っていない用語が無い、1〜3分で終わる）
4. `reviewed: true` にして **`npm run content:lock`**（`content/ids.lock` に ID・rev・判定に関わる中身のハッシュを足す）、コミット。CI の content ジョブが通れば公開される
5. 公開済みのものの判定に関わる中身（Starter・Tests・given・ケース・expected・judge・stdin・Program・選択肢など）を変えたら `rev` を上げて `npm run content:lock`。本文（問題文・ヒント・解説）の直しだけなら要らない

- `content:build`（`npm test` などの前にも動く）が、ids.lock と合わないと落とす: 公開済みの ID が無くなった（消すなら ids.lock の行を手で消し、理由をコミットに書く）／中身が変わったのに rev が同じ／公開したのに ids.lock に無い
- 別の作業ツリーで作った章を取り込むときは、取り込んだあとに `npm run content:lock` をもう一度実行する（ids.lock は1つのファイルなので）

- **模範解答の中身を、コミットのメッセージ・プルリクエスト・エージェントの返答に書かない**（「第0章 8問追加、CI 全通過」程度にする）
- 見本は `tests/content-fixtures/good/`（形式の見本。本物の教材ではない）
