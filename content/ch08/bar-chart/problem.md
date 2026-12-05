---
id: ch08.bar-chart
rev: 1
type: draw
title: 魔物ごとの棒グラフ
chapter: 8
part: 5
order: 160
concepts: [grouping-by, stream]
minutes: 3
goal: 魔物ごとの棒グラフが出る
showcase: true
source: class
render: tiles
judge:
  mode: output
  cases:
    - name: 8件の記録
reviewed: false
---

## 問題

冒険の記録から、魔物ごとの点数の合計を棒グラフにする。`=` 1つが10点。棒の長さは10マスで、残りは `-`。

棒グラフを出す `for` は、もうできている。今は `totals` が空なので、見出ししか出ない。`totals` の行を書きかえて、魔物ごとの点数の合計（キーが魔物の名前、値が合計）を入れる。並びは魔物の名前の順。できあがりはこうなる。

```text
== 魔物ごとの点数 ==
コウモリ [===-------] 30
ゴブリン [========--] 80
ゴースト [=======---] 70
スライム [=========-] 90
```

## ヒント1

`logs.stream()` から、`collect` で Map を作る。何でまとめるか（キー）は、魔物の名前。

## ヒント2

カード「キーごとにまとめる groupingBy」の形。名前の順に並べるために、2つ目は `TreeMap::new`。

## ヒント3

3つ目は、回数を数えるまとめ方ではなく、点数を足すまとめ方。値の型が `Integer` になる。

## 解説

`logs.stream().collect(Collectors.groupingBy(Log::monster, TreeMap::new, Collectors.summingInt(Log::score)))` を `totals` に入れる。
キーを `Log::hero` にすると、勇者ごとの合計（ユウは120点）になり、`10 - full` が負の数になって `repeat` が例外で止まる。`counting()` だと値が `Long` になり、`Integer` の Map に入らない。
これで、冒険の記録からランキングと棒グラフが作れた。手元課題 p08 では、記録を自分で作って同じことをする。
