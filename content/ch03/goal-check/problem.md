---
id: ch03.goal-check
rev: 1
type: implement
title: 階段に着いたら終わり
chapter: 3
part: 5
order: 160
concepts: [return, method]
minutes: 3
goal: 何歩でゴールかが出る
source: compact
judge:
  mode: output
  cases:
    - name: 3通りの歩き方
reviewed: false
---

## 問題

ゴールは下り階段 `>`。メソッド `goalStep` は、勇者が `moves` のとおりに歩いて、何歩目で階段に着いたかを返す。歩く部分（`for` の中の `if` まで）は書いてある。

- 階段に着いたら、そこで歩くのをやめて、それまでの歩数 `steps` を返す。残りの移動はしない
- 最後まで着かなかったら、`-1` を返す

`// ここに書く（階段に着いたか）` と、最後の `return 0;` を書きかえる。できあがりはこうなる。

```text
RRDDRRUURRDD → 12 歩でゴール
RRRDDRRUURRDDUU → 12 歩でゴール
RRDDRR → 着かない
```

## ヒント1

勇者が今いるマスは `map[y][x]`。1回動くたびに、そのマスが `>` かを調べる。

## ヒント2

2つ目の `moves` は、階段のあとに `UU` が続く。最後のマスだけを調べると、階段を通りすぎてしまう。

## ヒント3

`return` は、ループの途中でもメソッドをすぐ終える。着かなかったときの値は、ループが最後まで回ったあとの `return` で返す。

## 解説

ループの中で `map[y][x] == '>'` を調べ、当たったら `return steps;`。そこでメソッドが終わるので、残りの移動はしない。
ループを抜けたら、一度も階段に着かなかったということ。最後の `return -1;` に着く。
