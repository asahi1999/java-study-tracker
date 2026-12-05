---
id: ch08.grouping
rev: 1
type: card
title: キーごとにまとめる groupingBy
chapter: 8
part: 5
order: 130
concepts: [grouping-by, method-ref]
minutes: 3
source: class
allowExtra:
  - api: Long
    reason: Collectors.counting の値の型。この説明で初めて出す
  - api: Log
    reason: 説明のコードの Log は、下の例（Example.java）で宣言している record
reviewed: false
---

## 説明

魔物ごとに、何回倒したかを数えたい。第6章では、`for` と `getOrDefault` で1つずつ数えた。Stream なら、`collect` に「まとめ方」を渡す。

```java
Map<String, Long> counts = logs.stream()
        .collect(Collectors.groupingBy(Log::monster, TreeMap::new, Collectors.counting()));
```

`Collectors.groupingBy(キー, 作る Map, まとめ方)` … キーが同じ物を集めて、Map にする。

- 1つ目 `Log::monster` … 何でまとめるか（Map のキー）
- 2つ目 `TreeMap::new` … どの Map を作るか。`new TreeMap<>()` を呼ぶメソッド参照（`::new` で、`new` もメソッド参照にできる）
- 3つ目 … まとめた物から、Map の値を作る
  - `Collectors.counting()` … 数える。値は `Long`（`long` のラッパークラス）
  - `Collectors.summingInt(Log::score)` … 点数を足す。値は `Integer`
  - `Collectors.toList()` … List に集める

2つ目を省いた `groupingBy(Log::monster, Collectors.counting())` も書ける。でも、作られる Map の並ぶ順番が決まらない（ブラウザと手元で変わる）。この章では、いつも `TreeMap::new` を渡して、キーの順に並べる。

できた Map は、第6章と同じく `entrySet()` で1つずつ取り出せる。

下のコードは、魔物ごとに倒した回数を数える。`Log::monster` を `Log::hero` に変えてみる。
