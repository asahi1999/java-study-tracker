---
id: ch05.patrol
rev: 1
type: implement
title: 巡回するコウモリ
chapter: 5
part: 4
order: 120
concepts: [enum, field]
minutes: 3
goal: コウモリが同じ道を行き来する
source: class
judge:
  mode: output
  cases:
    - name: 6ターン
reviewed: false
---

## 問題

コウモリは、決まった道を巡回する。道は向きの配列 `route`（右・右・左・左）。1ターンに、`route` の向きを1つ使って1マス進む。最後まで使ったら、最初の向きに戻る。

フィールド `index` は、次に使う `route` の番号（最初は `0`）。`next` の `return pos;` を書きかえる。1マス進んだ位置は `pos.move(向き)` で作れる。できあがりはこうなる。

```text
ターン 1: (6, 1)
ターン 2: (7, 1)
ターン 3: (6, 1)
ターン 4: (5, 1)
ターン 5: (6, 1)
ターン 6: (7, 1)
```

## ヒント1

1ターン目は `route[0]`、2ターン目は `route[1]`。`index` は、ターンをまたいで覚えておくために、フィールドにしてある。

## ヒント2

使った向きを変数に取っておき、そのあとで `index` を1つ進める。`route` は4つなので、5ターン目は番号を 0 に戻す。

## ヒント3

番号を戻すには、第1章の `%` を使う。1つ進めた番号を `route.length` で割ったあまりにする。最後に、取っておいた向きで `pos.move` を返す。

## 解説

`route[index]` で向きを取り、`index` を `(index + 1) % route.length` にしてから、`pos.move(向き)` を返す。4 のあまりなので、番号は 0・1・2・3・0 と回る。
戻さないと、5ターン目に `route[4]` を読んで配列のはみ出しになる。`int index = 0;` とメソッドの中で作ると、毎ターン 0 からになり、右へ進み続ける。
