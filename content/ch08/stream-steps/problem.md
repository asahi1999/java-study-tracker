---
id: ch08.stream-steps
rev: 1
type: predict
title: 流れてきたのは？
chapter: 8
part: 3
order: 80
concepts: [stream, stream-result]
minutes: 2
optional: true
source: class
inputMode: choice
choices:
  - "[ゴブリン, コウモリ]\n3\n"
  - "[ゴブリン, コウモリ]\n2\n"
  - "[ゴブリン]\n3\n"
reviewed: true
---

## 問題

50点以上の記録の魔物を、同じものは1回にして、前から2つ集める。そのあと、スライムの記録を数える。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

つないだ作業は、上から順に効く。`limit(2)` には、`filter`・`map`・`distinct` を通った物だけが届く。2つ目の `println` は、`logs` から新しく流す。

## 解説

50点以上は ゴブリン 80・コウモリ 60・スライム 90・スライム 50。魔物に変えて `distinct` で ゴブリン・コウモリ・スライム、`limit(2)` で前の2つが残る。
2つ目の `println` は `logs.stream()` から流し直すので、`filter` で消えた30点のスライムも数える。Stream は元の List を変えない。
