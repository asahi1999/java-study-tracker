---
id: ch04.constructor-body
rev: 1
type: fill
title: コンストラクタを書く
chapter: 4
part: 2
order: 50
concepts: [constructor, this]
minutes: 2
goal: 3体の魔物が1行ずつ作れる
easy: true
source: class
judge:
  mode: output
  cases:
    - name: 3体の魔物
reviewed: true
---

## 問題

`Monster` にコンストラクタを付けた。`main` では、名前・HP・攻撃を渡して3体作っている。でも、コンストラクタの中がまだ空。

渡された値を、それぞれ同じ名前のフィールドに入れる。`// ここに3行` を書きかえる。できあがりはこうなる。

```text
スライム HP 12 攻撃 3
コウモリ HP 6 攻撃 4
ゴブリン HP 20 攻撃 5
```

## ヒント1

今のまま動かすと、出力は3行とも `null HP 0 攻撃 0`。フィールドに何も入っていない。

## ヒント2

引数とフィールドが同じ名前なので、`hp` とだけ書くと引数のほうになる。フィールドのほうには印を付ける。

## ヒント3

カード「コンストラクタとメソッド」の `name` と `hp` の2行と同じ形。`power` のぶんを1行足す。

## 解説

`this.hp = hp;` は「このオブジェクトの `hp` に、引数の `hp` を入れる」。3つのフィールドに1行ずつ書く。
`hp = hp;` だと、引数に引数を入れるだけで、フィールドは `0` のまま。エラーにならないので気づきにくい。
