---
id: ch08.group-count
rev: 1
type: predict
title: 数えた Map は？
chapter: 8
part: 5
order: 140
concepts: [grouping-by, stream]
minutes: 2
source: class
allowExtra:
  - api: Long
    reason: Collectors.counting の値の型（カード「キーごとにまとめる groupingBy」で説明）
inputMode: choice
choices:
  - "{ミナ=2, ユウ=2}\nfalse\n"
  - "{ユウ=2, ミナ=2}\nfalse\n"
  - "{ケン=0, ミナ=2, ユウ=2}\ntrue\n"
reviewed: false
---

## 問題

50点以上の記録だけを、勇者ごとに数えた。そのあと、ケンがキーにあるかを調べる。このコードを実行すると、何が出るか。選ぶ。

名前の順は、ケン → ミナ → ユウ（五十音順）。

## ヒント1

Map のキーになるのは、`filter` を通って流れてきた記録の勇者だけ。`TreeMap` は、入れた順ではなくキーの順に並ぶ。

## 解説

50点以上は ユウ 60・ミナ 80・ミナ 50・ユウ 90 の4件。勇者ごとに数えて、ミナ 2・ユウ 2。`TreeMap` なので、先に流れてきたユウではなく、キーの順でミナが先に出る。
ケンの記録（40点）は `filter` で消えたので、Map にケンのキーは作られない。`containsKey` は `false`。
