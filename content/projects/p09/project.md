---
id: p09
rev: 1
chapter: 9
title: Web 版ダンジョン
source: spring
mainFile: DungeonController.java
learnerFiles:
  - DungeonController.java
  - Hero.java
  - FloorMap.java
  - Score.java
  - ScoreController.java
  - ScoreService.java
  - ScoreServiceTest.java
stages:
  - id: hello
    n: 1
    title: 起動して /api/hello
    file: DungeonController.java
    minutes: 20
    mode: tests
  - id: hero
    n: 2
    title: 勇者を JSON で返す
    file: Hero.java
    minutes: 15
    mode: tests
  - id: map
    n: 3
    title: マップを JSON で返す
    file: FloorMap.java
    minutes: 20
    mode: tests
  - id: scores
    n: 4
    title: スコアを POST で受け取る
    file: ScoreController.java
    minutes: 25
    mode: tests
  - id: service
    n: 5
    title: Service に分けてランキング
    file: ScoreService.java
    minutes: 25
    mode: tests
  - id: test
    n: 6
    title: テストを1本書く
    file: ScoreServiceTest.java
    minutes: 20
    mode: tests
reviewed: true
---

## 段階1

Spring Boot のアプリを動かします。フォルダは `ch09/dungeon-web` です。

1. ターミナルで `cd ~/java-quest/ch09/dungeon-web` に移り、`./mvnw spring-boot:run` を打ちます
2. 最初の1回は、Maven と部品（依存。合わせて約60MB）をダウンロードします。速い回線で約20秒、遅い回線では数分かかります。待つ間に `src/main/java/com/example/dungeon/DungeonWebApplication.java` を読みます
   - はじめの数十秒は、何も出ないことがあります（Maven を取ってきています）。そのあと `Downloading from central: …` の行がたくさん流れます。止まって見えても待ちます
   - 2回目からはダウンロードしないので、数秒で起動します
3. `Started DungeonWebApplication` と出たら起動できています。ブラウザで `http://localhost:8080/` を開くと、配った画面が出ます（まだマップはありません）
4. ターミナルで `Ctrl+C` を押して止めます

次に `DungeonController.java` を書きます。`GET /api/hello` で、次の文字を返します。

```text
ようこそ、ダンジョンへ！
```

- もう一度起動して `http://localhost:8080/api/hello` を開くと、この文字が出ます
- 判定は、VS Code で `Cmd+Shift+B` です（`sh mvnw test` が動きます）。起動したアプリは、判定の前に `Ctrl+C` で止めておきます
- 判定の結果は、長いログの下のほうの `JQ-CHECK` から始まる行です
- コンパイルエラーのときは `JQ-CHECK` が出ません。`[ERROR] …/Hero.java:[3,51] …` の形で、ファイルと [行,列] が出ます。その行を直してから、もう一度判定します
- `./mvnw: Permission denied` と出たら、`sh mvnw spring-boot:run` と打ちます
- `Port 8080 was already in use` と出たら、ほかのアプリが 8080 を使っています。`./mvnw spring-boot:run -Dspring-boot.run.arguments=--server.port=8081` で 8081 にします

## 段階1 ヒント1

クラスに付けるアノテーションが1つ、メソッドに付けるアノテーションが1つ要ります（カード「URL とメソッドをつなぐ」）。

## 段階1 ヒント2

クラスには `@RestController`、メソッドには `@GetMapping("URL")` を付けます。メソッドは `String` を返します。

## 段階1 ヒント3

`@GetMapping("/api/hello")` を付けた `public String hello()` を書き、`return` で文字を返します。`！` は全角です。

## 段階2

勇者を JSON で返します。

1. `Hero.java` に record `Hero` を書きます。部品は `name`（`String`）・`hp`（`int`）・`maxHp`（`int`）の3つです
2. `DungeonController.java` に、`GET /api/hero` で `Hero` を返すメソッドを足します。名前は `勇者`、HP は 30、最大 HP も 30 です

`http://localhost:8080/api/hero` を開くと、次のように出ます。

```text
{"name":"勇者","hp":30,"maxHp":30}
```

- 起動し直すと、配った画面（`http://localhost:8080/`）の上に勇者の HP が出ます
- コードを変えたら、起動し直します（`Ctrl+C` で止めて、もう一度 `./mvnw spring-boot:run`）

## 段階2 ヒント1

record を返すと、Spring Boot が JSON に変えます。部品の名前が、JSON のキーになります。

## 段階2 ヒント2

`Hero.java` には `package com.example.dungeon;` の下に `public record Hero(…) {}` を書きます。部品の名前は `maxHp` のように、JSON のキーと同じにします。

## 段階2 ヒント3

メソッドは `@GetMapping("/api/hero")` を付けて、戻り値の型を `Hero` にします。中は `return new Hero(…);` の1行です。

## 段階3

マップを JSON で返します。配った `Floors.java` の `Floors.rows(階)` が、その階のマップ（`List<String>`）を返します。

1. `FloorMap.java` に record `FloorMap` を書きます。部品は `floor`（`int`）と `rows`（`List<String>`）です
2. `DungeonController.java` に、`GET /api/maps/{floor}` で `FloorMap` を返すメソッドを足します。`{floor}` の数を、メソッドの引数で受け取ります

