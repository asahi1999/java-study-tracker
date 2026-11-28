---
id: ch04.same-pos
rev: 1
type: predict
title: 同じ場所？
chapter: 4
part: 5
order: 140
concepts: [object-equals, record]
minutes: 2
source: class
inputMode: choice
choices:
  - "false\ntrue\ntrue\n"
  - "true\ntrue\ntrue\n"
  - "false\nfalse\ntrue\n"
  - "false\ntrue\nfalse\n"
reviewed: false
---

## 問題

勇者が階段と同じ場所 `(7, 3)` に着いたかを調べる。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`new Pos` は何回出てくるか。`goal = stairs` は新しい `Pos` を作るか。

## 解説

`hero` と `stairs` は、中身が同じ別のオブジェクト。`==` は `false`、`equals` は中身を比べて `true`。
`goal` は `stairs` と同じオブジェクトを指すので、`goal == stairs` は `true`。場所が同じかを調べるなら `equals` を使う。
