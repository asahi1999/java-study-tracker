---
id: ch05.turn-right
rev: 1
type: predict
title: 右を向く
chapter: 5
part: 4
order: 110
concepts: [enum-values]
minutes: 2
optional: true
source: class
inputMode: choice
choices:
  - "2\nLEFT\nUP\n"
  - "3\nLEFT\nUP\n"
  - "2\nLEFT\nLEFT\n"
  - "2\nDir.LEFT\nDir.UP\n"
reviewed: false
---

## 問題

`Dir` は、上から右回りの順に並べた。`turnRight` は、向きを右へ90度まわす。下を向いた勇者が、2回右を向く。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`ordinal()` は、書いた順の番号を 0 から数える。`% all.length` は、4 になったら 0 に戻す。

## 解説

`DOWN` は3つ目なので、`ordinal()` は `2`。次の番号 3 は `LEFT`。その次は 4 を 4 で割ったあまりの 0 で、`UP` に戻る。
enum を `println` すると、`Dir.` は付かず、`LEFT` のように名前だけが出る。