`http://localhost:8080/api/maps/1` は、次のように出ます（途中は略）。

```text
{"floor":1,"rows":["##########","#@...#...#", … ,"##########"]}
```

- 起動し直して `http://localhost:8080/` を開くと、マップが描かれます。マップを押してから矢印キーで歩けます
- 判定は 1階と 2階を確かめます

## 段階3 ヒント1

URL の `{floor}` の部分を引数で受け取るアノテーションがあります（カード「URL とメソッドをつなぐ」）。

## 段階3 ヒント2

`@GetMapping("/api/maps/{floor}")` を付け、引数を `@PathVariable int floor` にします。

## 段階3 ヒント3

`return new FloorMap(floor, Floors.rows(floor));` の形です。`FloorMap.java` には `import java.util.List;` が要ります（ひな形に書いてあります）。

## 段階4

ゴールした記録（スコア）を受け取ります。

1. `Score.java` に record `Score` を書きます。部品は `name`（`String`）と `steps`（`int`。ゴールまでの歩数）です
2. `ScoreController.java` に、スコアを覚えておく `List<Score>` のフィールドを置きます
3. `POST /api/scores` で、送られた JSON を `Score` で受け取って List に足し、受け取った `Score` をそのまま返します
4. `GET /api/scores` で、覚えたスコアを全部（登録した順に）返します

送られる JSON は、次の形です。

```text
{"name":"ユウ","steps":40}
```

- 起動し直して配った画面でゴールし、名前を入れて「記録する」を押すと、下の「記録」に出ます
- POST はブラウザの URL 欄からは送れません。配った画面のボタンで送ります
- 記録はメモリーにだけあるので、アプリを止めると消えます

## 段階4 ヒント1

送られた JSON を引数で受け取るアノテーションがあります。URL の `{…}` を受け取るものとは別です。

## 段階4 ヒント2

`@PostMapping("/api/scores")` を付け、引数を `@RequestBody Score score` にします。フィールドは `private final List<Score> scores = new ArrayList<>();` です。

## 段階4 ヒント3

POST のメソッドは `scores.add(score);` のあと `return score;`。GET のメソッドは `@GetMapping("/api/scores")` を付けて、List を返します。

## 段階5

スコアを覚える仕事とランキングを、`ScoreService` に移します（カード「層に分ける」）。

1. `ScoreService.java` に、`@Service` を付けたクラス `ScoreService` を書きます。`List<Score>` のフィールドと、次の3つのメソッドを持ちます
   - `add(Score score)` … 1件足す
   - `all()` … 全部を、登録した順で返す
   - `top3()` … 歩数の少ない順に3件（3件より少なければ、あるだけ）。同じ歩数なら、先に登録したほうが上
2. `ScoreController.java` は、コンストラクタで `ScoreService` を受け取ります。List のフィールドは消し、`ScoreService` のメソッドを呼びます
3. `GET /api/ranking` で `top3()` を返します

- `top3()` を呼んでも、`all()` の順番は変わらないようにします
- 起動し直すと、配った画面の「ランキング」に上位3件が出ます

## 段階5 ヒント1

`ScoreController` が `new ScoreService()` を書くのではなく、コンストラクタの引数で受け取ります。渡すのは Spring Boot です。

## 段階5 ヒント2

`top3()` は第8章の Stream です。`sorted` で歩数の順に並べ、`limit` で3件にします。`sorted` は同じ値の順番を変えません。

## 段階5 ヒント3

`ScoreController` に `private final ScoreService service;` と、`this.service = service;` だけのコンストラクタを書きます。並べ方は `Comparator.comparingInt(Score::steps)` です。

## 段階6

`ScoreService` のテストを1本書きます。`ScoreServiceTest.java`（`src/test/java` の下）に、`@Test` を付けたメソッドを1つ書きます。

1. `new ScoreService()` で作り、スコアを4件足します
2. `top3()` の結果を、`assertEquals(期待する値, 実際の値)` で確かめます

- Spring Boot は起動しません。`ScoreService` を `new` するだけのテストです
- 判定は、テストのメソッドを動かして、通るかを見ます。`Cmd+Shift+B` の結果に `Tests run:` と `BUILD SUCCESS` も出ます
- テストが落ちると `BUILD FAILURE` と、期待（expected）と実際（but was）が出ます。わざと期待を変えて、落ちる様子も見ておきます

## 段階6 ヒント1

テストは「準備する → 呼ぶ → 確かめる」の3つに分けて書きます（クイズ「落ちたテストを読む」の例）。

## 段階6 ヒント2

record は、部品が同じなら `equals` で等しくなります。期待する値は `List.of(new Score(…), …)` で作れます。

## 段階6 ヒント3

`assertEquals(List.of(上位3件の Score), service.top3());` の形です。期待のほうを先に書きます。

## まとめ

ブラウザで遊べるダンジョンができました（v1.0）。URL とメソッドをつなぐ Controller、仕事をする Service、受け渡す record に分け、テストも1本あります。`./mvnw spring-boot:run` で起動し、`http://localhost:8080/` で遊べます。記録をファイルや DB に残すのは、3月のおかわりで扱います。
