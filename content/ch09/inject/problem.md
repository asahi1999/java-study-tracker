---
id: ch09.inject
rev: 1
type: implement
title: Service を受け取る
chapter: 9
part: 4
order: 100
concepts: [service-di, constructor]
minutes: 2
goal: 2つの受付が同じ記録を見る
source: class
judge:
  mode: tests
expectError:
  kind: exception
  dex: null-pointer
  type: java.lang.NullPointerException
reviewed: false
---

## 問題

`ScoreController` が、コンストラクタで受け取った `ScoreService` を使うようにする（コンストラクタ注入）。`Score` と `ScoreService` は、前の問題でできあがった物を、折りたたんで入れてある（読むだけ）。

`main` は、起動のときに Spring Boot がすることを、自分で書いたもの。Service を1つだけ作り、2つの Controller（`web` と `phone`）に同じ物を渡している。

今はフィールドに `null` を入れているので、`post` で止まる。できあがりはこうなる。

```text
ユウ を登録
ミナ を登録
リク を登録
[リク 12歩, ミナ 25歩, ユウ 40歩]
```

`phone` からは2件しか登録していないが、ランキングには3件とも出る。

## ヒント1

受け取った引数 `service` を、フィールド `service` に入れる。名前が同じなので、フィールドのほうに印を付ける（第4章）。

## ヒント2

フィールドは `this.service`、引数は `service`。

## ヒント3

`this.service = 引数;` の形。`new ScoreService()` は書かない（書くと、Controller ごとに別の記録になる）。

## 解説

`this.service = service;` の1行。2つの Controller が同じ `ScoreService` を持つので、どちらから登録しても同じ List に入る。Spring Boot の `@Service` も、1つだけ作って全部に渡すので、同じことが起きる。
`this.service = new ScoreService();` と書くと、Controller ごとに別の Service になり、`phone` のランキングにはミナしか出ない。`this.` を付け忘れて `service = service;` と書くと、引数に引数を入れるだけで、`final` のフィールドが空のままなのでコンパイルエラーになる。
