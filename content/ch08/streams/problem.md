---
id: ch08.streams
rev: 1
type: card
title: 流れ作業で絞る Stream
chapter: 8
part: 3
order: 70
concepts: [stream, stream-result, int-stream]
minutes: 3
source: class
allowExtra:
  - api: 'Log#score'
    reason: 説明のコードの Log は、下の例（Example.java）で宣言している record
  - api: Log
    reason: 同じ
reviewed: false
---

## 説明

「60点以上の記録の、勇者の名前の List」。`for` と `if` でも書けるが、**Stream** なら、する事を順につなげて書ける。

```java
List<String> names = logs.stream()
        .filter(l -> l.score() >= 60)
        .map(Log::hero)
        .toList();
```

- `logs.stream()` … List の中身を、前から1つずつ流す。元の List は変わらない
- つないだ順に、上から作業する。1つの Stream は1回しか流せないので、もう一度使うときは `stream()` から書く

**途中の作業**（いくつでもつなげられる）

- `filter(条件)` … 条件が `true` の物だけ通す
- `map(変える式)` … 1つずつ別の値に変える。`map(Log::hero)` で、記録が名前に変わる
- `sorted()` … 小さい順に並べる。`sorted(並べ方)` には Comparator を渡せる
- `distinct()` … 同じ物（`equals`）は、最初の1つだけ通す
- `limit(n)` … 前から n 個だけ通す。`skip(n)` … 前から n 個を飛ばす

**最後の作業**（1つだけ。流れてきた物から結果を作る）

- `toList()` … List にする
- `count()` … いくつ流れてきたか（`long`）
- `collect(Collectors.joining(", "))` … 文字列を `, ` でつないで、1つの文字列にする（`java.util.stream.Collectors`）
- `anyMatch(条件)` … 1つでも `true` があるか。`allMatch(条件)` … 全部が `true` か
- `mapToInt(Log::score)` で `int` の流れにすると、`sum()` で合計が出る

**番号の流れ IntStream**

`IntStream.range(0, n)` は、0, 1, …, n の1つ手前までの `int` を流す（`java.util.stream.IntStream`）。`forEach` と組み合わせると、番号を付けて出せる。`rangeClosed(1, n)` は 1 から n まで。

下のコードは、60点以上の記録の名前を集めて番号を付け、50点より低い記録を数える。`.toList()` の前に `.sorted()` を足してみる。
