---
id: p00
rev: 1
chapter: 0
title: 手元の準備
source: compact
mainFile: Hello.java
learnerFiles: [Hello.java]
stages:
  - id: setup
    n: 1
    title: 手元で Hello を動かす
    minutes: 10
    mode: output
    cases:
      - { name: あいさつ, stdin: '' }
reviewed: true
---

## 段階1

手元の Mac で、Java を1回動かします。

`Hello.java` には、`println` の行が2つあります。2つ目の行は、頭に `//` が付いているので、コメントです。

`//` を消して、2行とも出るようにします。保存したら `Cmd+Shift+B` を押します。

ターミナルに `PASS` とクリアコードが出たら、この画面の「結果を貼る」に貼ります。

## 段階1 ヒント1

`//` から行の終わりまでは、コメントです。Java は読み飛ばします。

## 段階1 ヒント2

2つ目の行の、頭の `//` と、その後ろの空白を消します。行の頭が `System.out.println(` になれば、ふつうの文に戻ります。

## 段階1 ヒント3

`FAIL` の下の「期待」と「実際」を見比べます。2行目が出ていなければ、`//` が残っています。`コンパイルエラー` と出たら、行の最後の `;` が残っているかを見ます。

## まとめ

手元でも、ブラウザと同じ Java が動きました。第1章からの手元課題も、同じく `Cmd+Shift+B` で判定します。
