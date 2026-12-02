---
id: ch07.close-order
rev: 1
type: predict
title: 閉じるのはいつ？
chapter: 7
part: 2
order: 70
concepts: [try-with-resources, finally]
minutes: 2
optional: true
source: class
inputMode: choice
choices:
  - "セーブ1 を開いた\n読む\n壊れている\nセーブ1 を閉じた\nおわり\n"
  - "セーブ1 を開いた\n読む\nセーブ1 を閉じた\n壊れている\nおわり\n"
  - "セーブ1 を開いた\n読む\n壊れている\nおわり\nセーブ1 を閉じた\n"
  - "セーブ1 を開いた\n読む\n壊れている\nおわり\n"
reviewed: false
---

## 問題

try-with-resources でセーブデータを開いて読む。金貨の `12O` の最後は、英字のオー。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

try の `( )` で作った物は、try の `{ }` を出るときに閉じる。例外で出るときも同じ。

## 解説

`new SaveFile("セーブ1")` で「開いた」、try の中で「読む」が出る。`parseInt("12O")` で例外が起き、「金貨」の行は飛ばされる。
try を出るときに、まず `close()` で「閉じた」。そのあと catch で「壊れている」、最後に finally で「おわり」の順。
