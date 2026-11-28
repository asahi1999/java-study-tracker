---
id: ch05.dir-step
rev: 1
type: fill
title: 1マス進む
chapter: 5
part: 4
order: 100
concepts: [enum]
minutes: 2
goal: 勇者が向きの並びどおりに歩く
source: class
judge:
  mode: output
  cases:
    - name: 6歩
reviewed: false
---

## 問題

`Pos` の `move(Dir d)` は、向き `d` に1マス進んだ `Pos` を返す。`UP` と `DOWN` は書いてある。ほかの向きは、今は `default -> this;` で、その場にとどまる。

`default -> this;` の行を、`RIGHT` と `LEFT` の2行に書きかえる。勇者は `(1, 1)` から、`route` の向きの順に歩く。できあがりはこうなる。

```text
RIGHT (2, 1)
RIGHT (3, 1)
DOWN (3, 2)
DOWN (3, 3)
RIGHT (4, 3)
LEFT (3, 3)
```

## ヒント1

`UP` と `DOWN` は y を変えている。右と左で変わるのは x。

## ヒント2

`case` には `Dir.` を付けずに、`RIGHT` とだけ書く。`->` の右は、`UP` の行と同じく `new Pos(...)`。

## ヒント3

右は x が 1 増え、左は x が 1 減る。y はそのまま渡す。

## 解説

`case RIGHT -> new Pos(x + 1, y);` と `case LEFT -> new Pos(x - 1, y);` を書く。4つの値が全部そろうので、`default` は要らない。
`default` を消して `RIGHT` だけを書くと、`LEFT` が足りないのでコンパイルエラーになる。`default` を残したままだと、`LEFT` で動かないことに気づきにくい。
