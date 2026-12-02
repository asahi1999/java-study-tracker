---
id: ch06.bag-ops
rev: 1
type: predict
title: 持ち物はどうなった？
chapter: 6
part: 1
order: 30
concepts: [list]
minutes: 2
source: class
inputMode: choice
choices:
  - "[剣, 盾]\n-1\ntrue\n"
  - "[剣, 盾, 薬]\n2\ntrue\n"
  - "[盾, 薬]\n1\nfalse\n"
reviewed: false
---

## 問題

薬・剣・薬の順に拾ってから、0 番を消し、1 番を盾に替えた。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`remove(0)` のあと、後ろの物は1つずつ前に詰まる。`set` は替えるだけで、数は増えない。

## 解説

`remove(0)` で先頭の薬が消え、`[剣, 薬]` になる。`set(1, "盾")` は 1 番の薬を盾に替えて、`[剣, 盾]`。
薬はもう無いので `indexOf` は `-1`。剣は 0 番に残っているので `contains` は `true`。
