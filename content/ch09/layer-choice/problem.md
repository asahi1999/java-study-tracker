---
id: ch09.layer-choice
rev: 1
type: quiz
title: どの層に書く
chapter: 9
part: 3
order: 80
minutes: 1
choices:
  - ScoreController の @GetMapping のメソッドの中
  - ScoreService のメソッド（Controller はそれを呼ぶ）
  - record Score の中
  - DungeonWebApplication の main の中
answer: 1
reviewed: false
---

## 問題

ランキングの API を作る。「記録のうち、歩数の少ない順に3件を選ぶ」処理は、層に分けるとき、どこに書くか。

## ヒント1

カード「層に分ける」の表で、「仕事をする」層はどれか。

## 解説

選ぶ・並べるのは仕事なので、Service に書く。Controller は URL を受けて、Service のメソッドを呼んで返すだけにする。
Controller に書いても動くが、同じ処理を別の URL でも使うときに写すことになり、Spring Boot を起動しないと試せない。record は受け渡すデータ、`main` はアプリを起動するだけ。
