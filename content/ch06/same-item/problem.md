---
id: ch06.same-item
rev: 1
type: predict
title: 見つかるのはどっち？
chapter: 6
part: 4
order: 130
concepts: [equals-hashcode, record]
minutes: 2
source: class
inputMode: choice
choices:
  - "true\nfalse\n1\n"
  - "true\ntrue\n0\n"
  - "false\nfalse\n1\n"
reviewed: false
---

## 問題

歩いたマス `Pos` は record、鍵 `Key` は `equals` を上書きしていない `class`。どちらも List に1つ入れてから、`new` で作り直した同じ中身のもので探す。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`contains` と `remove(x)` は `equals` で比べる。record と、上書きしていない `class` で、`equals` は何を比べるか。

## 解説

record の `equals` は中身を比べるので、`new Pos(1, 1)` は見つかって `true`。`Key` の `equals` は `==` と同じなので、作り直した鍵は別のものになり `false`。
`remove` も `equals` で探すので、鍵は消えずに `size()` は `1` のまま。
