---
id: ch08.comparator
rev: 1
type: card
title: 並べ方を渡す Comparator
chapter: 8
part: 2
order: 40
concepts: [method-ref, comparator]
minutes: 3
source: class
allowExtra:
  - api: 'Log#hero'
    reason: 説明のコードの Log は、下の例（Example.java）で宣言している record
reviewed: true
---

## 説明

ランキングを作るには、記録を点数の順に並べる。List の `sort` に「並べ方」を渡す。

```java
logs.sort(Comparator.comparing(Log::hero));
```

**メソッド参照**

- `Log::hero` … `l -> l.hero()` と同じ。ラムダが「受け取った物のメソッドを1つ呼ぶだけ」なら、`型::メソッド名` と短く書ける
- `System.out::println` … `x -> System.out.println(x)` と同じ

**Comparator（並べ方）**

`java.util.Comparator` にある。

- `Comparator.comparing(Log::hero)` … `hero()` の値の小さい順。文字列は文字の番号の順（カタカナは、だいたい五十音順。第6章の TreeMap と同じ）
- `Comparator.comparingInt(Log::score)` … `int` の値の小さい順。`int` を比べるときはこちら
- `.reversed()` … 逆の順にする。`comparingInt(Log::score).reversed()` は点数の大きい順
- `.thenComparing(Log::monster)` … 前の並べ方で同じだった物どうしを、さらにこの値で並べる
- `.` でつないで作る。`reversed()` は、それより前につないだ並べ方の全部を逆にする
- `comparing` には、メソッド参照（`Log::score`）を渡す。`comparingInt(l -> l.score()).reversed()` のようにラムダで書いてつなぐと、`l` が Log だと分からず、コンパイルエラーになる

`logs.sort(並べ方)` は、List そのものを並べかえる。並べ方で同じになった物は、元の順のまま残る。

下のコードは、名前の順（同じ名前なら魔物の名前の順）と、点数の大きい順に並べる。`.reversed()` を消してみる。
