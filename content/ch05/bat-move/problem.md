---
id: ch05.bat-move
rev: 1
type: fill
title: コウモリが飛ぶ
chapter: 5
part: 1
order: 20
concepts: [override, extends]
minutes: 2
goal: コウモリが右へ飛ぶ
easy: true
source: class
judge:
  mode: output
  cases:
    - name: 2ターン
reviewed: false
---

## 問題

`Bat`（コウモリ）は `Monster` を受けつぐ。コウモリは、毎ターン右へ1マス飛ぶ。`next` を上書きしたが、まだ `pos` をそのまま返している。

`return pos;` を書きかえて、右へ1マス進んだ位置を返す。スライムは `next` を書いていないので、動かない。できあがりはこうなる。

```text
ターン 1
スライム (5, 3)
コウモリ (3, 1)
ターン 2
スライム (5, 3)
コウモリ (4, 1)
```

## ヒント1

右へ1マスは、x が 1 増える。y は変わらない。

## ヒント2

record の値はあとから変えられない。新しい `Pos` を `new` で作って返す。

## ヒント3

今の位置は、親から受けついだ `pos`。カード「親のクラスを受けつぐ」のゴーストの `next` は、上へ進む形。それを右へ進む形に変える。

## 解説

`return new Pos(pos.x() + 1, pos.y());` で、右に1マス進んだ位置を返す。`main` の `m.pos = m.next(hero);` が、それを `pos` に入れ直す。
`return pos.x() + 1;` は、`Pos` ではなく `int` を返すので型ちがいのエラーになる。
