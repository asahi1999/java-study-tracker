---
id: ch05.fix-class-cast
rev: 1
type: fix
title: チェイサーのつもり
chapter: 5
part: 5
order: 140
concepts: [instanceof-pattern]
minutes: 3
goal: 3体の魔物が全部出る
source: class
judge:
  mode: output
  cases:
    - name: 3体の魔物
expectError:
  kind: exception
  dex: class-cast
  type: java.lang.ClassCastException
reviewed: false
---

## 問題

チェイサーには、勇者までのマスの数を返す `distance` がある。魔物を1体ずつ出し、チェイサーには勇者までのマスの数も付けたい。ところが、最初のチェイサーの行を出したあと、例外で止まる。

チェイサーは今の形のまま、ほかの魔物は名前だけを出すように直す。できあがりはこうなる。

```text
チェイサー 勇者まで 5 マス
スライム
チェイサー 勇者まで 6 マス
```

## ヒント1

例外の名前 `ClassCastException` は「本当の型と違うクラスとしてキャストした」という意味。2体目の魔物は何か。

## ヒント2

キャストする前に、中身がチェイサーかを `instanceof` で調べる。

## ヒント3

`if` の `( )` に、`instanceof` と、型の後ろに付ける名前を書く。チェイサーでなかったときの行を `else` で出す。

## 解説

`if (m instanceof Chaser c)` で調べると、チェイサーのときだけ `c` ができる。その中で `c.distance(hero)` を使い、`else` では名前だけを出す。
キャストしてから `instanceof` で調べても、キャストの行で止まる。調べるのは、キャストより前でないと間に合わない。
