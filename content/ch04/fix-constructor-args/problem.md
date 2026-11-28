---
id: ch04.fix-constructor-args
rev: 1
type: fix
title: 引数の順番ちがい
chapter: 4
part: 2
order: 60
concepts: [constructor]
minutes: 2
goal: ゴーストが仲間に入る
source: class
judge:
  mode: output
  cases:
    - name: 2体の魔物
expectError:
  kind: compile
  dex: incompatible-types
reviewed: false
---

## 問題

ゴースト（HP 20・攻撃 5）を足したら、コンパイルエラーになった。直す。できあがりはこうなる。

```text
スライム HP 12 攻撃 3
ゴースト HP 20 攻撃 5
```

## ヒント1

エラーの行の番号を見る。`new Monster( )` の中の値と、コンストラクタの `( )` の並びを、1つずつ見くらべる。

## ヒント2

値は、コンストラクタの引数に前から順に入る。入れる先と型が合わないと、コンパイルエラーになる。

## ヒント3

HP と攻撃は、どちらも `int`。この2つを入れかえてもエラーにはならない。直したら、出力の数まで確かめる。

## 解説

コンストラクタの1つ目の引数は `String name`。そこに `20` は入らないので、型ちがいのエラーになる。`"ゴースト"` を先頭にして、`20`・`5` の順に渡す。
`hp` と `power` を逆に渡すと、エラーは出ないまま、HP 5・攻撃 20 のゴーストができてしまう。コンストラクタのほうを書きかえると、今度はスライムの行がエラーになる。
