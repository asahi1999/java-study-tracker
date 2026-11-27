---
id: ch03.return-value
rev: 1
type: predict
title: 返した値はどこへ？
chapter: 3
part: 3
order: 90
concepts: [method, return]
minutes: 2
source: compact
inputMode: choice
choices:
  - "3\n8\n"
  - "8\n13\n"
  - "3\n3\n"
reviewed: false
---

## 問題

薬で HP を 5 回復するメソッド `heal` を作った。このコードを実行すると、何が出るか。選ぶ。

## ヒント1

`heal` の `hp` と `main` の `hp` は、名前が同じでも別の変数。`heal` に渡るのは値のコピー。

## 解説

`heal(hp);` は 8 を返すが、受け取っていないので捨てられる。`main` の `hp` は 3 のまま。
`hp = heal(hp);` は、返ってきた 8 を `main` の `hp` に入れ直す。だから次は 8 が出る。
