---
id: ch05.fix-missing-method
rev: 1
type: fix
title: 名前ちがいのメソッド
chapter: 5
part: 3
order: 70
concepts: [abstract, override]
minutes: 2
goal: ゴーストが上へ進む
source: class
judge:
  mode: output
  cases:
    - name: 2ターン後
expectError:
  kind: compile
  dex: unimplemented-abstract
reviewed: false
---

## 問題

`Monster` を `abstract` にして、ゴーストを足した。ゴーストは毎ターン上へ1マス進む。ところが、コンパイルエラーになった。

`Monster` と `Slime` は変えずに直す。できあがりはこうなる。

```text
スライム (5, 3)
ゴースト (3, 1)
```

## ヒント1

エラーの文は「`Ghost` は abstract でないのに、`Monster` の abstract メソッド `next(Pos)` を上書きしていない」という意味。

## ヒント2

`Monster` の `abstract` のメソッドと、`Ghost` に書いたメソッドを見くらべる。名前・`( )` の中・戻り値の型が全部そろっていないと、上書きにならない。

## ヒント3

上書きしたつもりのメソッドの上に `@Override` を付けると、名前が合っていないことをコンパイラが教えてくれる。付けたうえで、名前を親に合わせる。

## 解説

`Ghost` の `nextPos` は、親の `next` とは別のメソッドになっている。名前を `next` にすると上書きになり、エラーが消える。上に `@Override` も付けておく。
`Ghost` を `abstract class` にするとエラーの文は変わるが、今度は `new Ghost(...)` で作れなくなる。親の `next` に中身を書くと、エラーは消えても、ゴーストが動かない。
