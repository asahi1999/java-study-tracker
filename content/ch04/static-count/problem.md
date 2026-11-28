---
id: ch04.static-count
rev: 1
type: predict
title: 魔物は何体？
chapter: 4
part: 4
order: 120
concepts: [static, constructor]
minutes: 2
optional: true
source: class
inputMode: choice
choices:
  - "スライム 1\n全部で 3\n"
  - "スライム 1\n全部で 1\n"
  - "スライム 3\n全部で 3\n"
reviewed: false
---

## 問題

魔物を作るたびに、番号 `id` を付ける。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`count` には `static` が付いている。`id` には付いていない。魔物が3体いるとき、`count` と `id` はそれぞれいくつあるか。

## 解説

`count` はクラスに1つだけで、3体の魔物が分け合う。`new` のたびに1つ増えて、最後は 3。
`id` は1体ずつ持つ。スライムの `id` は、作った時点の `count`（1）が入ったまま変わらない。
