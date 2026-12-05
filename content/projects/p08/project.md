---
id: p08
rev: 1
chapter: 8
title: 冒険の記録
source: class
mainFile: Ranking.java
learnerFiles: [Ranking.java]
stages:
  - id: parse
    n: 1
    title: 記録を読む
    file: Ranking.java
    minutes: 15
    mode: tests
  - id: ranking
    n: 2
    title: ランキング
    file: Ranking.java
    minutes: 20
    mode: tests
  - id: chart
    n: 3
    title: 魔物ごとの棒グラフ
    file: Ranking.java
    minutes: 20
    mode: tests
reviewed: true
---

## 段階1

これまでの冒険の記録から、ランキングと棒グラフを作ります。書くファイルは `Ranking.java` です（3段階とも同じファイル）。

記録は、1行が `勇者,魔物,点数` の形の文字列です（第7章のセーブデータと同じく、ただの文字）。ところどころに空の行があります。`main` は、もうできています。ターミナルで `java Ranking.java` と打つと、記録の画面が出ます（判定はしません。判定は `Cmd+Shift+B`）。メソッドを書くたびに、画面が埋まっていきます。

1つの記録は `Log`（`hero`・`monster`・`score` を持つ record）です。段階1では、文字列の行を `Log` にします。

- `parse(line)` … `"ユウ,スライム,30"` を `new Log("ユウ", "スライム", 30)` にして返す
- `parseAll(lines)` … 空の行を飛ばし、残りの行を `parse` で `Log` にした List を返す。順番は、行の順のまま。Stream で書きます
- 空の行を `parse` に渡すと、`split` の結果が1つしか無いので、`ArrayIndexOutOfBoundsException` で止まります

できると、画面の1行目はこうなります。

```text
== 冒険の記録 9件 ==
```

## 段階1 ヒント1

`parse` は、`split(",")` で3つに分けます。点数は文字列なので、`Integer.parseInt` で `int` にします。

## 段階1 ヒント2

`parseAll` は、`lines.stream()` から始めて、空の行を外す作業、1行を `Log` に変える作業、List にまとめる作業、の3つをつなぎます。

## 段階1 ヒント3

`filter` に「空ではない」ラムダ（`l -> !l.isEmpty()`）、`map` に `Ranking::parse`（自分で書いたメソッドの参照）を渡し、最後に `toList()` です。

## 段階2

ランキングと、勇者ごとの最高記録を作ります。

- `top(logs, n)` … 点数の大きい順に並べ、上から `n` 件の List を返す。同じ点数なら、勇者の名前の順。記録が `n` 件より少なければ、あるだけ。渡された List は並べかえない
- `best(logs, hero)` … 勇者 `hero` の記録のうち、点数がいちばん大きい記録を `Optional` で返す。その勇者の記録が1つも無ければ、空の `Optional`

できると、画面はこうなります。

```text
== ランキング ==
1位 ミナ 150点 ドラゴン
2位 アサヒ 90点 ゴースト
3位 ミナ 80点 ゴブリン
== 勇者ごとの最高記録 ==
アサヒ: 90点 ゴースト
ミナ: 150点 ドラゴン
ケン: 60点 コウモリ
ソラ: 記録なし
```

## 段階2 ヒント1

`top` は、第8章の「上位3件のランキング」と同じ形です。3 の代わりに `n` を使います。`logs.sort(…)` は渡された List そのものを並べかえるので、Stream の `sorted` を使います。

## 段階2 ヒント2

並べ方は `Comparator.comparingInt(Log::score)` を大きい順に逆にし、`thenComparing` で勇者の名前を足します。`best` は、その勇者の記録だけを `filter` で残してから、大きい順に並べます。

## 段階2 ヒント3

`best` の最後は、先頭の1つを `Optional` で返す `findFirst()` です。記録が1つも無ければ、`findFirst()` が空の `Optional` を返すので、`if` は要りません。

## 段階3

魔物ごとの点数の合計を、棒グラフにします。

- `totalsByMonster(logs)` … 魔物ごとの点数の合計を Map（キーが魔物の名前、値が合計）にして返す。魔物の名前の順（`TreeMap`）
- `chart(totals)` … 棒グラフの行の List を返す。1行は `魔物の名前 棒 合計`（間は空白1つ）。棒は `=` を並べたもので、いちばん大きい合計の棒が 20 個。ほかは `合計 * 20 / いちばん大きい合計` 個（割り算は切り捨て）

できると、画面の最後はこうなります。

```text
== 魔物ごとの点数 ==
コウモリ ================= 130
ゴブリン ============== 110
ゴースト ============ 90
スライム ========== 80
ドラゴン ==================== 150
```

- 判定は、メソッドのテストと、最後に `main` の画面まるごとの比べ合わせです

## 段階3 ヒント1

`totalsByMonster` は、第8章の「魔物ごとの棒グラフ」と同じ形です。`groupingBy` の2つ目に `TreeMap::new`、3つ目に点数を足すまとめ方を渡します。数えるまとめ方（`counting()`）は値が `Long` になるので、`Integer` の Map に入らずコンパイルエラーになります。

## 段階3 ヒント2

いちばん大きい合計は、第6章の `Collections.max` に `totals.values()` を渡すと取れます。1行の文字列は、`totals.entrySet()` の Stream を `map` で作れます（`for` で List に `add` しても書けます）。

## 段階3 ヒント3

`=` の数は、かけ算を先にします。`合計 / いちばん大きい合計 * 20` の順だと、整数の割り算で 0 になります。`"=".repeat(数)` で棒を作り、名前と合計を空白でつなぎます。

## まとめ

ラムダと Stream で、冒険の記録を絞り、並べ、まとめて、ランキングと棒グラフにできました。`for` で書くと何行にもなる処理が、「何をするか」を並べた1行になります。第9章では、このランキングを Spring Boot の Web API にして、ブラウザから見られるようにします。
